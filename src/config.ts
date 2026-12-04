const origin = (
  import.meta.env.VITE_APP_URL ||
  (import.meta.env.DEV ? "http://localhost:3000" : "")
).replace(/\/+$/, "");
export const signupUrl = origin + "/signup";
export const loginUrl = origin + "/login";
export const navLinks = [
  { label: "Smart links", href: "#smart-links" },
  { label: "Bio pages", href: "#bio-pages" },
  { label: "Analytics", href: "#analytics" },
  { label: "Pricing", href: "#pricing" },
];
export const themes = [
  { id: "daylight", label: "Daylight", bg: "#f3e7d4", ink: "#3b2b22" },
  { id: "studio", label: "Studio", bg: "#dfeaff", ink: "#23439b" },
  { id: "midnight", label: "After hours", bg: "#2b304d", ink: "#f0f3ff" },
] as const;
export type ThemeId = (typeof themes)[number]["id"];
export const platforms = [
  "YouTube",
  "Instagram",
  "Spotify",
  "TikTok",
  "WhatsApp",
  "Telegram",
  "Amazon",
  "X",
  "Website",
] as const;
export type Platform = (typeof platforms)[number];
export function detectPlatform(url: URL): Platform {
  const h = url.hostname.toLowerCase();
  const is = (d: string) => h === d || h.endsWith("." + d);
  if (is("youtube.com") || is("youtu.be")) return "YouTube";
  if (is("instagram.com")) return "Instagram";
  if (is("spotify.com")) return "Spotify";
  if (is("tiktok.com")) return "TikTok";
  if (is("whatsapp.com") || is("wa.me")) return "WhatsApp";
  if (is("telegram.org") || is("t.me")) return "Telegram";
  if (is("amazon.com") || is("amazon.in") || is("amzn.to")) return "Amazon";
  if (is("x.com") || is("twitter.com")) return "X";
  return "Website";
}
