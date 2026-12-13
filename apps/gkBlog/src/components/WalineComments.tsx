import { useEffect, useRef, useState } from "react";

import useWaline from "@/hooks/useWaline";

import { WALINE_ROOT_ELEMENT_ID } from "@/constants/comments";

interface WalineCommentsProps {
  defer?: boolean;
}

function WalineComments({ defer = false }: WalineCommentsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(!defer);
  const { walineLoaded, initWaline, serverURL } = useWaline(enabled);
  const instanceRef = useRef<ReturnType<typeof initWaline>>(undefined);

  useEffect(() => {
    if (!defer || enabled) return undefined;

    const rootElement = rootRef.current;

    if (!rootElement || typeof IntersectionObserver === "undefined") {
      setEnabled(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setEnabled(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );

    observer.observe(rootElement);

    return () => {
      observer.disconnect();
    };
  }, [defer, enabled]);

  useEffect(() => {
    if (!enabled || !walineLoaded) return undefined;

    instanceRef.current = initWaline(`#${WALINE_ROOT_ELEMENT_ID}`);

    return () => {
      if (instanceRef.current && "destroy" in instanceRef.current) {
        (instanceRef.current as { destroy: () => void }).destroy();
      }
    };
  }, [enabled, walineLoaded, initWaline]);

  if (!serverURL) {
    return (
      <div
        className="border p-6 text-center text-sm"
        style={{
          borderColor: "var(--color-border)",
          borderStyle: "dashed",
          color: "var(--color-text-muted)",
          backgroundColor: "var(--color-bg-secondary)",
        }}
      >
        评论功能暂未开启。
      </div>
    );
  }

  let content: React.ReactNode = (
    <div
      className="border p-6 text-center text-sm"
      style={{
        borderColor: "var(--color-border)",
        color: "var(--color-text-muted)",
        backgroundColor: "var(--color-bg-secondary)",
      }}
    >
      正在加载评论区...
    </div>
  );

  if (!enabled) {
    content = (
      <div
        className="border p-5"
        style={{
          borderColor: "var(--color-border)",
          backgroundColor: "var(--color-bg-secondary)",
        }}
      >
        <div className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
          评论区将在滚动到这里时自动加载
        </div>
        <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--color-text-tertiary)" }}>
          这样可以减少首屏脚本体积，让文章切换更轻一点。
        </p>
        <button
          type="button"
          className="mt-3 inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors"
          style={{
            borderColor: "var(--color-border)",
            borderWidth: "1px",
            backgroundColor: "transparent",
            color: "var(--color-text-primary)",
          }}
          onClick={() => setEnabled(true)}
        >
          立即加载评论
        </button>
      </div>
    );
  } else if (walineLoaded) {
    content = <div id={WALINE_ROOT_ELEMENT_ID} />;
  }

  return (
    <div ref={rootRef} className="mt-8">
      {content}
    </div>
  );
}

export default WalineComments;
