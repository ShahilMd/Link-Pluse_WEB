import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {
  ArrowDown, ArrowUp, Check, ChevronDown, CircleUserRound, Copy, ExternalLink, Eye, EyeOff, Globe2,
  Image as ImageIcon, LayoutList, Link2, LockKeyhole, Minus, Palette, Plus, Save,
  Share2, Text as TextIcon, Trash2, Type, Video, type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { BrandSpinner } from "@/components/ui/brand-loader";
import { checkUsername } from "@/lib/bio-client";
import type { LinkOut } from "@/lib/links-client";
import { BioPagePreview } from "./BioPagePreview";
import { BioSmartLinkPicker } from "./BioSmartLinkPicker";
import { useBioLinkReferences } from "./bio-link-references";
import { canUseBioTheme, type BioTheme } from "./bio-themes";
import { bioBlockLabel, moveBioBlock, newBioBlock, SOCIAL_PLATFORMS, VIDEO_PROVIDERS, validateBioDraft, type BioBlock, type BioBlockType, type BioDraft, type BioSocial, type SocialPlatform } from "./bio-model";

type Props = { draft: BioDraft; saved: BioDraft; onChange: Dispatch<SetStateAction<BioDraft>>; onSave: (draft: BioDraft, publish: boolean) => Promise<void>; plan?: string; themes: BioTheme[]; busy: boolean; blocked: boolean; status?: "draft" | "published"; claimed: boolean; hasOverrides: boolean; onUnpublish: () => Promise<void> };
type Tab = "profile" | "content" | "appearance";
const tabs: { id: Tab; title: string; icon: LucideIcon }[] = [
  { id: "profile", title: "Profile", icon: CircleUserRound },
  { id: "content", title: "Links & blocks", icon: LayoutList },
  { id: "appearance", title: "Appearance", icon: Palette },
];
const blockTypes: { type: BioBlockType; title: string; icon: LucideIcon; description: string }[] = [
  { type: "link", title: "Link", icon: Link2, description: "Share a destination" },
  { type: "smart_link_ref", title: "Smart link", icon: Link2, description: "Use an existing smart link" },
  { type: "header", title: "Heading", icon: Type, description: "Organize sections" },
  { type: "text", title: "Text", icon: TextIcon, description: "Tell your story" },
  { type: "image", title: "Image", icon: ImageIcon, description: "Add visual content" },
  { type: "video_embed", title: "Video", icon: Video, description: "Feature a video" },
  { type: "social_icons", title: "Social icons", icon: Share2, description: "Show social profiles" },
  { type: "divider", title: "Divider", icon: Minus, description: "Separate content" },
];

function ProfileEditor({ draft, onChange }: Pick<Props, "draft" | "onChange">) {
  const [availability,setAvailability]=useState<{username:string;available:boolean;message:string|null}>();
  useEffect(()=>{
    const username=draft.username.trim().toLowerCase();
    if(!/^[a-z0-9_.]{3,30}$/.test(username)) return;
    const controller=new AbortController();
    const timer=setTimeout(()=>{void checkUsername(username,controller.signal).then(result=>{if(!controller.signal.aborted)setAvailability({username,...result});}).catch(()=>{});},400);
    return()=>{clearTimeout(timer);controller.abort();};
  },[draft.username]);

  function update<K extends keyof BioDraft>(key: K, value: BioDraft[K]) { onChange(previous => ({ ...previous, [key]: value })); }
  function updateSocial(id: string, patch: Partial<BioSocial>) { onChange(previous => ({ ...previous, socials: previous.socials.map(social => social.id === id ? { ...social, ...patch } : social) })); }
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="px-4 sm:px-5"><CardTitle className="font-display text-lg tracking-tight">Make it yours</CardTitle><CardDescription className="mt-1 text-xs leading-5">The first impression your audience sees when they visit your page.</CardDescription></CardHeader>
      <CardContent className="space-y-5 px-4 sm:px-5">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-[#f8faff] p-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-[#dce5fa] bg-[#edf3ff] font-semibold text-primary">{draft.display_name.trim() ? draft.display_name.trim()[0].toUpperCase() : <CircleUserRound size={24}/>}</span>
          <div className="min-w-0"><p className="text-sm font-semibold">Profile avatar</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Add a hosted image URL. The local preview uses your initials.</p></div>
        </div>
        <div className="space-y-2"><label htmlFor="bio-name" className="block text-sm font-medium">Display name</label><Input id="bio-name" value={draft.display_name} maxLength={60} onChange={event => update("display_name", event.target.value)} placeholder="Your creator name"/></div>
        <div className="space-y-2"><label htmlFor="bio-username" className="block text-sm font-medium">Username</label><div className="flex items-center gap-2"><span className="shrink-0 text-sm text-muted-foreground">/@</span><Input id="bio-username" value={draft.username} maxLength={30} onChange={event => update("username", event.target.value.toLowerCase())} placeholder="yourname" autoCapitalize="none" spellCheck={false}/></div><p className="text-xs leading-5 text-muted-foreground">3–30 letters, numbers, underscores or periods.</p>{availability?.username === draft.username.trim().toLowerCase() && <p role="status" className={availability.available ? "text-xs text-green-700" : "text-xs text-destructive"}>{availability.available ? "Username available" : availability.message || "Username unavailable"}</p>}</div>
        <div className="space-y-2"><label htmlFor="bio-description" className="flex items-center justify-between text-sm font-medium">Bio <span className="text-xs font-normal text-muted-foreground">{draft.bio.length}/160</span></label><Textarea id="bio-description" value={draft.bio} maxLength={160} rows={3} onChange={event => update("bio", event.target.value)} placeholder="Tell your audience a little about yourself."/></div>
        <div className="space-y-2"><label htmlFor="bio-avatar" className="block text-sm font-medium">Avatar image URL <span className="text-xs font-normal text-muted-foreground">(optional)</span></label><Input id="bio-avatar" type="url" value={draft.avatar_url} maxLength={2048} onChange={event => update("avatar_url", event.target.value)} placeholder="https://example.com/avatar.jpg"/></div>
        <Separator />
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Social profiles</h3><p className="mt-1 text-xs text-muted-foreground">Up to eight social destinations.</p></div><Button variant="outline" size="sm" disabled={draft.socials.length >= 8} onClick={() => update("socials", [...draft.socials, { id: crypto.randomUUID(), platform: "instagram", url: "" }])}><Plus/> Add social</Button></div>
          {draft.socials.map(social => <div key={social.id} className="flex flex-wrap items-center gap-2">
            <NativeSelect aria-label="Social platform" value={social.platform} onChange={event => updateSocial(social.id, { platform: event.target.value as SocialPlatform })}>{SOCIAL_PLATFORMS.map(platform => <NativeSelectOption key={platform} value={platform}>{platform.charAt(0).toUpperCase() + platform.slice(1)}</NativeSelectOption>)}</NativeSelect>
            <Input className="min-w-[140px] flex-1" aria-label={`${social.platform} destination`} type={social.platform === "email" ? "text" : "url"} maxLength={2048} value={social.url} onChange={event => updateSocial(social.id, { url: event.target.value })} placeholder={social.platform === "email" ? "you@example.com" : "https://..."}/>
            <Button variant="ghost" size="icon-sm" aria-label={`Remove ${social.platform} profile`} onClick={() => update("socials", draft.socials.filter(item => item.id !== social.id))}><Trash2/></Button>
          </div>)}
          {!draft.socials.length && <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">No social profiles added.</p>}
        </div>
        <details className="group rounded-lg border border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">Search appearance <span className="ml-auto text-xs font-normal text-muted-foreground">Optional</span><ChevronDown size={15} className="text-muted-foreground group-open:rotate-180"/></summary>
          <div className="space-y-3 border-t border-border p-3">
            <label className="block text-xs font-semibold">SEO title<Input className="mt-1.5" value={draft.seo_title} maxLength={70} onChange={event => update("seo_title", event.target.value)} placeholder="Your creator page"/></label>
            <label className="block text-xs font-semibold">SEO description<Textarea className="mt-1.5" value={draft.seo_description} maxLength={160} onChange={event => update("seo_description", event.target.value)} placeholder="A short search description"/></label>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}

function BlockFields({ block, change, reference }: { block: BioBlock; reference?: LinkOut; change: (next: BioBlock) => void }) {
  return <div className="space-y-3">
    {block.type === "smart_link_ref" && <BioSmartLinkPicker block={block} reference={reference} onChange={change}/>}
    {block.type === "link" && <>
      <label className="block text-xs font-semibold">Link title<Input className="mt-1.5" value={block.title} maxLength={120} onChange={event => change({ ...block, title: event.target.value })} placeholder="Watch my latest video"/></label>
      <label className="block text-xs font-semibold">Destination URL<Input className="mt-1.5" type="url" value={block.url} maxLength={2048} onChange={event => change({ ...block, url: event.target.value })} placeholder="https://..."/></label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 text-xs font-semibold">Thumbnail URL (optional)<Input className="mt-1.5" type="url" value={block.thumbnail} maxLength={2048} onChange={event => change({ ...block, thumbnail: event.target.value })} placeholder="https://..."/></label>
        <div className="space-y-1.5">
          <label htmlFor={`style-${block.id}`} className="block text-xs font-semibold">Style</label>
          <NativeSelect id={`style-${block.id}`} value={block.style} onChange={event => change({ ...block, style: event.target.value === "featured" ? "featured" : "normal" })}><NativeSelectOption value="normal">Normal</NativeSelectOption><NativeSelectOption value="featured">Featured</NativeSelectOption></NativeSelect>
        </div>
      </div>
    </>}
    {(block.type === "header" || block.type === "text") && <label className="block text-xs font-semibold">{block.type === "header" ? "Heading" : "Text"}<Textarea className="mt-1.5" value={block.text} maxLength={block.type === "header" ? 120 : 300} rows={block.type === "header" ? 2 : 3} onChange={event => change({ ...block, text: event.target.value })} placeholder={block.type === "header" ? "My favorite things" : "Write something for your audience."}/></label>}
    {block.type === "image" && <>
      <label className="block text-xs font-semibold">Image URL<Input className="mt-1.5" type="url" value={block.image_url} maxLength={2048} onChange={event => change({ ...block, image_url: event.target.value })} placeholder="https://example.com/photo.jpg"/></label>
      <label className="block text-xs font-semibold">Image description<Input className="mt-1.5" value={block.alt} maxLength={300} onChange={event => change({ ...block, alt: event.target.value })} placeholder="Describe the image for accessibility"/></label>
      <label className="block text-xs font-semibold">Link URL (optional)<Input className="mt-1.5" type="url" value={block.link_url} maxLength={2048} onChange={event => change({ ...block, link_url: event.target.value })} placeholder="https://..."/></label>
    </>}
    {block.type === "video_embed" && <>
      <div className="space-y-1.5"><label htmlFor={`provider-${block.id}`} className="block text-xs font-semibold">Video provider</label><NativeSelect id={`provider-${block.id}`} value={block.provider} onChange={event => { const provider = VIDEO_PROVIDERS.find(item => item === event.target.value); if (provider) change({ ...block, provider }); }}>{VIDEO_PROVIDERS.map(provider => <NativeSelectOption key={provider} value={provider}>{provider.charAt(0).toUpperCase() + provider.slice(1)}</NativeSelectOption>)}</NativeSelect></div>
      <label className="block text-xs font-semibold">Video URL<Input className="mt-1.5" type="url" value={block.video_url} maxLength={2048} onChange={event => change({ ...block, video_url: event.target.value })} placeholder="https://..."/></label>
    </>}
    {block.type === "social_icons" && <p className="text-xs leading-5 text-muted-foreground">Uses the social destinations from your Profile tab.</p>}
    {block.type === "divider" && <p className="text-xs leading-5 text-muted-foreground">Adds a visual break between your blocks.</p>}
  </div>;
}

function ContentEditor({ draft, onChange, links, selected, onSelect }: Pick<Props, "draft" | "onChange"> & { links: ReadonlyMap<number, LinkOut>; selected: string | null; onSelect: (id: string | null) => void }) {
  const [removeId, setRemoveId] = useState<string | null>(null);
  function canAdd(type: BioBlockType) {
    return draft.blocks.length < 50 && (type !== "social_icons" || !draft.blocks.some(block => block.type === type));
  }
  function add(type: BioBlockType) {
    if (!canAdd(type)) return;
    const block = newBioBlock(type, crypto.randomUUID());
    onChange(previous => ({ ...previous, blocks: [...previous.blocks, block] }));
    onSelect(block.id);
  }
  function change(next: BioBlock) { onChange(previous => ({ ...previous, blocks: previous.blocks.map(block => block.id === next.id ? next : block) })); }
  return <div className="space-y-4">
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="px-4 sm:px-5"><CardTitle className="font-display text-lg tracking-tight">Add to your page</CardTitle><CardDescription className="mt-1 text-xs leading-5">Choose a block to share content, tell your story, or connect your community.</CardDescription></CardHeader>
      <CardContent className="px-4 sm:px-5">
        <div className="grid grid-cols-2 gap-2">
          {blockTypes.map(({ type, title, icon: Icon, description }) => <Button key={type} variant="outline" disabled={!canAdd(type)} onClick={() => add(type)} className="h-auto min-w-0 justify-start gap-2 rounded-lg px-2.5 py-3 text-left whitespace-normal">
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary"><Icon size={17}/></span>
            <span className="min-w-0"><span className="block text-xs font-semibold">{title}</span><span className="mt-0.5 block text-[10px] font-normal leading-4 text-muted-foreground">{description}</span></span>
          </Button>)}
        </div>
      </CardContent>
    </Card>
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-2 px-4 sm:px-5"><div><CardTitle className="font-display text-lg tracking-tight">Your blocks</CardTitle><CardDescription className="mt-1.5 text-xs">Edit, reorder and choose what appears on your page.</CardDescription></div><Badge variant="secondary">{draft.blocks.length}/50</Badge></CardHeader>
      <CardContent className="space-y-2 px-4 sm:px-5">
        {!draft.blocks.length && <div className="flex min-h-[110px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-[#fafbfc] p-4 text-center"><LayoutList size={20} className="text-primary"/><p className="text-sm font-medium">Your page is ready to build.</p><p className="text-xs text-muted-foreground">Add a block above to get started.</p></div>}
        {draft.blocks.map((block,index) => {
          const Icon = blockTypes.find(type => type.type === block.type)!.icon;
          const expanded = selected === block.id;
          return <div key={block.id} className={cn("rounded-lg border border-border", expanded && "border-[#cdddfc]", !block.is_visible && "bg-muted/40")}>
            <div className="flex flex-wrap items-center gap-1.5 p-2">
              <button type="button" aria-expanded={expanded} onClick={() => onSelect(expanded ? null : block.id)} className="flex min-w-0 flex-1 items-center gap-2 rounded-md border-0 bg-transparent p-1 text-left hover:bg-muted">
                <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-white text-primary"><Icon size={16}/></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{bioBlockLabel(block)}</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{blockTypes.find(type => type.type === block.type)?.title}{!block.is_visible ? " · Hidden" : ""}</span></span><ChevronDown size={15} className={cn("shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")}/>
              </button>
              <div className="flex shrink-0 items-center gap-0.5">
                <Button variant="ghost" size="icon-xs" disabled={index === 0} title="Move up" aria-label={`Move block ${index+1} up`} onClick={() => onChange(previous => ({ ...previous, blocks: moveBioBlock(previous.blocks, block.id, -1) }))}><ArrowUp/></Button>
                <Button variant="ghost" size="icon-xs" disabled={index === draft.blocks.length-1} title="Move down" aria-label={`Move block ${index+1} down`} onClick={() => onChange(previous => ({ ...previous, blocks: moveBioBlock(previous.blocks, block.id, 1) }))}><ArrowDown/></Button>
                <Button variant="ghost" size="icon-xs" title={block.is_visible ? "Hide block" : "Show block"} aria-label={`${block.is_visible ? "Hide" : "Show"} block ${index+1}`} onClick={() => change({ ...block, is_visible: !block.is_visible })}>{block.is_visible ? <Eye/> : <EyeOff/>}</Button>
                <Button variant="ghost" size="icon-xs" title="Remove block" aria-label={`Remove block ${index+1}`} onClick={() => setRemoveId(block.id)} className="hover:text-destructive"><Trash2/></Button>
              </div>
            </div>
            {removeId === block.id && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-[#fff8f7] px-3 py-2"><span className="text-xs text-muted-foreground">Remove this block from your draft?</span><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => setRemoveId(null)}>Cancel</Button><Button size="sm" variant="destructive" onClick={() => { onChange(previous => ({ ...previous, blocks: previous.blocks.filter(item => item.id !== block.id) })); setRemoveId(null); if (expanded) onSelect(null); toast.success("Block removed"); }}>Remove</Button></div></div>}
            {expanded && <div className="border-t border-border p-3"><BlockFields block={block} reference={block.type === "smart_link_ref" && block.short_link_id !== null ? links.get(block.short_link_id) : undefined} change={change}/></div>}
          </div>;
        })}
      </CardContent>
    </Card>
  </div>;
}

function AppearanceEditor({ draft, plan, themes, onChange }: Pick<Props,"draft"|"plan"|"onChange"|"themes">) {
  return <Card className="gap-4 py-5 shadow-none">
    <CardHeader className="px-4 sm:px-5"><CardTitle className="font-display text-lg tracking-tight">Choose your look</CardTitle><CardDescription className="mt-1 text-xs leading-5">Choose a preset that matches your brand. Four free themes are included, with more for Creator and Pro.</CardDescription></CardHeader>
    <CardContent className="grid grid-cols-2 gap-3 px-4 sm:px-5">
      {themes.map(theme => {
        const allowed = canUseBioTheme(theme, plan);
        const selected = draft.preset === theme.id;
        return <button key={theme.id} type="button" disabled={!allowed} aria-pressed={selected} title={allowed ? theme.name : "Requires Creator or Pro plan"} onClick={() => onChange(previous => ({ ...previous, preset: theme.id }))} className={cn("relative min-w-0 rounded-lg border border-border bg-white p-2 text-left transition-colors hover:border-primary disabled:cursor-not-allowed", selected && "border-primary ring-1 ring-primary")}>
          <div style={{background: theme.background_to ? `linear-gradient(135deg,${theme.background_from},${theme.background_to})` : theme.background_from, color: theme.text}} className="flex h-[104px] flex-col items-center justify-center gap-1.5 rounded-md">
            <span style={{background:theme.accent}} className="size-6 rounded-full"/><span className="text-[9px] font-semibold">Your name</span>
            {[1,2].map(value => <span key={value} style={{background:theme.button_bg,color:theme.button_text,border:`1px solid ${theme.button_style === "outline" ? theme.button_text : "transparent"}`}} className="block h-2.5 w-[58%] rounded-full"/>)}
          </div>
          <div className="mt-2 flex items-center justify-between gap-1"><span className="min-w-0 truncate text-xs font-semibold">{theme.name}</span>{selected ? <Check size={14} className="shrink-0 text-primary"/> : !allowed ? <LockKeyhole size={13} className="shrink-0 text-muted-foreground"/> : <Badge variant="secondary" className="text-[9px]">{theme.free ? "Free" : "Paid"}</Badge>}</div>
          <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{theme.free ? theme.mood : "Creator / Pro"}</p>
        </button>;
      })}
    </CardContent>
  </Card>;
}

export function BioPageEditor({ draft, saved, onChange, onSave, plan, themes, busy, blocked, status, claimed, hasOverrides, onUnpublish }: Props) {
  const [tab, setTab] = useState<Tab>(claimed ? "content" : "profile");
  const [selected, setSelected] = useState<string | null>(null);
  const links = useBioLinkReferences(draft.blocks);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const publishedPath = status === "published" && saved.username ? "/@" + encodeURIComponent(saved.username) : null;
  async function copyPublicPage() {
    if (!publishedPath) return;
    try {
      await navigator.clipboard.writeText(new URL(publishedPath, window.location.origin).href);
      toast.success("Public bio link copied");
    } catch { toast.error("Could not copy link", "Open the public page and copy its address."); }
  }
  function save(publish = false) {
    if (blocked) return;
    const result = validateBioDraft(draft, plan, themes);
    if (!result.ok) {
      setTab(result.tab);
      if (result.blockId) setSelected(result.blockId);
      toast.error("Check your bio page", result.message);
      return;
    }
    void onSave(result.draft, publish);
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">Your creator workspace</span><Badge variant="outline" className="border-[#d8e4ff] bg-[#f1f6ff] text-primary">{status === "published" ? "Published" : claimed ? "Saved draft" : "Unclaimed"}</Badge></div>
        <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.055em]">Your bio page</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">One place for everything you create, with a look that feels like you.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{status === "published" ? <Button variant="outline" disabled={blocked} onClick={() => void onUnpublish()}><Globe2/> Unpublish</Button> : <Button variant="outline" disabled={blocked} onClick={() => save(true)}><Globe2/> Publish page</Button>}<Button size="lg" onClick={() => save()} disabled={blocked || (!dirty && claimed)}>{busy ? <><BrandSpinner size="sm"/> Saving…</> : <><Save/> {status === "published" ? "Save changes" : "Save draft"}</>}</Button></div>
    </div>
    <Card className="gap-0 border-[#dce5fa] bg-[#f5f8ff] py-0 shadow-none"><CardContent className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5"><div className="flex min-w-0 items-center gap-2.5"><span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[#dce5fa] bg-white text-primary"><Link2 size={16}/></span><div className="min-w-0"><p className="break-all text-sm font-semibold">{publishedPath || "/@" + (draft.username || "username")}</p><p className="mt-0.5 text-xs text-muted-foreground">{status === "published" ? "Your published page is live. Unsaved edits stay in this editor." : claimed ? "Username reserved. Page is not published." : "Username is reserved when you save."}</p></div></div><div className="flex flex-wrap items-center gap-2"><Badge variant="secondary" className="bg-white">{dirty ? "Unsaved changes" : claimed ? "Saved" : "Not claimed"}</Badge>{publishedPath && <><Button variant="outline" size="sm" onClick={() => void copyPublicPage()}><Copy/> Copy link</Button><a className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-xs font-medium text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary" href={publishedPath} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> View page</a></>}</div></CardContent></Card>
    {hasOverrides && <p className="text-xs text-muted-foreground">Your existing custom theme overrides are retained until you choose another preset. Preview shows the base preset.</p>}
    {status === "published" && <p className="text-xs text-muted-foreground">Saved changes update your published page together.</p>}
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <fieldset disabled={busy} className="m-0 min-w-0 space-y-4 border-0 p-0">
        <div role="group" aria-label="Bio editor sections" className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-white p-1">
          {tabs.map(({ id,title,icon: Icon }) => <Button key={id} variant="ghost" size="sm" aria-pressed={tab===id} onClick={() => setTab(id)} className={cn("h-10 min-w-0 gap-1.5 px-1 text-[11px] sm:text-sm", tab === id ? "bg-[#edf3ff] text-primary" : "text-muted-foreground")}><Icon size={16}/><span className="truncate">{title}</span></Button>)}
        </div>
        {tab === "profile" && <ProfileEditor draft={draft} onChange={onChange}/>}
        {tab === "content" && <ContentEditor draft={draft} links={links} onChange={onChange} selected={selected} onSelect={setSelected}/>}
        {tab === "appearance" && <AppearanceEditor draft={draft} themes={themes} plan={plan} onChange={onChange}/>}
      </fieldset>
      <BioPagePreview draft={{...draft,blocks:draft.blocks.map(block=>{const link=block.type === "smart_link_ref" && block.short_link_id !== null ? links.get(block.short_link_id) : undefined;return block.type==="smart_link_ref" && link ? {...block,title:link.title||link.short_code} : block;})}} themes={themes}/>
    </div>
  </div>;
}
