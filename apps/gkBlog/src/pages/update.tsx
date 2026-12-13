import UpdateContents from "@/contents/update";
import Page from "@/contents-layouts/Page";

function Update() {
  return (
    <Page
      frontMatter={{
        title: "主题更新日志",
        description: "查看主题功能与内容维护方式的变化。",
        caption: "更新日志",
      }}
    >
      <UpdateContents />
    </Page>
  );
}

export default Update;
