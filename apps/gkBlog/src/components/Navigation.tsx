import { Dialog } from "@headlessui/react";
import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

import { MenuIcon, XIcon } from "@/components/Icons";
import NavIconSearch from "@/components/navigations/NavIconSearch";
import NavIconThemeToggle from "@/components/navigations/NavIconThemeToggle";
import NavLogo from "@/components/navigations/NavLogo";

import { normalizeRoutePath } from "@/helpers/url";

import { siteNavigation } from "@/constants/navigation";

function Navigation() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [router.asPath]);

  // 滚动感知：超过 8px 时激活毛玻璃效果
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const warmRoutes = ["/", ...siteNavigation.map((item) => item.href)];

    warmRoutes.forEach((href) => {
      router.prefetch(href);
    });
  }, [router]);

  const currentPath = normalizeRoutePath(router.pathname);

  return (
    <>
      <header className={`nav-shell ${isScrolled ? "nav-shell--scrolled" : ""}`}>
        <div className="nav-shell__inner">
          <div className="flex items-center gap-6">
            <NavLogo href="/" title="首页" />

            <nav className="nav-links">
              {siteNavigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "nav-link",
                    currentPath === normalizeRoutePath(item.href) ? "nav-link--active" : "",
                  ].join(" ")}
                >
                  {item.title}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1">
            <NavIconSearch />
            <NavIconThemeToggle />
            <button
              type="button"
              className="nav-mobile-toggle"
              aria-label={isMenuOpen ? "关闭菜单" : "打开菜单"}
              aria-expanded={isMenuOpen}
              onClick={() => {
                setIsMenuOpen(true);
              }}
            >
              <MenuIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {isMenuOpen && (
          <Dialog
            static
            open={isMenuOpen}
            onClose={setIsMenuOpen}
            className="nav-drawer nav-drawer--open"
          >
            <m.div
              className="nav-drawer__overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
            />

            <m.div
              className="nav-drawer__panel"
              initial={{ opacity: 0, y: "100%" }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: "100%" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
                  导航
                </span>
                <button
                  type="button"
                  className="nav-action-btn"
                  aria-label="关闭菜单"
                  onClick={() => {
                    setIsMenuOpen(false);
                  }}
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>

              <nav className="nav-drawer__links">
                {siteNavigation.map((item) => {
                  const itemPath = normalizeRoutePath(item.href);
                  const isCurrent = itemPath === currentPath;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={[
                        "nav-drawer__link",
                        isCurrent ? "bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)] font-semibold" : "",
                      ].join(" ")}
                    >
                      {item.title}
                    </Link>
                  );
                })}
              </nav>
            </m.div>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navigation;
