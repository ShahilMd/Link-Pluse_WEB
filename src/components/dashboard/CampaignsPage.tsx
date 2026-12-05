import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, BarChart3, Folder, FolderKanban, FolderOpen, Link2, ListFilter, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/lib/toast";
import { campaignLinkCount, filterCampaigns, validateCampaignName, type CampaignDraft, type CampaignFilter, type CampaignSort } from "./campaigns-model";
import type { LinkDraft } from "./smart-links-model";

type Props = {
  campaigns: CampaignDraft[];
  links: LinkDraft[];
  onSave: (name: string, selectedIds: string[], id?: string) => void;
  onRemove: (id: string) => void;
  onNavigate: (path: string) => void;
};

const formatDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

export function CampaignEditor({ campaign, campaigns, links, onSave, onClose }: {
  campaign?: CampaignDraft;
  campaigns: CampaignDraft[];
  links: LinkDraft[];
  onSave: (name: string, selectedIds: string[]) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(campaign?.name ?? "");
  const [invalid, setInvalid] = useState(false);
  const [selected, setSelected] = useState(() => new Set(links.filter(link => campaign && link.campaignDraftId === campaign.id).map(link => link.id)));
  const [query, setQuery] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const visible = links.filter(link => [link.title, link.original_url, link.alias].some(value => value.toLowerCase().includes(query.trim().toLowerCase())));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateCampaignName(name, campaigns, campaign?.id);
    if (!result.ok) {
      setInvalid(true);
      toast.error("Check your campaign name", result.message);
      nameInput.current?.focus();
      return;
    }
    onSave(result.name, [...selected].filter(id => links.some(link => link.id === id)));
  }
  return (
    <Card className="gap-0 overflow-hidden border-[#dce5fa] py-0 shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border bg-[#fbfcff] px-4 py-5 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-[#d8e5ff] bg-[#edf3ff] text-primary"><FolderKanban size={20}/></span>
          <div><div className="flex flex-wrap items-center gap-2"><CardTitle className="font-display text-lg tracking-tight">{campaign ? "Edit campaign" : "Create a campaign"}</CardTitle><Badge variant="outline" className="border-[#d8e4ff] text-primary">Local draft</Badge></div><CardDescription className="mt-1.5 text-xs leading-5">Give your links a shared purpose, from a product launch to your next creator collaboration.</CardDescription></div>
        </div>
        <Button size="icon-sm" variant="ghost" aria-label="Close campaign editor" onClick={onClose}><X/></Button>
      </CardHeader>
      <form noValidate onSubmit={submit}>
        <CardContent className="space-y-5 px-4 py-5 sm:px-6">
          <div className="space-y-2">
            <label htmlFor="campaign-name" className="flex items-center justify-between gap-2 text-sm font-semibold">Campaign name <span className="text-xs font-normal text-muted-foreground">{name.length}/80</span></label>
            <Input ref={nameInput} id="campaign-name" required maxLength={80} value={name} onChange={event => { setName(event.target.value); setInvalid(false); }} aria-invalid={invalid} placeholder="e.g. December content launch" className="h-11"/>
            <p className="text-xs leading-5 text-muted-foreground">Use a recognizable name. Each campaign name must be unique in your workspace.</p>
          </div>
          <Separator/>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Group your link drafts</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Optional — you can add links at any time. Selecting a link from another campaign will move it here.</p></div><Badge variant="secondary">{selected.size} selected</Badge></div>
            {links.length ? <>
              <div className="relative"><Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Find link drafts" placeholder="Find a link draft..." value={query} onChange={event => setQuery(event.target.value)} className="pl-9"/></div>
              <div className="max-h-[260px] space-y-1 overflow-y-auto rounded-lg border border-border p-1.5">
                {visible.map(link => {
                  const group = campaigns.find(item => item.id === link.campaignDraftId);
                  return <label key={link.id} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 hover:bg-muted">
                    <input type="checkbox" checked={selected.has(link.id)} onChange={event => { const checked = event.target.checked; setSelected(previous => { const next = new Set(previous); if (checked) next.add(link.id); else next.delete(link.id); return next; }); }} className="size-4 shrink-0 accent-primary"/>
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary"><Link2 size={15}/></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium">{link.title || new URL(link.original_url).hostname}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground" title={link.original_url}>{link.original_url}</span></span>
                    <Badge variant="outline" className="max-w-[116px] truncate">{group?.name ?? "Ungrouped"}</Badge>
                  </label>;
                })}
                {!visible.length && <p className="p-3 text-center text-xs text-muted-foreground">No matching link drafts.</p>}
              </div>
            </> : <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-[#fafbfc] p-4"><div><p className="text-sm font-medium">No link drafts to group yet</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Save this campaign, then create drafts on the Smart links page.</p></div></div>}
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-between gap-3 border-t border-border bg-[#fbfcff] px-4 py-4 sm:px-6">
          <p className="text-xs text-muted-foreground">Changes stay in this dashboard until refresh.</p>
          <div className="flex gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit">{campaign ? "Save changes" : "Save campaign draft"}</Button></div>
        </CardFooter>
      </form>
    </Card>
  );
}

export function CampaignsPage({ campaigns, links, onSave, onRemove, onNavigate }: Props) {
  const [editor, setEditor] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CampaignFilter>("all");
  const [sort, setSort] = useState<CampaignSort>("newest");
  const [removeId, setRemoveId] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const current = editor && editor !== "new" ? campaigns.find(item => item.id === editor) : undefined;
  const grouped = links.filter(link => campaigns.some(campaign => campaign.id === link.campaignDraftId)).length;
  const rows = filterCampaigns(campaigns, links, query, filter, sort);
  const filtered = Boolean(query.trim()) || filter !== "all";

  function openEditor(id = "new") {
    setRemoveId(null);
    setEditor(id);
    requestAnimationFrame(() => { editorRef.current?.scrollIntoView({ block: "nearest" }); editorRef.current?.querySelector("input")?.focus(); });
  }
  function save(name: string, selectedIds: string[]) {
    onSave(name, selectedIds, current?.id);
    setEditor(null);
    setQuery("");
    setFilter("all");
    toast.success(current ? "Campaign draft updated" : "Campaign draft created", "Saved locally. No backend data has changed.");
  }

  const metrics = [
    { title: "Campaign drafts", value: campaigns.length, icon: FolderKanban, tint: "bg-[#edf3ff] text-primary", description: "Groups in this dashboard" },
    { title: "Grouped link drafts", value: grouped, icon: Link2, tint: "bg-[#edf7f4] text-[#317c60]", description: "Assigned to a campaign" },
    { title: "Ungrouped link drafts", value: links.length - grouped, icon: FolderOpen, tint: "bg-[#f3effc] text-[#7754b3]", description: "Ready to organize" },
  ];

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="mb-2 text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">Your workspace</p><h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">Campaigns</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Keep every launch, partnership and content series organized in one place.</p></div>
      <div className="flex flex-wrap items-center gap-2">{!editor && <Button variant="outline" onClick={() => onNavigate("/dashboard/links")}>Smart links <ArrowRight/></Button>}<Button size="lg" className="rounded-lg" onClick={() => openEditor()}><Plus/> New campaign</Button></div>
    </div>
    <Card className="gap-0 overflow-hidden border-[#dce5fa] bg-[#f5f8ff] py-0 shadow-none">
      <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#d9e5ff] bg-white text-primary"><FolderKanban size={20}/></span><div><p className="text-sm font-semibold">One campaign. Every related link.</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Keep collaborations, content drops and promotions together so their performance can be measured as a group.</p></div></div>
        <Badge variant="outline" className="border-[#d8e4ff] bg-white text-primary">UI preview · Not connected</Badge>
      </CardContent>
    </Card>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {metrics.map(({title,value,icon: Icon,tint,description}) => <Card key={title} className="gap-3 py-4 shadow-none"><CardHeader className="flex flex-row items-center justify-between gap-2 px-4"><CardTitle className="text-sm font-medium">{title}</CardTitle><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tint}`}><Icon size={18}/></span></CardHeader><CardContent className="px-4"><p className="font-display text-3xl leading-none font-semibold tracking-tight">{value}</p><p className="mt-2 text-xs text-muted-foreground">{description}</p></CardContent></Card>)}
    </div>
    <div ref={editorRef}>{editor && <CampaignEditor key={editor} campaign={current} campaigns={campaigns} links={links} onSave={save} onClose={() => setEditor(null)}/>}</div>
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div><CardTitle className="font-display text-lg tracking-tight">Your campaigns</CardTitle><CardDescription className="mt-1.5 text-xs">Manage and organize your local campaign drafts.</CardDescription></div>
        <Badge variant="secondary">{campaigns.length} total</Badge>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="relative min-w-[150px] flex-1"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search campaigns" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search campaigns..." className="pl-9"/></div>
        <ListFilter size={16} className="hidden text-muted-foreground sm:block"/>
        <NativeSelect aria-label="Filter campaigns" value={filter} onChange={event => setFilter(event.target.value as CampaignFilter)}><NativeSelectOption value="all">All campaigns</NativeSelectOption><NativeSelectOption value="with-links">With links</NativeSelectOption><NativeSelectOption value="empty">Empty campaigns</NativeSelectOption></NativeSelect>
        <NativeSelect aria-label="Sort campaigns" value={sort} onChange={event => setSort(event.target.value as CampaignSort)}><NativeSelectOption value="newest">Newest first</NativeSelectOption><NativeSelectOption value="oldest">Oldest first</NativeSelectOption><NativeSelectOption value="name">Name A–Z</NativeSelectOption></NativeSelect>
      </CardContent>
      <Table aria-label="Campaign drafts" className="min-w-[680px]">
        <TableHeader className="bg-[#fafbfc]"><TableRow className="hover:bg-transparent"><TableHead className="w-[38%] px-4 text-xs text-muted-foreground sm:px-5">Campaign</TableHead><TableHead className="text-xs text-muted-foreground">Link drafts</TableHead><TableHead className="text-xs text-muted-foreground">Clicks</TableHead><TableHead className="text-xs text-muted-foreground">Created</TableHead><TableHead className="pr-4 text-right text-xs text-muted-foreground sm:pr-5">Actions</TableHead></TableRow></TableHeader>
        <TableBody>
          {rows.map(campaign => { const count = campaignLinkCount(links, campaign.id); return <TableRow key={campaign.id}>
            <TableCell className="max-w-[280px] px-4 py-4 sm:px-5"><div className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#e1e7f2] bg-[#f5f8ff] text-primary"><Folder size={18}/></span><span className="min-w-0"><span className="block truncate text-sm font-semibold" title={campaign.name}>{campaign.name}</span><span className="mt-1 block text-[11px] text-muted-foreground">Local campaign draft</span></span></div></TableCell>
            <TableCell><Badge variant="outline" className="gap-1.5"><Link2/>{count}</Badge></TableCell>
            <TableCell aria-label="Clicks not available" className="text-muted-foreground">—</TableCell>
            <TableCell className="text-xs text-muted-foreground">{formatDate.format(new Date(campaign.createdAt))}</TableCell>
            <TableCell className="pr-4 sm:pr-5"><div className="flex justify-end gap-1">
              {removeId === campaign.id ? <><Button variant="destructive" size="sm" onClick={() => { onRemove(campaign.id); if (editor === campaign.id) setEditor(null); setRemoveId(null); toast.success("Campaign removed", "Its link drafts are now ungrouped."); }}>Remove</Button><Button variant="ghost" size="sm" onClick={() => setRemoveId(null)}>Cancel</Button></> : <><Button variant="ghost" size="sm" title="Edit name and linked drafts" aria-label={`Manage ${campaign.name}`} onClick={() => openEditor(campaign.id)}><Pencil/> Manage</Button><Button variant="ghost" size="icon-sm" title="Remove campaign (links will be ungrouped)" aria-label={`Remove ${campaign.name}`} className="hover:text-destructive" onClick={() => setRemoveId(campaign.id)}><Trash2/></Button></>}
            </div>{removeId === campaign.id && <p className="mt-1 text-right text-[10px] text-muted-foreground">Links will be kept.</p>}</TableCell>
          </TableRow>;})}
          {!rows.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="p-0"/></TableRow>}
        </TableBody>
      </Table>
      {!rows.length && <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 px-4 py-10 text-center"><span className="grid size-12 place-items-center rounded-xl border border-border bg-[#f5f8ff] text-primary"><FolderKanban size={23}/></span><h2 className="font-display text-lg font-semibold tracking-tight">{filtered ? "No matching campaigns" : "Make your first campaign"}</h2><p className="max-w-sm text-xs leading-5 text-muted-foreground">{filtered ? "Try a different name or clear your filters." : "Create a campaign draft to organize all the links around your next big idea."}</p>{filtered ? <Button variant="outline" onClick={() => {setQuery("");setFilter("all");}}>Clear filters</Button> : <Button onClick={() => openEditor()}><Plus/> New campaign</Button>}</div>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5"><span>{rows.length} campaign draft{rows.length === 1 ? "" : "s"} displayed</span><span>Local workspace only</span></div>
    </Card>
    <Card className="gap-0 py-0 shadow-none">
      <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-[#f5f8ff] text-primary"><BarChart3 size={20}/></span><div><p className="text-sm font-semibold">Campaign performance</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Real click totals and campaign reports will appear after analytics integration.</p></div></div>
        <Badge variant="outline">Awaiting live data</Badge>
      </CardContent>
    </Card>
  </div>;
}
