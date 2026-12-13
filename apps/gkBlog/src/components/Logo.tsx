import clsx from "clsx";
import Image from "next/image";

function Logo() {
  return (
    <div className={clsx("flex items-center gap-2.5 font-bold leading-none")}>
      <div
        className={clsx(
          "flex h-9 w-9 items-center justify-center overflow-hidden",
        )}
        style={{
          border: "1.5px solid var(--color-ink)",
          borderRadius: "var(--radius-full)",
        }}
      >
        <Image
          src="/assets/images/cover.jpg"
          alt="Logo"
          width={48}
          height={48}
          className={clsx("h-full w-full object-cover")}
          priority
        />
      </div>
      <span
        className={clsx(
          "whitespace-nowrap text-base tracking-[-0.03em] sm:text-lg",
        )}
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          color: "var(--color-text-primary)",
        }}
      >
        {process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog"}
      </span>
    </div>
  );
}

export default Logo;
