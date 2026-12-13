import { useRouter } from "next/router";

import { getBaseUrl, normalizeRouteHref } from "@/helpers/url";

export default function useCurrentUrl() {
  const { asPath, pathname } = useRouter();

  return `${getBaseUrl()}${normalizeRouteHref(asPath || pathname)}`;
}
