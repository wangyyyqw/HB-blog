import clsx from "clsx";

import type { PropsWithChildren } from "react";

interface SkeletonProps {
  /**
   * Skeleton width in pixels.
   */
  w?: number;
}

export function SkeletonSm({
  w = 16,
  children = null,
}: PropsWithChildren<SkeletonProps>) {
  return (
    <div
      className={clsx(
        "flex h-4 items-center bg-[var(--color-bg-tertiary)]",
      )}
      style={{ width: w }}
    >
      {children}
    </div>
  );
}

export function SkeletonMd({
  w = 24,
  children = null,
}: PropsWithChildren<SkeletonProps>) {
  return (
    <div
      className={clsx(
        "flex h-6 items-center bg-[var(--color-bg-tertiary)]",
      )}
      style={{ width: w }}
    >
      {children}
    </div>
  );
}
