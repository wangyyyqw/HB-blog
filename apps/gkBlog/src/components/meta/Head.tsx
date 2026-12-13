import NextHead from "next/head";

import useCurrentUrl from "@/hooks/useCurrentUrl";

interface HeadProps {
  title: string;
  description: string;
  ogImage: string;
  overrideTitle?: boolean;
  structuredData?: string;
  noindex?: boolean;
}

function Head({
  title,
  description,
  ogImage,
  overrideTitle = false,
  structuredData = "",
  noindex = false,
}: HeadProps) {
  const currentUrl = useCurrentUrl();

  const htmlTitle = overrideTitle ? title : `${title} — ${process.env.NEXT_PUBLIC_SITE_NAME || "HB Blog"}`;

  return (
    <NextHead>
      <title>{htmlTitle}</title>
      <meta name="description" content={description} />
      <link rel="icon" href="/favicon.ico" />

      {/* seo */}
      <link rel="canonical" href={currentUrl} />
      {noindex ? <meta name="robots" content="noindex" /> : null}

      {/* og image */}
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={`Image with "${title}" text.`} />

      {/* twitter card */}
      <meta name="twitter:card" content="summary_large_image" />
      {process.env.NEXT_PUBLIC_TWITTER_HANDLE && (
        <>
          <meta name="twitter:site" content={process.env.NEXT_PUBLIC_TWITTER_HANDLE} />
          <meta name="twitter:creator" content={process.env.NEXT_PUBLIC_TWITTER_HANDLE} />
        </>
      )}
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={`Image with "${title}" text.`} />

      {/* structured data */}
      {structuredData && (
        <script type="application/ld+json">{structuredData}</script>
      )}
    </NextHead>
  );
}

export default Head;
