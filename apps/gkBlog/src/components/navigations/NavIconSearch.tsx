import clsx from "clsx";
import { useRouter } from "next/router";

import { SearchIcon } from "@/components/Icons";

function NavIconSearch() {
  const router = useRouter();

  const handleSearchClick = async () => {
    if (router.pathname !== "/" && router.pathname !== "/blog") {
      await router.push("/blog#blog-search");
    }

    const input = document.getElementById(
      router.pathname === "/" ? "home-search-input" : "blog-search-input",
    );
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <button
      type="button"
      className={clsx(
        "ml-0.5 flex h-[32px] w-[32px] items-center justify-center gap-2",
        "xl:w-auto xl:px-3",
        "sm:ml-0",
      )}
      style={{
        backgroundColor: "transparent",
        color: "var(--color-text-primary)",
      }}
      aria-label="搜索站内内容"
      title="搜索站内内容"
      onClick={handleSearchClick}
    >
      <SearchIcon className={clsx("h-5 w-5")} />
      <div
        className={clsx(
          "hidden items-center gap-2 text-xs font-bold",
          "xl:flex",
        )}
      >
        搜索
      </div>
    </button>
  );
}

export default NavIconSearch;
