import clsx from "clsx";
import { PropsWithChildren, useEffect, useRef, useState } from "react";

import { ClipboardIcon } from "@/components/Icons";

interface CodeFooterProps {
  lines?: number;
  language?: string;
  selected?: string;
}

function CodeFooter({
  lines = 0,
  language = "",
  selected = "",
}: CodeFooterProps) {
  return (
    <div className={clsx("mdx-code__footer")}>
      {selected && (
        <div className={clsx("mdx-code__footer-item")}>
          选区 {selected}
        </div>
      )}
      {language && (
        <div className={clsx("mdx-code__footer-item")}>{language}</div>
      )}
      {lines && (
        <div className={clsx("mdx-code__footer-item hidden", "sm:flex")}>
          行数 {lines}
        </div>
      )}
      <div className={clsx("mdx-code__footer-item")}>UTF-8</div>
    </div>
  );
}

export type CodeProps = CodeFooterProps & {
  title?: string;
  withCopyButton?: boolean;
  withFooter?: boolean;
};

function Code({
  lines = 0,
  language = "",
  selected = "",
  title = "",
  withCopyButton = true,
  withFooter = true,
  children = null,
}: PropsWithChildren<CodeProps>) {
  const codeRef = useRef<HTMLPreElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isCopied, setCopied] = useState<boolean>(false);
  const [scrollState, setScrollState] = useState({
    overflow: false,
    left: false,
    right: false,
  });
  const toolbarLabel = title || language || "Code";

  useEffect(() => {
    const container = scrollContainerRef.current;

    if (!container || typeof window === "undefined") {
      return undefined;
    }

    let animationFrame = 0;

    const updateScrollState = () => {
      animationFrame = 0;

      const overflow = container.scrollWidth - container.clientWidth > 6;
      const left = overflow && container.scrollLeft > 4;
      const right =
        overflow &&
        container.scrollLeft + container.clientWidth < container.scrollWidth - 4;

      setScrollState((prev) =>
        prev.overflow === overflow && prev.left === left && prev.right === right
          ? prev
          : {
              overflow,
              left,
              right,
            },
      );
    };

    const scheduleUpdate = () => {
      if (animationFrame) {
        return;
      }

      animationFrame = window.requestAnimationFrame(updateScrollState);
    };

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => scheduleUpdate());

    scheduleUpdate();
    container.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    resizeObserver?.observe(container);

    if (codeRef.current) {
      resizeObserver?.observe(codeRef.current);
    }

    return () => {
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
      }

      container.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, [children]);

  const copyToClipboard = async () => {
    try {
      const content = codeRef.current?.textContent || "";
      await navigator.clipboard.writeText(content);

      if (!isCopied) {
        setCopied(true);
        setTimeout(() => setCopied(false), 1000);
      }
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={clsx("mdx-code")}>
      <div className={clsx("mdx-code__toolbar")}>
        <div className={clsx("mdx-code__toolbar-meta")}>
          <div className={clsx("mdx-code__toolbar-dots")}>
            <span />
            <span />
            <span />
          </div>
          <div className={clsx("mdx-code__toolbar-label")}>{toolbarLabel}</div>
        </div>
        {withCopyButton && (
          <button
            type="button"
            className={clsx("mdx-code__copy-button")}
            onClick={copyToClipboard}
            title="复制"
            aria-label="复制"
          >
            <div
              aria-live="polite"
              className={clsx("mdx-code__copy-button-message", [
                isCopied ? "mdx-code__copy-button-message-copied" : "",
              ])}
            >
              已复制
            </div>
            <ClipboardIcon />
          </button>
        )}
      </div>
      <div
        className={clsx("mdx-code__content-shell")}
        data-scroll-left={scrollState.left}
        data-scroll-right={scrollState.right}
        data-scrollable={scrollState.overflow}
      >
        <div className={clsx("mdx-code__content")} ref={scrollContainerRef}>
          <pre ref={codeRef}>{children}</pre>
        </div>
      </div>
      {withFooter && (
        <CodeFooter lines={lines} selected={selected} language={language} />
      )}
    </div>
  );
}

export default Code;
