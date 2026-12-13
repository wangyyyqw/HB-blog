import Link from "next/link";

function Error404Contents() {
  return (
    <div className="background-grid flex min-h-[60vh] items-center justify-center">
      <div className="content-wrapper py-20 text-center">
        <p className="kicker kicker--accent mb-6">Error · 404</p>
        <h1
          className="font-display text-8xl font-bold leading-none tracking-[-0.04em] md:text-9xl"
          style={{ color: "var(--color-text-primary)" }}
        >
          404
        </h1>
        <div className="rule-medium mx-auto mt-8 max-w-[120px]" />
        <p
          className="mt-8 font-serif text-lg"
          style={{ color: "var(--color-text-secondary)" }}
        >
          页面未找到，可能已被移动或删除
        </p>
        <p
          className="mt-2 text-sm"
          style={{ color: "var(--color-text-muted)" }}
        >
          你要找的版面可能已撤稿、改址，或从未付印。
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn--primary">
            返回首页
          </Link>
          <Link href="/blog" className="btn btn--outline">
            文章归档
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Error404Contents;
