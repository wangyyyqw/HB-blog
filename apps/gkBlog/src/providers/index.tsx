import { MDXProvider } from "@mdx-js/react";
import { ThemeProvider } from "next-themes";

import mdxCustomComponents from "@/components/mdx/custom-components";
import ColorAccentProvider from "@/providers/ColorAccentProvider";
import FocusModeProvider from "@/providers/FocusModeProvider";
import FramerMotionProvider from "@/providers/FramerMotionProvider";

import type { PropsWithChildren } from "react";

function Provider({ children = null }: PropsWithChildren) {
  return (
    <FramerMotionProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        <FocusModeProvider>
          <ColorAccentProvider>
            <MDXProvider components={mdxCustomComponents}>
              {children}
            </MDXProvider>
          </ColorAccentProvider>
        </FocusModeProvider>
      </ThemeProvider>
    </FramerMotionProvider>
  );
}

export default Provider;
