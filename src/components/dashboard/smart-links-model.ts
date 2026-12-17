import { parseDraftUrl } from "./overview-model";

export type LinkDraftFields = {
  original_url: string;
  title: string;
  alias: string;
  deep_link_enabled: boolean;
  og_title: string;
  og_description: string;
  og_image: string;
  campaign_id?: number | null;
};

export type LinkDraft = LinkDraftFields & {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Local UI grouping; not a backend campaign_id. */
  campaignDraftId?: string;
};

export function emptyLinkDraft(destination = ""): LinkDraftFields {
  return {
    original_url: destination,
    title: "",
    alias: "",
    deep_link_enabled: true,
    og_title: "",
    og_description: "",
    og_image: "",
  };
}

const RESERVED_ALIASES = new Set([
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
]);

export type LinkDraftValidation =
  | { ok: true; fields: LinkDraftFields }
  | { ok: false; field: keyof LinkDraftFields; message: string };

export function validateLinkDraft(input: LinkDraftFields): LinkDraftValidation {
  const destination = parseDraftUrl(input.original_url);
  if (!destination) {
    return {
      ok: false,
      field: "original_url",
      message: "Enter a valid HTTP or HTTPS destination, without credentials.",
    };
  }
  const alias = input.alias.trim().toLowerCase();
  if (alias && (!/^[a-z0-9-]{3,12}$/.test(alias) || RESERVED_ALIASES.has(alias))) {
    return {
      ok: false,
      field: "alias",
      message: "Use 3–12 letters, digits or hyphens, excluding reserved names.",
    };
  }
  for (const [field, max] of [
    ["title", 120],
    ["og_title", 200],
    ["og_description", 300],
  ] as const) {
    if (input[field].trim().length > max) {
      return { ok: false, field, message: `Maximum ${max} characters for this field.` };
    }
  }
  const image = input.og_image.trim();
  const imageUrl = image ? parseDraftUrl(image) : "";
  if (imageUrl === null) {
    return {
      ok: false,
      field: "og_image",
      message: "Enter a valid HTTP or HTTPS image URL, without credentials.",
    };
  }
  return {
    ok: true,
    fields: {
      ...input,
      original_url: destination,
      title: input.title.trim(),
      alias,
      og_title: input.og_title.trim(),
      og_description: input.og_description.trim(),
      og_image: imageUrl,
    },
  };
}

export type RoutingFilter = "all" | "smart" | "web";
export type LinkSort = "newest" | "oldest" | "name";
export type StatusFilter = "all" | "active" | "disabled";

export type LinkListRow = {
  id: string;
  source: "draft" | "example" | "live";
  clicks?: number;
  title: string;
  destination: string;
  shortLabel: string;
  smart: boolean;
  status: "draft" | "active" | "disabled";
  date: string;
};

export function draftToRow(draft: LinkDraft): LinkListRow {
  return {
    id: draft.id,
    source: "draft",
    title: draft.title || new URL(draft.original_url).hostname,
    destination: draft.original_url,
    shortLabel: draft.alias ? `Requested alias: ${draft.alias}` : "Short URL not assigned",
    smart: draft.deep_link_enabled,
    status: "draft",
    date: draft.updatedAt,
  };
}

/** Only rendered after the creator opts into the example table. Not real links. */
export const EXAMPLE_LINKS: LinkListRow[] = [
  {
    id: "example-video",
    source: "example",
    title: "Latest video",
    destination: "https://www.youtube.com/watch?v=example",
    shortLabel: "lp.example/new-video",
    smart: true,
    status: "active",
    date: "2026-11-25T10:00:00Z",
  },
  {
    id: "example-playlist",
    source: "example",
    title: "My playlist",
    destination: "https://open.spotify.com/playlist/example",
    shortLabel: "lp.example/playlist",
    smart: true,
    status: "active",
    date: "2026-11-23T10:00:00Z",
  },
  {
    id: "example-blog",
    source: "example",
    title: "Creator newsletter",
    destination: "https://example.com/newsletter",
    shortLabel: "lp.example/news",
    smart: false,
    status: "disabled",
    date: "2026-11-20T10:00:00Z",
  },
];

export function filterLinkRows(
  rows: LinkListRow[],
  query: string,
  routing: RoutingFilter,
  sort: LinkSort,
  status: StatusFilter = "all",
) {
  const term = query.trim().toLocaleLowerCase();
  return rows
    .filter(
      (row) =>
        (status === "all" || row.status === status) &&
        (routing === "all" || (routing === "smart" ? row.smart : !row.smart)) &&
        (!term ||
          [row.title, row.destination, row.shortLabel].some((value) =>
            value.toLocaleLowerCase().includes(term),
          )),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title)
        : sort === "oldest"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
    );
}

/** A local suggestion, not an availability reservation. Server enforces uniqueness. */
export function generateLinkAlias(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const values = new Uint8Array(8);
  crypto.getRandomValues(values);
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
}
