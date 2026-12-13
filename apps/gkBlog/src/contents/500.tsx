import clsx from "clsx";
import Link from "next/link";

function Error500Contents() {
  return (
    <div
      className={clsx(
        "background-grid flex h-full items-center justify-center"
      )}
    >
      <div className="content-wrapper py-20 text-center">
        <p className="kicker kicker--accent mb-6">Error · 500</p>
        <h1
          className="font-display text-8xl font-bold leading-none tracking-[-0.04em] md:text-9xl"
          style={{ color: "var(--color-text-primary)" }}
        >
          500
        </h1>
        <div className="rule-medium mx-auto mt-8 max-w-[120px]" />
        <p
          className="mt-8 font-serif text-lg"
          style={{ color: "var(--color-text-secondary)" }}
        >
          服务器错误，请耐心等待服务器同步
        </p>
        <p
          className="mt-2 text-sm"
          style={{ color: "var(--color-text-muted)" }}
        >
          印刷机暂时卡纸了，请稍后再试。
        </p>
        <div className="mt-10">
          <Link href="/" className="btn btn--primary">
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Error500Contents;
