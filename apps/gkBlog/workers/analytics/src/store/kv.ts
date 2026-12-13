/**
 * KV 存储操作
 * 将分析数据持久化到 Cloudflare KV
 *
 * 设计说明：
 * - 所有写入操作统一通过 putMeta，确保 expirationTtl 一致
 * - 浏览/分享基于 sessionId 去重，避免刷新虚高
 * - 会话去重标记与用户级反应使用独立 key + TTL，由 KV 负责回收
 * - 聚合记录的读-改-写统一通过 updateMeta 包装
 *
 * 已知限制：
 * Cloudflare KV 不支持原子 CAS（Compare-And-Swap），且为最终一致性存储，
 * 因此并发写入必然存在计数丢失的可能。本模块选择「接受不精确」：
 * 浏览量/反应数属于展示型指标，丢失个别计数可接受。
 * 如需精确计数，应迁移至 Durable Objects（天然串行化）。
 */

import type { ContentMetaRecord, TReaction, ReactionType } from "../types";

/** KV key 前缀 */
const KEY_PREFIX = "meta";
/** KV 过期时间（秒），1 年 */
const DEFAULT_TTL = 60 * 60 * 24 * 365;
/** 浏览去重窗口：同一 sessionId 30 分钟内只计一次浏览 */
const VIEW_DEDUP_WINDOW_MS = 30 * 60 * 1000;
/** 分享去重窗口：同一 sessionId 10 分钟内只计一次分享 */
const SHARE_DEDUP_WINDOW_MS = 10 * 60 * 1000;
/**
 * 会话级去重标记的 TTL（秒），30 天。
 * 用户级反应数据独立存放，不再挤占主记录体积。
 */
const SESSION_TTL = 60 * 60 * 24 * 30;

/** 默认反应统计 */
function emptyReactions(): TReaction {
  return { CLAPPING: 0, THINKING: 0, AMAZED: 0 };
}

/** 生成聚合记录的 KV key */
function metaKey(slug: string): string {
  return `${KEY_PREFIX}:${slug}`;
}

/**
 * 生成用户级反应的 KV key
 * 拆成独立 key 的原因：原先 userReactions 挂在主记录上，
 * 每来一个新 sessionId 就永久新增一个字段且无清理逻辑，
 * 导致每次点赞都要序列化越来越大的 blob（写放大），
 * 最终会顶到 KV 单值体积上限。
 */
function userReactionKey(slug: string, sessionId: string): string {
  return `${KEY_PREFIX}:${slug}:user:${sessionId}`;
}

/** 生成会话去重标记的 KV key */
function dedupKey(slug: string, sessionId: string, kind: string): string {
  return `${KEY_PREFIX}:${slug}:dedup:${kind}:${sessionId}`;
}

/** 创建空记录 */
function createEmptyRecord(slug: string): ContentMetaRecord {
  const now = new Date().toISOString();
  return {
    slug,
    views: 0,
    shares: 0,
    reactions: emptyReactions(),
    sectionReactions: {},
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * 统一写入 KV，始终带上 expirationTtl
 *
 * 注意：每次更新都必须显式传 expirationTtl，
 * 否则创建时设的 1 年 TTL 会在更新后被重置为永不过期。
 */
async function putMeta(
  kv: KVNamespace,
  slug: string,
  record: ContentMetaRecord,
): Promise<void> {
  await kv.put(metaKey(slug), JSON.stringify(record), {
    expirationTtl: DEFAULT_TTL,
  });
}

/**
 * 从 KV 获取内容元数据
 */
export async function getContentMeta(
  kv: KVNamespace,
  slug: string,
): Promise<ContentMetaRecord | null> {
  const raw = await kv.get(metaKey(slug), "json");
  return raw as ContentMetaRecord | null;
}

/**
 * 获取或初始化内容元数据
 */
export async function getOrCreateContentMeta(
  kv: KVNamespace,
  slug: string,
): Promise<ContentMetaRecord> {
  const existing = await getContentMeta(kv, slug);
  if (existing) return existing;

  const record = createEmptyRecord(slug);
  await putMeta(kv, slug, record);
  return record;
}

/**
 * 读-改-写更新聚合记录
 *
 * 这里刻意只做一次读、一次写。原实现在写入前额外读一次比对 updatedAt，
 * 但 KV 是最终一致性存储，这次比对读很可能拿到旧值而检测不出并发修改，
 * 属于付出了一次往返延迟却几乎不生效的开销，因此移除。
 * 并发下的计数丢失是本存储选型的已知取舍，见文件头说明。
 */
async function updateMeta(
  kv: KVNamespace,
  slug: string,
  mutate: (record: ContentMetaRecord) => void,
): Promise<ContentMetaRecord> {
  const record = await getOrCreateContentMeta(kv, slug);

  mutate(record);
  record.updatedAt = new Date().toISOString();

  await putMeta(kv, slug, record);
  return record;
}

/**
 * 基于独立 KV key 的会话去重
 *
 * @param windowMs 去重窗口（毫秒），窗口内重复请求不计数
 * @returns true 表示这是窗口内的首次有效请求，应当计数
 *
 * 用独立 key + TTL 替代原先挂在主记录上的 recentViews 字段，
 * 让 KV 自己负责过期回收，主记录体积不再随访客数增长。
 */
async function claimSession(
  kv: KVNamespace,
  slug: string,
  sessionId: string,
  kind: string,
  windowMs: number,
): Promise<boolean> {
  const key = dedupKey(slug, sessionId, kind);
  const last = await kv.get(key);

  if (last && Date.now() - Number(last) <= windowMs) {
    return false;
  }

  // TTL 取去重窗口与最小保留期的较大值，避免过早失效
  await kv.put(key, String(Date.now()), {
    expirationTtl: Math.max(Math.ceil(windowMs / 1000), 60),
  });

  return true;
}

/**
 * 记录一次浏览
 *
 * 基于 sessionId 去重：同一会话在 30 分钟内多次访问只计一次浏览，
 * 避免用户刷新页面导致浏览量虚高。
 */
export async function recordView(
  kv: KVNamespace,
  slug: string,
  sessionId: string,
): Promise<ContentMetaRecord> {
  const shouldCount = await claimSession(
    kv,
    slug,
    sessionId,
    "view",
    VIEW_DEDUP_WINDOW_MS,
  );

  // 窗口内重复访问：不计数，直接返回当前记录
  if (!shouldCount) {
    return getOrCreateContentMeta(kv, slug);
  }

  return updateMeta(kv, slug, (record) => {
    record.views += 1;
  });
}

/**
 * 记录一次分享
 *
 * 基于 sessionId 去重：同一会话在 10 分钟内多次分享只计一次，
 * 避免重复操作导致分享量虚高。
 */
export async function recordShare(
  kv: KVNamespace,
  slug: string,
  sessionId: string,
  _type?: string,
): Promise<ContentMetaRecord> {
  const shouldCount = await claimSession(
    kv,
    slug,
    sessionId,
    "share",
    SHARE_DEDUP_WINDOW_MS,
  );

  // 窗口内重复分享：不计数，直接返回当前记录
  if (!shouldCount) {
    return getOrCreateContentMeta(kv, slug);
  }

  return updateMeta(kv, slug, (record) => {
    record.shares += 1;
  });
}

/**
 * 读取某个会话的用户级反应
 * 数据不存在时返回全零，调用方无需处理 null
 */
export async function getUserReactions(
  kv: KVNamespace,
  slug: string,
  sessionId: string,
): Promise<TReaction> {
  const raw = (await kv.get(
    userReactionKey(slug, sessionId),
    "json",
  )) as TReaction | null;

  return raw ?? emptyReactions();
}

/**
 * 记录一次反应
 *
 * 主记录只保留聚合计数与段落级计数；
 * 用户级反应写入独立 key 并带 30 天 TTL，避免主记录随访客数线性膨胀。
 */
export async function recordReaction(
  kv: KVNamespace,
  slug: string,
  sessionId: string,
  type: ReactionType,
  count: number,
  section?: string,
): Promise<ContentMetaRecord> {
  // 用户级反应下沉到独立 key，与聚合记录解耦
  const userReactions = await getUserReactions(kv, slug, sessionId);
  userReactions[type] = (userReactions[type] || 0) + count;

  await kv.put(
    userReactionKey(slug, sessionId),
    JSON.stringify(userReactions),
    { expirationTtl: SESSION_TTL },
  );

  return updateMeta(kv, slug, (record) => {
    // 更新总体反应统计
    record.reactions[type] = (record.reactions[type] || 0) + count;

    // 更新段落级反应
    if (section) {
      if (!record.sectionReactions[section]) {
        record.sectionReactions[section] = emptyReactions();
      }
      record.sectionReactions[section][type] =
        (record.sectionReactions[section][type] || 0) + count;
    }
  });
}
