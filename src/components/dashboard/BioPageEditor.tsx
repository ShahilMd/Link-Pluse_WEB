import { useState } from "react";
import {
  CircleUserRound,
  Copy,
  ExternalLink,
  Globe2,
  LayoutList,
  Link2,
  Palette,
  Save,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandSpinner } from "@/components/ui/brand-loader";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { BioPagePreview } from "./BioPagePreview";
import { BioProfileEditor } from "./BioProfileEditor";
import { BioContentEditor } from "./BioContentEditor";
import { BioAppearanceEditor } from "./BioAppearanceEditor";
import { useBioLinkReferences } from "./bio-link-references";
import type { BioTheme } from "./bio-themes";
import { validateBioDraft } from "./bio-model";
import type { BioDraft } from "./bio-model";
import type { BioDraftEditorProps } from "./bio-editor-types";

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
type Tab = "profile" | "content" | "appearance";
const tabs: { id: Tab; title: string; icon: LucideIcon }[] = [
  { id: "profile", title: "Profile", icon: CircleUserRound },
  { id: "content", title: "Links & blocks", icon: LayoutList },
  { id: "appearance", title: "Appearance", icon: Palette },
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
  const links = useBioLinkReferences(draft.blocks);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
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
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
              Your creator workspace
            </span>
            <Badge variant="outline" className="border-[#d8e4ff] bg-[#f1f6ff] text-primary">
              {status === "published" ? "Published" : claimed ? "Saved draft" : "Unclaimed"}
            </Badge>
          </div>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.055em]">
            Your bio page
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            One place for everything you create, with a look that feels like you.
          </p>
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
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <fieldset disabled={busy} className="m-0 min-w-0 space-y-4 border-0 p-0">
          <div
            role="group"
            aria-label="Bio editor sections"
            className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-white p-1"
          >
            {tabs.map(({ id, title, icon: Icon }) => (
              <Button
                key={id}
                variant="ghost"
                size="sm"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "h-10 min-w-0 gap-1.5 px-1 text-[11px] sm:text-sm",
                  tab === id ? "bg-[#edf3ff] text-primary" : "text-muted-foreground",
                )}
              >
                <Icon size={16} />
                <span className="truncate">{title}</span>
              </Button>
            ))}
          </div>
          {tab === "profile" && <BioProfileEditor draft={draft} onChange={onChange} />}
          {tab === "content" && (
            <BioContentEditor
              draft={draft}
              links={links}
              onChange={onChange}
              selected={selected}
              onSelect={setSelected}
            />
          )}
          {tab === "appearance" && (
            <BioAppearanceEditor draft={draft} themes={themes} plan={plan} onChange={onChange} />
          )}
        </fieldset>
        <BioPagePreview
          draft={draft}
          themes={themes}
          links={links}
          plan={plan}
          overrides={draft.preset === saved.preset ? overrides : undefined}
        />
      </div>
    </div>
  );
}
