import clsx from "clsx";
import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { toast } from "react-hot-toast";

import {
  CheckCircleIcon,
  ChevronRightIcon,
  ClipboardIcon,
  ExternalLink,
  HeartIcon,
  ShareIcon,
} from "@/components/Icons";

import { getBaseUrl, normalizeRouteHref } from "@/helpers/url";

import { WALINE_ROOT_ELEMENT_ID } from "@/constants/comments";

interface PostFooterProps {
  category: string;
  title: string;
  description: string;
}

function PostFooter({ category, title, description }: PostFooterProps) {
  const [showQRCode, setShowQRCode] = useState(false);
  const router = useRouter();

  const currentUrl = `${getBaseUrl()}${normalizeRouteHref(router.asPath || router.pathname)}`;

  const copyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = currentUrl;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }

      toast.success("文章链接已复制");
    } catch {
      toast.error("复制失败，请手动复制地址栏链接");
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title,
          text: description,
          url: currentUrl,
        });
        return;
      }

      await copyLink();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      toast.error("分享失败，请稍后再试");
    }
  };

  return (
    <section className="post-footer-section mt-10 border-t border-[var(--color-border)] pt-8 md:mt-12 md:pt-10">
      <Link className="tag" href={`/blog/category/${category}`}>{category}</Link>
      <div className="post-footer-block">
        <div className="post-footer-block__eyebrow">分享与反馈</div>
        <h2 className="post-footer-block__title">把文章带走，或者接着留言</h2>
        <p className="post-footer-block__desc">
          如果这篇文章帮你省下了时间，可以转给朋友，也可以直接滑到评论区继续补全讨论。
        </p>

        <div className="post-footer-toolbar" role="group" aria-label="分享与跳转">
          <button
            type="button"
            className="post-footer-toolbar__cell"
            onClick={handleShare}
          >
            <ShareIcon className="post-footer-toolbar__icon" aria-hidden />
            <span className="post-footer-toolbar__label">系统分享</span>
          </button>
          <button
            type="button"
            className="post-footer-toolbar__cell"
            onClick={copyLink}
          >
            <ClipboardIcon className="post-footer-toolbar__icon" aria-hidden />
            <span className="post-footer-toolbar__label">复制链接</span>
          </button>
          <a
            href={`#${WALINE_ROOT_ELEMENT_ID}`}
            className="post-footer-toolbar__cell"
          >
            <ChevronRightIcon className="post-footer-toolbar__icon" aria-hidden />
            <span className="post-footer-toolbar__label">去评论区</span>
          </a>
        </div>
      </div>

      {process.env.NEXT_PUBLIC_ENABLE_DONATIONS === "1" && (
        <div className="post-footer-block post-footer-block--support">
          <div className="post-footer-block__eyebrow">支持站点</div>
          <h2 className="post-footer-block__title">
            这篇文章对你有帮助的话，可以赞助一下
          </h2>
          <p className="post-footer-block__desc">
            赞助会直接用于内容整理、站点维护、图片与服务开销。金额随意，心意最重要。
          </p>

          <div className="post-footer-toolbar post-footer-toolbar--pair">
            <button
              type="button"
              aria-expanded={showQRCode}
              aria-controls="post-sponsor-qrcode"
              onClick={() => setShowQRCode((prev) => !prev)}
              className={clsx(
                "post-footer-toolbar__cell",
                "post-footer-toolbar__cell--solid",
                showQRCode && "post-footer-toolbar__cell--muted",
              )}
            >
              {showQRCode ? (
                <CheckCircleIcon className="post-footer-toolbar__icon" aria-hidden />
              ) : (
                <HeartIcon className="post-footer-toolbar__icon" aria-hidden />
              )}
              <span className="post-footer-toolbar__label">
                {showQRCode ? "收起二维码" : "赞助一下"}
              </span>
            </button>

            <Link href="/credits" className="post-footer-toolbar__cell">
              <ExternalLink className="post-footer-toolbar__icon" aria-hidden />
              <span className="post-footer-toolbar__label">查看赞助墙</span>
            </Link>
          </div>

          <AnimatePresence initial={false}>
            {showQRCode && (
              <m.div
                id="post-sponsor-qrcode"
                className="overflow-hidden"
                initial={{ height: 0, opacity: 0, y: -6 }}
                animate={{ height: "auto", opacity: 1, y: 0 }}
                exit={{ height: 0, opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="post-footer-qrcode">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                    <div className="text-sm font-semibold text-[var(--color-text-primary)]">
                      支持二维码
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      微信 / 支付宝
                    </div>
                  </div>

                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-[var(--color-text-tertiary)]">
                    扫码即可，按自己的节奏支持就好。
                  </p>

                  <div className="post-footer-qrcode__grid">
                    <div className="post-footer-qrcode__cell">
                      <Image
                        src="/assets/images/qrcode/wechat.jpg"
                        alt="微信收款码"
                        width={180}
                        height={180}
                        className="mx-auto h-auto w-full max-w-[10rem] rounded-[var(--radius-md)]"
                      />
                      <span className="post-footer-qrcode__label">微信</span>
                    </div>

                    <div className="post-footer-qrcode__cell">
                      <Image
                        src="/assets/images/qrcode/alipay.jpg"
                        alt="支付宝收款码"
                        width={180}
                        height={180}
                        className="mx-auto h-auto w-full max-w-[10rem] rounded-[var(--radius-md)]"
                      />
                      <span className="post-footer-qrcode__label">支付宝</span>
                    </div>
                  </div>
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}

export default PostFooter;
