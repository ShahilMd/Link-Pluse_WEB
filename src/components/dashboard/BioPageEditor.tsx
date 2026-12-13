import { useEffect, useState } from "react";
import {
  CircleUserRound,
  Copy,
  ExternalLink,
  Globe2,
  LayoutList,
  Link2,
  Palette,
  Save,
  Smartphone,
  Sparkles,
} from "@/components/icons";
import type { UIIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandSpinner } from "@/components/ui/brand-loader";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { BioPagePreview } from "./BioPagePreview";
import { BioProfileEditor } from "./BioProfileEditor";
import type { BioHeaderLayout } from "./BioHeaderLayoutPicker";
import type { BioNameStyle } from "./bio-name-style";
import { getBioTheme } from "./bio-themes";
import { resolvePreviewTheme } from "./bio-preview-model";
import { BioContentEditor } from "./BioContentEditor";
import { BioAppearanceEditor } from "./BioAppearanceEditor";
import { BioEnhancePanel } from "./BioEnhancePanel";
import { useBioLinkReferences } from "./bio-link-references";
import type { BioTheme } from "./bio-themes";
import { validateBioDraft } from "./bio-model";
import type { BioDraft } from "./bio-model";
import type { BioDraftEditorProps } from "./bio-editor-types";
import type { PreviewBlock } from "./bio-preview-blocks";

type Props = BioDraftEditorProps & {
  saved: BioDraft;
  onSave: (draft: BioDraft, publish: boolean) => Promise<void>;
  plan?: string;
  themes: BioTheme[];
  busy: boolean;
  blocked: boolean;
  status?: "draft" | "published";
  claimed: boolean;
  overrides?: Record<string, unknown>;
  onUnpublish: () => Promise<void>;
};
type Tab = "profile" | "content" | "appearance" | "enhance";
const tabs: { id: Tab; title: string; icon: UIIcon }[] = [
  { id: "content", title: "Content", icon: LayoutList },
  { id: "profile", title: "Header", icon: CircleUserRound },
  { id: "appearance", title: "Design", icon: Palette },
  { id: "enhance", title: "Enhance", icon: Sparkles },
];

export function BioPageEditor({
  draft,
  saved,
  onChange,
  onSave,
  plan,
  themes,
  busy,
  blocked,
  status,
  claimed,
  overrides,
  onUnpublish,
}: Props) {
  const [tab, setTab] = useState<Tab>(claimed ? "content" : "profile");
  const [selected, setSelected] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>();
  const [headerLayout, setHeaderLayout] = useState<BioHeaderLayout>("classic");
  const [nameStyle, setNameStyle] = useState<BioNameStyle>({ font: "theme" });
  const [previewBlocks, setPreviewBlocks] = useState<PreviewBlock[]>([]);
  const [mobilePreview, setMobilePreview] = useState(false);
  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);
  const links = useBioLinkReferences(draft.blocks);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const previewOverrides = draft.preset === saved.preset ? overrides : undefined;
  const publishedPath =
    status === "published" && saved.username ? "/@" + encodeURIComponent(saved.username) : null;
  async function copyPublicPage() {
    if (!publishedPath) {
      return;
    }
    try {
      await navigator.clipboard.writeText(new URL(publishedPath, window.location.origin).href);
      toast.success("Public bio link copied");
    } catch {
      toast.error("Could not copy link", "Open the public page and copy its address.");
    }
  }
  function save(publish = false) {
    if (blocked) {
      return;
    }
    const result = validateBioDraft(draft, plan, themes);
    if (!result.ok) {
      setTab(result.tab);
      setMobilePreview(false);
      if (result.blockId) {
        setSelected(result.blockId);
      }
      toast.error("Check your bio page", result.message);
      return;
    }
    void onSave(result.draft, publish);
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Your bio page
          </h1>
          <Badge variant="secondary" className="mt-2">
            {status === "published" ? "Published" : claimed ? "Saved draft" : "Unclaimed"}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "published" ? (
            <Button variant="outline" disabled={blocked} onClick={() => void onUnpublish()}>
              <Globe2 /> Unpublish
            </Button>
          ) : (
            <Button variant="outline" disabled={blocked} onClick={() => save(true)}>
              <Globe2 /> Publish page
            </Button>
          )}
          <Button size="lg" onClick={() => save()} disabled={blocked || (!dirty && claimed)}>
            {busy ? (
              <>
                <BrandSpinner size="sm" /> Saving…
              </>
            ) : (
              <>
                <Save /> {status === "published" ? "Save changes" : "Save draft"}
              </>
            )}
          </Button>
        </div>
      </div>
      <Card className="gap-0 border-[#dce5fa] bg-[#f5f8ff] py-0 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[#dce5fa] bg-white text-primary">
              <Link2 size={16} />
            </span>
            <div className="min-w-0">
              <p className="break-all text-sm font-semibold">
                {publishedPath || "/@" + (draft.username || "username")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {status === "published"
                  ? "Your published page is live. Unsaved edits stay in this editor."
                  : claimed
                    ? "Username reserved. Page is not published."
                    : "Username is reserved when you save."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="bg-white">
              {dirty ? "Unsaved changes" : claimed ? "Saved" : "Not claimed"}
            </Badge>
            {publishedPath && (
              <>
                <Button variant="outline" size="sm" onClick={() => void copyPublicPage()}>
                  <Copy /> Copy link
                </Button>
                <a
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-xs font-medium text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary"
                  href={publishedPath}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={14} /> View page
                </a>
              </>
            )}
          </div>
        </CardContent>
      </Card>
      {overrides && Object.keys(overrides).length > 0 && (
        <p className="text-xs text-muted-foreground">
          Your custom theme overrides are retained and previewed until you choose another preset.
        </p>
      )}
      {status === "published" && (
        <p className="text-xs text-muted-foreground">
          Saved changes update your published page together.
        </p>
      )}
      <div className="flex justify-end xl:hidden">
        <Button
          variant="outline"
          size="sm"
          aria-controls="bio-editor-preview"
          aria-expanded={mobilePreview}
          onClick={() => setMobilePreview((visible) => !visible)}
        >
          <Smartphone /> {mobilePreview ? "Back to editing" : "Preview page"}
        </Button>
      </div>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.72fr)]">
        <fieldset
          disabled={busy}
          className={cn("m-0 min-w-0 border-0 p-0", mobilePreview && "hidden xl:block")}
        >
          <div className="grid min-w-0 items-start gap-3 md:grid-cols-[5rem_minmax(0,1fr)]">
            <div
              role="group"
              aria-label="Bio editor sections"
              className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-background p-1 md:grid-cols-1 md:gap-2"
            >
              {tabs.map(({ id, title, icon: Icon }) => (
                <Button
                  key={id}
                  variant="ghost"
                  size="sm"
                  aria-pressed={tab === id}
                  aria-controls="bio-editor-section"
                  onClick={() => setTab(id)}
                  className={cn(
                    "h-auto min-w-0 flex-col gap-1 rounded-lg px-1 py-2 text-[11px] md:py-2.5",
                    tab === id ? "bg-accent font-semibold text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                  <span className="truncate">{title}</span>
                </Button>
              ))}
            </div>
            <div id="bio-editor-section" className="min-w-0">
              {tab === "profile" && (
                <BioProfileEditor
                  draft={draft}
                  onChange={onChange}
                  avatarPreview={avatarPreview}
                  onAvatarPreviewChange={setAvatarPreview}
                  headerLayout={headerLayout}
                  onHeaderLayoutChange={setHeaderLayout}
                  nameStyle={nameStyle}
                  onNameStyleChange={setNameStyle}
                  themeNameColor={resolvePreviewTheme(getBioTheme(draft.preset, themes), previewOverrides).text}
                />
              )}
              {tab === "content" && (
                <BioContentEditor
                  draft={draft}
                  links={links}
                  onChange={onChange}
                  selected={selected}
                  onSelect={setSelected}
                  previewBlocks={previewBlocks}
                  onAddPreview={(block) => setPreviewBlocks((current) => [...current, block])}
                  onRemovePreview={(id) => setPreviewBlocks((current) => current.filter((block) => block.id !== id))}
                />
              )}
              {tab === "appearance" && (
                <BioAppearanceEditor draft={draft} themes={themes} plan={plan} onChange={onChange} />
              )}
              {tab === "enhance" && <BioEnhancePanel draft={draft} onOpenSection={setTab} />}
            </div>
          </div>
        </fieldset>
        <div id="bio-editor-preview" className={cn("min-w-0 xl:sticky xl:top-5", !mobilePreview && "hidden xl:block")}>
          <BioPagePreview
            draft={draft}
            avatarPreview={avatarPreview}
            headerLayout={headerLayout}
            nameStyle={nameStyle}
            previewBlocks={previewBlocks}
            themes={themes}
            links={links}
            plan={plan}
            overrides={previewOverrides}
          />
        </div>
      </div>
    </div>
  );
}
