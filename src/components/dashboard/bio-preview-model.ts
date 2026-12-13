import {
  parsePresentationTheme,
  renderBioContent,
} from "../../../auth-service/bio-presentation.mjs";
import type {
  BioPresentation,
  PresentationBlock,
  PresentationTheme,
} from "../../../auth-service/bio-presentation.mjs";
import { blockPayload } from "@/lib/bio-client";
import type { LinkOut } from "@/lib/links-client";
import type { BioDraft } from "./bio-model";
import type { BioTheme } from "./bio-themes";

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const color = (value: unknown) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : undefined;
const token = <T extends string>(value: unknown, options: readonly T[]) =>
  options.find((option) => option === value);
const radii = { none: "0px", sm: "8px", md: "12px", full: "999px" } as const;

// Mirror the backend's resolve_theme precedence for unsaved local previews.
// The public endpoint still supplies the authoritative resolved theme.
export function resolvePreviewTheme(
  base: BioTheme,
  overrides?: Record<string, unknown>,
): PresentationTheme {
  const background = record(overrides?.background);
  const colors = record(overrides?.colors);
  const button = record(overrides?.button);
  let type = base.background_type;
  let from = base.background_from;
  let to = base.background_to;
  const customFrom = color(background.from);
  const customTo = color(background.to);
  const customType = token(background.type ?? "solid", ["solid", "gradient"]);
  if (customFrom && customType && (customType === "solid" || customTo)) {
    type = customType;
    from = customFrom;
    to = customTo ?? null;
  }
  const solid = color(colors.bg);
  if (solid) {
    type = "solid";
    from = solid;
    to = null;
  }
  const text = color(colors.text) ?? base.text;
  const accent = color(colors.accent) ?? base.accent;
  const buttonBg = color(colors.button_bg) ?? base.button_bg;
  const buttonText = color(colors.button_text) ?? base.button_text;
  const radius = token(button.radius, ["none", "sm", "md", "full"] as const) ?? base.button_radius;
  const style =
    token(button.style, ["filled", "outline", "soft-shadow", "hard-shadow", "glass"]) ??
    base.button_style;
  const font =
    token(overrides?.font, [
      "inter",
      "space-grotesk",
      "dm-sans",
      "plus-jakarta-sans",
      "sora",
      "fraunces",
    ]) ?? base.font;
  return parsePresentationTheme({
    preset: base.id,
    background: { type, from, to, pattern: base.pattern },
    text,
    accent,
    button: { style, radius },
    font,
    css_variables: {
      "--lp-bg": from,
      "--lp-bg-image": type === "gradient" ? `linear-gradient(160deg, ${from}, ${to})` : "none",
      "--lp-text": text,
      "--lp-accent": accent,
      "--lp-btn-bg": buttonBg,
      "--lp-btn-text": buttonText,
      "--lp-radius": radii[radius],
    },
  });
}

export function buildBioPreview(
  draft: BioDraft,
  theme: BioTheme,
  links: ReadonlyMap<number, LinkOut>,
  plan?: string,
  overrides?: Record<string, unknown>,
): BioPresentation {
  const blocks: PresentationBlock[] = [];
  for (const block of draft.blocks) {
    if (!block.is_visible) {
      continue;
    }
    const payload = blockPayload(block).payload;
    let title: string | null = null;
    let href: string | null = null;
    if (block.type === "link") {
      title = block.title;
      href = block.url;
    } else if (block.type === "smart_link_ref") {
      const link = block.short_link_id === null ? undefined : links.get(block.short_link_id);
      if (link && link.status !== "active") {
        continue;
      }
      title = link
        ? block.title || link.og_title || link.short_code
        : block.title || (block.short_link_id !== null ? `Smart link #${block.short_link_id}` : "");
      href = link?.short_url ?? null;
    }
    blocks.push({ id: block.id, type: block.type, title, href, payload });
  }
  return {
    username: draft.username.trim(),
    display_name: draft.display_name.trim(),
    bio: draft.bio,
    avatar_url: draft.avatar_url,
    social_icons: draft.socials.map(({ platform, url }) => ({ platform, url })),
    theme: resolvePreviewTheme(theme, overrides),
    blocks,
    show_badge: plan !== "creator" && plan !== "pro",
  };
}

export const renderBioPreviewContent = (page: BioPresentation) =>
  renderBioContent(page, { preview: true });

// Same-origin stylesheet and local brand assets only. No scripts, embedded
// frames, network connections, forms or third-party resources.
export const BIO_PREVIEW_DOCUMENT =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\' \'unsafe-inline\'; font-src \'self\'; img-src \'self\' blob:; base-uri \'none\'; form-action \'none\'"><link rel="stylesheet" href="/bio-public.css">' +
  '<style>html{scrollbar-width:none}html::-webkit-scrollbar{display:none}' +
  '.bio-preview-sample{display:grid;gap:6px;padding:12px;border:1px dashed currentColor;border-radius:12px;font-size:.8rem;overflow-wrap:anywhere}' +
  '.bio-preview-sample small{opacity:.78}.bio-preview-sample p{margin:0}' +
  '.bio-preview-sample-action{padding:6px 8px;border-radius:6px;background:var(--lp-btn-bg);color:var(--lp-btn-text)}</style>' +
  '<title>Bio page preview</title></head><body data-bio-preview-root></body></html>';
