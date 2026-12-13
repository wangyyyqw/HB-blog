#!/usr/bin/env node
/**
 * 从 NeoDB 拉取书架图书，生成待导入的 JSON 数组
 *
 * 用法：
 *   NEODB_ACCESS_TOKEN=xxx node scripts/fetch-neodb-books.js
 *   # 或写入 .env.local 后：pnpm fetch:books
 *
 * 选取 src/data/books.neodb.json 中的记录，补齐缺失信息后
 * 放入 src/data/content/books.json 数组开头。脚本不会改动已发布的数据。
 *
 * 字段映射依据 NeoDB OpenAPI 规范（https://neodb.social/api/openapi.json）：
 *   - /api/me/shelf/{type} 返回 PagedMarkSchema -> data[].item (ItemSchema)
 *   - 图书书目字段（author/translator/publisher/pages/isbn…）在 EditionSchema 上，
 *     且 author / translator / publisher 均为 **数组**，必须 join 后使用
 *     （旧版脚本按字符串处理并调用 .join() / .pub_house，必然抛错）
 *
 * 需要人工补齐的字段（NeoDB 不提供）：
 *   - downloadUrls  网盘链接
 *   - password      提取码
 *   脚本会在结尾列出缺失项。
 */

const fs = require("fs");
const path = require("path");

// ============================================================
// 配置
// ============================================================

const API_BASE = process.env.NEODB_API_BASE || "https://neodb.social/api";
const ACCESS_TOKEN = process.env.NEODB_ACCESS_TOKEN || "";
const SHELF_TYPE = process.env.NEODB_SHELF_TYPE || "book";
const PAGE_SIZE = 100;

/**
 * 离线调试入口：用本地 JSON 冒充 API 响应，跳过网络与 token。
 *   NEODB_FIXTURE=./fixture.json node scripts/fetch-neodb-books.js
 * 便于在没有 token 时校验字段映射是否正确。
 */
const FIXTURE_PATH = process.env.NEODB_FIXTURE || "";

const APP_DIR = path.join(__dirname, "..");
const OUTPUT_PATH = path.join(APP_DIR, "src/data/books.neodb.json");
const BOOKS_PATH = path.join(APP_DIR, "src/data/content/books.json");
const COVER_DIR = path.join(APP_DIR, "public/assets/images/neodb/cover");

// ============================================================
// 工具
// ============================================================

/** 数组字段安全转字符串：[a, b] -> "a / b" */
function joinArray(value, separator = " / ") {
  if (Array.isArray(value)) {
    const items = value.map((v) => String(v).trim()).filter(Boolean);
    return items.length ? items.join(separator) : null;
  }
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

/** 合并 pub_year + pub_month 为 "2016-5" */
function formatPubDate(item) {
  const year = item.pub_year;
  const month = item.pub_month;
  if (!year) return null;
  return month ? `${year}-${month}` : String(year);
}

/** 从远程 URL 推断扩展名 */
function extFromUrl(url) {
  try {
    const pathname = new URL(url).pathname;
    const ext = path.extname(pathname).toLowerCase();
    if ([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"].includes(ext)) {
      return ext === ".jpeg" ? ".jpg" : ext;
    }
  } catch {
    /* 非法 URL，回退默认值 */
  }
  return ".jpg";
}

/**
 * 归一化评分为 0-10 的一位小数 **数字**。
 * 不能用 toFixed()，它返回字符串，会与 Book.rating: number 类型冲突。
 */
function normalizeRating(value) {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(Math.min(num, 10) * 10) / 10;
}

/**
 * 归一化页数为 **数字**。
 * NeoDB 的 pages 在规范中是 integer|string|null，只接受可解析为整数的值，
 * 否则丢弃（Book.pages 为 number 类型，塞字符串会让详情页渲染出错）。
 */
function normalizePages(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === "string") {
    const num = Number(value.trim());
    return Number.isInteger(num) && num > 0 ? num : null;
  }
  return null;
}

/**
 * 解析封面字段。
 *
 * 优先级：
 *   1. 本地已存在以 UUID 命名的封面 → 写文件名（resolveCoverUrl 会拼 neodb/cover/）
 *   2. 否则写远程 URL，由 resolveCoverUrl 走 wsrv.nl 代理裁剪
 *      好处是无需先手动下载图片即可上线
 *
 * 命名沿用仓库既有惯例：用 NeoDB UUID 作文件名。
 * 注意：不要用 slug 库对中文标题做拼音化——它不支持拼音，
 * 会产出 "5li76kes" 这类 base64 风格的乱码文件名。
 */
function resolveCover(item, uuid) {
  const remoteUrl = item.cover_image_url;

  for (const ext of [".jpg", ".jpeg", ".png", ".webp"]) {
    const filename = `${uuid}${ext}`;
    if (fs.existsSync(path.join(COVER_DIR, filename))) {
      return { cover: filename, isRemote: false, filename };
    }
  }

  if (remoteUrl && /^https?:\/\//.test(remoteUrl)) {
    return { cover: remoteUrl, isRemote: true, filename: `${uuid}${extFromUrl(remoteUrl)}` };
  }

  return { cover: null, isRemote: false, filename: null };
}

// ============================================================
// 拉取
// ============================================================

async function fetchShelfPage(page) {
  const url = `${API_BASE}/me/shelf/${SHELF_TYPE}?page=${page}&page_size=${PAGE_SIZE}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      Accept: "application/json",
    },
  });

  if (response.status === 401) {
    throw new Error(
      "认证失败（401）：NEODB_ACCESS_TOKEN 缺失或已失效。\n" +
        "  获取方式见 https://neodb.social/developer/ ：\n" +
        "  1. POST /api/v1/apps 创建应用，拿到 client_id / client_secret\n" +
        "  2. 打开 /oauth/authorize?response_type=code&client_id=...&redirect_uri=urn:ietf:wg:oauth:2.0:oob&scope=read\n" +
        "  3. 用返回的 code 换取 access_token",
    );
  }

  if (response.status === 403) {
    throw new Error("无权限（403）：请确认 token 具备 read scope。");
  }

  if (!response.ok) {
    throw new Error(`API 请求失败: HTTP ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/** 翻页拉取全部标记 */
async function fetchAllMarks() {
  const marks = [];
  let page = 1;

  for (;;) {
    const payload = await fetchShelfPage(page);
    const batch = payload.data || [];

    marks.push(...batch);

    const totalPages = payload.pages || 1;
    if (page >= totalPages || batch.length === 0) break;

    page += 1;
    await new Promise((resolve) => setTimeout(resolve, 300)); // 避免请求过密
  }

  // 按标记时间倒序，最新在前（与 books.json「最新放最前面」的约定一致）
  return marks.sort((a, b) =>
    String(b.created_time || "").localeCompare(String(a.created_time || "")),
  );
}

/** 从 fixture 文件读取一页响应（离线调试用） */
function readFixturePage() {
  const raw = fs.readFileSync(path.resolve(FIXTURE_PATH), "utf8");
  const parsed = JSON.parse(raw);
  // 支持三种写法：{data:[]} / [] / {marks:[]}
  if (Array.isArray(parsed)) return { data: parsed, pages: 1 };
  if (Array.isArray(parsed.data)) return { data: parsed.data, pages: 1 };
  if (Array.isArray(parsed.marks)) return { data: parsed.marks, pages: 1 };
  throw new Error("fixture 格式无法识别，应为数组或含 data/marks 数组的对象");
}

async function loadMarks() {
  if (!FIXTURE_PATH) return fetchAllMarks();

  console.log(`（离线模式）从 ${FIXTURE_PATH} 读取…`);
  const payload = readFixturePage();
  return payload.data.sort((a, b) =>
    String(b.created_time || "").localeCompare(String(a.created_time || "")),
  );
}

// ============================================================
// 转换
// ============================================================

function toBookEntry(mark) {
  const item = mark.item || {};
  const uuid = item.uuid || item.id;

  // id 是必填字段且决定 URL，缺失时应显式报错而不是产出无 id 的条目
  if (!uuid) {
    throw new Error(
      `条目缺少 uuid/id，无法生成合法记录：${JSON.stringify(
        item.title || item.display_title || "(无标题)",
      )}`,
    );
  }

  const { cover, isRemote, filename } = resolveCover(item, uuid);

  // rating 是站点均分，rating_grade 是本人打分；优先用均分，与现有数据一致
  const rating = normalizeRating(
    typeof item.rating === "number" ? item.rating : mark.rating_grade,
  );
  const pages = normalizePages(item.pages);

  const book = {
    id: String(uuid),
    title: item.display_title || item.title || String(uuid),
    author: joinArray(item.author) ?? "",
    cover: cover ?? "/assets/images/coverImage.jpg",
    rating: rating ?? 0,
    publisher: item.pub_house || joinArray(item.publisher) || undefined,
    pubdate: formatPubDate(item) ?? undefined,
    pages: pages ?? undefined,
    translator: joinArray(item.translator) ?? undefined,
    isbn: item.isbn ? String(item.isbn) : undefined,
    intro: item.brief || item.description || undefined,
  };
  return { book, isRemote, filename };
}

// ============================================================
// 主流程
// ============================================================

async function main() {
  // 离线模式不需要 token
  if (!ACCESS_TOKEN && !FIXTURE_PATH) {
    console.error("✗ 缺少 NEODB_ACCESS_TOKEN 环境变量。\n");
    console.error("  用法：NEODB_ACCESS_TOKEN=xxx node scripts/fetch-neodb-books.js\n");
    console.error("  或写入 apps/gkBlog/.env.local：NEODB_ACCESS_TOKEN=xxx");
    console.error("  离线调试：NEODB_FIXTURE=./fixture.json node scripts/fetch-neodb-books.js");
    process.exit(1);
  }

  console.log("正在从 NeoDB 获取书架图书…");
  const marks = await loadMarks();
  console.log(`✓ 获取到 ${marks.length} 条标记`);

  const entries = marks.map(toBookEntry);
  const books = JSON.parse(fs.readFileSync(BOOKS_PATH, "utf8"));
  const existingIds = new Set(books.map((book) => book.id));
  const newEntries = entries.filter(({ book }) => !existingIds.has(book.id));

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  const content = JSON.stringify(entries.map(({ book }) => book), null, 2);
  fs.writeFileSync(OUTPUT_PATH, content + "\n", "utf8");

  console.log(`✓ 已写入 ${path.relative(APP_DIR, OUTPUT_PATH)}`);
  console.log(`  共 ${entries.length} 条，其中 ${newEntries.length} 条尚未出现在 books.json 中`);

  if (newEntries.length) {
    console.log("\n  新书：");
    newEntries.forEach(({ book }) => console.log(`    + ${book.title} (${book.id})`));
    console.log("\n⚠ 以下字段 NeoDB 不提供，复制后需手工补齐：");
    console.log("    downloadUrls — 网盘链接（缺失则详情页显示「暂无下载资源」）");
    console.log("    password     — 提取码（有 downloadUrls 但无 password 时不显示提取码）");
  }

  const remoteCovers = entries.filter((entry) => entry.isRemote);
  if (remoteCovers.length) {
    console.log(`\nℹ ${remoteCovers.length} 条封面使用远程 URL，会由 resolveCoverUrl 走 wsrv.nl 代理，可直接上线。`);
    console.log("  如需本地化，下载后按 UUID 命名放进 neodb/cover/，脚本下次运行会自动识别：");
    remoteCovers.slice(0, 5).forEach((entry) => console.log(`    ${entry.filename}`));
    if (remoteCovers.length > 5) console.log(`    …等 ${remoteCovers.length} 个`);
  }
}

main().catch((error) => {
  console.error("\n✗ 获取数据失败:", error.message);
  process.exit(1);
});
