// Display only. The API's returned short_url is always authoritative.
export function shortLinkDomain(shortUrl?: string): string {
  const origin: unknown = import.meta.env.VITE_SHORT_LINK_ORIGIN;
  const configured =
    shortUrl ||
    (typeof origin === "string" ? origin : "") ||
    (import.meta.env.DEV ? "http://localhost:5001" : "");
  try {
    const url = new URL(configured);
    if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password) {
      return url.host;
    }
  } catch {
    /* A missing public origin is not an API failure. */
  }
  return "LinkPulse default";
}
