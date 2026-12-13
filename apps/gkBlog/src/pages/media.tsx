import { GetStaticProps } from "next";

import MediaContents from "@/contents/media";
import Page from "@/contents-layouts/Page";
import { getAllBooks } from "@/data-layer/repositories/book-repository";

import type { Book } from "@/data/books";

type MediaProps = {
  books: Book[];
};

function Media({ books }: MediaProps) {
  return (
    <Page
      frontMatter={{
        title: "书架",
        description: "一架旧书，半窗灯火。这里停着读过的、想读的，与舍不得读完的。",
        caption: "馆藏",
      }}
      kickerMeta={`共 ${books.length} 本`}
    >
      <MediaContents books={books} />
    </Page>
  );
}

export const getStaticProps: GetStaticProps<MediaProps> = async () => {
  const books = getAllBooks();
  return {
    props: { books },
  };
};

export default Media;
