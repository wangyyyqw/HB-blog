import { useEffect, useState } from "react";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

function useReadingProgress(targetId = "main-contents", enabled = true) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return undefined;
    }

    let animationFrame = 0;
    const element = document.getElementById(targetId);

    if (!element) {
      setProgress(0);
      return undefined;
    }

    const update = () => {
      animationFrame = 0;

      const headerOffset = window.innerWidth >= 1024 ? 104 : 92;
      const rect = element.getBoundingClientRect();
      const elementTop = window.scrollY + rect.top;
      const viewportHeight = window.innerHeight;
      const start = elementTop - headerOffset;
      const end =
        start +
        element.offsetHeight -
        Math.max(viewportHeight - headerOffset - 56, 260);

      if (end <= start) {
        const next = rect.top <= headerOffset ? 1 : 0;
        setProgress((prev) => (Math.abs(prev - next) > 0.002 ? next : prev));
        return;
      }

      const next = clamp((window.scrollY - start) / (end - start), 0, 1);
      setProgress((prev) => (Math.abs(prev - next) > 0.002 ? next : prev));
    };

    const scheduleUpdate = () => {
      if (animationFrame) {
        return;
      }

      animationFrame = window.requestAnimationFrame(update);
    };

    scheduleUpdate();

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => scheduleUpdate());

    resizeObserver?.observe(element);

    return () => {
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
      }

      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, [enabled, targetId]);

  return progress;
}

export default useReadingProgress;
