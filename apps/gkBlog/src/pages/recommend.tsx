import RecommendContents from "@/contents/recommend";
import Page from "@/contents-layouts/Page";

function Recommend() {
  return (
    <Page
      frontMatter={{
        title: "推荐",
        description: "把顺手的工具、耐读的应用与值得回访的内容，细细拢成一册策展，闲时来坐，用时来取。",
        caption: "珍藏",
      }}
    >
      <RecommendContents />
    </Page>
  );
}

export default Recommend;
