import clsx from "clsx";
import localFont from "next/font/local";
import { useEffect } from "react";

import type { PropsWithChildren } from "react";

const plusJakartaSans = localFont({
  src: [
    {
      path: "../../assets/fonts/PlusJakartaSans-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../assets/fonts/PlusJakartaSans-ExtraBold.ttf",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
});

function Root({ children }: PropsWithChildren) {
  // 西文字体只增强排版，避免外部样式表阻塞首屏。
  useEffect(() => {
    const fonts = document.createElement("link");
    fonts.rel = "stylesheet";
    fonts.href =
      "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700;9..144,900&family=IBM+Plex+Mono:wght@400;500;600&display=swap";
    document.head.appendChild(fonts);
    return () => fonts.remove();
  }, []);

  return (
    <div id="__root" className={clsx("site-shell", plusJakartaSans.variable)}>
      {children}
    </div>
  );
}

export default Root;
