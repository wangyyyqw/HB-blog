import Link from "next/link";

import { siteNavigation } from "@/constants/navigation";

/**
 * 全站页脚
 *
 * 精致的编辑风格页脚，包含品牌信息、导航链接和版权声明。
 */
function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__content">
          <div className="footer__brand">
            <h3 className="footer__title">{process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog"}</h3>
            <p className="footer__description">写作、阅读与分享。</p>
          </div>

          <nav className="footer__links">
            {siteNavigation.map((item) => (
              <Link key={item.href} href={item.href} className="footer__link">
                {item.title}
              </Link>
            ))}
            <Link href="/about" className="footer__link">
              关于
            </Link>
            <a
              href="/rss.xml"
              className="footer__link"
              target="_blank"
              rel="noopener noreferrer"
            >
              RSS
            </a>
          </nav>
        </div>

        <div className="footer__bottom">
          <p>&copy; {currentYear} {process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog"}. 保留所有权利.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
