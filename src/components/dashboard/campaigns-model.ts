import type { LinkOut } from "@/lib/links-client";
import type {
  CampaignLinkSummary,
  CampaignMembershipChanges,
  CampaignOut,
} from "@/lib/campaigns-client";

export type CampaignFilter = "all" | "with-links" | "empty";
export type CampaignSort = "newest" | "oldest" | "name";

export function validateCampaignName(name: string, campaigns: CampaignOut[], editingId?: number) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80) {
    return { ok: false as const, message: "Enter a campaign name between 1 and 80 characters." };
  }
  if (campaigns.some((campaign) => campaign.id !== editingId && campaign.name === trimmed)) {
    return { ok: false as const, message: "A campaign already uses that name." };
  }
  return { ok: true as const, name: trimmed };
}

export function filterCampaigns(
  campaigns: CampaignOut[],
  summary: ReadonlyMap<number, CampaignLinkSummary> | undefined,
  query: string,
  filter: CampaignFilter,
  sort: CampaignSort,
) {
  const term = query.trim().toLocaleLowerCase();
  return campaigns
    .filter((campaign) => {
      const count = summary?.get(campaign.id)?.count ?? 0;
      return (
        campaign.name.toLocaleLowerCase().includes(term) &&
        (!summary || filter === "all" || (filter === "with-links" ? count > 0 : count === 0))
      );
    })
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "oldest"
          ? a.created_at.localeCompare(b.created_at)
          : b.created_at.localeCompare(a.created_at),
    );
}

export function isCampaignMember(link: LinkOut, campaignId?: number) {
  return campaignId !== undefined && link.campaign_id === campaignId;
}

// Store explicit edits, not a list of every member in the account.
export function changeMembership(
  previous: ReadonlyMap<number, boolean>,
  link: LinkOut,
  checked: boolean,
  campaignId?: number,
) {
  const next = new Map(previous);
  if (checked === isCampaignMember(link, campaignId)) {
    next.delete(link.id);
  } else {
    next.set(link.id, checked);
  }
  return next;
}

export function membershipChanges(edits: ReadonlyMap<number, boolean>): CampaignMembershipChanges {
  const add_link_ids: number[] = [];
  const remove_link_ids: number[] = [];
  for (const [id, selected] of edits) {
    (selected ? add_link_ids : remove_link_ids).push(id);
  }
  return { add_link_ids, remove_link_ids };
}
