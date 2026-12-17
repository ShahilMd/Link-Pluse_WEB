import { useState } from "react";
import { ArrowLeft, ChevronRight, Image, LayoutList, LockKeyhole, Palette, Shapes, Type } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { BioDraftEditorProps } from "./bio-editor-types";
import { resolvePreviewTheme } from "./bio-preview-model";
import { getBioTheme } from "./bio-themes";
import type { BioTheme } from "./bio-themes";
import { BioThemeGallery } from "./BioThemeGallery";

const buttonStyles = { filled: "Filled", outline: "Outline", "soft-shadow": "Soft shadow", "hard-shadow": "Hard shadow", glass: "Glass" };
const corners = { none: "Square", sm: "Slightly rounded", md: "Rounded", full: "Pill" };
const fonts = { inter: "Inter", "space-grotesk": "Space Grotesk", "dm-sans": "DM Sans", "plus-jakarta-sans": "Plus Jakarta Sans", sora: "Sora", fraunces: "Fraunces" };
const colors = [
  { id: "text", label: "Page text", token: "--lp-text" },
  { id: "accent", label: "Accent", token: "--lp-accent" },
  { id: "button_bg", label: "Button background", token: "--lp-btn-bg" },
  { id: "button_text", label: "Button text", token: "--lp-btn-text" },
] as const;
const sections = [
  { id: "wallpaper", name: "Wallpaper", icon: Image },
  { id: "buttons", name: "Buttons", icon: Shapes },
  { id: "text", name: "Text", icon: Type },
  { id: "colors", name: "Colors", icon: Palette },
  { id: "footer", name: "Footer", icon: LayoutList },
] as const;

type Section = "theme" | (typeof sections)[number]["id"];

function SelectSetting({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <NativeSelect className="w-full" value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.entries(options).map(([id, name]) => <NativeSelectOption key={id} value={id}>{name}</NativeSelectOption>)}
      </NativeSelect>
    </label>
  );
}

function ColorSetting({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
      <Input type="color" value={value} className="size-10 shrink-0 cursor-pointer p-1" onChange={(event) => onChange(event.target.value.toUpperCase())} />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block font-mono text-xs text-muted-foreground">{value}</span>
      </span>
    </label>
  );
}

function group(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

export function BioAppearanceEditor({
  draft, plan, themes, onChange,
}: BioDraftEditorProps & { plan?: string; themes: BioTheme[] }) {
  const [section, setSection] = useState<Section | null>(null);
  const paid = plan === "creator" || plan === "pro";
  const preset = getBioTheme(draft.preset, themes);
  const current = resolvePreviewTheme(preset, draft.themeOverrides);
  const { background, button, css_variables: tokens } = current;
  const badgeVisible = !paid || draft.themeOverrides?.show_badge === true;
  const summaries = {
    wallpaper: background.type === "gradient" ? "Gradient" : "Solid",
    buttons: buttonStyles[button.style as keyof typeof buttonStyles],
    text: fonts[current.font as keyof typeof fonts],
    colors: "",
    footer: badgeVisible ? "Branding shown" : "Branding hidden",
  };

  function update(section: string, value: unknown) {
    onChange((previous) => {
      const overrides = { ...previous.themeOverrides };
      if (value === undefined) delete overrides[section];
      else overrides[section] = value;
      return { ...previous, themeOverrides: overrides };
    });
  }

  function updateWallpaper(value?: { type: string; from: string; to?: string }) {
    onChange((previous) => {
      const overrides = { ...previous.themeOverrides };
      const remaining = { ...group(overrides.colors) };
      delete remaining.bg;
      if (Object.keys(remaining).length) overrides.colors = remaining;
      else delete overrides.colors;
      if (value) overrides.background = value;
      else delete overrides.background;
      return { ...previous, themeOverrides: overrides };
    });
  }

  const back = (
    <Button variant="ghost" size="sm" onClick={() => setSection(null)} className="w-fit text-muted-foreground">
      <ArrowLeft /> Back to Design
    </Button>
  );

  if (section === "theme") {
    return <div className="space-y-3">{back}<BioThemeGallery draft={draft} plan={plan} themes={themes} onChange={onChange} /></div>;
  }

  if (section) {
    const selected = sections.find(({ id }) => id === section);
    const resetKey = { wallpaper: "background", buttons: "button", text: "font", colors: "colors", footer: "show_badge" }[section];
    return (
      <Card className="gap-4 py-5 shadow-none">
        <CardHeader className="gap-2 px-4 sm:px-6">
          {back}
          <CardTitle className="font-display text-xl tracking-tight">{selected?.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-4 sm:px-6">
          {!paid && (
            <p className="flex items-center gap-2 rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
              <LockKeyhole size={15} className="shrink-0" /> Customize with a Creator or Pro plan.
            </p>
          )}
          <fieldset disabled={!paid} className="m-0 min-w-0 space-y-4 border-0 p-0 disabled:opacity-65">
            {section === "wallpaper" && <>
              <SelectSetting label="Background style" value={background.type} options={{ solid: "Solid", gradient: "Gradient" }} onChange={(type) => updateWallpaper({ type, from: background.from, ...(type === "gradient" ? { to: background.to ?? current.accent } : {}) })} />
              <ColorSetting label={background.type === "gradient" ? "Start color" : "Background color"} value={background.from} onChange={(from) => updateWallpaper({ type: background.type, from, ...(background.to ? { to: background.to } : {}) })} />
              {background.type === "gradient" && <ColorSetting label="End color" value={background.to ?? current.accent} onChange={(to) => updateWallpaper({ type: "gradient", from: background.from, to })} />}
            </>}
            {section === "buttons" && <>
              <SelectSetting label="Button style" value={button.style} options={buttonStyles} onChange={(style) => update("button", { ...group(draft.themeOverrides?.button), style })} />
              <SelectSetting label="Corners" value={button.radius} options={corners} onChange={(radius) => update("button", { ...group(draft.themeOverrides?.button), radius })} />
            </>}
            {section === "text" && <SelectSetting label="Page font" value={current.font} options={fonts} onChange={(font) => update("font", font)} />}
            {section === "colors" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {colors.map(({ id, label, token }) => (
                  <ColorSetting key={id} label={label} value={tokens[token]} onChange={(value) => update("colors", { ...group(draft.themeOverrides?.colors), [id]: value })} />
                ))}
              </div>
            )}
            {section === "footer" && (
              <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-4 text-sm font-medium">
                Show “Made with LinkPulse”
                <input type="checkbox" checked={badgeVisible} className="size-5 accent-primary" onChange={(event) => update("show_badge", event.target.checked ? true : undefined)} />
              </label>
            )}
            {(Boolean(draft.themeOverrides?.[resetKey]) || (section === "wallpaper" && Boolean(group(draft.themeOverrides?.colors).bg))) && (
              <Button variant="outline" size="sm" onClick={() => section === "wallpaper" ? updateWallpaper() : update(resetKey, undefined)}>
                Reset to theme
              </Button>
            )}
          </fieldset>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gap-5 py-5 shadow-none">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle className="font-display text-xl tracking-tight">Design</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 px-4 sm:px-6">
        <Button variant="outline" onClick={() => setSection("theme")} className="h-auto min-h-16 w-full justify-start gap-3 rounded-xl px-3 py-2.5 text-left whitespace-normal sm:px-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border font-serif text-base" style={{ background: tokens["--lp-bg"], color: tokens["--lp-text"] }}>Aa</span>
          <span className="flex-1 font-semibold">Theme</span>
          <span className="text-right text-xs text-muted-foreground sm:text-sm">{preset.name}</span>
          <ChevronRight className="shrink-0 text-muted-foreground" />
        </Button>
        <section aria-labelledby="bio-customize-title" className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 id="bio-customize-title" className="text-sm font-semibold">Customize</h3>
            {!paid && <Badge variant="secondary">Creator / Pro</Badge>}
          </div>
          <div className="space-y-2.5">
            {sections.map(({ id, name, icon: Icon }) => (
              <Button key={id} variant="outline" onClick={() => setSection(id)} className="h-auto min-h-14 w-full justify-start gap-3 rounded-xl px-3 py-2 text-left whitespace-normal sm:px-4">
                {id === "wallpaper" ? (
                  <span aria-hidden="true" className="size-9 shrink-0 rounded-lg border border-border" style={{ backgroundColor: background.from, backgroundImage: tokens["--lp-bg-image"] }} />
                ) : id === "colors" ? (
                  <span aria-hidden="true" className="flex size-9 shrink-0 overflow-hidden rounded-lg border border-border">
                    {[background.from, current.accent, current.text].map((color, index) => (
                      <span key={index} className="flex-1" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                ) : (
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon size={17} /></span>
                )}
                <span className="flex-1">{name}</span>
                <span className="text-right text-xs text-muted-foreground sm:text-sm">{summaries[id]}</span>
                <ChevronRight className="shrink-0 text-muted-foreground" />
              </Button>
            ))}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
