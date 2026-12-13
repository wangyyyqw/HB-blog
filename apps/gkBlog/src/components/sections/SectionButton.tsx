import clsx from "clsx";

import type { ReactNode } from "react";

interface SectionButtonProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export function SectionButton({
  title,
  description = "",
  icon = null,
  active = false,
  onClick = () => {},
}: SectionButtonProps) {
  return (
    <button
      type="button"
      data-ripple
      className={clsx(
        "glass-action-card flex flex-1 items-center gap-4 border p-2 text-left lg:p-4",
      )}
      style={{
        borderColor: active ? "var(--color-accent)" : "var(--color-border)",
      }}
      onClick={onClick}
    >
      {icon && (
        <span
          className={clsx(
            "hidden w-24 shrink-0 justify-center text-center text-7xl font-black",
            "xl:flex",
          )}
          style={{
            color: active ? "var(--color-accent)" : "var(--color-text-muted)",
          }}
        >
          {icon}
        </span>
      )}

      <span className={clsx("flex-1")}>
        <span
          className={clsx(
            "block text-center font-bold lg:text-start",
          )}
          style={{
            color: active ? "var(--color-accent)" : "var(--color-text-primary)",
          }}
        >
          {title}
        </span>

        {description && (
          <span
            className={clsx(
            "mt-1 hidden text-sm lg:block",
          )}
          style={{ color: "var(--color-text-secondary)" }}
          >
            {description}
          </span>
        )}
      </span>
    </button>
  );
}

export function SectionButtonSmall({
  title,
  icon = null,
  active = false,
  onClick = () => {},
}: Omit<SectionButtonProps, "description">) {
  return (
    <button
      type="button"
      data-ripple
      className={clsx("flex flex-col items-center p-2 text-sm")}
      style={{
        color: active ? "var(--color-accent)" : "var(--color-text-muted)",
      }}
      onClick={onClick}
    >
      <span className={clsx("text-4xl font-black")}>{icon}</span>
      <span
        className={clsx(
          "font-medium",
        )}
        style={{
          color: active ? "var(--color-accent)" : "var(--color-text-muted)",
        }}
      >
        {title}
      </span>
    </button>
  );
}
