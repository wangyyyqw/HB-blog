import clsx from "clsx";
import NextLink from "next/link";

import { ExternalLink, MailIcon } from "@/components/Icons";

import { urlType } from "@/helpers/mdx";

import type { AnchorHTMLAttributes, DetailedHTMLProps } from "react";

type Props = DetailedHTMLProps<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  HTMLAnchorElement
>;

export function Link({ children, href }: Props) {
  if (!href) {
    return <span>{children}</span>;
  }

  const type = urlType(href);

  switch (type) {
    case "external":
      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer nofollow"
          className={clsx(
            "mdx-inline-link",
            "inline-flex max-w-full items-center gap-1.5 align-middle",
          )}
        >
          <span className="min-w-0 break-words">{children}</span>
          <ExternalLink
            className="h-3.5 w-3.5 shrink-0 opacity-80"
            aria-hidden
          />
        </a>
      );
    case "mail":
      return (
        <a
          href={href}
          className={clsx(
            "mdx-inline-link",
            "inline-flex max-w-full items-center gap-1.5 align-middle",
          )}
        >
          <MailIcon className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
          <span className="min-w-0 break-words">{children}</span>
        </a>
      );
    case "hash":
      return (
        <a href={href} className={clsx("mdx-inline-link")}>
          {children}
        </a>
      );
    default:
      return (
        <NextLink href={href} className={clsx("mdx-inline-link")}>
          {children}
        </NextLink>
      );
  }
}
