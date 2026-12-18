import { useState } from "react";
import type { CSSProperties } from "react";
import { Check, LockKeyhole, RefreshCw } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { BioDraftEditorProps } from "./bio-editor-types";
import { resolvePreviewTheme } from "./bio-preview-model";
import { canUseBioTheme } from "./bio-themes";
import type { BioTheme } from "./bio-themes";

const curatedThemes = ["prism-tide", "afterlight", "signal-print", "porcelain", "juniper-press", "ember-room"];

function randomTheme(themes: BioTheme[]) {
  return themes[Math.floor(Math.random() * themes.length)];
}

function ThemeSwatch({ theme, selected, allowed, onClick }: {
  theme: BioTheme;
  selected: boolean;
  allowed: boolean;
  onClick: () => void;
}) {
  const { css_variables: tokens } = resolvePreviewTheme(theme);
  const style = theme.button_style;
  return (
    <button
      type="button"
      disabled={!allowed}
      aria-label={allowed ? theme.name : `${theme.name}, Creator or Pro`}
      aria-pressed={selected}
      title={theme.mood}
      onClick={onClick}
      className="group grid min-w-0 content-start gap-1.5 rounded-xl border-0 bg-transparent p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed"
    >
      <span
        aria-hidden="true"
        data-pattern={theme.pattern}
        data-font={theme.font}
        style={tokens as CSSProperties}
        className={cn(
          "bio-theme-tile relative isolate flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-xl border border-black/10 bg-[var(--lp-bg)] [background-image:var(--lp-bg-image)] px-3 pt-2.5 pb-3 text-[var(--lp-text)] transition-shadow",
          selected ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : "group-enabled:group-hover:ring-1 group-enabled:group-hover:ring-primary/70",
        )}
      >
        <span className="text-[clamp(1.25rem,3vw,1.875rem)] leading-tight font-semibold">Aa</span>
        <span
          style={{
            backgroundColor: tokens["--lp-btn-bg"],
            color: tokens["--lp-btn-text"],
            borderColor: style === "outline" ? tokens["--lp-btn-text"] : "transparent",
            borderRadius: tokens["--lp-radius"],
            boxShadow: style === "hard-shadow" ? `3px 3px 0 ${theme.accent}` :
              style === "soft-shadow" ? "0 4px 12px #0003" :
              style === "glass" ? "inset 0 0 0 1px #ffffff88" : undefined,
          }}
          className="flex min-h-7 items-center justify-center border px-1 text-[10px] font-semibold leading-none"
        >
          Link
        </span>
        {selected ? (
          <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check size={12} /></span>
        ) : !allowed && (
          <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-black/65 text-white"><LockKeyhole size={11} /></span>
        )}
      </span>
      <span className="text-center text-xs leading-tight font-medium">{theme.name}</span>
    </button>
  );
}

export function BioThemeGallery({
  draft, plan, themes, onChange,
}: BioDraftEditorProps & { plan?: string; themes: BioTheme[] }) {
  const [curated, setCurated] = useState(false);
  const featured = themes.filter((theme) => curatedThemes.includes(theme.id));
  const displayed = curated ? featured : [...featured, ...themes.filter((theme) => !curatedThemes.includes(theme.id))];
  const candidates = displayed.filter((theme) => theme.id !== draft.preset && canUseBioTheme(theme, plan));
  const selected = themes.find((theme) => theme.id === draft.preset);

  function selectTheme(theme: BioTheme) {
    onChange((previous) => previous.preset === theme.id
      ? previous
      : { ...previous, preset: theme.id, themeOverrides: {} });
  }

  return (
    <Card className="gap-5 py-5 shadow-none">
      <link rel="stylesheet" href="/bio-theme.css" precedence="default" />
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
        <div className="space-y-1">
          <CardTitle className="font-display text-xl tracking-tight">Theme</CardTitle>
          <CardDescription aria-live="polite">{selected?.name ? `Selected: ${selected.name}` : "Choose a theme for your page."}</CardDescription>
        </div>
        <Button variant="outline" size="sm" disabled={!candidates.length} onClick={() => {
          const next = randomTheme(candidates);
          if (next) selectTheme(next);
        }}>
          <RefreshCw /> Shuffle
        </Button>
      </CardHeader>
      <CardContent className="space-y-4 px-4 sm:px-6">
        <div role="group" aria-label="Theme collections" className="flex gap-2 border-b border-border">
          {[{ name: "All themes", curated: false }, { name: "Curated", curated: true }].map((collection) => (
            <Button
              key={collection.name}
              size="sm"
              variant="ghost"
              aria-pressed={curated === collection.curated}
              onClick={() => setCurated(collection.curated)}
              className={cn("h-10 rounded-none border-b-2 border-b-transparent px-3 text-muted-foreground", curated === collection.curated && "border-b-primary font-semibold text-primary")}
            >
              {collection.name}
            </Button>
          ))}
        </div>
        {displayed.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))] gap-x-3 gap-y-4">
            {displayed.map((theme) => (
              <ThemeSwatch key={theme.id} theme={theme} selected={theme.id === draft.preset} allowed={canUseBioTheme(theme, plan)} onClick={() => selectTheme(theme)} />
            ))}
          </div>
        ) : (
          <p className="py-4 text-sm text-muted-foreground">No curated themes are available yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
