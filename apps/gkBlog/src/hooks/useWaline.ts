import { useCallback, useEffect, useRef, useState } from "react";

const WALINE_SERVER_URL = process.env.NEXT_PUBLIC_WALINE_SERVER_URL || "";

function useWaline(enabled = true) {
  const [walineLoaded, setWalineLoaded] = useState(false);
  const initRef = useRef<typeof import("@waline/client").init | null>(null);

  useEffect(() => {
    if (!enabled || !WALINE_SERVER_URL || initRef.current) return undefined;

    let cancelled = false;

    import(/* webpackExports: ["init"] */ "@waline/client").then(({ init }) => {
      if (cancelled) return;
      initRef.current = init;
      setWalineLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const initWaline = useCallback((el: string, path?: string) => {
    if (!WALINE_SERVER_URL || !initRef.current) return undefined;

    return initRef.current({
      el,
      serverURL: WALINE_SERVER_URL,
      path,
      dark: "html.dark",
      lang: "zh-CN",
      emoji: false,
      search: false,
      pageSize: 10,
      locale: {
        placeholder: "说点什么吧～ 支持匿名评论，无需登录 ✨",
        sofa: "快来发表第一条评论吧～",
        nick: "昵称（选填）",
        mail: "邮箱（选填）",
        link: "网址（选填）",
      },
      requiredMeta: [],
      login: "enable",
      reaction: false,
    });
  }, []);

  const fetchCommentCounts = useCallback(
    async (paths: string[]): Promise<Record<string, number>> => {
      if (!WALINE_SERVER_URL || paths.length === 0) return {};

      try {
        const params = new URLSearchParams({ type: "count" });
        paths.forEach((p) => params.append("url", p));

        const response = await fetch(
          `${WALINE_SERVER_URL}/comment?${params.toString()}`,
        );

        if (!response.ok) return {};

        const json = await response.json();
        const counts: Record<string, number> = {};
        const dataList = Array.isArray(json.data) ? json.data : [];
        dataList.forEach((item: { url: string; count?: number }) => {
          counts[item.url] = item.count ?? 0;
        });
        return counts;
      } catch {
        return {};
      }
    },
    [],
  );

  return {
    walineLoaded,
    fetchCommentCounts,
    initWaline,
    serverURL: WALINE_SERVER_URL,
  };
}

export default useWaline;
