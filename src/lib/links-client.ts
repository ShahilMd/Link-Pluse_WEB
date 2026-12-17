import { resource } from "./resource-client";
import {
  isRecord,
  isPositiveId,
  isNullableString,
  isHttpUrl,
  isTimestamp,
  isNonNegativeInteger,
} from "./response-validation";
import type { LinkDraftFields } from "@/components/dashboard/smart-links-model";

export type LinkOut = {
  id: number;
  short_code: string;
  short_url: string;
  original_url: string;
  title: string | null;
  campaign_id: number | null;
  status: "active" | "disabled" | "deleted";
  deep_link_enabled: boolean;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  created_at: string;
  updated_at: string;
  total_clicks_30d: number;
};
export type LinkPage = { items: LinkOut[]; next_cursor: string | null };

function isLinkStatus(value: unknown): value is LinkOut["status"] {
  return value === "active" || value === "disabled" || value === "deleted";
}

export function parseLink(value: unknown): LinkOut {
  if (
    !isRecord(value) ||
    !isPositiveId(value.id) ||
    typeof value.short_code !== "string" ||
    !isHttpUrl(value.short_url) ||
    !isHttpUrl(value.original_url) ||
    !isNullableString(value.title) ||
    !(value.campaign_id === null || isPositiveId(value.campaign_id)) ||
    !isLinkStatus(value.status) ||
    typeof value.deep_link_enabled !== "boolean" ||
    !isNullableString(value.og_title) ||
    !isNullableString(value.og_description) ||
    !isNullableString(value.og_image) ||
    !isTimestamp(value.created_at) ||
    !isTimestamp(value.updated_at) ||
    !isNonNegativeInteger(value.total_clicks_30d)
  ) {
    throw new Error("Invalid link response.");
  }

  return {
    id: value.id,
    short_code: value.short_code,
    short_url: value.short_url,
    original_url: value.original_url,
    title: value.title,
    campaign_id: value.campaign_id,
    status: value.status,
    deep_link_enabled: value.deep_link_enabled,
    og_title: value.og_title,
    og_description: value.og_description,
    og_image: value.og_image,
    created_at: value.created_at,
    updated_at: value.updated_at,
    total_clicks_30d: value.total_clicks_30d,
  };
}

export function parseLinkPage(value: unknown): LinkPage {
  if (
    !isRecord(value) ||
    !Array.isArray(value.items) ||
    !(
      value.next_cursor === null ||
      (typeof value.next_cursor === "string" && value.next_cursor.length > 0)
    )
  ) {
    throw new Error("Invalid link list response.");
  }
  return { items: value.items.map(parseLink), next_cursor: value.next_cursor };
}

export function listLinks(
  cursor: string | null,
  signal?: AbortSignal,
  filters: { q?: string; status?: string; limit?: number; campaignId?: number } = {},
) {
  const params = new URLSearchParams({ limit: String(filters.limit ?? 100) });
  if (cursor) {
    params.set("cursor", cursor);
  }
  if (filters.q) {
    params.set("q", filters.q);
  }
  if (filters.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters.campaignId !== undefined) {
    params.set("campaign_id", String(filters.campaignId));
  }
  return resource(`/links?${params}`, parseLinkPage, { signal });
}
export const getLink = (id: number, signal?: AbortSignal) =>
  resource(`/links/${id}`, parseLink, { signal });

/** Traverse bounded pages without holding the creator's complete link inventory. */
export async function* iterateLinkPages(signal?: AbortSignal) {
  const seen = new Set<string>();
  let cursor: string | null = null;
  for (let page = 0; page < 100; page++) {
    signal?.throwIfAborted();
    const result = await listLinks(cursor, signal);
    yield result.items;
    cursor = result.next_cursor;
    if (cursor === null) {
      return;
    }
    if (seen.has(cursor)) {
      throw new Error("Invalid pagination: repeated link cursor.");
    }
    seen.add(cursor);
  }
  throw new Error("Too many links to calculate complete totals.");
}

export function linkPayload(fields: LinkDraftFields) {
  return {
    original_url: fields.original_url,
    title: fields.title || null,
    ...(fields.campaign_id !== undefined ? { campaign_id: fields.campaign_id } : {}),
    deep_link_enabled: fields.deep_link_enabled,
    og_title: fields.og_title || null,
    og_description: fields.og_description || null,
    og_image: fields.og_image || null,
  };
}
export const createLink = (fields: LinkDraftFields) =>
  resource("/links", parseLink, {
    method: "POST",
    body: JSON.stringify({ ...linkPayload(fields), alias: fields.alias || null }),
  });
export const updateLink = (id: number, fields: LinkDraftFields) =>
  resource(`/links/${id}`, parseLink, {
    method: "PATCH",
    body: JSON.stringify(linkPayload(fields)),
  });
export const changeLinkStatus = (id: number, active: boolean) =>
  resource(`/links/${id}/${active ? "activate" : "deactivate"}`, parseLink, { method: "POST" });
export const deleteLink = (id: number) =>
  resource(
    `/links/${id}`,
    (v) => {
      if (v !== undefined) {
        throw new Error("Unexpected deletion response.");
      }
    },
    { method: "DELETE" },
  );
