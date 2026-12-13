import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Folder,
  FolderKanban,
  FolderOpen,
  Link2,
  ListFilter,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { filterCampaigns } from "./campaigns-model";
import type { CampaignFilter, CampaignSort } from "./campaigns-model";
import { deleteCampaign, saveCampaign } from "@/lib/campaigns-client";
import type { CampaignMembershipChanges, CampaignOut } from "@/lib/campaigns-client";
import { BrandLoader, BrandSpinner } from "@/components/ui/brand-loader";
import { CampaignEditor } from "./CampaignEditor";
export { CampaignEditor } from "./CampaignEditor";
import { useCampaignData } from "./use-campaign-data";

type Props = { verified: boolean; onNavigate: (path: string) => void };

const formatDate = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function CampaignsPage({ verified, onNavigate }: Props) {
  const {
    campaigns: campaignQuery,
    summary: summaryQuery,
    refresh,
    retryCampaigns,
    retrySummary,
  } = useCampaignData();
  const campaigns = campaignQuery.status === "ready" ? campaignQuery.data : [];
  const summary = summaryQuery.status === "ready" ? summaryQuery.data : undefined;
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<{ campaign?: CampaignOut; key: number } | null>(null);
  const editorVersion = useRef(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CampaignFilter>("all");
  const [sort, setSort] = useState<CampaignSort>("newest");
  const [removeId, setRemoveId] = useState<number | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const mounted = useRef(false);
  const rows = filterCampaigns(campaigns, summary?.byCampaign, query, filter, sort);
  const filtered = Boolean(query.trim()) || (summary !== undefined && filter !== "all");
  const canWrite = verified && campaignQuery.status === "ready" && !busy;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function openEditor(id?: number) {
    if (!canWrite) {
      return;
    }
    const campaign = id === undefined ? undefined : campaigns.find((item) => item.id === id);
    if (id !== undefined && !campaign) {
      return;
    }
    setRemoveId(null);
    setEditor({ campaign, key: ++editorVersion.current });
    requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ block: "nearest" });
      editorRef.current?.querySelector("input")?.focus();
    });
  }

  async function save(name: string, changes: CampaignMembershipChanges) {
    if (!canWrite || lock.current || !editor) {
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await saveCampaign(editor.campaign ?? null, name, changes);
      if (!mounted.current) {
        return;
      }
      toast.success("Campaign saved");
      setEditor(null);
      setQuery("");
      setFilter("all");
    } catch (cause) {
      if (mounted.current) {
        toast.error(
          "Could not save campaign",
          cause instanceof Error ? cause.message : "Please try again.",
        );
      }
    } finally {
      lock.current = false;
      if (mounted.current) {
        refresh();
        setBusy(false);
      }
    }
  }

  async function remove(id: number) {
    if (!canWrite || lock.current) {
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await deleteCampaign(id);
      if (!mounted.current) {
        return;
      }
      setRemoveId(null);
      if (editor?.campaign?.id === id) {
        setEditor(null);
      }
      toast.success("Campaign removed", "Its links are still available and are now ungrouped.");
    } catch (cause) {
      if (mounted.current) {
        toast.error(
          "Could not remove campaign",
          cause instanceof Error ? cause.message : "Please try again.",
        );
      }
    } finally {
      lock.current = false;
      if (mounted.current) {
        refresh();
        setBusy(false);
      }
    }
  }

  const metrics = [
    {
      title: "Campaigns",
      value: campaignQuery.status === "ready" ? campaigns.length : "—",
      icon: FolderKanban,
      tint: "bg-[#edf3ff] text-primary",
      description: "Groups in your account",
    },
    {
      title: "Grouped links",
      value: summary?.grouped ?? "—",
      icon: Link2,
      tint: "bg-[#edf7f4] text-[#317c60]",
      description: "Assigned to a campaign",
    },
    {
      title: "Ungrouped links",
      value: summary?.ungrouped ?? "—",
      icon: FolderOpen,
      tint: "bg-[#f3effc] text-[#7754b3]",
      description: "Ready to organize",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
            Your workspace
          </p>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">
            Campaigns
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Keep every launch, partnership and content series organized in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!editor && (
            <Button variant="outline" onClick={() => onNavigate("/dashboard/links")}>
              Smart links <ArrowRight />
            </Button>
          )}
          <Button
            size="lg"
            className="rounded-lg"
            disabled={!canWrite}
            onClick={() => openEditor()}
          >
            <Plus /> New campaign
          </Button>
        </div>
      </div>
      <Card className="gap-0 overflow-hidden border-[#dce5fa] bg-[#f5f8ff] py-0 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#d9e5ff] bg-white text-primary">
              <FolderKanban size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold">One campaign. Every related link.</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Keep collaborations, content drops and promotions together so their performance can
                be measured as a group.
              </p>
            </div>
          </div>
          <Badge variant="outline" className="border-[#d8e4ff] bg-white text-primary">
            Live campaigns
          </Badge>
        </CardContent>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(({ title, value, icon: Icon, tint, description }) => (
          <Card key={title} className="gap-3 py-4 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between gap-2 px-4">
              <CardTitle className="text-sm font-medium">{title}</CardTitle>
              <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tint}`}>
                <Icon size={18} />
              </span>
            </CardHeader>
            <CardContent className="px-4">
              <p className="font-display text-3xl leading-none font-semibold tracking-tight">
                {value}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      {!verified && (
        <p className="text-sm text-muted-foreground">
          Verify your email before managing campaigns.
        </p>
      )}
      <div ref={editorRef}>
        {editor && (
          <CampaignEditor
            key={editor.key}
            busy={busy}
            blocked={!canWrite}
            campaign={editor.campaign}
            campaigns={campaigns}
            onSave={save}
            onClose={() => setEditor(null)}
          />
        )}
      </div>
      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <CardTitle className="font-display text-lg tracking-tight">Your campaigns</CardTitle>
            <CardDescription className="mt-1.5 text-xs">
              Manage and organize your saved campaigns.
            </CardDescription>
          </div>
          <Badge variant="secondary">
            {campaignQuery.status === "ready" ? campaigns.length : "—"} total
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="relative min-w-[150px] flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label="Search campaigns"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search campaigns..."
              className="pl-9"
            />
          </div>
          <ListFilter size={16} className="hidden text-muted-foreground sm:block" />
          <NativeSelect
            disabled={!summary}
            aria-label="Filter campaigns"
            value={summary ? filter : "all"}
            onChange={(event) => setFilter(event.target.value as CampaignFilter)}
          >
            <NativeSelectOption value="all">All campaigns</NativeSelectOption>
            <NativeSelectOption value="with-links">With links</NativeSelectOption>
            <NativeSelectOption value="empty">Empty campaigns</NativeSelectOption>
          </NativeSelect>
          <NativeSelect
            aria-label="Sort campaigns"
            value={sort}
            onChange={(event) => setSort(event.target.value as CampaignSort)}
          >
            <NativeSelectOption value="newest">Newest first</NativeSelectOption>
            <NativeSelectOption value="oldest">Oldest first</NativeSelectOption>
            <NativeSelectOption value="name">Name A–Z</NativeSelectOption>
          </NativeSelect>
        </CardContent>
        <Table
          aria-label="Campaigns"
          aria-busy={campaignQuery.status === "loading"}
          className="min-w-[680px]"
        >
          <TableHeader className="bg-[#fafbfc]">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[38%] px-4 text-xs text-muted-foreground sm:px-5">
                Campaign
              </TableHead>
              <TableHead className="text-xs text-muted-foreground">Links</TableHead>
              <TableHead className="text-xs text-muted-foreground">Clicks (30d)</TableHead>
              <TableHead className="text-xs text-muted-foreground">Created</TableHead>
              <TableHead className="pr-4 text-right text-xs text-muted-foreground sm:pr-5">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((campaign) => {
              const count = summary ? (summary.byCampaign.get(campaign.id)?.count ?? 0) : "—";
              return (
                <TableRow key={campaign.id}>
                  <TableCell className="max-w-[280px] px-4 py-4 sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#e1e7f2] bg-[#f5f8ff] text-primary">
                        <Folder size={18} />
                      </span>
                      <span className="min-w-0">
                        <span
                          className="block truncate text-sm font-semibold"
                          title={campaign.name}
                        >
                          {campaign.name}
                        </span>
                        <span className="mt-1 block text-[11px] text-muted-foreground">
                          Saved campaign
                        </span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="gap-1.5">
                      <Link2 />
                      {count}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {summary
                      ? (summary.byCampaign.get(campaign.id)?.clicks ?? 0).toLocaleString()
                      : "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate.format(new Date(campaign.created_at))}
                  </TableCell>
                  <TableCell className="pr-4 sm:pr-5">
                    <div className="flex justify-end gap-1">
                      {removeId === campaign.id ? (
                        <>
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={!canWrite}
                            onClick={() => void remove(campaign.id)}
                          >
                            {busy ? (
                              <>
                                <BrandSpinner size="sm" /> Removing…
                              </>
                            ) : (
                              "Remove"
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => setRemoveId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Edit name and linked links"
                            aria-label={`Manage ${campaign.name}`}
                            disabled={!canWrite}
                            onClick={() => openEditor(campaign.id)}
                          >
                            <Pencil /> Manage
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Remove campaign (links will be ungrouped)"
                            aria-label={`Remove ${campaign.name}`}
                            className="hover:text-destructive"
                            disabled={!canWrite}
                            onClick={() => setRemoveId(campaign.id)}
                          >
                            <Trash2 />
                          </Button>
                        </>
                      )}
                    </div>
                    {removeId === campaign.id && (
                      <p className="mt-1 text-right text-[10px] text-muted-foreground">
                        Links will be kept.
                      </p>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {!rows.length && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="p-0" />
              </TableRow>
            )}
          </TableBody>
        </Table>
        {campaignQuery.status === "loading" && <BrandLoader label="Loading campaigns…" />}
        {campaignQuery.status === "error" && (
          <div className="flex items-center justify-between gap-3 px-4 py-4 text-sm text-muted-foreground">
            <span>{campaignQuery.message}</span>
            <Button disabled={busy} variant="outline" onClick={retryCampaigns}>
              Retry
            </Button>
          </div>
        )}
        {campaignQuery.status === "ready" && summaryQuery.status === "loading" && (
          <div className="flex items-center gap-2 px-4 py-3 text-xs text-muted-foreground">
            <BrandLoader variant="inline" label="Loading link totals…" /> Loading link totals…
          </div>
        )}
        {campaignQuery.status === "ready" && summaryQuery.status === "error" && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-muted-foreground">
            <span>Link totals unavailable. Campaign editing is still available.</span>
            <Button disabled={busy} variant="outline" onClick={retrySummary}>
              Retry totals
            </Button>
          </div>
        )}
        {!rows.length && campaignQuery.status === "ready" && (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 px-4 py-10 text-center">
            <span className="grid size-12 place-items-center rounded-xl border border-border bg-[#f5f8ff] text-primary">
              <FolderKanban size={23} />
            </span>
            <h2 className="font-display text-lg font-semibold tracking-tight">
              {filtered ? "No matching campaigns" : "Make your first campaign"}
            </h2>
            <p className="max-w-sm text-xs leading-5 text-muted-foreground">
              {filtered
                ? "Try a different name or clear your filters."
                : "Create a campaign to organize all the links around your next big idea."}
            </p>
            {filtered ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button disabled={!canWrite} onClick={() => openEditor()}>
                <Plus /> New campaign
              </Button>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>
            {campaignQuery.status === "ready" ? rows.length : "—"} campaign
            {rows.length === 1 ? "" : "s"} displayed
          </span>
          <span>Current link membership</span>
        </div>
      </Card>
      <Card className="gap-0 py-0 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-[#f5f8ff] text-primary">
              <BarChart3 size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold">Campaign performance</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Rolling 30-day clicks reflect current link membership. Detailed reports will arrive
                with analytics integration.
              </p>
            </div>
          </div>
          <Badge variant="outline">Awaiting live data</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
