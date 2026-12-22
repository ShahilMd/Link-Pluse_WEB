import { useEffect, useState } from "react";
import { CircleUserRound, Palette, Search, UsersRound } from "@/components/icons";
import { BouncyAccordion } from "@/components/motion/bouncy-accordion";
import { checkUsername } from "@/lib/bio-client";
import { toast } from "@/lib/toast";
import type { BioDraft } from "./bio-model";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BioDraftEditorProps } from "./bio-editor-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BioMediaLibrary } from "./BioMediaLibrary";
import { BioHeaderLayoutPicker } from "./BioHeaderLayoutPicker";
import type { BioHeaderLayout } from "./BioHeaderLayoutPicker";
import { BioNameFontPicker } from "./BioNameFontPicker";
import type { BioNameStyle } from "./bio-name-style";
import { BioSocialProfiles } from "./BioSocialProfiles";
import "./bio-profile-editor.css";

const avatarTypes = ["image/jpeg", "image/png", "image/webp"];

export function BioProfileEditor({
  draft,
  onChange,
  avatarPreview,
  onAvatarPreviewChange,
  bannerPreview,
  onBannerPreviewChange,
  headerLayout,
  onHeaderLayoutChange,
  nameStyle,
  onNameStyleChange,
  themeNameColor,
}: BioDraftEditorProps & {
  avatarPreview?: string;
  onAvatarPreviewChange: (file?: File) => void;
  bannerPreview?: string;
  onBannerPreviewChange: (file?: File) => void;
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
  function previewImage(file: File, setPreview: (file?: File) => void) {
    if (!avatarTypes.includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      toast.error("Choose a JPG, PNG or WebP image under 5 MB");
      return;
    }
    setPreview(file);
  }
  return (
    <Card className="bio-profile-editor @container gap-0 overflow-hidden py-0 shadow-none">
      <CardHeader className="flex flex-row items-center gap-3 border-b border-border bg-muted/40 px-4 py-5 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <CircleUserRound size={21} aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <CardTitle className="font-display text-lg tracking-tight">Profile</CardTitle>
          <CardDescription className="text-sm">Edit how people find and recognize your page.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 px-4 py-5 sm:px-6">
        <div className="grid items-start gap-4 @lg:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="bio-name" className="block text-sm font-medium">
              Display name
            </label>
            <Input
              id="bio-name"
              className="h-10"
              value={draft.display_name}
              maxLength={60}
              onChange={(event) => update("display_name", event.target.value)}
              placeholder="Your creator name"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="bio-username" className="block text-sm font-medium">
              Username
            </label>
            <div className="flex h-10 items-stretch overflow-hidden rounded-md border border-input bg-background shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
              <span aria-hidden="true" className="grid shrink-0 place-items-center border-r border-input bg-muted/50 px-3 text-sm text-muted-foreground">/@</span>
              <Input
                id="bio-username"
                aria-describedby="bio-username-note"
                className="h-full rounded-none border-0 shadow-none focus-visible:ring-0"
                value={draft.username}
                maxLength={30}
                onChange={(event) => update("username", event.target.value.toLowerCase())}
                placeholder="yourname"
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
            <p id="bio-username-note" className="text-xs leading-5 text-muted-foreground">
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
            className="min-h-24 resize-y"
            value={draft.bio}
            maxLength={160}
            rows={3}
            onChange={(event) => update("bio", event.target.value)}
            placeholder="Tell your audience a little about yourself."
          />
        </div>
        <BouncyAccordion
          defaultValue="social"
          classNames={{
            root: "bio-profile-accordion overflow-hidden rounded-xl border border-border bg-background [&>div+div]:border-t [&>div+div]:border-border",
            item: "bg-background",
            trigger: "min-h-12 gap-3 rounded-lg px-3 hover:bg-muted/50 aria-expanded:bg-muted/35 focus-visible:outline-ring sm:px-4",
            icon: "size-8 rounded-lg bg-primary/10 text-primary",
            title: "text-sm font-semibold",
            description: "text-foreground",
          }}
          items={[
            {
              id: "social",
              title: "Social profiles",
              icon: <UsersRound size={17} />,
              description: <BioSocialProfiles socials={draft.socials} onChange={onChange} />,
            },
            {
              id: "photo",
              title: "Profile photo & styling",
              icon: <Palette size={17} />,
              description: (
                <div className="space-y-4">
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

                      </div>
                      <Input
                        id="bio-avatar-file"
                        className="h-auto cursor-pointer py-1.5 file:mr-2 file:rounded file:bg-primary/10 file:px-2 file:text-primary"
                        type="file"
                        accept={avatarTypes.join(",")}
                        aria-describedby="bio-avatar-file-note"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = "";
                          if (file) {
                            previewImage(file, onAvatarPreviewChange);
                          }
                        }}
                      />
                      <p id="bio-avatar-file-note" className="text-xs leading-5 text-muted-foreground">
                        Uploaded photos are applied when you save your bio.
                      </p>
                      {avatarPreview && (
                        <Button type="button" size="sm" variant="ghost" onClick={() => onAvatarPreviewChange()}>
                          Remove profile photo
                        </Button>
                      )}
                    </div>
                  </div>
                  <BioMediaLibrary />
                  <BioHeaderLayoutPicker value={headerLayout} onChange={onHeaderLayoutChange} photo={avatarPreview} banner={bannerPreview} />
                  {headerLayout === "banner" && (
                    <div className="space-y-2.5 rounded-lg border border-border bg-muted/30 p-3">
                      <label htmlFor="bio-banner-file" className="block text-sm font-semibold">Banner background image</label>
                      {bannerPreview && <img src={bannerPreview} alt="Selected banner background" className="aspect-[4/1] w-full rounded-md object-cover" />}
                      <Input
                        id="bio-banner-file"
                        className="h-auto cursor-pointer py-1.5 file:mr-2 file:rounded file:bg-primary/10 file:px-2 file:text-primary"
                        type="file"
                        accept={avatarTypes.join(",")}
                        aria-describedby="bio-banner-file-note"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = "";
                          if (file) {
                            previewImage(file, onBannerPreviewChange);
                          }
                        }}
                      />
                      <p id="bio-banner-file-note" className="text-xs leading-5 text-muted-foreground">
                        Choose a JPG, PNG, or WebP up to 5 MB.
                      </p>
                      {bannerPreview && (
                        <Button size="sm" variant="ghost" onClick={() => onBannerPreviewChange()}>
                          Clear banner background
                        </Button>
                      )}
                    </div>
                  )}
                  <div className="grid gap-4 rounded-lg border border-border p-3 @md:grid-cols-2">
                    <BioNameFontPicker value={nameStyle.font} name={draft.display_name} onChange={(font) => onNameStyleChange({ ...nameStyle, font })} />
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
                    <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground @md:col-span-2">

                      Save changes to apply your name styling.
                    </p>
                  </div>
                </div>
              ),
            },
            {
              id: "search",
              title: "Search appearance",
              icon: <Search size={17} />,
              description: (
                <div className="space-y-3">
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
              ),
            },
          ]}
        />
      </CardContent>
    </Card>
  );
}
