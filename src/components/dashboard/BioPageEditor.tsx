import { downloadResource } from "@/lib/resource-client";
import { useEffect, useRef, useState } from "react";
import {
  CircleUserRound,
  Copy,
  ExternalLink,
  Globe2,
  LayoutList,
  Palette,
  Save,
  Smartphone,
  Sparkles,
} from "@/components/icons";
import type { UIIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BrandSpinner } from "@/components/ui/brand-loader";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { uploadBioImage } from "@/lib/bio-client";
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

type Props = BioDraftEditorProps & {
  saved: BioDraft;
  onSave: (draft: BioDraft, publish: boolean) => Promise<void>;
  plan?: string;
  themes: BioTheme[];
  busy: boolean;
  blocked: boolean;
  status?: "draft" | "published";
  claimed: boolean;
  onUnpublish: () => Promise<void>;
};
type Tab = "profile" | "content" | "appearance" | "enhance";
const tabs: { id: Tab; title: string; icon: UIIcon }[] = [
  { id: "content", title: "Links & blocks", icon: LayoutList },
  { id: "profile", title: "Profile", icon: CircleUserRound },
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
  onUnpublish,
}: Props) {
  const [tab, setTab] = useState<Tab>(claimed ? "content" : "profile");
  const [selected, setSelected] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>();
  const [bannerPreview, setBannerPreview] = useState<string>();
  const headerLayout = draft.header?.layout ?? "classic";
  const nameStyle: BioNameStyle = { font: draft.header?.name_font ?? "theme", color: draft.header?.name_color ?? undefined };
  const [uploading, setUploading] = useState(false);
  const uploadLock = useRef(false);
  function updateHeader(patch: Partial<NonNullable<BioDraft["header"]>>) {
    onChange((current) => ({
      ...current, header: { layout: "classic", name_font: "theme", ...current.header, ...patch },
    }));
  }
  async function upload(file: File, apply: (url: string) => void) {
    if (uploadLock.current) return;
    uploadLock.current = true;
    setUploading(true);
    try {
      apply(await uploadBioImage(file));
    } catch (error) {
      toast.error("Could not upload image", error instanceof Error ? error.message : "Try again.");
    } finally {
      uploadLock.current = false;
      setUploading(false);
    }
  }
  const [thumbnails, setThumbnails] = useState<ReadonlyMap<string, string>>(() => new Map());
  const thumbnailUrls = useRef(new Map<string, string>());
  useEffect(() => {
    const urls = thumbnailUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);
  function setThumbnail(id: string, file?: File) {
    if (file) {
      void upload(file, (url) => {
        updateThumbnailPreview(id, file);
        onChange((current) => ({
          ...current, blocks: current.blocks.map((block) => block.id === id && block.type === "link" ? { ...block, thumbnail: url } : block),
        }));
      });
    } else {
      updateThumbnailPreview(id);
      onChange((current) => ({
        ...current, blocks: current.blocks.map((block) => block.id === id && block.type === "link" ? { ...block, thumbnail: "" } : block),
      }));
    }
  }
  function updateThumbnailPreview(id: string, file?: File) {
    const urls = thumbnailUrls.current;
    const previous = urls.get(id);
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    if (file) {
      urls.set(id, URL.createObjectURL(file));
    } else {
      urls.delete(id);
    }
    setThumbnails(new Map(urls));
  }
  const [previewFocused, setPreviewFocused] = useState(false);
  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);
  useEffect(() => {
    return () => {
      if (bannerPreview) {
        URL.revokeObjectURL(bannerPreview);
      }
    };
  }, [bannerPreview]);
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
    if (blocked || uploadLock.current) {
      return;
    }
    const result = validateBioDraft(draft, plan, themes);
    if (!result.ok) {
      setTab(result.tab);
      setPreviewFocused(false);
      if (result.blockId) {
        setSelected(result.blockId);
      }
      toast.error("Check your bio page", result.message);
      return;
    }
    void onSave(result.draft, publish);
  }
  return (
    <div className="bio-workspace min-w-0 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="min-w-0 space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Bio page</h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary">{publishedPath ? "Live" : "Draft"}</Badge>
            <span className="break-all">{publishedPath || "/@" + (draft.username || "username")}</span>
            {publishedPath && (
              <>
                <Button variant="ghost" size="icon-xs" aria-label="Copy public link" onClick={() => void copyPublicPage()}>
                  <Copy />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void downloadResource("/bio/qr.png", "bio-qr.png").catch((error: Error) => toast.error("Could not download QR code", error.message))}>
                  Download QR
                </Button>
                <a
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary"
                  href={publishedPath}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View page <ExternalLink size={13} />
                </a>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty && <span role="status" className="text-xs text-muted-foreground">Unsaved changes</span>}
          <Button
            variant="outline"
            aria-pressed={previewFocused}
            aria-controls="bio-editor-preview"
            onClick={() => setPreviewFocused((focused) => !focused)}
          >
            <Smartphone /> {previewFocused ? "Back to editing" : "Show live preview"}
          </Button>
          {status === "published" ? (
            <Button variant="outline" disabled={blocked || uploading} onClick={() => void onUnpublish()}>
              Unpublish
            </Button>
          ) : claimed && (
            <Button variant="outline" disabled={blocked || uploading || !dirty} onClick={() => save()}>
              Save draft
            </Button>
          )}
          <Button
            disabled={blocked || uploading || (status === "published" && !dirty)}
            onClick={() => save(status !== "published")}
          >
            {busy ? <BrandSpinner size="sm" /> : status === "published" ? <Save /> : <Globe2 />}
            {busy ? "Saving…" : status === "published" ? "Save changes" : "Publish page"}
          </Button>
          {!claimed && (
            <Button variant="outline" disabled={blocked || uploading} onClick={() => save()}>Save draft</Button>
          )}
        </div>
      </header>
      {uploading && <p role="status" className="text-sm text-muted-foreground">Uploading image…</p>}
      {status === "published" && (
        <p className="text-xs text-muted-foreground">
          Saved changes update your published page together.
        </p>
      )}
      <div className="bio-workspace-layout grid min-w-0 items-start gap-5" data-preview-focused={previewFocused}>
        <fieldset disabled={busy || uploading} className="bio-workspace-editor m-0 min-w-0 border-0 p-0">
          <div className="min-w-0 space-y-4">
            <div
              role="group"
              aria-label="Bio editor sections"
              className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-background p-2 sm:flex sm:flex-wrap sm:gap-3 sm:p-2.5"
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
                    "h-auto min-h-10 min-w-0 justify-start gap-2 rounded-lg px-3 py-2 text-left whitespace-normal has-[>svg]:px-3 sm:px-4 sm:has-[>svg]:px-4",
                    tab === id ? "bg-accent font-semibold text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  <span>{title}</span>
                </Button>
              ))}
            </div>
            <div id="bio-editor-section" className="min-w-0">
              {tab === "profile" && (
                <BioProfileEditor
                  draft={draft}
                  onChange={onChange}
                  avatarPreview={avatarPreview ?? (draft.avatar_url || undefined)}
                  onAvatarPreviewChange={(file) => {
                    if (!file) {
                      setAvatarPreview(undefined);
                      onChange((current) => ({ ...current, avatar_url: "" }));
                    } else {
                      void upload(file, (url) => {
                        setAvatarPreview(URL.createObjectURL(file));
                        onChange((current) => ({ ...current, avatar_url: url }));
                      });
                    }
                  }}
                  bannerPreview={bannerPreview ?? (draft.header?.banner_url || undefined)}
                  onBannerPreviewChange={(file) => {
                    if (!file) {
                      setBannerPreview(undefined);
                      updateHeader({ banner_url: null });
                    } else {
                      void upload(file, (url) => {
                        setBannerPreview(URL.createObjectURL(file));
                        updateHeader({ banner_url: url });
                      });
                    }
                  }}
                  headerLayout={headerLayout}
                  onHeaderLayoutChange={(layout: BioHeaderLayout) => updateHeader({ layout })}
                  nameStyle={nameStyle}
                  onNameStyleChange={(style) => updateHeader({ name_font: style.font, name_color: style.color ?? null })}
                  themeNameColor={resolvePreviewTheme(getBioTheme(draft.preset, themes), draft.themeOverrides).text}
                />
              )}
              {tab === "content" && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setTab("profile")}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-background p-4 text-left hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <CircleUserRound className="size-9 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{draft.display_name || "Your profile"}</span>
                      <span className="block truncate text-xs text-muted-foreground">{draft.bio || "Add a short bio and social links"}</span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-primary">Edit profile</span>
                  </button>
                  <BioContentEditor
                    draft={draft}
                    links={links}
                    onChange={onChange}
                    selected={selected}
                    onSelect={setSelected}
                    thumbnails={thumbnails}
                    onThumbnailChange={setThumbnail}
                    onImageUpload={(id, file) => void upload(file, (url) => onChange((current) => ({
                      ...current, blocks: current.blocks.map((block) => block.id === id && block.type === "image" ? { ...block, image_url: url } : block),
                    }))) }
                  />
                </div>
              )}
              {tab === "appearance" && (
                <BioAppearanceEditor draft={draft} themes={themes} plan={plan} onChange={onChange} />
              )}
              {tab === "enhance" && <BioEnhancePanel draft={draft} onOpenSection={setTab} />}
            </div>
          </div>
        </fieldset>
        <aside id="bio-editor-preview" aria-label="Live bio preview" className="bio-workspace-preview min-w-0">
          <BioPagePreview
            draft={draft}
            avatarPreview={avatarPreview}
            bannerPreview={bannerPreview}
            thumbnails={thumbnails}
            headerLayout={headerLayout}
            nameStyle={nameStyle}
            themes={themes}
            links={links}
            plan={plan}
          />
        </aside>
      </div>
    </div>
  );
}
