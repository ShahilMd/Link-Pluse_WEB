import { listCampaigns, loadCampaignSummary } from "@/lib/campaigns-client";
import { useResourceQuery } from "@/lib/hooks/use-resource-query";

export function useCampaignData() {
  const campaigns = useResourceQuery("campaigns", listCampaigns);
  const summary = useResourceQuery("campaign-summary", loadCampaignSummary);

  return {
    campaigns: campaigns.query,
    summary: summary.query,
    retryCampaigns: campaigns.refresh,
    retrySummary: summary.refresh,
    refresh: () => {
      campaigns.refresh();
      summary.refresh();
    },
  };
}
