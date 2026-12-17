import type { BioHeaderLayout } from "./BioHeaderLayoutPicker";
import type { BioNameStyle } from "./bio-name-style";
import { parseDraftUrl } from "./overview-model";
import { canUseBioTheme, getBioTheme } from "./bio-themes";
import type { BioTheme, BioThemeId } from "./bio-themes";

export const BIO_BLOCK_TYPES = [
  "link",
  "smart_link_ref",
  "header",
  "text",
  "image",
  "video_embed",
  "social_icons",
  "divider",
  "collection",
  "product",
  "form",
] as const;
export type BioBlockType = (typeof BIO_BLOCK_TYPES)[number];
export const SOCIAL_PLATFORMS = [
  "instagram",
  "youtube",
  "tiktok",
  "x",
  "facebook",
  "spotify",
  "telegram",
  "whatsapp",
  "email",
  "website",
  "threads",
  "snapchat",
  "whatsapp_channel",
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];
export const VIDEO_PROVIDERS = ["youtube", "instagram", "tiktok"] as const;
export type VideoProvider = (typeof VIDEO_PROVIDERS)[number];
type BlockBase = { id: string; is_visible: boolean };
export type LinkBlock = BlockBase & {
  type: "link";
  title: string;
  url: string;
  thumbnail: string;
  style: "normal" | "featured";
};
export type SmartLinkBlock = BlockBase & {
  type: "smart_link_ref";
  short_link_id: number | null;
  title: string;
};
type TextBlock = BlockBase & { type: "header" | "text"; text: string };
type ImageBlock = BlockBase & { type: "image"; image_url: string; alt: string; link_url: string };
type VideoBlock = BlockBase & { type: "video_embed"; provider: VideoProvider; video_url: string };
type StaticBlock = BlockBase & { type: "social_icons" | "divider" };

type DetailBlock = BlockBase & { title: string; description: string } & (
  { type: "collection"; links: { title: string; url: string }[] } |
  { type: "product"; url: string } |
  { type: "form" }
);

export type BioBlock =
  LinkBlock | SmartLinkBlock | TextBlock | ImageBlock | VideoBlock | StaticBlock | DetailBlock;
export type BioSocial = { id: string; platform: SocialPlatform; url: string };
export type BioDraft = {
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  header?: { layout: BioHeaderLayout; banner_url?: string | null; name_font: BioNameStyle["font"]; name_color?: string | null };
  seo_title: string;
  seo_description: string;
  preset: BioThemeId;
  themeOverrides?: Record<string, unknown>;
  socials: BioSocial[];
  blocks: BioBlock[];
};

export function emptyBioDraft(): BioDraft {
  return {
    username: "",
    display_name: "",
    bio: "",
    avatar_url: "",
    seo_title: "",
    seo_description: "",
    preset: "midnight",
    socials: [],
    blocks: [],
  };
}
export function newBioBlock(type: BioBlockType, id: string): BioBlock {
  const base = { id, is_visible: true };
  switch (type) {
    case "link":
      return { ...base, type, title: "", url: "", thumbnail: "", style: "normal" };
    case "smart_link_ref":
      return { ...base, type, short_link_id: null, title: "" };
    case "header":
    case "text":
      return { ...base, type, text: "" };
    case "image":
      return { ...base, type, image_url: "", alt: "", link_url: "" };
    case "video_embed":
      return { ...base, type, provider: "youtube", video_url: "" };
    case "collection":
      return { ...base, type, title: "", description: "", links: [{ title: "", url: "" }] };
    case "product":
      return { ...base, type, title: "", description: "", url: "" };
    case "form":
      return { ...base, type, title: "", description: "" };
    case "social_icons":
    case "divider":
      return { ...base, type };
  }
}
export function moveBioBlock(blocks: BioBlock[], id: string, direction: -1 | 1) {
  const index = blocks.findIndex((block) => block.id === id);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= blocks.length) {
    return blocks;
  }
  const result = [...blocks];
  [result[index], result[next]] = [result[next], result[index]];
  return result;
}
export function bioBlockLabel(block: BioBlock) {
  if (block.type === "smart_link_ref") {
    return block.title || "Smart link";
  }
  if (block.type === "link") {
    return block.title.trim() || "Untitled link";
  }
  if (block.type === "header") {
    return block.text.trim() || "Section heading";
  }
  if (block.type === "text") {
    return block.text.trim() || "Text block";
  }
  if (block.type === "image") {
    return block.alt.trim() || "Image";
  }
  if (block.type === "video_embed") {
    return block.provider.charAt(0).toUpperCase() + block.provider.slice(1) + " video";
  }
  if ("description" in block) return block.title.trim() || block.type;
  return block.type === "social_icons" ? "Social icons" : "Divider";
}

const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "app",
  "assets",
  "dashboard",
  "docs",
  "favicon",
  "health",
  "login",
  "logout",
  "opengraph",
  "pricing",
  "robots",
  "r",
  "settings",
  "signup",
  "sitemap",
  "static",
  "support",
  "u",
  "well-known",
  "about",
  "analytics",
  "bio",
  "blog",
  "campaigns",
  "events",
  "help",
  "links",
  "mail",
  "me",
  "privacy",
  "status",
  "terms",
  "www",
]);
const validText = (value: string, max: number, required = false) =>
  (!required || !!value.trim()) && value.trim().length <= max;
const optionalUrl = (value: string) => !value.trim() || !!parseDraftUrl(value);
export const socialUsernameBases: Partial<Record<SocialPlatform, string>> = {
  instagram: "https://www.instagram.com/",
  youtube: "https://www.youtube.com/@",
  tiktok: "https://www.tiktok.com/@",
  x: "https://x.com/",
  facebook: "https://www.facebook.com/",
  telegram: "https://t.me/",
  threads: "https://www.threads.com/@",
  snapchat: "https://www.snapchat.com/add/",
};

export function socialUrl(platform: SocialPlatform, value: string) {
  const trimmed = value.trim();
  if (trimmed.length > 2048) {
    return null;
  }
  if (platform === "email") {
    const address = trimmed.replace(/^mailto:/i, "");
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address) ? `mailto:${address}` : null;
  }
  const link = parseDraftUrl(trimmed);
  if (link) {
    return link;
  }
  if (platform === "whatsapp") {
    const number = trimmed.replace(/[ ().-]/g, "");
    return /^\+?[1-9]\d{6,14}$/.test(number) ? `https://wa.me/${number.replace(/^\+/, "")}` : null;
  }
  const base = socialUsernameBases[platform];
  const username = trimmed.replace(/^@/, "");
  return base && /^[a-z0-9_][a-z0-9_.-]{0,99}$/i.test(username)
    ? base + username
    : null;
}
function isCompleteBlock(block: BioBlock): boolean {
  switch (block.type) {
    case "link":
      return (
        validText(block.title, 120, true) &&
        !!parseDraftUrl(block.url) &&
        optionalUrl(block.thumbnail)
      );
    case "smart_link_ref":
      return block.short_link_id !== null || (!block.is_visible && /^\d+$/.test(block.id));
    case "header":
      return validText(block.text, 120, true);
    case "text":
      return validText(block.text, 300, true);
    case "image":
      return (
        !!parseDraftUrl(block.image_url) &&
        validText(block.alt, 300, true) &&
        optionalUrl(block.link_url)
      );
    case "video_embed":
      return !!parseDraftUrl(block.video_url);
    case "collection":
      return validText(block.title, 120, true) && validText(block.description, 240) &&
        block.links.length > 0 && block.links.length <= 20 &&
        block.links.every((link) => validText(link.title, 120, true) && !!parseDraftUrl(link.url));
    case "product":
      return validText(block.title, 120, true) && validText(block.description, 240) && !!parseDraftUrl(block.url);
    case "form":
      return validText(block.title, 120, true) && validText(block.description, 240);
    case "social_icons":
    case "divider":
      return true;
  }
}

export type BioValidation =
  | { ok: true; draft: BioDraft }
  | { ok: false; tab: "profile" | "content" | "appearance"; message: string; blockId?: string };
export function validateBioDraft(
  draft: BioDraft,
  plan?: string,
  themes?: readonly BioTheme[],
): BioValidation {
  const username = draft.username.trim().toLowerCase();
  // A handle is required to persist a profile; availability is authoritative on the backend.
  if (!username || !/^[a-z0-9_.]{3,30}$/.test(username)) {
    return {
      ok: false,
      tab: "profile",
      message: "Use 3–30 letters, numbers, periods or underscores for your username.",
    };
  }
  if (RESERVED_USERNAMES.has(username)) {
    return { ok: false, tab: "profile", message: "This username is reserved. Choose another." };
  }
  for (const [field, max] of [
    ["display_name", 60],
    ["bio", 160],
    ["seo_title", 70],
    ["seo_description", 160],
  ] as const) {
    if (!validText(draft[field], max)) {
      return {
        ok: false,
        tab: "profile",
        message: `Keep ${field.replaceAll("_", " ")} within ${max} characters.`,
      };
    }
  }
  const avatarUrl = draft.avatar_url.trim() ? parseDraftUrl(draft.avatar_url) : "";
  if (avatarUrl === null) {
    return { ok: false, tab: "profile", message: "Use a valid HTTP or HTTPS avatar URL." };
  }

  const invalidSocials = {
    ok: false,
    tab: "profile",
    message:
      "Use up to eight valid social destinations, including a valid email address for email.",
  } as const;
  if (draft.socials.length > 8) {
    return invalidSocials;
  }
  const socials: BioSocial[] = [];
  for (const social of draft.socials) {
    const url = socialUrl(social.platform, social.url);
    if (url === null) {
      return invalidSocials;
    }
    socials.push({ ...social, url });
  }
  if (!canUseBioTheme(getBioTheme(draft.preset, themes), plan)) {
    return {
      ok: false,
      tab: "appearance",
      message: "Choose a theme available for your current plan.",
    };
  }
  if (
    draft.blocks.length > 50 ||
    draft.blocks.filter((block) => block.type === "social_icons").length > 1
  ) {
    return {
      ok: false,
      tab: "content",
      message: "Use at most 50 blocks and one social icons block.",
    };
  }
  for (const block of draft.blocks) {
    if (!isCompleteBlock(block)) {
      return {
        ok: false,
        tab: "content",
        blockId: block.id,
        message: `Complete the required text and valid URLs for “${bioBlockLabel(block).slice(0, 55)}”.`,
      };
    }
  }
  return {
    ok: true,
    draft: {
      ...draft,
      username,
      display_name: draft.display_name.trim(),
      bio: draft.bio.trim(),
      seo_title: draft.seo_title.trim(),
      seo_description: draft.seo_description.trim(),
      avatar_url: avatarUrl,
      socials,
    },
  };
}
