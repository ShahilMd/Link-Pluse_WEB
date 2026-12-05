import { useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, LockKeyhole, Globe2, Link2, ListFilter, Pencil, Plus, Search, Smartphone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { LinkDraftForm } from "./LinkDraftForm";
import { draftToRow, EXAMPLE_LINKS, filterLinkRows, type LinkDraft, type LinkDraftFields, type LinkListRow, type LinkSort, type RoutingFilter, type StatusFilter } from "./smart-links-model";

type Props = {
  initialDestination: string;
  drafts: LinkDraft[];
  onSave: (fields: LinkDraftFields, id?: string) => void;
  onRemove: (id: string) => void;
  onClearDestination: () => void;
};

const exampleDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

export function SmartLinksPage({ initialDestination, drafts, onSave, onRemove, onClearDestination }: Props) {
  const [editor, setEditor] = useState<"new" | string | null>(initialDestination ? "new" : null);
  const [query, setQuery] = useState("");
  const [routing, setRouting] = useState<RoutingFilter>("all");
  const [sort, setSort] = useState<LinkSort>("newest");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [preview, setPreview] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const current = editor && editor !== "new" ? drafts.find(draft => draft.id === editor) : undefined;
  const rows = filterLinkRows(preview ? EXAMPLE_LINKS : drafts.map(draftToRow), query, routing, sort, preview ? status : "all");
  const filtered = Boolean(query.trim()) || routing !== "all" || (preview && status !== "all");

  function startEditor(id: string | "new" = "new") {
    setPreview(false);
    setEditor(id);
    setRemoveId(null);
    requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ block: "nearest" });
      editorRef.current?.querySelector("input")?.focus();
    });
  }

  function closeEditor() {
    setEditor(null);
    onClearDestination();
  }

  function save(fields: LinkDraftFields) {
    onSave(fields, current?.id);
    setEditor(null);
    onClearDestination();
    setQuery("");
    setRouting("all");
    setStatus("all");
    setPreview(false);
    toast.success(current ? "Draft updated" : "Draft saved", "No short link has been published yet.");
  }

  async function copyDestination(row: LinkListRow) {
    try {
      await navigator.clipboard.writeText(row.destination);
      setCopiedId(row.id);
      toast.success("Destination copied", "Copied the original URL, not a published short link.");
    } catch {
      toast.error("Could not copy", "You can select and copy the original URL manually.");
    }
  }

  function switchPreview(value: boolean) {
    setPreview(value);
    setQuery("");
    setRouting("all");
    setStatus("all");
    setRemoveId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">Your workspace</p>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">Smart links</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Create, organize, and manage the links that connect your audience.</p>
        </div>
        <Button size="lg" className="rounded-lg" onClick={() => startEditor()}><Plus /> New link</Button>
      </div>

      <Card className="gap-0 overflow-hidden border-[#dce5fa] bg-[#f5f8ff] py-0 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#d9e5ff] bg-white text-primary"><Link2 size={20} /></span>
            <div><p className="text-sm font-semibold">Links that take people further.</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Smart links combine short URLs, app routing and click analytics in one place.</p></div>
          </div>
          <Badge variant="outline" className="border-[#d8e4ff] bg-white text-primary">UI preview · Not connected</Badge>
        </CardContent>
      </Card>

      <div ref={editorRef}>
        {editor && <LinkDraftForm key={editor} destination={initialDestination} draft={current} onSave={save} onClose={closeEditor} />}
      </div>

      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <CardTitle className="font-display text-lg tracking-[-0.035em]">Your links</CardTitle>
            <CardDescription className="mt-1.5 text-xs">Manage link drafts without publishing them.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-[#f8f9fb] p-1" role="group" aria-label="Choose link list">
            <Button size="sm" variant="ghost" aria-pressed={!preview} onClick={() => switchPreview(false)} className={!preview ? "bg-white shadow-xs text-primary" : "text-muted-foreground"}>My drafts <Badge variant="secondary">{drafts.length}</Badge></Button>
            <Button size="sm" variant="ghost" aria-pressed={preview} onClick={() => switchPreview(true)} className={preview ? "bg-white shadow-xs text-primary" : "text-muted-foreground"}>Example preview</Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="relative min-w-[150px] flex-1">
            <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title, destination or alias..." aria-label="Search links" className="pl-9" />
          </div>
          <span className="hidden text-muted-foreground sm:inline"><ListFilter size={16} /></span>
          <NativeSelect value={routing} onChange={event => setRouting(event.target.value as RoutingFilter)} aria-label="Filter by routing">
            <NativeSelectOption value="all">All routing</NativeSelectOption><NativeSelectOption value="smart">Smart routing</NativeSelectOption><NativeSelectOption value="web">Web redirect</NativeSelectOption>
          </NativeSelect>
          {preview && <NativeSelect value={status} onChange={event => setStatus(event.target.value as StatusFilter)} aria-label="Filter by status">
            <NativeSelectOption value="all">All statuses</NativeSelectOption><NativeSelectOption value="active">Active</NativeSelectOption><NativeSelectOption value="disabled">Disabled</NativeSelectOption>
          </NativeSelect>}
          <NativeSelect value={sort} onChange={event => setSort(event.target.value as LinkSort)} aria-label="Sort links">
            <NativeSelectOption value="newest">Newest first</NativeSelectOption><NativeSelectOption value="oldest">Oldest first</NativeSelectOption><NativeSelectOption value="name">Name A–Z</NativeSelectOption>
          </NativeSelect>
        </CardContent>

        {preview && <div className="flex items-center justify-between gap-2 border-b border-border bg-[#f5f8ff] px-4 py-2.5 text-xs text-primary sm:px-5"><span>Illustrative sample rows — these are not your links or live redirects.</span><Badge variant="outline" className="border-[#d8e4ff] text-primary">Examples</Badge></div>}
        <div className="min-w-0">
          <Table className="min-w-[850px]" aria-label={preview ? "Example smart links" : "Your link drafts"}>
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
                  <TableCell className="text-muted-foreground" aria-label="Clicks not available">—</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{exampleDate.format(new Date(row.date))}</TableCell>
                  <TableCell className="pr-4 sm:pr-5">
                    {row.source === "draft" ? (
                      <div className="flex items-center justify-end gap-1">
                        {removeId === row.id ? <><Button variant="destructive" size="sm" onClick={() => { onRemove(row.id); if (editor === row.id) closeEditor(); setRemoveId(null); toast.success("Draft removed"); }}>Remove</Button><Button variant="ghost" size="sm" onClick={() => setRemoveId(null)}>Cancel</Button></> : <>
                          <Button variant="ghost" size="icon-sm" title="Copy original URL" aria-label={`Copy original URL for ${row.title}`} onClick={() => copyDestination(row)}>{copiedId === row.id ? <Check /> : <Copy />}</Button>
                          <Button variant="ghost" size="icon-sm" title="Edit draft" aria-label={`Edit ${row.title}`} onClick={() => startEditor(row.id)}><Pencil /></Button>
                          <Button variant="ghost" size="icon-sm" title="Remove draft" aria-label={`Remove ${row.title}`} onClick={() => setRemoveId(row.id)} className="hover:text-destructive"><Trash2 /></Button>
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

        {!rows.length && <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 px-4 py-10 text-center">
          <span className="grid size-12 place-items-center rounded-xl border border-border bg-[#f5f8ff] text-primary"><Link2 size={22} /></span>
          <h2 className="font-display text-lg font-semibold tracking-tight">{filtered ? "No matching links" : "Ready for your first smart link?"}</h2>
          <p className="max-w-sm text-xs leading-5 text-muted-foreground">{filtered ? "Try a different search or clear the filters." : "Prepare a link draft or switch to the example preview to explore the link-management experience."}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {filtered ? <Button variant="outline" onClick={() => { setQuery(""); setRouting("all"); setStatus("all"); }}>Clear filters</Button> : <><Button onClick={() => startEditor()}><Plus /> New link</Button><Button variant="outline" onClick={() => switchPreview(true)}>Explore examples <ArrowUpRight /></Button></>}
          </div>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>{rows.length} {preview ? "example" : "draft"}{rows.length === 1 ? "" : "s"} displayed</span><span>{preview ? "Example data only" : "Live publishing and analytics not connected"}</span>
        </div>
      </Card>
    </div>
  );
}
