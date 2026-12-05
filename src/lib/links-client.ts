import { resource } from "./resource-client";
import type { LinkDraftFields } from "@/components/dashboard/smart-links-model";

export type LinkOut = {
  id: number; short_code: string; short_url: string; original_url: string;
  title: string | null; campaign_id: number | null; status: "active" | "disabled" | "deleted";
  deep_link_enabled: boolean; og_title: string | null; og_description: string | null; og_image: string | null;
  created_at: string; updated_at: string; total_clicks_30d: number;
};
export type LinkPage = { items: LinkOut[]; next_cursor: string | null };

const stringOrNull = (v: unknown) => v === null || typeof v === "string";
const positiveId = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const httpURL = (v: unknown) => {
  if (typeof v !== "string") return false;
  try { const u = new URL(v); return ["http:", "https:"].includes(u.protocol) && !u.username && !u.password; }
  catch { return false; }
};
export function parseLink(value: unknown): LinkOut {
  if (!value || typeof value !== "object") throw new Error("Invalid link response.");
  const v = value as Record<string, unknown>;
  if (!positiveId(v.id) || typeof v.short_code !== "string" || !httpURL(v.short_url) || !httpURL(v.original_url) ||
      !stringOrNull(v.title) || !(v.campaign_id === null || positiveId(v.campaign_id)) ||
      typeof v.status !== "string" || !["active","disabled","deleted"].includes(v.status) || typeof v.deep_link_enabled !== "boolean" ||
      !stringOrNull(v.og_title) || !stringOrNull(v.og_description) || !stringOrNull(v.og_image) ||
      typeof v.created_at !== "string" || !Number.isFinite(Date.parse(v.created_at)) ||
      typeof v.updated_at !== "string" || !Number.isFinite(Date.parse(v.updated_at)) ||
      typeof v.total_clicks_30d !== "number" || !Number.isSafeInteger(v.total_clicks_30d) || v.total_clicks_30d < 0) throw new Error("Invalid link response.");
  return v as LinkOut;
}
export function parseLinkPage(value: unknown): LinkPage {
  if (!value || typeof value !== "object") throw new Error("Invalid link list response.");
  const v = value as Record<string, unknown>;
  if (!Array.isArray(v.items) || !(v.next_cursor === null || (typeof v.next_cursor === "string" && v.next_cursor.length > 0))) throw new Error("Invalid link list response.");
  return { items: v.items.map(parseLink), next_cursor: v.next_cursor as string | null };
}
export function listLinks(cursor: string | null, signal?: AbortSignal, filters: { q?: string; status?: string; limit?: number; campaignId?: number } = {}) {
  const params = new URLSearchParams({ limit: String(filters.limit ?? 100) });
  if (cursor) params.set("cursor", cursor);
  if (filters.q) params.set("q", filters.q);
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.campaignId !== undefined) params.set("campaign_id", String(filters.campaignId));
  return resource(`/links?${params}`, parseLinkPage, { signal });
}
export const getLink = (id: number, signal?: AbortSignal) => resource(`/links/${id}`, parseLink, { signal });

/** Traverse bounded pages without holding the creator's complete link inventory. */
export async function* iterateLinkPages(signal?: AbortSignal) {
  const seen = new Set<string>();
  let cursor: string | null = null;
  for (let page = 0; page < 100; page++) {
    signal?.throwIfAborted();
    const result = await listLinks(cursor, signal);
    yield result.items;
    cursor = result.next_cursor;
    if (cursor === null) return;
    if (seen.has(cursor)) throw new Error("Invalid pagination: repeated link cursor.");
    seen.add(cursor);
  }
  throw new Error("Too many links to calculate complete totals.");
}

export function linkPayload(fields: LinkDraftFields) {
  return { original_url: fields.original_url, title: fields.title || null, deep_link_enabled: fields.deep_link_enabled, og_title: fields.og_title || null, og_description: fields.og_description || null, og_image: fields.og_image || null };
}
export const createLink = (fields: LinkDraftFields) => resource("/links", parseLink, { method: "POST", body: JSON.stringify({ ...linkPayload(fields), alias: fields.alias || null }) });
export const updateLink = (id: number, fields: LinkDraftFields) => resource(`/links/${id}`, parseLink, { method: "PATCH", body: JSON.stringify(linkPayload(fields)) });
export const changeLinkStatus = (id: number, active: boolean) => resource(`/links/${id}/${active ? "activate" : "deactivate"}`, parseLink, { method: "POST" });
export const deleteLink = (id: number) => resource(`/links/${id}`, v => { if (v !== undefined) throw new Error("Unexpected deletion response."); }, { method: "DELETE" });
