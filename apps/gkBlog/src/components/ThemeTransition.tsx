import { AnimatePresence, m } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";

import useTheme from "@/hooks/useTheme";

const TOTAL_DURATION = 1.4;

function ThemeTransition() {
  const { theme } = useTheme();
  const [prevTheme, setPrevTheme] = useState<string | undefined>(theme);
  const [phase, setPhase] = useState<
    "idle" | "entering" | "transitioning" | "exiting"
  >("idle");
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const cleanup = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current.clear();
  }, []);

  useEffect(() => cleanup, [cleanup]);

  useEffect(() => {
    if (!theme || !prevTheme || theme === prevTheme || phase !== "idle") return;

    setPhase("entering");
    const t1 = setTimeout(() => setPhase("transitioning"), 150);
    const t2 = setTimeout(
      () => setPhase("exiting"),
      150 + TOTAL_DURATION * 1000,
    );
    const t3 = setTimeout(
      () => {
        setPhase("idle");
        setPrevTheme(theme);
      },
      150 + TOTAL_DURATION * 1000 + 250,
    );

    timersRef.current.add(t1);
    timersRef.current.add(t2);
    timersRef.current.add(t3);
  }, [theme, prevTheme, phase]);

  useEffect(() => {
    if (!prevTheme && theme) {
      setPrevTheme(theme);
    }
  }, [theme, prevTheme]);

  const goingDark = prevTheme === "light" && theme === "dark";

  const overlayVariants = {
    entering: { opacity: 1 },
    idle: { opacity: 0 },
    exiting: { opacity: 0 },
    transitioning: { opacity: 1 },
  };

  const skyDayGradient =
    "linear-gradient(180deg, #87CEEB 0%, #B0D4F1 30%, #FFECD2 70%, #FFD8A8 100%)";
  const skyNightGradient =
    "linear-gradient(180deg, #0D1117 0%, #16213E 40%, #1A1A2E 70%, #0F3460 100%)";

  const sunStart = { x: "10vw", y: "75vh" };
  const sunEnd = { x: "80vw", y: "10vh" };

  return (
    <AnimatePresence>
      {phase !== "idle" && (
        <m.div
          className="fixed inset-0 z-[9998] select-none"
          style={{ pointerEvents: "none" }}
          variants={overlayVariants}
          initial="entering"
          animate={phase}
          transition={{ duration: 0.25 }}
        >
          {/* 天空背景渐变 */}
          <m.div
            className="absolute inset-0"
            style={{
              background: goingDark ? skyDayGradient : skyNightGradient,
            }}
            animate={{
              background: goingDark ? skyNightGradient : skyDayGradient,
            }}
            transition={{
              duration: TOTAL_DURATION,
              ease: "easeInOut",
              delay: 0.1,
            }}
          />

          {/* 地平线光晕 */}
          <m.div
            className="absolute inset-0"
            style={{
              background: goingDark
                ? "radial-gradient(ellipse 120% 40% at 50% 100%, rgba(255,180,80,0.25) 0%, transparent 70%)"
                : "radial-gradient(ellipse 120% 40% at 50% 100%, rgba(255,180,80,0.08) 0%, transparent 70%)",
            }}
            animate={{
              background: goingDark
                ? "radial-gradient(ellipse 120% 40% at 50% 100%, rgba(255,180,80,0.08) 0%, transparent 70%)"
                : "radial-gradient(ellipse 120% 40% at 50% 100%, rgba(255,180,80,0.25) 0%, transparent 70%)",
            }}
            transition={{
              duration: TOTAL_DURATION,
              ease: "easeInOut",
              delay: 0.1,
            }}
          />

          {/* 太阳主体 */}
          <m.div
            className="absolute"
            style={{
              width: 120,
              height: 120,
              background:
                "radial-gradient(circle at 45% 40%, #FFF8DC 0%, #FFD700 30%, #FFA500 70%, rgba(255,140,0,0) 100%)",
              borderRadius: "50%",
              boxShadow:
                "0 0 80px 30px rgba(255,180,50,0.35), 0 0 160px 60px rgba(255,150,20,0.15)",
              marginLeft: -60,
              marginTop: -60,
            }}
            initial={goingDark ? sunEnd : sunStart}
            animate={goingDark ? sunStart : sunEnd}
            transition={{
              duration: TOTAL_DURATION,
              ease: "easeInOut",
              delay: 0.1,
            }}
          />

          {/* 外发光层 */}
          <m.div
            className="absolute rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,200,80,0.5) 0%, transparent 70%)",
              width: 200,
              height: 200,
              marginLeft: -100,
              marginTop: -100,
            }}
            initial={{
              ...(goingDark ? sunEnd : sunStart),
              opacity: goingDark ? 1 : 0.3,
              scale: goingDark ? 1.15 : 0.6,
            }}
            animate={{
              ...(goingDark ? sunStart : sunEnd),
              opacity: goingDark ? 0.25 : 1,
              scale: goingDark ? 0.5 : 1.15,
            }}
            transition={{
              duration: TOTAL_DURATION,
              ease: "easeInOut",
              delay: 0.1,
            }}
          />
        </m.div>
      )}
    </AnimatePresence>
  );
}

export default ThemeTransition;
