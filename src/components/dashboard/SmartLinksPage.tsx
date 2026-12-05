import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, LockKeyhole, Globe2, Link2, ListFilter, Pencil, Plus, Search, Smartphone, Trash2, Pause, Play, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLoader, BrandSpinner } from "@/components/ui/brand-loader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { LinkDraftForm } from "./LinkDraftForm";
import { EXAMPLE_LINKS, filterLinkRows, type LinkDraftFields, type LinkListRow, type LinkSort, type RoutingFilter, type StatusFilter } from "./smart-links-model";

import { createLink, updateLink, deleteLink, changeLinkStatus, listLinks, type LinkOut, type LinkPage } from "@/lib/links-client";

type Props = {
  initialDestination: string;
  initialAlias?: string;
  defaultRouting: boolean;
  verified: boolean;
  onClearDestination: () => void;
};

type LinkEditor = { mode: "create" } | { mode: "edit"; link: LinkOut };

const exampleDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

function liveRow(link: LinkOut): LinkListRow {
  return { id: String(link.id), source: "live", title: link.title || new URL(link.original_url).hostname, destination: link.original_url, shortLabel: link.short_url, smart: link.deep_link_enabled, status: link.status === "active" ? "active" : "disabled", date: link.updated_at, clicks: link.total_clicks_30d };
}
function formFields(link: LinkOut): LinkDraftFields {
  return { original_url: link.original_url, title: link.title ?? "", alias: link.short_code, deep_link_enabled: link.deep_link_enabled, og_title: link.og_title ?? "", og_description: link.og_description ?? "", og_image: link.og_image ?? "" };
}

export function SmartLinksPage({ initialDestination, initialAlias = "", defaultRouting, verified, onClearDestination }: Props) {
  const [editor, setEditor] = useState<LinkEditor | null>((initialDestination || initialAlias) && verified ? { mode: "create" } : null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [routing, setRouting] = useState<RoutingFilter>("all");
  const [sort, setSort] = useState<LinkSort>("newest");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [preview, setPreview] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [page, setPage] = useState<LinkPage>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ kind: "save" | "delete" | "status"; id?: string } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const lock = useRef(false);
  const request = useRef<AbortController | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const current = editor?.mode === "edit" ? editor.link : undefined;
  const complete = preview || page?.next_cursor === null;
  const liveRows = (page?.items ?? []).filter(link => link.status !== "deleted").map(liveRow);
  const rows = preview ? filterLinkRows(EXAMPLE_LINKS, query, routing, sort, status) : complete ? filterLinkRows(liveRows, "", routing, sort) : liveRows;
  const filtered = Boolean(preview ? query.trim() : search) || routing !== "all" || status !== "all";

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    listLinks(null, controller.signal, { q: search, status }).then(data => {
      if (controller.signal.aborted) return;
      setPage(data); setLoading(false); setError(false);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setError(true); setLoading(false);
      toast.error("Could not load links", "Try refreshing your link list.");
    });
    return () => { controller.abort(); request.current?.abort(); };
  }, [search, status, refresh]);

  function reload(clear = false) {
    request.current?.abort();
    if (clear) setPage(undefined);
    setLoadingMore(false); setLoading(true); setError(false); setRefresh(value => value + 1);
  }
  function applySearch(value: string, selectedStatus: StatusFilter) {
    setSearch(value.trim()); setStatus(selectedStatus); setRemoveId(null); setRouting("all"); setSort("newest");
    reload(true);
  }
  async function loadMore() {
    if (!page?.next_cursor || loading || busy) return;
    const controller = new AbortController();
    request.current = controller;
    setLoadingMore(true); setLoading(true);
    try {
      const data = await listLinks(page.next_cursor, controller.signal, { q: search, status });
      if (controller.signal.aborted) return;
      setPage({ items: [...new Map([...page.items, ...data.items].map(link => [link.id, link])).values()], next_cursor: data.next_cursor });
      setError(false);
    } catch { if (!controller.signal.aborted) { setError(true); toast.error("Could not load more links"); } }
    finally { if (!controller.signal.aborted) { setLoading(false); setLoadingMore(false); } }
  }

  function startEditor(id?: string) {
    if (busy || (id === undefined && !verified)) return;
    const link = id === undefined ? undefined : page?.items.find(item => String(item.id) === id);
    if (id !== undefined && !link) return;
    setPreview(false);
    setEditor(link ? { mode: "edit", link } : { mode: "create" });
    setRemoveId(null);
    requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ block: "nearest" });
      editorRef.current?.querySelector("input")?.focus();
    });
  }

  function closeEditor() { setEditor(null); onClearDestination(); }

  async function mutate(action: () => Promise<void>, pending: NonNullable<typeof pendingAction>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setPendingAction(pending);
    try { await action(); }
    catch (error) { toast.error("Could not complete link action", error instanceof Error ? error.message : "Please try again."); }
    finally { lock.current = false; setBusy(false); setPendingAction(null); }
  }

  async function save(fields: LinkDraftFields) {
    await mutate(async () => {
      const result = current ? await updateLink(current.id, fields) : await createLink(fields);
      if (current) setPage(previous => previous ? { ...previous, items: previous.items.map(link => link.id === result.id ? result : link) } : previous);
      closeEditor();
      if (!current) {
        setQuery(result.short_code); applySearch(result.short_code, "all");
      } else reload();
      toast.success(current ? "Link updated" : "Smart link created", result.short_url);
    }, { kind: "save" });
  }
  async function copyDestination(row: LinkListRow) {
    try {
      await navigator.clipboard.writeText(row.shortLabel);
      setCopiedId(row.id);
      toast.success("Short link copied");
    } catch { toast.error("Could not copy", "Select the short URL and copy it manually."); }
  }
  function switchPreview(value: boolean) {
    if (busy) return;
    setPreview(value); setQuery(""); setRemoveId(null); setRouting("all"); setSort("newest");
    closeEditor(); applySearch("", "all");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">Your workspace</p>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">Smart links</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Create, organize, and manage the links that connect your audience.</p>
        </div>
        <Button size="lg" className="rounded-lg" disabled={!verified || busy} onClick={() => startEditor()}><Plus /> New link</Button>
      </div>


      {!verified && <p className="text-sm text-muted-foreground">Verify your email before creating a smart link.</p>}
      <div ref={editorRef}>
        {editor && <LinkDraftForm busy={busy} saving={pendingAction?.kind === "save"} defaultRouting={defaultRouting} key={current?.id ?? "new"} destination={initialDestination} initialAlias={initialAlias} shortUrl={current?.short_url} draft={current ? formFields(current) : undefined} onSave={save} onClose={closeEditor} />}
      </div>

      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <CardTitle className="font-display text-lg tracking-[-0.035em]">Your links</CardTitle>
            <CardDescription className="mt-1.5 text-xs">Manage your published short links.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-[#f8f9fb] p-1" role="group" aria-label="Choose link list">
            <Button size="sm" variant="ghost" disabled={busy} aria-pressed={!preview} onClick={() => switchPreview(false)} className={!preview ? "bg-white shadow-xs text-primary" : "text-muted-foreground"}>My links <Badge variant="secondary">{page?.items.length ?? "—"}{page?.next_cursor ? "+" : ""}</Badge></Button>
            <Button size="sm" variant="ghost" disabled={busy} aria-pressed={preview} onClick={() => switchPreview(true)} className={preview ? "bg-white shadow-xs text-primary" : "text-muted-foreground"}>Example preview</Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="relative min-w-[150px] flex-1">
            <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input disabled={busy} value={query} onChange={event => setQuery(event.target.value)} maxLength={120} onKeyDown={event => { if (event.key === "Enter" && !preview && !busy) applySearch(query, status); }} placeholder="Search title, destination or alias..." aria-label="Search links" className="pl-9" />
          </div>
          {!preview && <Button variant="outline" disabled={busy} onClick={() => applySearch(query, status)}>Search</Button>}<span className="hidden text-muted-foreground sm:inline"><ListFilter size={16} /></span>
          <NativeSelect disabled={!complete || busy} value={routing} onChange={event => setRouting(event.target.value as RoutingFilter)} aria-label="Filter by routing">
            <NativeSelectOption value="all">All routing</NativeSelectOption><NativeSelectOption value="smart">Smart routing</NativeSelectOption><NativeSelectOption value="web">Web redirect</NativeSelectOption>
          </NativeSelect>
          {<NativeSelect disabled={busy} value={status} onChange={event => { const value = event.target.value as StatusFilter; if (preview) setStatus(value); else applySearch(query, value); }} aria-label="Filter by status">
            <NativeSelectOption value="all">All statuses</NativeSelectOption><NativeSelectOption value="active">Active</NativeSelectOption><NativeSelectOption value="disabled">Disabled</NativeSelectOption>
          </NativeSelect>}
          <NativeSelect disabled={!complete || busy} value={sort} onChange={event => setSort(event.target.value as LinkSort)} aria-label="Sort links">
            <NativeSelectOption value="newest">Newest first</NativeSelectOption><NativeSelectOption value="oldest">Oldest first</NativeSelectOption><NativeSelectOption value="name">Name A–Z</NativeSelectOption>
          </NativeSelect>
        </CardContent>

        {preview && <div className="flex items-center justify-between gap-2 border-b border-border bg-[#f5f8ff] px-4 py-2.5 text-xs text-primary sm:px-5"><span>Illustrative sample rows — these are not your links or live redirects.</span><Badge variant="outline" className="border-[#d8e4ff] text-primary">Examples</Badge></div>}
        <div aria-busy={!preview && loading} className="min-w-0">
          <Table className="min-w-[850px]" aria-label={preview ? "Example smart links" : "Your smart links"}>
            <TableHeader className="bg-[#fafbfc]">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[37%] px-4 text-xs text-muted-foreground sm:px-5">Link</TableHead>
                <TableHead className="text-xs text-muted-foreground">Routing</TableHead>
                <TableHead className="text-xs text-muted-foreground">Status</TableHead>
                <TableHead className="text-xs text-muted-foreground">Clicks (30d)</TableHead>
                <TableHead className="text-xs text-muted-foreground">Updated</TableHead>
                <TableHead className="pr-4 text-right text-xs text-muted-foreground sm:pr-5">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(row => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-[340px] px-4 py-4 sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#e1e7f2] bg-[#f5f8ff] text-primary"><Link2 size={17} /></span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold" title={row.title}>{row.title}</p>
                        <p className="mt-1 truncate text-xs font-medium text-primary" title={row.shortLabel}>{row.shortLabel}</p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground" title={row.destination}>{row.destination}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline" className={row.smart ? "border-[#d8e4ff] bg-[#f1f6ff] text-primary" : "bg-white text-muted-foreground"}>{row.smart ? <Smartphone /> : <Globe2 />}{row.smart ? "Smart" : "Web"}</Badge></TableCell>
                  <TableCell><Badge variant="secondary" className={row.status === "active" ? "bg-[#edf7f0] text-[#15803d]" : row.status === "disabled" ? "bg-[#f2f2f3] text-[#666]" : "bg-[#fff6e6] text-[#9a6419]"}><span className="size-1.5 rounded-full bg-current" />{row.status === "active" ? "Active" : row.status === "disabled" ? "Disabled" : "Draft"}</Badge></TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{row.clicks === undefined ? "—" : row.clicks.toLocaleString()}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{exampleDate.format(new Date(row.date))}</TableCell>
                  <TableCell className="pr-4 sm:pr-5">
                    {row.source === "live" ? (
                      <div className="flex items-center justify-end gap-1">
                        {removeId === row.id ? <><Button variant="destructive" size="sm" disabled={busy || loading} onClick={() => void mutate(async () => { await deleteLink(Number(row.id)); if (current && String(current.id) === row.id) closeEditor(); setPage(previous => previous ? { ...previous, items: previous.items.filter(link => String(link.id) !== row.id) } : previous); setRemoveId(null); reload(); toast.success("Link deleted"); }, { kind: "delete", id: row.id })}>{pendingAction?.kind === "delete" && pendingAction.id === row.id ? <><BrandSpinner size="sm" /> Deleting…</> : "Delete link"}</Button><Button variant="ghost" size="sm" disabled={busy} onClick={() => setRemoveId(null)}>Cancel</Button></> : <>
                          <Button variant="ghost" size="icon-sm" title="Copy short URL" aria-label={`Copy short URL for ${row.title}`} onClick={() => copyDestination(row)}>{copiedId === row.id ? <Check /> : <Copy />}</Button>
                          <Button variant="ghost" size="icon-sm" disabled={busy || loading} title="Edit link" aria-label={`Edit ${row.title}`} onClick={() => startEditor(row.id)}><Pencil /></Button>
                          <Button variant="ghost" size="icon-sm" disabled={busy || loading} title={row.status === "active" ? "Deactivate" : "Activate"} aria-busy={pendingAction?.kind === "status" && pendingAction.id === row.id} aria-label={`${row.status === "active" ? "Deactivate" : "Activate"} ${row.title}`} onClick={() => void mutate(async () => { const updated = await changeLinkStatus(Number(row.id), row.status !== "active"); setPage(previous => previous ? { ...previous, items: previous.items.map(link => link.id === updated.id ? updated : link) } : previous); reload(); toast.success(updated.status === "active" ? "Link activated" : "Link deactivated"); }, { kind: "status", id: row.id })}>{pendingAction?.kind === "status" && pendingAction.id === row.id ? <BrandSpinner size="sm" /> : row.status === "active" ? <Pause /> : <Play />}</Button><Button variant="ghost" size="icon-sm" disabled={busy || loading} title="Delete link" aria-label={`Delete ${row.title}`} onClick={() => setRemoveId(row.id)} className="hover:text-destructive"><Trash2 /></Button>
                        </>}
                      </div>
                    ) : <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground"><LockKeyhole size={14} /> Read-only</div>}
                  </TableCell>
                </TableRow>
              ))}
              {!rows.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={6} className="p-0" /></TableRow>}
            </TableBody>
          </Table>
        </div>

        {!preview && loading && !page && <BrandLoader label={search || status !== "all" ? "Finding your links…" : "Loading your smart links…"} />}
        {!preview && loading && page && !loadingMore && <div className="border-b border-border px-4 py-3"><BrandLoader variant="inline" label="Refreshing your links…" /></div>}
        {!preview && error && !loading && <div role="status" className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 text-sm text-muted-foreground">{page ? "Could not refresh links. Showing last loaded data." : "Links unavailable. Please retry."}<Button variant="outline" onClick={() => reload()}><RefreshCw /> Retry</Button></div>}
        {!rows.length && (preview || (!loading && !error)) && <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 px-4 py-10 text-center">
          <span className="grid size-12 place-items-center rounded-xl border border-border bg-[#f5f8ff] text-primary"><Link2 size={22} /></span>
          <h2 className="font-display text-lg font-semibold tracking-tight">{filtered ? "No matching links" : "Ready for your first smart link?"}</h2>
          <p className="max-w-sm text-xs leading-5 text-muted-foreground">{filtered ? "Try a different search or clear the filters." : "Create a short link or switch to the example preview."}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {filtered ? <Button variant="outline" onClick={() => { setQuery(""); applySearch("", "all"); }}>Clear filters</Button> : <><Button disabled={!verified || busy} onClick={() => startEditor()}><Plus /> New link</Button><Button variant="outline" onClick={() => switchPreview(true)}>Explore examples <ArrowUpRight /></Button></>}
          </div>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>{!preview && !page ? "—" : `${rows.length} ${preview ? "example" : "link"}${rows.length === 1 ? "" : "s"} displayed`}</span>{!preview && page?.next_cursor ? <><span>Load remaining pages to enable routing and sorting.</span><Button variant="outline" disabled={loading || busy} aria-busy={loadingMore} onClick={() => void loadMore()}>{loadingMore ? <><BrandSpinner size="sm" /> Loading more…</> : "Load more"}</Button></> : <span>{preview ? "Example data only" : "Clicks reflect the last rolling 30 days"}</span>}
        </div>
      </Card>
    </div>
  );
}
