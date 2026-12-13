import rehypeKatex from "rehype-katex";
import rehypePrismPlus from "rehype-prism-plus";

import withCodeAttributes from "./withCodeAttributes";
import withInlineHighlights from "./withInlineHighlights";

import type { PluggableList } from "unified";

const plugins: PluggableList = [
  rehypeKatex,
  [rehypePrismPlus, { ignoreMissing: true }],
  withInlineHighlights,
  withCodeAttributes,
];

const rehypePlugins = {
  plugins,
};

export default rehypePlugins;
export { plugins };
