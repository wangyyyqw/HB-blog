/* eslint-disable no-plusplus */

import { Parser } from "acorn";
import acornJsx from "acorn-jsx";
import fm from "front-matter";
import slug from "slug";

const ParserWithJSX = Parser.extend(acornJsx());

const parse = (content) =>
  ParserWithJSX.parse(content, {
    ecmaVersion: 2020,
    sourceType: "module",
  });

export const getFrontMatter = (content) => fm(content).attributes;

export const addImport = (tree, name, location) => {
  tree.children.unshift({
    type: "mdxjsEsm",
    data: {
      estree: parse(`import ${name} from '${location}'`),
    },
  });
};

export const addContent = (tree, content) => {
  tree.children.push({
    type: "mdxjsEsm",
    data: {
      estree: parse(content),
    },
  });
};

const getNodeText = (node) => {
  if (!node) return "";

  if (typeof node.value === "string") {
    return node.value;
  }

  if (Array.isArray(node.children)) {
    return node.children.map((child) => getNodeText(child)).join("");
  }

  return "";
};

const createSlugResolver = () => {
  const slugCounts = new Map<string, number>();

  return (title, index) => {
    const baseSlug = slug(title, { lower: true }) || `section-${index + 1}`;
    const currentCount = slugCounts.get(baseSlug) || 0;
    const nextCount = currentCount + 1;

    slugCounts.set(baseSlug, nextCount);

    return nextCount === 1 ? baseSlug : `${baseSlug}-${nextCount}`;
  };
};

const visitDepthFirst = (node, visitor) => {
  visitor(node);
  if (!Array.isArray(node.children)) {
    return;
  }
  for (const child of node.children) {
    visitDepthFirst(child, visitor);
  }
};

/** 遍历整棵 MDX 树，避免标题被包在 JSX 容器里时无法进入目录 */
export const getTableOfContents = (tree) => {
  const contents = [];
  const resolveSlug = createSlugResolver();

  visitDepthFirst(tree, (node) => {
    if (node.type !== "heading" || ![2, 3].includes(node.depth)) {
      return;
    }

    const depth = node.depth - 1;
    const title = getNodeText(node).trim();
    const headingSlug = resolveSlug(title, contents.length);

    node.data = node.data || {};
    node.data.hProperties = {
      ...(node.data.hProperties || {}),
      id: headingSlug,
      "data-ss": headingSlug,
      "data-ss-mt": 96,
    };

    contents.push({
      title,
      slug: headingSlug,
      depth,
    });
  });

  return contents;
};
