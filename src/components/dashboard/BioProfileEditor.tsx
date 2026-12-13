import { useEffect, useState } from "react";
import { ChevronDown, CircleUserRound, Plus, Trash2 } from "@/components/icons";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { checkUsername } from "@/lib/bio-client";
import { toast } from "@/lib/toast";
import { SOCIAL_PLATFORMS } from "./bio-model";
import type { BioDraft, BioSocial } from "./bio-model";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BioDraftEditorProps } from "./bio-editor-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { BioHeaderLayoutPicker } from "./BioHeaderLayoutPicker";
import type { BioHeaderLayout } from "./BioHeaderLayoutPicker";
import { bioNameFonts } from "./bio-name-style";
import type { BioNameStyle } from "./bio-name-style";

const avatarTypes = ["image/jpeg", "image/png", "image/webp"];

export function BioProfileEditor({
  draft,
  onChange,
  avatarPreview,
  onAvatarPreviewChange,
  headerLayout,
  onHeaderLayoutChange,
  nameStyle,
  onNameStyleChange,
  themeNameColor,
}: BioDraftEditorProps & {
  avatarPreview?: string;
  onAvatarPreviewChange: (url?: string) => void;
  headerLayout: BioHeaderLayout;
  onHeaderLayoutChange: (layout: BioHeaderLayout) => void;
  nameStyle: BioNameStyle;
  onNameStyleChange: (style: BioNameStyle) => void;
  themeNameColor: string;
}) {
  const [availability, setAvailability] = useState<{
    username: string;
    available: boolean;
    message: string | null;
  }>();
  useEffect(() => {
    const username = draft.username.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,30}$/.test(username)) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void checkUsername(username, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) {
            setAvailability({ username, ...result });
          }
        })
        .catch(() => {});
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [draft.username]);

  function update<K extends keyof BioDraft>(key: K, value: BioDraft[K]) {
    onChange((previous) => ({ ...previous, [key]: value }));
  }
  function updateSocial(id: string, patch: Partial<BioSocial>) {
    onChange((previous) => ({
      ...previous,
      socials: previous.socials.map((social) =>
        social.id === id ? { ...social, ...patch } : social,
      ),
    }));
  }
  function previewAvatar(file: File) {
    if (!avatarTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error("Choose a JPG, PNG or WebP image under 5 MB");
      return;
    }
    onAvatarPreviewChange(URL.createObjectURL(file));
  }
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="px-4 sm:px-5">
        <CardTitle className="font-display text-lg tracking-tight">Page header</CardTitle>
        <CardDescription className="mt-1 text-xs leading-5">
          The first impression your audience sees when they visit your page.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-4 sm:px-5">
        <BioHeaderLayoutPicker value={headerLayout} onChange={onHeaderLayoutChange} photo={avatarPreview} />
        <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3">
          <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-accent font-semibold text-primary">
            {avatarPreview ? (
              <img src={avatarPreview} alt="" className="size-full object-cover" />
            ) : draft.display_name.trim() ? (
              draft.display_name.trim()[0].toUpperCase()
            ) : (
              <CircleUserRound size={24} />
            )}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="bio-avatar-file" className="text-sm font-semibold">Profile photo</label>
              <Badge variant="secondary">Coming soon</Badge>
            </div>
            <Input
              id="bio-avatar-file"
              type="file"
              accept={avatarTypes.join(",")}
              aria-describedby="bio-avatar-file-note"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) {
                  previewAvatar(file);
                }
              }}
            />
            <p id="bio-avatar-file-note" className="text-xs leading-5 text-muted-foreground">
              You can try a photo in preview. It won’t be uploaded or published.
            </p>
            {avatarPreview && (
              <Button type="button" size="sm" variant="ghost" onClick={() => onAvatarPreviewChange()}>
                Clear preview photo
              </Button>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <label htmlFor="bio-name" className="block text-sm font-medium">
            Display name
          </label>
          <Input
            id="bio-name"
            value={draft.display_name}
            maxLength={60}
            onChange={(event) => update("display_name", event.target.value)}
            placeholder="Your creator name"
          />
        </div>
        <div className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
          <label className="grid content-start gap-2 text-sm font-medium">
            Display name font
            <NativeSelect
              value={nameStyle.font}
              onChange={(event) => {
                const font = bioNameFonts.find(({ id }) => id === event.target.value);
                if (font) {
                  onNameStyleChange({ ...nameStyle, font: font.id });
                }
              }}
            >
              {bioNameFonts.map(({ id, label }) => (
                <NativeSelectOption key={id} value={id}>{label}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <div className="grid content-start gap-2">
            <label htmlFor="bio-name-color" className="text-sm font-medium">Display name color</label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="bio-name-color"
                type="color"
                value={nameStyle.color ?? themeNameColor}
                onChange={(event) => onNameStyleChange({ ...nameStyle, color: event.target.value })}
                className="w-12 cursor-pointer px-1"
              />
              <span className="text-xs text-muted-foreground">{(nameStyle.color ?? themeNameColor).toUpperCase()}</span>
              {nameStyle.color && (
                <Button variant="ghost" size="sm" onClick={() => onNameStyleChange({ font: nameStyle.font })}>
                  Reset
                </Button>
              )}
            </div>
          </div>
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:col-span-2">
            <Badge variant="secondary">Coming soon</Badge>
            Custom name fonts and colors are preview-only.
          </p>
        </div>
        <div className="space-y-2">
          <label htmlFor="bio-username" className="block text-sm font-medium">
            Username
          </label>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm text-muted-foreground">/@</span>
            <Input
              id="bio-username"
              value={draft.username}
              maxLength={30}
              onChange={(event) => update("username", event.target.value.toLowerCase())}
              placeholder="yourname"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            3–30 letters, numbers, underscores or periods.
          </p>
          {availability?.username === draft.username.trim().toLowerCase() && (
            <p
              role="status"
              className={
                availability.available ? "text-xs text-green-700" : "text-xs text-destructive"
              }
            >
              {availability.available
                ? "Username available"
                : availability.message || "Username unavailable"}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <label
            htmlFor="bio-description"
            className="flex items-center justify-between text-sm font-medium"
          >
            Bio{" "}
            <span className="text-xs font-normal text-muted-foreground">
              {draft.bio.length}/160
            </span>
          </label>
          <Textarea
            id="bio-description"
            value={draft.bio}
            maxLength={160}
            rows={3}
            onChange={(event) => update("bio", event.target.value)}
            placeholder="Tell your audience a little about yourself."
          />
        </div>
        <Separator />
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Social profiles</h3>
              <p className="mt-1 text-xs text-muted-foreground">Up to eight social destinations.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={draft.socials.length >= 8}
              onClick={() =>
                update("socials", [
                  ...draft.socials,
                  { id: crypto.randomUUID(), platform: "instagram", url: "" },
                ])
              }
            >
              <Plus /> Add social
            </Button>
          </div>
          {draft.socials.map((social) => (
            <div key={social.id} className="flex flex-wrap items-center gap-2">
              <NativeSelect
                aria-label="Social platform"
                value={social.platform}
                onChange={(event) =>
                  updateSocial(social.id, {
                    platform:
                      SOCIAL_PLATFORMS.find((platform) => platform === event.target.value) ??
                      social.platform,
                  })
                }
              >
                {SOCIAL_PLATFORMS.map((platform) => (
                  <NativeSelectOption key={platform} value={platform}>
                    {platform.charAt(0).toUpperCase() + platform.slice(1)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Input
                className="min-w-[140px] flex-1"
                aria-label={`${social.platform} destination`}
                type={social.platform === "email" ? "text" : "url"}
                maxLength={2048}
                value={social.url}
                onChange={(event) => updateSocial(social.id, { url: event.target.value })}
                placeholder={social.platform === "email" ? "you@example.com" : "https://..."}
              />
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${social.platform} profile`}
                onClick={() =>
                  update(
                    "socials",
                    draft.socials.filter((item) => item.id !== social.id),
                  )
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          {!draft.socials.length && (
            <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
              No social profiles added.
            </p>
          )}
        </div>
        <details className="group rounded-lg border border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            Search appearance{" "}
            <span className="ml-auto text-xs font-normal text-muted-foreground">Optional</span>
            <ChevronDown size={15} className="text-muted-foreground group-open:rotate-180" />
          </summary>
          <div className="space-y-3 border-t border-border p-3">
            <label className="block text-xs font-semibold">
              SEO title
              <Input
                className="mt-1.5"
                value={draft.seo_title}
                maxLength={70}
                onChange={(event) => update("seo_title", event.target.value)}
                placeholder="Your creator page"
              />
            </label>
            <label className="block text-xs font-semibold">
              SEO description
              <Textarea
                className="mt-1.5"
                value={draft.seo_description}
                maxLength={160}
                onChange={(event) => update("seo_description", event.target.value)}
                placeholder="A short search description"
              />
            </label>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
