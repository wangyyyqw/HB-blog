import { m, useReducedMotion } from "framer-motion";
import Link from "next/link";

import { ChevronRightIcon } from "@/components/Icons";

/**
 * 报头下方的行动按钮行
 *
 * 两个活字印刷风格按钮，硬边硬投影。
 * CTA 区段上方以规则线与报头内容分隔。
 */
function HeaderCta() {
  const prefersReducedMotion = useReducedMotion();

  const motionProps = prefersReducedMotion
    ? { initial: {}, animate: {} }
    : {
        initial: { y: 12 },
        animate: { y: 0 },
        transition: { duration: 0.45, delay: 0.32, ease: [0.22, 1, 0.36, 1] },
      };

  return (
    <m.div {...motionProps} data-reveal className="pt-6">
      <div className="rule-hairline mb-6" />
      <div className="flex flex-wrap gap-3">
        <Link href="/blog" className="btn btn--primary btn--lg">
          浏览全部文章
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </Link>
        <Link href="/recommend" className="btn btn--outline btn--lg">
          推荐资源
        </Link>
      </div>
    </m.div>
  );
}

export default HeaderCta;
