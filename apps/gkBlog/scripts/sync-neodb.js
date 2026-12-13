const fs = require("node:fs");
const path = require("node:path");

const categories = ["movie", "tv", "book", "music", "game", "podcast"];

function validatePage(batch, category, page) {
  if (
    !Array.isArray(batch.data) ||
    !Number.isInteger(batch.pages) ||
    batch.pages < 0 ||
    !Number.isInteger(batch.count) ||
    batch.count < 0 ||
    batch.data.some((mark) => !mark.item?.uuid || !mark.created_time)
  ) {
    throw new Error(`${category} 第 ${page} 页数据无效`);
  }
}

async function fetchCategory(category, token) {
  const marks = [];
  let pages = 1;
  let count;
  for (let page = 1; page <= pages; page += 1) {
    const url = `https://neodb.social/api/me/shelf/complete?category=${category}&page=${page}`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      redirect: "error",
    });
    if (!response.ok)
      throw new Error(
        `获取 ${category} 第 ${page} 页失败，HTTP ${response.status}`,
      );
    const batch = await response.json();
    validatePage(batch, category, page);
    if (page > 1 && (batch.pages !== pages || batch.count !== count)) {
      throw new Error(`${category} 分页在同步过程中发生变化`);
    }
    pages = batch.pages;
    count = batch.count;
    marks.push(...batch.data);
  }
  if (marks.length !== count) throw new Error(`${category} 数据不完整`);
  return marks;
}

async function syncShelf(token) {
  if (!token) throw new Error("缺少 NeoDB 访问令牌");
  const marks = [];
  for (const category of categories) {
    marks.push(...(await fetchCategory(category, token)));
  }
  // 同一条目只保留最新标记。合并后的文件包含全部记录，无需再次分页。
  marks.sort((a, b) => b.created_time.localeCompare(a.created_time));
  const unique = new Map();
  for (const mark of marks) {
    const { uuid } = mark.item;
    if (!unique.has(uuid)) unique.set(uuid, mark);
  }
  const data = [...unique.values()];
  return { data, pages: data.length ? 1 : 0, count: data.length };
}

if (require.main === module) {
  syncShelf(process.env.NEODB_ACCESS_TOKEN).then((shelf) => {
    const dest = path.join(__dirname, "../public/assets/data/neodb/movie.json");
    fs.writeFileSync(dest, JSON.stringify(shelf) + "\n");
  });
}

module.exports = { syncShelf };
