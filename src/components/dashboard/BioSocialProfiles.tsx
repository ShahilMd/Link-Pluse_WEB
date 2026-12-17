import { useLayoutEffect, useRef, useState } from "react";
import {
  Facebook01Icon,
  GlobeIcon,
  InstagramIcon,
  Mail01Icon,
  NewTwitterIcon,
  SpotifyIcon,
  TelegramIcon,
  TiktokIcon,
  WhatsappIcon,
  ThreadsIcon,
  SnapchatIcon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft, ChevronRight, Plus, Search, Trash2, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { socialUrl, socialUsernameBases } from "./bio-model";
import type { BioSocial, SocialPlatform } from "./bio-model";
import type { BioDraftEditorProps } from "./bio-editor-types";

const apps = {
  instagram: { name: "Instagram", icon: InstagramIcon },
  email: { name: "Email", icon: Mail01Icon },
  facebook: { name: "Facebook", icon: Facebook01Icon },
  youtube: { name: "YouTube", icon: YoutubeIcon },
  x: { name: "X (formerly Twitter)", icon: NewTwitterIcon },
  tiktok: { name: "TikTok", icon: TiktokIcon },
  whatsapp: { name: "WhatsApp", icon: WhatsappIcon },
  telegram: { name: "Telegram", icon: TelegramIcon },
  spotify: { name: "Spotify", icon: SpotifyIcon },
  threads: { name: "Threads", icon: ThreadsIcon },
  snapchat: { name: "Snapchat", icon: SnapchatIcon },
  whatsapp_channel: { name: "WhatsApp Channel", icon: WhatsappIcon },
  website: { name: "Website", icon: GlobeIcon },
} satisfies Record<SocialPlatform, { name: string; icon: typeof InstagramIcon }>;

const appPlatforms = Object.keys(apps) as SocialPlatform[];

function destinationField(platform: SocialPlatform) {
  if (platform === "email") {
    return { label: "Email address", placeholder: "you@example.com", mode: "email" } as const;
  }
  if (platform === "whatsapp") {
    return {
      label: "Phone number with country code or link",
      placeholder: "+1 555 123 4567",
      mode: "text",
    } as const;
  }
  if (socialUsernameBases[platform]) {
    return { label: "Username or profile link", placeholder: "@yourname", mode: "text" } as const;
  }
  return { label: "Link", placeholder: "https://…", mode: "url" } as const;
}

export function BioSocialProfiles({
  socials,
  onChange,
}: Pick<BioDraftEditorProps, "onChange"> & { socials: BioSocial[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [platform, setPlatform] = useState<SocialPlatform | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);

  useLayoutEffect(() => {
    if (platform && dialog.current?.open) {
      field.current?.focus();
    }
  }, [platform]);

  function open(social?: BioSocial) {
    setSearch("");
    setInvalid(false);
    setEditing(social?.id ?? null);
    setPlatform(social?.platform ?? null);
    setValue(social?.url.replace(/^mailto:/i, "") ?? "");
    dialog.current?.showModal();
    if (social && social.platform === platform) {
      field.current?.focus();
    } else {
      heading.current?.focus();
    }
  }

  const app = platform ? apps[platform] : null;
  const destination = platform ? destinationField(platform) : null;
  const query = search.trim().toLowerCase();
  const matches = appPlatforms.filter((id) => apps[id].name.toLowerCase().includes(query));

  return (
    <section aria-labelledby="bio-social-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="bio-social-heading" className="text-sm font-semibold">Social profiles</h3>
        <Button variant="outline" size="sm" aria-haspopup="dialog" disabled={socials.length >= 8} onClick={() => open()}>
          <Plus /> Add social
        </Button>
      </div>
      {socials.length >= 8 && <p className="text-xs text-muted-foreground">Your page can show up to eight social profiles.</p>}
      {socials.length === 0 && <p className="text-sm text-muted-foreground">Add an app to show its icon on your bio page.</p>}
      <ul className="space-y-2">
        {socials.map((social) => {
          const item = apps[social.platform];
          return (
            <li key={social.id} className="flex items-center gap-1 rounded-xl border border-border p-1.5">
              <button
                type="button"
                aria-label={`Edit ${item.name} profile`}
                aria-haspopup="dialog"
                onClick={() => open(social)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border-0 bg-transparent p-2 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                  <HugeiconsIcon icon={item.icon} size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{item.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{social.url.replace(/^mailto:/i, "")}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${item.name} profile`}
                onClick={() => onChange((draft) => ({
                  ...draft,
                  socials: draft.socials.filter(({ id }) => id !== social.id),
                }))}
              >
                <Trash2 />
              </Button>
            </li>
          );
        })}
      </ul>
      <dialog
        ref={dialog}
        aria-labelledby="bio-social-drawer-title"
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/45 open:flex sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-2xl"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-5 py-4 sm:px-6 sm:py-5">
          {app && !editing && (
            <Button variant="ghost" size="icon" aria-label="Back to apps" onClick={() => {
              setPlatform(null);
              setValue("");
              setInvalid(false);
              heading.current?.focus();
            }}>
              <ArrowLeft />
            </Button>
          )}
          <h4 ref={heading} id="bio-social-drawer-title" tabIndex={-1} className="m-0 min-w-0 flex-1 font-display text-lg font-semibold tracking-tight outline-none sm:text-xl">
            {app ? `${editing ? "Edit" : "Add"} ${app.name}` : "Add social profile"}
          </h4>
          <Button variant="ghost" size="icon" className="rounded-full bg-muted" aria-label="Close social drawer" onClick={() => dialog.current?.close()}>
            <X />
          </Button>
        </div>
        {platform && app && destination ? (
          <form className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6" noValidate onSubmit={(event) => {
            event.preventDefault();
            const url = socialUrl(platform, value);
            if (!url) {
              setInvalid(true);
              field.current?.focus();
              return;
            }
            const social = { id: editing ?? crypto.randomUUID(), platform, url };
            onChange((draft) => ({
              ...draft,
              socials: editing
                ? draft.socials.map((item) => item.id === editing ? social : item)
                : draft.socials.length < 8 ? [...draft.socials, social] : draft.socials,
            }));
            dialog.current?.close();
          }}>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                <HugeiconsIcon icon={app.icon} size={23} aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold">{app.name}</span>
            </div>
            <div className="space-y-2.5">
              <label htmlFor="bio-social-destination" className="block text-sm font-medium">{destination.label}</label>
              <Input
                ref={field}
                id="bio-social-destination"
                className="h-11"
                inputMode={destination.mode}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                placeholder={destination.placeholder}
                value={value}
                maxLength={2048}
                aria-invalid={invalid}
                aria-describedby={invalid ? "bio-social-error" : undefined}
                onChange={(event) => {
                  setValue(event.target.value);
                  setInvalid(false);
                }}
              />
              {invalid && <p id="bio-social-error" role="alert" className="text-xs text-destructive">
                Enter a valid {destination.label.toLowerCase()}.
              </p>}
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={!value.trim()}>{editing ? "Save profile" : "Add profile"}</Button>
          </form>
        ) : (
          <div className="flex min-h-0 flex-col">
            <div className="shrink-0 border-b border-border px-5 py-4 sm:px-6">
              <div className="relative">
                <Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Search apps"
                  placeholder="Search apps"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="h-11 rounded-xl bg-muted/35 pl-10"
                />
              </div>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-3 sm:px-6">
              {matches.length ? (
                <ul className="m-0 list-none divide-y divide-border p-0">
                  {matches.map((id) => (
                    <li key={id} className="py-1">
                      <button
                        type="button"
                        className="flex min-h-14 w-full items-center gap-3 rounded-xl border-0 bg-transparent px-2 py-2 text-left transition-colors hover:bg-accent/65 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                        onClick={() => setPlatform(id)}
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                          <HugeiconsIcon icon={apps[id].icon} size={20} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-medium">{apps[id].name}</span>
                        <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p role="status" className="my-5 rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
                  No apps match your search.
                </p>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
