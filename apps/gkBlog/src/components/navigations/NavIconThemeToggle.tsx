import clsx from "clsx";

import { DarkIcon, LightIcon } from "@/components/Icons";

import useTheme from "@/hooks/useTheme";

function NavIconThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  const handleThemeChange = () => {
    const newTheme = isDark ? "light" : "dark";
    setTheme(newTheme);
  };

  return (
    <button
      type="button"
      className={clsx(
        "nav-action px-3",
        "sm:ml-0",
      )}
      aria-label={isDark ? "切换到亮色模式" : "切换到暗色模式"}
      title={isDark ? "切换到亮色模式" : "切换到暗色模式"}
      onClick={handleThemeChange}
    >
      {isDark ? (
        <LightIcon className={clsx("h-5 w-5")} />
      ) : (
        <DarkIcon className={clsx("h-5 w-5")} />
      )}
      <div
        className={clsx(
          "hidden items-center gap-2 text-xs font-semibold",
          "xl:flex",
        )}
      >
        {isDark ? "亮色" : "暗色"}
      </div>
    </button>
  );
}

export default NavIconThemeToggle;
