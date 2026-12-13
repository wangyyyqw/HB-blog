import clsx from "clsx";

import { SkeletonSm } from "@/components/wireframes/Skeletons";

interface GithubWireframeProps {
  author?: string;
  license?: string;
  repository: string;
  description: string;
}

function GitHubWireframe({
  author = "",
  license = "",
  repository,
  description,
}: GithubWireframeProps) {
  return (
    <div
      className={clsx(
        "h-full w-full bg-[var(--color-bg-elevated)] p-4 text-sm text-[var(--color-text-secondary)]",
      )}
    >
      <div className={clsx("flex items-center gap-1")}>
        <div className={clsx("mr-1")}>
          <SkeletonSm />
        </div>
        {author ? (
          <div className={clsx("-mt-0.5 text-[var(--color-accent)]")}>
            {author}
          </div>
        ) : (
          <SkeletonSm w={64} />
        )}
        <div className={clsx("-mt-0.5")}>/</div>
        <div
          className={clsx(
            "-mt-0.5 font-bold text-[var(--color-accent)]",
          )}
        >
          {repository}
        </div>
        <div
          className={clsx(
            "border-divider-light ml-1 rounded-full border px-2 py-0.5 text-xs",
            "dark:border-divider-dark",
          )}
        >
          public
        </div>
      </div>
      <div className={clsx("mt-2")}>
        <p>{description}</p>
      </div>
      <div className={clsx("mt-6 flex flex-col gap-3")}>
        <div className={clsx("flex items-center gap-2")}>
          <SkeletonSm />
          {license ? (
            <div className={clsx("")}>
              <p>{license} license</p>
            </div>
          ) : (
            <SkeletonSm w={64} />
          )}
        </div>
        <div className={clsx("flex items-center gap-3")}>
          <div className={clsx("flex items-center gap-1")}>
            <SkeletonSm />
            <SkeletonSm w={48} />
          </div>
          <div className={clsx("flex items-center gap-1")}>
            <SkeletonSm />
            <SkeletonSm w={56} />
          </div>
        </div>
      </div>
      <div className={clsx("mt-6 flex gap-2")}>
        <div
          className={clsx(
            "flex h-8 flex-1 items-center justify-center border border-[var(--color-border)]",
          )}
        >
          <div className={clsx("flex items-center gap-1")}>
            <SkeletonSm />
            <SkeletonSm w={48} />
          </div>
        </div>
        <div
          className={clsx(
            "flex h-8 flex-1 items-center justify-center border border-[var(--color-border)]",
          )}
        >
          <div className={clsx("flex items-center gap-1")}>
            <SkeletonSm />
            <SkeletonSm w={64} />
          </div>
        </div>
      </div>
      <div
        className={clsx(
          "border-divider-light mt-4 flex border-b",
          "dark:border-divider-dark",
        )}
      >
        <div className={clsx("-mb-[2px] flex h-12")}>
          <div
            className={clsx(
              "flex items-center gap-1 border-b-[3px] border-[var(--color-accent)] px-6",
            )}
          >
            <SkeletonSm />
            <SkeletonSm w={32} />
          </div>
        </div>
        <div className={clsx("-mb-[2px] flex h-12")}>
          <div
            className={clsx(
              "flex items-center gap-1 border-b-[3px] border-transparent px-6",
            )}
          >
            <SkeletonSm />
            <SkeletonSm w={40} />
          </div>
        </div>
        <div className={clsx("-mb-[2px] flex h-12")}>
          <div
            className={clsx(
              "flex items-center gap-1 border-b-[3px] border-transparent px-6",
            )}
          >
            <SkeletonSm />
            <SkeletonSm w={80} />
          </div>
        </div>
        <div className={clsx("-mb-[2px] flex h-12")}>
          <div
            className={clsx(
              "flex items-center gap-1 border-b-[3px] border-transparent px-6",
            )}
          >
            <SkeletonSm />
            <SkeletonSm w={48} />
          </div>
        </div>
        <div className={clsx("-mb-[2px] flex h-12")}>
          <div
            className={clsx(
              "flex items-center gap-1 border-b-[3px] border-transparent px-6",
            )}
          >
            <SkeletonSm />
            <SkeletonSm w={40} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default GitHubWireframe;
