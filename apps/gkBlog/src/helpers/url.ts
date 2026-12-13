const FALLBACK_BASE_URL = "http://localhost:3000";

export const getBaseUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_BASE_URL).replace(/\/$/, "");

export const toAbsoluteUrl = (value = "") => {
  if (!value) {
    return getBaseUrl();
  }

  if (/^https?:\/\//.test(value)) {
    return value;
  }

  return `${getBaseUrl()}${value.startsWith("/") ? value : `/${value}`}`;
};

export const getParams = (
  obj: Record<string, string | Array<string> | undefined>
) =>
  Object.entries(obj)
    .filter((entry) => entry[1])
    .map(([key, val]) => `${key}=${val}`)
    .join("&");

export const normalizeRoutePath = (value = "") => {
  const [path] = value.split(/[?#]/);

  if (!path || path === "/") {
    return "/";
  }

  return path.replace(/\/$/, "");
};

export const normalizeRouteHref = (value = "") => {
  const [pathAndQuery] = value.split("#");
  const [path, query] = pathAndQuery.split("?");
  const normalizedPath = normalizeRoutePath(path);

  return query ? `${normalizedPath}?${query}` : normalizedPath;
};
