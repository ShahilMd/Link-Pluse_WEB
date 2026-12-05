import { useEffect, useRef, useState } from "react";
import { listCampaigns, loadCampaignSummary } from "@/lib/campaigns-client";

type Query<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

function useCampaignQuery<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [query, setQuery] = useState<Query<T>>({ status: "loading" });
  const [revision, setRevision] = useState(0);
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    const signal = controller.signal;

    load(signal).then(data => {
      if (!signal.aborted) setQuery({ status: "ready", data });
    }).catch(error => {
      if (!signal.aborted) setQuery({
        status: "error",
        message: error instanceof Error ? error.message : "Could not load campaign data.",
      });
    });

    return () => controller.abort();
  }, [load, revision]);

  function refresh() {
    active.current?.abort();
    setQuery({ status: "loading" });
    setRevision(value => value + 1);
  }

  return { query, refresh };
}

export function useCampaignData() {
  const campaigns = useCampaignQuery(listCampaigns);
  const summary = useCampaignQuery(loadCampaignSummary);

  return {
    campaigns: campaigns.query,
    summary: summary.query,
    retryCampaigns: campaigns.refresh,
    retrySummary: summary.refresh,
    refresh: () => { campaigns.refresh(); summary.refresh(); },
  };
}
