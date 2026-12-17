import { ApiError, publicResource, resource } from "./resource-client";
import { isRecord, isPositiveId } from "./response-validation";
import { SOCIAL_PLATFORMS, VIDEO_PROVIDERS } from "@/components/dashboard/bio-model";
import type { BioBlock, BioDraft } from "@/components/dashboard/bio-model";
import { BIO_THEMES } from "@/components/dashboard/bio-themes";
import type { BioTheme, BioThemeId } from "@/components/dashboard/bio-themes";

type Obj = Record<string, unknown>;
const object = (v: unknown): Obj => {
  if (!isRecord(v)) {
    throw new Error("Invalid bio API response.");
  }
  return v;
};
const str = (v: unknown): string => {
  if (typeof v !== "string") {
    throw new Error("Invalid bio API text.");
  }
  return v;
};
const nullable = (v: unknown) => (v === null ? "" : str(v));
const id = (v: unknown): number => {
  if (!isPositiveId(v)) {
    throw new Error("Invalid bio API identifier.");
  }
  return v;
};
const bool = (v: unknown): boolean => {
  if (typeof v !== "boolean") {
    throw new Error("Invalid bio API flag.");
  }
  return v;
};
const preset = (v: unknown): BioThemeId => {
  const theme = BIO_THEMES.find((t) => t.id === v);
  if (!theme) {
    throw new Error("Unsupported bio theme.");
  }
  return theme.id;
};
const color = (v: unknown) => {
  const c = str(v);
  if (!/^#[0-9a-f]{6}$/i.test(c)) {
    throw new Error("Invalid theme color.");
  }
  return c;
};
export type BioProfile = {
  id: number;
  version: string;
  status: "draft" | "published";
  draft: BioDraft;
  overrides: Obj;
};

export function parseBlock(value: unknown): BioBlock {
  const v = object(value);
  const payload = object(v.payload);
  const base = { id: String(id(v.id)), is_visible: bool(v.is_visible) };
  const type = v.type;
  switch (type) {
    case "link":
      return {
        ...base,
        type,
        title: nullable(v.title),
        url: nullable(v.url),
        thumbnail:
          payload.thumbnail === null || payload.thumbnail === undefined
            ? ""
            : str(payload.thumbnail),
        style: payload.style === "featured" ? "featured" : "normal",
      };
    case "smart_link_ref":
      return {
        ...base,
        type,
        title: nullable(v.title),
        short_link_id: v.short_link_id === null ? null : id(v.short_link_id),
      };
    case "header":
    case "text":
      return { ...base, type, text: str(payload.text) };
    case "image":
      return {
        ...base,
        type,
        image_url: str(payload.image_url),
        alt: str(payload.alt),
        link_url:
          payload.link_url === null || payload.link_url === undefined ? "" : str(payload.link_url),
      };
    case "video_embed": {
      const provider = VIDEO_PROVIDERS.find((item) => item === payload.provider);
      if (!provider) {
        throw new Error("Unsupported video provider.");
      }
      return { ...base, type, provider, video_url: str(payload.video_url) };
    }
    case "collection":
    case "product":
    case "form": {
      const details = { ...base, title: nullable(v.title), description: nullable(payload.description ?? null) };
      if (type === "product") return { ...details, type, url: nullable(v.url) };
      if (type === "collection") {
        if (!Array.isArray(payload.links)) throw new Error("Invalid collection links.");
        return { ...details, type, links: payload.links.map((raw) => {
          const link = object(raw);
          return { title: str(link.title), url: str(link.url) };
        }) };
      }
      return { ...details, type };
    }
    case "social_icons":
    case "divider":
      return { ...base, type };
    default:
      throw new Error("Unsupported bio block.");
  }
}
export function parseProfile(value: unknown): BioProfile {
  const v = object(value),
    theme = object(v.theme);
  if (
    !Array.isArray(v.blocks) ||
    !Array.isArray(v.social_icons) ||
    (v.status !== "draft" && v.status !== "published")
  ) {
    throw new Error("Invalid bio profile.");
  }
  const blocks = v.blocks
    .map((raw) => {
      const row = object(raw);
      if (typeof row.sort_order !== "number" || !Number.isSafeInteger(row.sort_order)) {
        throw new Error("Invalid block order.");
      }
      return { order: row.sort_order, block: parseBlock(row) };
    })
    .sort((a, b) => a.order - b.order)
    .map((x) => x.block);
  const socials = v.social_icons.map((raw, i) => {
    const s = object(raw);
    const platform = SOCIAL_PLATFORMS.find((item) => item === s.platform);
    if (!platform) {
      throw new Error("Unknown social platform.");
    }
    return { id: String(i), platform, url: str(s.url) };
  });
  const overrides = object(theme.overrides);
  return {
    id: id(v.id),
    version: str(v.version),
    status: v.status,
    overrides,
    draft: {
      username: str(v.username),
      display_name: nullable(v.display_name),
      bio: nullable(v.bio),
      avatar_url: nullable(v.avatar_url),
      ...(isRecord(v.header) ? { header: v.header as BioDraft["header"] } : {}),
      seo_title: nullable(v.seo_title),
      seo_description: nullable(v.seo_description),
      preset: preset(theme.preset),
      ...(Object.keys(overrides).length > 0 ? { themeOverrides: overrides } : {}),
      socials,
      blocks,
    },
  };
}
export function parseThemes(value: unknown): BioTheme[] {
  if (!Array.isArray(value) || !value.length) {
    throw new Error("Invalid theme catalogue.");
  }
  return value.map((raw) => {
    const v = object(raw),
      bg = object(v.background),
      button = object(v.button);
    const radius = button.radius;
    if (radius !== "none" && radius !== "sm" && radius !== "md" && radius !== "full") {
      throw new Error("Invalid theme radius.");
    }
    return {
      id: preset(v.id),
      name: str(v.name),
      mood: str(v.mood),
      free: bool(v.free),
      background_type: str(bg.type),
      background_from: color(bg.from),
      background_to: bg.to === null ? null : color(bg.to),
      text: color(v.text),
      button_bg: color(button.bg),
      button_text: color(button.text),
      accent: color(v.accent),
      button_style: str(button.style),
      button_radius: radius,
      font: str(v.font),
      pattern: str(bg.pattern),
    };
  });
}
export async function getBioProfile(signal?: AbortSignal) {
  try {
    return await resource("/bio/profile", parseProfile, { signal });
  } catch (e) {
    // A missing endpoint is not an unclaimed profile.
    if (
      e instanceof ApiError &&
      e.status === 404 &&
      e.message === "You have not claimed a username yet."
    ) {
      return null;
    }
    throw e;
  }
}
export async function getBioThemes(signal?: AbortSignal) {
  try {
    return await publicResource("/themes", parseThemes, signal);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      throw new ApiError(
        404,
        "Theme catalogue endpoint not found. Check that the identity and API services are running the latest version.",
      );
    }
    throw e;
  }
}
export async function loadBioWorkspace(signal?: AbortSignal) {
  const [profile, themes] = await Promise.all([getBioProfile(signal), getBioThemes(signal)]);
  return { profile, themes };
}

export const checkUsername = (username: string, signal?: AbortSignal) =>
  resource(
    "/bio/username-available?" + new URLSearchParams({ u: username }),
    (v) => {
      const x = object(v);
      return { available: bool(x.available), message: x.message === null ? null : str(x.message) };
    },
    { signal },
  );
export function blockPayload(block: BioBlock) {
  const base = { is_visible: block.is_visible };
  switch (block.type) {
    case "link":
      return {
        ...base,
        type: block.type,
        title: block.title,
        url: block.url,
        payload: { style: block.style, ...(block.thumbnail ? { thumbnail: block.thumbnail } : {}) },
      };
    case "smart_link_ref":
      return { ...base, type: block.type, short_link_id: block.short_link_id, payload: {} };
    case "header":
    case "text":
      return { ...base, type: block.type, payload: { text: block.text } };
    case "image":
      return {
        ...base,
        type: block.type,
        payload: {
          image_url: block.image_url,
          alt: block.alt,
          ...(block.link_url ? { link_url: block.link_url } : {}),
        },
      };
    case "video_embed":
      return {
        ...base,
        type: block.type,
        payload: { provider: block.provider, video_url: block.video_url },
      };
    case "collection":
    case "product":
    case "form":
      return {
        ...base, type: block.type, title: block.title,
        ...(block.type === "product" ? { url: block.url } : {}),
        payload: { description: block.description, ...(block.type === "collection" ? { links: block.links } : {}) },
      };
    case "social_icons":
    case "divider":
      return { ...base, type: block.type, payload: {} };
  }
}
type BioProfilePatch = {
  username?: string;
  display_name?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  header?: BioDraft["header"] | null;
  seo_title?: string | null;
  seo_description?: string | null;
  social_icons?: Omit<BioDraft["socials"][number], "id">[];
  theme?: { preset: BioThemeId; overrides: Obj };
  status?: BioProfile["status"];
};

type BioDocumentSave = {
  version: string | null;
  profile: BioProfilePatch;
  blocks?: (ReturnType<typeof blockPayload> & { id?: number })[];
};

export function profilePayload(d: BioDraft, base: BioProfile | null): BioProfilePatch {
  const payload: BioProfilePatch = {
    username: d.username,
    display_name: d.display_name || null,
    bio: d.bio || null,
    avatar_url: d.avatar_url || null,
    seo_title: d.seo_title || null,
    seo_description: d.seo_description || null,
    social_icons: d.socials.map(({ platform, url }) => ({ platform, url })),
  };
  if (base) {
    for (const key of [
      "username",
      "display_name",
      "bio",
      "avatar_url",
      "seo_title",
      "seo_description",
    ] as const) {
      if (d[key] === base.draft[key]) {
        delete payload[key];
      }
    }
    if (
      JSON.stringify(payload.social_icons) ===
      JSON.stringify(base.draft.socials.map(({ platform, url }) => ({ platform, url })))
    ) {
      delete payload.social_icons;
    }
  }
  if (JSON.stringify(d.header) !== JSON.stringify(base?.draft.header)) {
    payload.header = d.header ?? null;
  }
  const samePreset = base?.draft.preset === d.preset;
  const overrides = d.themeOverrides ?? (samePreset ? base.overrides : {});
  if (!samePreset || JSON.stringify(overrides) !== JSON.stringify(base.overrides)) {
    payload.theme = { preset: d.preset, overrides };
  }
  if (!base) {
    payload.status = "draft";
  }
  return payload;
}
export class BioWriteConflict extends Error {}

async function saveDocument(body: BioDocumentSave, signal: AbortSignal): Promise<BioProfile> {
  try {
    return await resource("/bio/document", parseProfile, {
      method: "PUT",
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 409 &&
      error.message.startsWith("Your bio page changed elsewhere.")
    ) {
      throw new BioWriteConflict(error.message);
    }
    throw error;
  }
}

export function saveBioDraft(
  draft: BioDraft,
  base: BioProfile | null,
  publish: boolean,
  signal: AbortSignal,
): Promise<BioProfile> {
  const profile = profilePayload(draft, base);
  if (publish) {
    profile.status = "published";
  }
  return saveDocument(
    {
      version: base?.version ?? null,
      profile,
      blocks: draft.blocks.map((block) => ({
        ...blockPayload(block),
        ...(/^\d+$/.test(block.id) ? { id: Number(block.id) } : {}),
      })),
    },
    signal,
  );
}

export const setBioStatus = (
  status: "draft" | "published",
  base: BioProfile,
  signal: AbortSignal,
) => saveDocument({ version: base.version, profile: { status } }, signal);


export async function uploadBioImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a JPG, PNG or WebP image up to 5 MB.");
  }
  return resource("/bio/media", (raw) => {
    const url = new URL(str(object(raw).url));
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("Invalid image URL.");
    return url.href;
  }, { method: "POST", headers: { "Content-Type": file.type }, body: file });
}
