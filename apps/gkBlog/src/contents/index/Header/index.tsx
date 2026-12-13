import HeaderCta from "@/contents/index/Header/HeaderCta";
import HeaderImage from "@/contents/index/Header/HeaderImage";
import HeaderTitle from "@/contents/index/Header/HeaderTitle";

type HeaderPostPreview = {
  slug: string;
  title: string;
  description: string;
  date: string;
  cover: string;
  category: string;
};

type HeaderProps = {
  featuredPosts: Array<HeaderPostPreview>;
  statistics: {
    postCount: number;
    categoryCount: number;
    tagCount: number;
  };
};

/**
 * 首页 Header
 *
 * 报纸头版版式：报头 → CTA → 头条 → 以下页心内容。
 * 报头全宽居中，头条与后续内容共享版心宽度。
 */
function Header({ featuredPosts, statistics }: HeaderProps) {
  const latestPost = featuredPosts[0];

  return (
    <header
      id="page-header"
      className="pb-8 pt-[calc(3.75rem+2rem)] md:pb-12 md:pt-[calc(3.75rem+3rem)]"
    >
      <div className="content-wrapper">
        {/* 报头：全宽居中 */}
        <HeaderTitle
          statistics={statistics}
          issueDate={latestPost?.date}
        />

        {/* CTA 按钮行 */}
        <div className="max-w-2xl pt-4 md:pt-6">
          <HeaderCta />
        </div>
      </div>

      {/* 头条：版心宽度内，顶部粗规则线分隔 */}
      {latestPost && (
        <div className="mt-10 md:mt-14">
          <div className="content-wrapper">
            <HeaderImage latestPost={latestPost} statistics={statistics} />
          </div>
        </div>
      )}
    </header>
  );
}

export default Header;
