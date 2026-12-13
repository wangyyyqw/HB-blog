import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";

import { ChevronRightIcon, ExternalLink } from "@/components/Icons";
import BlurFade from "@/components/ui/BlurFade";

import { resolveImageUrl } from "@/helpers/image";

import { RECOMMEND_SECTIONS } from "@/data/recommend";

import type { ResourceItem } from "@/data/recommend";

function ResourceCard({
  title,
  desc,
  icon,
  isImage,
  imageFit = "contain",
  link,
}: ResourceItem) {
  const isExternal = link.startsWith("http");

  const cardClassName = clsx(
    "group flex h-full items-start gap-4 border p-4",
    "transition-all duration-200",
    "hover:-translate-x-0.5 hover:-translate-y-0.5",
    "hover:border-[var(--color-ink)] hover:shadow-[4px_4px_0_var(--color-accent)]",
  );

  const cardStyle: React.CSSProperties = {
    borderColor: "var(--color-border)",
    backgroundColor: "var(--color-bg-secondary)",
  };

  const iconBlock = (
    <div
      className={clsx(
        "flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden",
        !isImage && "border",
      )}
      style={
        !isImage
          ? {
              borderColor: "var(--color-border)",
              backgroundColor: "var(--color-bg-tertiary)",
            }
          : undefined
      }
    >
      {isImage ? (
        <Image
          src={resolveImageUrl(icon)}
          alt={title}
          width={56}
          height={56}
          className={clsx(
            "h-full w-full p-1",
            imageFit === "cover" ? "object-cover" : "object-contain",
          )}
        />
      ) : (
        <span className="text-2xl leading-none">{icon}</span>
      )}
    </div>
  );

  const textBlock = (
    <div className="min-w-0 flex-1">
      <h3
        className="font-display text-base font-bold leading-snug transition-colors group-hover:text-[var(--color-accent)]"
        style={{ color: "var(--color-text-primary)" }}
      >
        {title}
      </h3>
      <p
        className="mt-1.5 font-serif text-sm leading-[1.7] line-clamp-2"
        style={{ color: "var(--color-text-tertiary)" }}
      >
        {desc}
      </p>
    </div>
  );

  const arrowBlock = (
    <div
      className="mt-1 shrink-0 opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-0.5"
      style={{ color: "var(--color-accent)" }}
    >
      {isExternal ? (
        <ExternalLink className="h-4 w-4" />
      ) : (
        <ChevronRightIcon className="h-4 w-4" />
      )}
    </div>
  );

  if (isExternal) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className={cardClassName}
        style={cardStyle}
      >
        {iconBlock}
        {textBlock}
        {arrowBlock}
      </a>
    );
  }

  return (
    <Link href={link} className={cardClassName} style={cardStyle}>
      {iconBlock}
      {textBlock}
      {arrowBlock}
    </Link>
  );
}

function RecommendContents() {
  return (
    <div className="content-wrapper pb-24">
      <div className="space-y-14">
        {RECOMMEND_SECTIONS.map((section, sectionIndex) => (
          <BlurFade key={section.title} inView delay={sectionIndex * 0.08}>
            <section>
              {/* 报纸栏目头 */}
              <div className="mb-6">
                <div className="section-head">
                  <h2 className="section-head__title">{section.title}</h2>
                  <span className="section-head__meta">{section.eyebrow}</span>
                </div>
                {section.description ? (
                  <p className="section-subtitle" style={{ marginTop: "0.875rem", marginBottom: 0 }}>
                    {section.description}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {section.items.map((item, itemIndex) => (
                  <BlurFade
                    key={item.publisherId ?? `${section.title}-${item.title}`}
                    inView
                    delay={itemIndex * 0.06}
                    yOffset={8}
                  >
                    <ResourceCard
                      title={item.title}
                      desc={item.desc}
                      icon={item.icon}
                      isImage={item.isImage}
                      imageFit={item.imageFit}
                      link={item.link}
                    />
                  </BlurFade>
                ))}
              </div>
            </section>
          </BlurFade>
        ))}
      </div>
    </div>
  );
}

export default RecommendContents;
