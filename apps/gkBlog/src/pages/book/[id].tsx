import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import clsx from "clsx";
import { GetStaticPaths, GetStaticProps } from "next";
import Image from "next/image";
import { useRouter } from "next/router";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  CheckCircleIcon,
  ChevronRightIcon,
  ClipboardIcon,
  HeartIcon,
  InfoIcon,
  MailIcon,
  WarningIcon,
  XIcon,
} from "@/components/Icons";
import Head from "@/components/meta/Head";
import SkipNavigation from "@/components/navigations/SkipNavigation";
import PageHeader from "@/components/PageHeader";

import {
  getAllBookIds,
  getBookById,
  resolveCoverUrl,
} from "@/data-layer/repositories/book-repository";

import type { Book } from "@/data/books";

interface MediaDetailProps {
  book: Book;
}

const DISCLAIMER_RULES = [
  {
    title: "使用范围",
    icon: InfoIcon,
    items: [
      "下载资源仅限个人学习、研究或非商业性欣赏用途。",
      "如需持续使用，请通过正规渠道购买正版图书支持作者与出版方。",
    ],
  },
  {
    title: "禁止事项",
    icon: WarningIcon,
    items: [
      "严禁将资源用于商业用途、二次传播、公开发布或任何营利性活动。",
      "下载后请在 24 小时内删除本地副本，不得长期保存或分享。",
    ],
  },
  {
    title: "责任与版权",
    icon: CheckCircleIcon,
    items: [
      "资源完整性、准确性与安全性不作担保，下载风险由用户自行承担。",
      "若权利人认为相关链接侵犯合法权益，可通过页尾联系方式通知，我会尽快删除。",
    ],
  },
];

export const getStaticPaths: GetStaticPaths = async () => {
  const ids = getAllBookIds();
  const paths = ids.map((id) => ({ params: { id } }));
  return { paths, fallback: false };
};

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const id = params?.id;
  if (typeof id !== "string" || !id) return { notFound: true };
  const book = getBookById(id);

  if (!book) {
    return { notFound: true };
  }

  return { props: { book } };
};

function DownloadIconComp({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 3a1 1 0 011 1v7.586l2.293-2.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 11.586V4a1 1 0 011-1z" />
      <path d="M3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
    </svg>
  );
}

function MediaDetail({ book }: MediaDetailProps) {
  const router = useRouter();
  const [showQRCode, setShowQRCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [pendingDownloadUrl, setPendingDownloadUrl] = useState<string | null>(null);
  const [introExpanded, setIntroExpanded] = useState(false);

  const hasDownloads = Boolean(book.downloadUrls?.length);
  const introParagraphs = (book.intro ?? "")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const introPreview = introParagraphs[0];
  const introFullLength = useMemo(() => introParagraphs.join("").length, [introParagraphs]);
  const introNeedsCollapse = introParagraphs.length > 1 || introFullLength > 160;

  const detailRows = [
    book.publisher ? { label: "出版社", value: book.publisher } : null,
    book.pubdate ? { label: "出版时间", value: book.pubdate } : null,
    book.pages ? { label: "页数", value: `${book.pages} 页` } : null,
    book.translator ? { label: "译者", value: book.translator } : null,
    book.isbn ? { label: "ISBN", value: book.isbn } : null,
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  // 有效评分：有微信读书评分则优先，否则用豆瓣评分（二者互斥，只显示一种）
  const wereadRating = book.wereadRating ?? 0;
  const usesWeread = wereadRating > 0;
  const effectiveRating = usesWeread ? wereadRating : book.rating;
  const ratingSource = usesWeread ? "微信读书" : "豆瓣";

  // 报头眉题右侧元信息
  const mastheadMeta = book.publisher
    ? `${book.publisher}${book.pubdate ? ` · ${book.pubdate}` : ""}`
    : `${ratingSource} ${effectiveRating.toFixed(1)}`;

  // 印刷评分条宽度（10 分制）
  const ratingPercent = `${Math.min(Math.max(effectiveRating, 0), 10) * 10}%`;

  const openDownloadWindow = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const closeDisclaimer = () => {
    setShowDisclaimer(false);
    setPendingDownloadUrl(null);
  };

  useEffect(() => {
    setIntroExpanded(false);
  }, [book.id]);

  const handleAcceptDisclaimer = () => {
    if (pendingDownloadUrl) openDownloadWindow(pendingDownloadUrl);
    closeDisclaimer();
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(book.password as string);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (url: string) => {
    setPendingDownloadUrl(url);
    setShowDisclaimer(true);
  };

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/media").catch(() => undefined);
  };

  return (
    <>
      <Head
        title={book.title}
        description={introPreview || `${book.title} 图书详情与下载信息`}
        ogImage={resolveCoverUrl(book.cover)}
      />
      <SkipNavigation />

      {/* ========== 杂志报头 ========== */}
      <PageHeader
        title={book.title}
        description={`${book.author}${book.translator ? ` 著 · ${book.translator} 译` : " 著"}`}
        caption="图书详情"
        brand={`书架 · ${process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog"}`}
        brandHref="/media"
        headerMeta={
          <button type="button" onClick={handleGoBack} className="kicker">
            ← 返回书架
          </button>
        }
        kickerMeta={mastheadMeta}
      />

      {/* ========== 正文区 ========== */}
      <div
        id="main-contents"
        className="content-wrapper scroll-mt-[86px] pb-12 pt-6 md:pt-8 md:pb-16"
      >
        {/* 主区：封面 + 详情 */}
        <section className="grid gap-8 md:grid-cols-[minmax(0,14rem)_1fr] lg:grid-cols-[minmax(0,16rem)_1fr] lg:gap-12">
          {/* 封面插图 */}
          <figure className="mx-auto w-full max-w-[14rem] md:mx-0">
            <div className="book-cover">
              <Image
                src={resolveCoverUrl(book.cover)}
                alt={`《${book.title}》封面`}
                width={320}
                height={480}
                priority
                className="aspect-[2/3] w-full object-cover"
              />
              {effectiveRating > 0 && (
                <div className="book-rating-stamp">
                  <span className="book-rating-stamp__value">{effectiveRating.toFixed(1)}</span>
                  <span className="book-rating-stamp__max">/10</span>
                </div>
              )}
            </div>
          </figure>

          {/* 详情栏 */}
          <div className="min-w-0">
            {/* 评分块 */}
            <div className="book-rating-block">
              <div className="book-rating-block__value">{effectiveRating > 0 ? effectiveRating.toFixed(1) : "-"}</div>
              <div>
                <div className="book-rating-bar">
                  <div className="book-rating-bar__fill" style={{ width: ratingPercent }} />
                </div>
                <span
                  className="mt-1.5 block kicker"
                  style={usesWeread ? { color: "var(--color-weread)" } : undefined}
                >
                  {ratingSource}评分 · 10 分制
                </span>
              </div>
            </div>

            {/* 内容简介 */}
            {introParagraphs.length > 0 && (
              <div className="mt-8">
                <div className="section-head mb-5">
                  <h2 className="section-head__title">内容简介</h2>
                  <span className="section-head__meta">Synopsis</span>
                </div>
                <div
                  id="book-intro"
                  className="font-serif text-[0.9375rem] leading-[1.85]"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  {!introNeedsCollapse || introExpanded ? (
                    introParagraphs.map((p, i) => (
                      <p key={p} className={i > 0 ? "mt-3" : undefined}>
                        {p}
                      </p>
                    ))
                  ) : (
                    <p className="line-clamp-4">{introPreview}</p>
                  )}
                </div>
                {introNeedsCollapse && (
                  <button
                    type="button"
                    onClick={() => setIntroExpanded((v) => !v)}
                    aria-expanded={introExpanded}
                    aria-controls="book-intro"
                    className="mt-2 text-sm font-medium hover:underline"
                    style={{ color: "var(--color-accent)" }}
                  >
                    {introExpanded ? "收起" : "展开全文"}
                  </button>
                )}
              </div>
            )}

            {/* 图书信息 */}
            {detailRows.length > 0 && (
              <div className="mt-8">
                <div className="section-head">
                  <h2 className="section-head__title">图书信息</h2>
                  <span className="section-head__meta">Bibliographic Data</span>
                </div>
                <dl className="book-detail-grid mt-5">
                  {detailRows.map((row) => (
                    <div
                      key={row.label}
                      className={clsx(
                        "book-detail-grid__cell",
                        row.label === "ISBN" && "book-detail-grid__cell--isbn",
                      )}
                    >
                      <dt>{row.label}</dt>
                      <dd
                        className={row.label === "ISBN" ? "book-detail-grid__isbn" : undefined}
                        title={row.value}
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* 操作按钮 */}
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={() => setShowDisclaimer(true)} className="btn btn--secondary btn--sm">
                <InfoIcon className="h-4 w-4" />
                下载说明
              </button>
              <button type="button" onClick={handleGoBack} className="btn btn--ghost btn--sm">
                <ChevronRightIcon className="h-3.5 w-3.5 rotate-180" />
                返回书架
              </button>
            </div>
          </div>
        </section>

        {/* ========== 资源下载 ========== */}
        <section className="mt-14 md:mt-20">
          <div className="section-head">
            <h2 className="section-head__title">资源下载</h2>
            <span className="section-head__meta">Digital Editions</span>
          </div>
          <p className="section-subtitle">点击下载按钮后需确认资源声明，同意后方可获取链接。</p>

          {hasDownloads && (
            <>
              <div className="mt-5 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr))]">
                {book.downloadUrls?.map((option) => (
                  <div key={`${option.label}-${option.url}`} className="book-download-row">
                    <button
                      type="button"
                      onClick={() => handleDownload(option.url)}
                      className="book-download-row__main"
                    >
                      <span className="book-download-btn__icon">
                        <DownloadIconComp className="h-5 w-5" />
                      </span>
                      <span className="book-download-btn__body">
                        <span className="book-download-btn__label">{option.label}</span>
                        {option.description && (
                          <span className="book-download-btn__desc">{option.description}</span>
                        )}
                      </span>
                      <ChevronRightIcon className="book-download-btn__arrow h-4 w-4" />
                    </button>

                    {/* 右侧两个小按钮：提取码 + 复制 */}
                    {book.password && (
                      <span className="book-download-row__actions">
                        <button
                          type="button"
                          onClick={handleCopyPassword}
                          className="book-download-row__code"
                          title="点击复制提取码"
                        >
                          {copied ? "已复制" : `提取码 ${book.password}`}
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyPassword}
                          className="book-download-row__copy"
                          aria-label="复制提取码"
                          title="复制提取码"
                        >
                          {copied ? (
                            <CheckCircleIcon className="h-3.5 w-3.5" />
                          ) : (
                            <ClipboardIcon className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-4 border p-4" style={{ borderColor: "var(--color-ink)", backgroundColor: "var(--color-bg-tertiary)" }}>
                <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                  <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>说明：</span>
                  文件均为收集的资源，仅供个人学习使用。
                </p>
              </div>
            </>
          )}
          {!hasDownloads && book.password && (
            <div
              className="mt-5 flex items-center justify-between gap-4 border p-5"
              style={{ borderColor: "var(--color-ink)", backgroundColor: "var(--color-bg-tertiary)" }}
            >
              <div className="flex items-center gap-3">
                <ClipboardIcon className="h-5 w-5 shrink-0" style={{ color: "var(--color-text-muted)" }} />
                <div>
                  <span className="kicker kicker--ink">提取码</span>
                  <code className="ml-2 font-mono text-lg font-bold tracking-widest" style={{ color: "var(--color-text-primary)" }}>
                    {book.password}
                  </code>
                </div>
              </div>
              <button type="button" onClick={handleCopyPassword} className="btn btn--outline btn--sm">
                {copied ? "已复制" : "复制"}
              </button>
            </div>
          )}
          {!hasDownloads && !book.password && (
            <div
              className="mt-5 flex flex-col items-center justify-center border border-dashed p-10 text-center"
              style={{ borderColor: "var(--color-ink)", backgroundColor: "var(--color-bg-tertiary)" }}
            >
              <InfoIcon className="h-7 w-7 opacity-40" style={{ color: "var(--color-text-muted)" }} />
              <p className="mt-3 text-sm" style={{ color: "var(--color-text-tertiary)" }}>暂无下载资源</p>
            </div>
          )}
        </section>

        {/* ========== 版权声明 + 支持本站 ========== */}
        <div className={process.env.NEXT_PUBLIC_ENABLE_DONATIONS === "1" ? "mt-10 grid gap-6 md:grid-cols-2" : "mt-10 grid gap-6"}>
          <section className="notice-panel">
            <div className="notice-panel__header">
              <div className="notice-panel__heading">
                <span className="notice-panel__icon">
                  <CheckCircleIcon className="h-3.5 w-3.5" />
                </span>
                <h3 className="kicker kicker--ink">版权声明</h3>
              </div>
              <span className="notice-panel__tag">Notice</span>
            </div>

            <ul className="mt-2">
              <li className="notice-item">
                <span className="notice-item__marker">
                  <CheckCircleIcon className="h-3.5 w-3.5" style={{ color: "var(--color-accent)" }} />
                </span>
                <div className="min-w-0">
                  <span className="kicker">使用范围</span>
                  <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                    仅供个人学习与研究，不用于传播或商业用途。
                  </p>
                </div>
              </li>
              <li className="notice-item">
                <span className="notice-item__marker">
                  <WarningIcon className="h-3.5 w-3.5" style={{ color: "var(--color-warning)" }} />
                </span>
                <div className="min-w-0">
                  <span className="kicker">购买建议</span>
                  <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                    如有长期需求，请优先购买正版图书。
                  </p>
                </div>
              </li>
              {process.env.NEXT_PUBLIC_CONTACT_EMAIL && (
              <li className="notice-item">
                <span className="notice-item__marker">
                  <MailIcon className="h-3.5 w-3.5" style={{ color: "var(--color-accent)" }} />
                </span>
                <div className="min-w-0">
                  <span className="kicker">侵权反馈</span>
                  <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                    <a href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL}`} className="font-medium hover:underline" style={{ color: "var(--color-accent)" }}>
                      {process.env.NEXT_PUBLIC_CONTACT_EMAIL}
                    </a>
                  </p>
                </div>
              </li>
              )}
            </ul>

            <button
              type="button"
              onClick={() => setShowDisclaimer(true)}
              className="mt-3 inline-flex items-center gap-1.5 kicker transition-colors hover:text-[var(--color-accent)]"
              style={{ color: "var(--color-text-secondary)" }}
            >
              下载前请阅读声明
              <ChevronRightIcon className="h-3 w-3" />
            </button>
          </section>

          {process.env.NEXT_PUBLIC_ENABLE_DONATIONS === "1" && (
            <section className="notice-panel">
              <div className="notice-panel__header">
                <div className="notice-panel__heading">
                  <span className="notice-panel__icon">
                    <HeartIcon className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="kicker kicker--ink">支持本站</h3>
                </div>
                <span className="notice-panel__tag">Donate</span>
              </div>

              <p className="mt-3 font-serif text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                如果这些资源与文章帮到了你，欢迎赞赏一杯咖啡，维持服务器与带宽开销。
              </p>

              <button
                type="button"
                onClick={() => setShowQRCode((v) => !v)}
                className={clsx("btn btn--sm", showQRCode ? "btn--outline" : "btn--primary")}
                style={{ marginTop: "0.875rem" }}
              >
                <HeartIcon className="h-4 w-4" />
                {showQRCode ? "收起二维码" : "扫码赞赏"}
              </button>

              {showQRCode && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="qr-coupon">
                    <Image src="/assets/images/qrcode/wechat.jpg" alt="微信赞赏" width={160} height={160} className="mx-auto h-auto w-full max-w-[10rem]" />
                    <p className="qr-coupon__label">微信 · WeChat</p>
                  </div>
                  <div className="qr-coupon">
                    <Image src="/assets/images/qrcode/alipay.jpg" alt="支付宝赞赏" width={160} height={160} className="mx-auto h-auto w-full max-w-[10rem]" />
                    <p className="qr-coupon__label">支付宝 · Alipay</p>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* ========== 下载免责声明弹窗 ========== */}
      {showDisclaimer && (
        <Dialog
          open
          onClose={closeDisclaimer}
          initialFocus={closeButton}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          style={{ backgroundColor: "color-mix(in srgb, var(--color-ink) 40%, transparent)" }}
        >
          <DialogPanel
            className="relative z-10 flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden border"
            style={{ borderColor: "var(--color-ink)", backgroundColor: "var(--color-bg-primary)" }}
          >
            <div className="flex items-start justify-between gap-4 border-b px-6 py-5" style={{ borderColor: "var(--color-ink)" }}>
              <div>
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold"
                  style={{ backgroundColor: "var(--color-ink)", color: "var(--color-paper)", fontFamily: "var(--font-label)", letterSpacing: "0.04em" }}
                >
                  <WarningIcon className="h-3.5 w-3.5" />
                  下载须知
                </div>
                <DialogTitle className="mt-3 font-display text-lg font-bold" style={{ color: "var(--color-text-primary)" }}>
                  电子资源下载声明
                </DialogTitle>
                <p className="mt-1.5 text-sm" style={{ color: "var(--color-text-tertiary)" }}>
                  请在下载前确认声明内容，同意后方可获取资源链接。
                </p>
              </div>
              <button
                ref={closeButton}
                type="button"
                onClick={closeDisclaimer}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center border hover:bg-[var(--color-bg-tertiary)]"
                style={{ borderColor: "var(--color-ink)", color: "var(--color-text-muted)" }}
                aria-label="关闭"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="space-y-3">
                {DISCLAIMER_RULES.map((rule) => {
                  const Icon = rule.icon;
                  return (
                    <div key={rule.title} className="border p-4" style={{ borderColor: "var(--color-ink)", backgroundColor: "var(--color-bg-tertiary)" }}>
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 border p-2" style={{ borderColor: "var(--color-ink)", backgroundColor: "var(--color-bg-primary)" }}>
                          <Icon className="h-4 w-4" style={{ color: "var(--color-ink)" }} />
                        </div>
                        <div>
                          <h3 className="font-display text-sm font-bold" style={{ color: "var(--color-text-primary)" }}>
                            {rule.title}
                          </h3>
                          <ul className="mt-2 space-y-1.5">
                            {rule.items.map((item) => (
                              <li key={item} className="flex gap-2 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                                <span className="mt-[0.55rem] h-1 w-1 shrink-0" style={{ backgroundColor: "var(--color-ink)" }} />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t px-6 py-4" style={{ borderColor: "var(--color-ink)" }}>
              <button type="button" onClick={closeDisclaimer} className="btn btn--ghost btn--sm">
                取消
              </button>
              <button type="button" onClick={handleAcceptDisclaimer} className="btn btn--primary btn--sm">
                已阅读，继续下载
              </button>
            </div>
          </DialogPanel>
        </Dialog>
      )}
    </>
  );
}

export default MediaDetail;
