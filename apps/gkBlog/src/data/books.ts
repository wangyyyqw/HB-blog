import catalog from "./content/books.json";

import type { Book } from "@/data-layer/types";

export type { Book, BookDownloadUrl } from "@/data-layer/types";

// 数组顺序即书架展示顺序，第一条为最新添加的图书。
const books: Book[] = catalog;

export default books;
