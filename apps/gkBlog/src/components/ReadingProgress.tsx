import clsx from "clsx";

import useReadingProgress from "@/hooks/useReadingProgress";

interface ReadingProgressProps {
  targetId?: string;
  enabled?: boolean;
}

function ReadingProgress({
  targetId = "main-contents",
  enabled = true,
}: ReadingProgressProps) {
  const progress = useReadingProgress(targetId, enabled);

  if (!enabled) {
    return null;
  }

  return (
    <div
      aria-label="阅读进度"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(progress * 100)}
      className={clsx("reading-progress-shell")}
      role="progressbar"
    >
      <div className={clsx("reading-progress-track")}>
        <div
          className={clsx("reading-progress-bar")}
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </div>
  );
}

export default ReadingProgress;
