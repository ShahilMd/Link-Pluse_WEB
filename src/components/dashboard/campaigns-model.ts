import type { LinkDraft } from "./smart-links-model";

export type CampaignDraft = { id: string; name: string; createdAt: string };
export type CampaignFilter = "all" | "with-links" | "empty";
export type CampaignSort = "newest" | "oldest" | "name";

export function validateCampaignName(name: string, campaigns: CampaignDraft[], editingId?: string) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80) return { ok: false as const, message: "Enter a campaign name between 1 and 80 characters." };
  if (campaigns.some(campaign => campaign.id !== editingId && campaign.name === trimmed)) return { ok: false as const, message: "A campaign draft already uses that name." };
  return { ok: true as const, name: trimmed };
}

export function campaignLinkCount(links: LinkDraft[], id: string) {
  return links.filter(link => link.campaignDraftId === id).length;
}

/** One draft link belongs to at most one local campaign, just like the backend. */
export function assignCampaignLinks(links: LinkDraft[], campaignId: string, selectedIds: string[]) {
  const selected = new Set(selectedIds);
  return links.map(link => selected.has(link.id)
    ? { ...link, campaignDraftId: campaignId }
    : link.campaignDraftId === campaignId ? { ...link, campaignDraftId: undefined } : link);
}

export function ungroupCampaignLinks(links: LinkDraft[], campaignId: string) {
  return links.map(link => link.campaignDraftId === campaignId ? { ...link, campaignDraftId: undefined } : link);
}

export function filterCampaigns(campaigns: CampaignDraft[], links: LinkDraft[], query: string, filter: CampaignFilter, sort: CampaignSort) {
  const term = query.trim().toLocaleLowerCase();
  return campaigns.filter(campaign => {
    const count = campaignLinkCount(links, campaign.id);
    return campaign.name.toLocaleLowerCase().includes(term) && (filter === "all" || (filter === "with-links" ? count > 0 : count === 0));
  }).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
}
