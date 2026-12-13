import { m, useReducedMotion } from "framer-motion";
import "@waline/client/style";

import BaiDuAnalytics from "@/components/analytics/BaiduAnalytics";
import ClarityAnalytics from "@/components/analytics/ClarityAnalytics";
import CloudflareAnalytics from "@/components/analytics/CloudflareAnalytics";
import RootLayout from "@/components/layouts/Root";
import WithNavigationFooter from "@/components/layouts/WithNavigationFooter";
import ThemeTransition from "@/components/ThemeTransition";
import Provider from "@/providers";

import { normalizeRoutePath } from "@/helpers/url";

import type { NextPage } from "next";
import type { AppProps } from "next/app";
import type { ReactElement, ReactNode } from "react";

import "@/styles/main.css";

type NextPageWithLayout<P = object, IP = P> = NextPage<P, IP> & {
  getLayout?: (page: ReactElement) => ReactNode;
};

type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
};

function getDefaultLayout(page: ReactElement): ReactNode {
  return <WithNavigationFooter>{page}</WithNavigationFooter>;
}

function App({ Component, pageProps, router }: AppPropsWithLayout) {
  const prefersReducedMotion = useReducedMotion();
  const routeKey = normalizeRoutePath(router.asPath);
  let getLayout;

  if (router.query.simpleLayout) {
    getLayout = (page: ReactElement) => <main>{page}</main>;
  } else if (Component.getLayout) {
    getLayout = Component.getLayout;
  } else {
    getLayout = getDefaultLayout;
  }

  const pageTransition = prefersReducedMotion
    ? {
        initial: false,
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0 },
      }
    : {
        initial: { opacity: 1, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: {
          duration: 0.16,
          ease: [0.22, 1, 0.36, 1],
        },
      };

  return (
    <Provider>
      <RootLayout>
        {getLayout(
          <m.div
            key={routeKey}
            className="page-transition-shell"
            initial={pageTransition.initial}
            animate={pageTransition.animate}
            transition={pageTransition.transition}
          >
            {/* eslint-disable-next-line react/jsx-props-no-spreading */}
            <Component {...pageProps} />
          </m.div>,
        )}
        <CloudflareAnalytics />
        <BaiDuAnalytics />
        <ClarityAnalytics />
        <ThemeTransition />
      </RootLayout>
    </Provider>
  );
}

export default App;
