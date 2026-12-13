import { m } from "framer-motion";
import { memo } from "react";

interface BlurFadeProps {
  children: React.ReactNode;
  delay?: number;
  yOffset?: number;
  inView?: boolean;
}

function BlurFade({
  children,
  delay = 0,
  yOffset = 6,
  inView = false,
}: BlurFadeProps) {
  // 静态 HTML 始终清晰可读，进入视口时只做轻微位移。
  return (
    <m.div
      data-reveal
      initial={{ y: yOffset }}
      animate={inView ? undefined : { y: 0 }}
      whileInView={inView ? { y: 0 } : undefined}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ delay: 0.04 + delay, duration: 0.3, ease: "easeOut" }}
    >
      {children}
    </m.div>
  );
}

export default memo(BlurFade);
