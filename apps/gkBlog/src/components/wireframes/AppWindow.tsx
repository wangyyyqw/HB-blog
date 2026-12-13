import clsx from "clsx";

import { SkeletonMd } from "@/components/wireframes/Skeletons";

import type { PropsWithChildren, ReactNode } from "react";

interface BrowserTabProps {
  icon: ReactNode;
  title: string;
  isActive: boolean;
  onClick?: () => void; // 添加 onClick 属性
}

function BrowserTab({
  icon,
  title,
  isActive,
  onClick = () => {},
}: BrowserTabProps) {
  return (
    <div
      data-ripple
      className={clsx("flex h-6 items-center truncate border", [
        isActive
          ? ["border-[var(--color-ink)] bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)]"]
          : ["border-[var(--color-border)] text-[var(--color-text-muted)]"],
      ])}
      style={{ width: 200 }}
      role="button" // 设置角色为按钮
      tabIndex={0} // 使其可聚焦
      onClick={onClick} // 将 onClick 绑定到 div
      onKeyPress={(e) => {
        if (e.key === "Enter") onClick();
      }} // 处理键盘事件
    >
      <div className={clsx("flex w-full gap-2 px-2 text-xs")}>
        {icon}
        <div className={clsx("flex-1 truncate")}>{title}</div>
      </div>
    </div>
  );
}

interface AppWindowProps {
  type?: "browser" | "app";
  browserTabs?: Array<BrowserTabProps>;
}

function AppWindow({
  children = null,
  type = "app",
  browserTabs = [],
}: PropsWithChildren<AppWindowProps>) {
  const isWithBrowserTabs = type === "browser" && browserTabs.length > 0;

  return (
    <div
      role="presentation"
      className={clsx(
        "flex h-full w-full select-none flex-col overflow-hidden border border-[var(--color-ink)] bg-[var(--color-bg-elevated)]",
      )}
    >
      <div
        className={clsx(
          "relative box-border border-b border-[var(--color-border)]",
          [isWithBrowserTabs ? "h-20" : "h-10"],
        )}
      >
        <div
          className={clsx(
            "absolute left-4 top-0 flex h-10 items-center gap-1.5",
          )}
        >
          <div
            className={clsx(
              "h-3 w-3 rounded-full border border-[var(--color-ink)] bg-[var(--color-accent)]",
            )}
          />
          <div
            className={clsx(
              "h-3 w-3 rounded-full border border-[var(--color-ink)] bg-[var(--color-accent-muted)]",
            )}
          />
          <div
            className={clsx(
              "h-3 w-3 rounded-full border border-[var(--color-ink)] bg-[var(--color-bg-tertiary)]",
            )}
          />
        </div>
        {type === "browser" && (
          <>
            <div className={clsx("flex h-10 items-center justify-center")}>
              <SkeletonMd w={160} />
            </div>
            {isWithBrowserTabs && (
              <div className={clsx("mt-2 flex gap-2 px-3")}>
                {browserTabs.map(({ icon, title, isActive, onClick }) => (
                  <BrowserTab
                    key={title}
                    icon={icon}
                    title={title}
                    isActive={isActive}
                    onClick={onClick} // 传递 onClick
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <div className={clsx("flex-1 overflow-hidden")}>{children}</div>
    </div>
  );
}

export default AppWindow;
