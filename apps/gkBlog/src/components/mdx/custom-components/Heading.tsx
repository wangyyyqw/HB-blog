import clsx from "clsx";

import { HashtagIcon } from "@/components/Icons";

import { getSlug } from "@/helpers/mdx";

import type { DetailedHTMLProps, HTMLAttributes } from "react";

type Props = DetailedHTMLProps<
  HTMLAttributes<HTMLHeadingElement>,
  HTMLHeadingElement
>;

export function H2({ children, className, id, ...props }: Props) {
  const slug = id || getSlug(children);

  return (
    <h2
      {...props}
      id={slug}
      data-ss={slug}
      data-ss-mt={96}
      className={clsx("mdx-heading mdx-heading--h2 group", className)}
    >
      <a
        href={`#${slug}`}
        className={clsx("mdx-heading__anchor group-hover:opacity-100")}
        aria-label={`链接到本节：${slug}`}
        title="链接到本节"
      >
        <HashtagIcon className="h-4 w-4 shrink-0" aria-hidden />
      </a>
      <span>{children}</span>
    </h2>
  );
}

export function H3({ children, className, id, ...props }: Props) {
  const slug = id || getSlug(children);

  return (
    <h3
      {...props}
      id={slug}
      data-ss={slug}
      data-ss-mt={96}
      className={clsx("mdx-heading mdx-heading--h3 group", className)}
    >
      <a
        href={`#${slug}`}
        className={clsx("mdx-heading__anchor group-hover:opacity-100")}
        aria-label={`链接到本节：${slug}`}
        title="链接到本节"
      >
        <HashtagIcon className="h-4 w-4 shrink-0" aria-hidden />
      </a>
      <span>{children}</span>
    </h3>
  );
}
