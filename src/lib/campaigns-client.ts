import { resource } from "./resource-client";
import { isRecord, isPositiveId, isTimestamp } from "./response-validation";
import { iterateLinkPages } from "./links-client";

export type CampaignOut = { id: number; name: string; created_at: string };
export function parseCampaign(value: unknown): CampaignOut {
  if (
    !isRecord(value) ||
    !isPositiveId(value.id) ||
    typeof value.name !== "string" ||
    !value.name.trim() ||
    !isTimestamp(value.created_at)
  ) {
    throw new Error("Invalid campaign response.");
  }
  return { id: value.id, name: value.name, created_at: value.created_at };
}
export const listCampaigns = (signal?: AbortSignal) =>
  resource(
    "/campaigns",
    (value) => {
      if (!Array.isArray(value)) {
        throw new Error("Invalid campaign list.");
      }
      return value.map(parseCampaign);
    },
    { signal },
  );
export const deleteCampaign = (id: number) =>
  resource(
    `/campaigns/${id}`,
    (value) => {
      if (value !== undefined) {
        throw new Error("Unexpected deletion response.");
      }
    },
    { method: "DELETE" },
  );

export type CampaignLinkSummary = { count: number; clicks: number };
export type CampaignSummary = {
  grouped: number;
  ungrouped: number;
  byCampaign: ReadonlyMap<number, CampaignLinkSummary>;
};

export async function loadCampaignSummary(signal?: AbortSignal): Promise<CampaignSummary> {
  const byCampaign = new Map<number, CampaignLinkSummary>();
  const seen = new Set<number>();
  let grouped = 0;
  let ungrouped = 0;

  for await (const links of iterateLinkPages(signal)) {
    for (const link of links) {
      if (link.status === "deleted" || seen.has(link.id)) {
        continue;
      }
      seen.add(link.id);
      if (link.campaign_id === null) {
        ungrouped++;
        continue;
      }
      grouped++;
      const previous = byCampaign.get(link.campaign_id) ?? { count: 0, clicks: 0 };
      byCampaign.set(link.campaign_id, {
        count: previous.count + 1,
        clicks: previous.clicks + link.total_clicks_30d,
      });
    }
  }
  return { grouped, ungrouped, byCampaign };
}

export type CampaignMembershipChanges = { add_link_ids: number[]; remove_link_ids: number[] };

export function saveCampaign(
  current: CampaignOut | null,
  name: string,
  changes: CampaignMembershipChanges,
) {
  return resource(current ? `/campaigns/${current.id}` : "/campaigns", parseCampaign, {
    method: current ? "PATCH" : "POST",
    body: JSON.stringify({
      name,
      add_link_ids: changes.add_link_ids,
      ...(current && { remove_link_ids: changes.remove_link_ids }),
    }),
  });
}
