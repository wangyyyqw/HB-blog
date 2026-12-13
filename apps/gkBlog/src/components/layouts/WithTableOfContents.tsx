import clsx from "clsx";
import dynamic from "next/dynamic";

import ReadingProgress from "@/components/ReadingProgress";

import type { PropsWithChildren } from "react";

const WalineComments = dynamic(
  () => import("@/components/WalineComments"),
  { ssr: false, loading: () => <div className="py-8 text-center text-slate-500">加载评论中...</div> }
);

interface PageWithMDXProps {
  deferComments?: boolean;
  showReadingProgress?: boolean;
  commentsEyebrow?: string;
  commentsTitle?: string;
  commentsDescription?: string;
}

function PageWithMDX({
  children = null,
  deferComments = true,
  showReadingProgress = false,
  commentsEyebrow = "Comments",
  commentsTitle = "评论区",
  commentsDescription = "欢迎留下你的补充、问题或不同看法。",
}: PropsWithChildren<PageWithMDXProps>) {
  return (
    <div>
      <ReadingProgress enabled={showReadingProgress} />
      <div
        className={clsx(
          "content-wrapper mx-auto w-full min-w-0 flex-shrink-0 overflow-x-clip overflow-y-visible",
          "lg:overflow-x-visible",
        )}
      >
      <div
        className={clsx(
          "flex flex-col gap-6 pt-6 md:pt-8 lg:flex-row lg:items-start lg:gap-6 xl:gap-8",
        )}
      >
        <div className={clsx("flex min-w-0 flex-col flex-1")}>
          <div className={clsx("flex flex-row")}>
            <div className="article-glass-shell min-w-0 flex-1">
              <div
                className={clsx("mdx-contents min-w-0 flex-1 scroll-mt-[86px]")}
                id="main-contents"
                data-ss-wrapper
              >
                {children}
              </div>
            </div>
          </div>
          <div className={clsx("comment-glass-shell mt-8 md:mt-10")}>
            <div className="comment-glass-shell__intro">
              <div className="comment-glass-shell__eyebrow">{commentsEyebrow}</div>
              <h2 className="comment-glass-shell__title">{commentsTitle}</h2>
              <p className="comment-glass-shell__desc">{commentsDescription}</p>
            </div>
            <WalineComments defer={deferComments} />
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export default PageWithMDX;
