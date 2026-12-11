/** Absolute site origin in the browser: NEXT_PUBLIC_SITE_URL, else the current origin. */
export function clientSiteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/+$/, "");
  return typeof window === "undefined" ? "" : window.location.origin;
}
