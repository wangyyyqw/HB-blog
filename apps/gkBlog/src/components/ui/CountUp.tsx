import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * 数字递增动画
 *
 * 元素滚入视口时，数字从 0 递增到目标值，配合 easeOutCubic 呈现
 * "印刷机逐位压出" 的节奏感。配合 prefers-reduced-motion 时直接落到终值。
 *
 * @param value     目标数字
 * @param duration  动画时长（秒）
 * @param delay     进入视口后的额外延迟（秒）
 * @param decimals  小数位数（0 为整数递增）
 * @param format    数字格式化函数（如千分位、简写）
 * @param label     aria-label，默认取格式化后的终值
 */
interface CountUpProps {
  value: number;
  duration?: number;
  delay?: number;
  decimals?: number;
  className?: string;
  format?: (value: number) => string;
  label?: string;
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

function CountUp({
  value,
  duration = 1.1,
  delay = 0,
  decimals = 0,
  className = undefined,
  format = undefined,
  label = undefined,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView) return undefined;

    if (prefersReducedMotion) {
      setDisplay(value);
      return undefined;
    }

    let rafId = 0;
    const startedAt = performance.now() + delay * 1000;

    const tick = (now: number) => {
      const progress = Math.min(
        Math.max((now - startedAt) / (duration * 1000), 0),
        1,
      );
      const eased = easeOutCubic(progress) * value;
      setDisplay(decimals > 0 ? Number(eased.toFixed(decimals)) : Math.round(eased));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, duration, delay, decimals, prefersReducedMotion]);

  const displayValue = decimals > 0 ? display.toFixed(decimals) : display;
  const finalLabel = label ?? format?.(value) ?? String(value);

  return (
    <span ref={ref} className={className} aria-label={finalLabel}>
      {format ? format(display) : displayValue}
    </span>
  );
}

export default CountUp;
