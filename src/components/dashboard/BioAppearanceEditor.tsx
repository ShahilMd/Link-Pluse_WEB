import { Check, LockKeyhole } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { canUseBioTheme } from "./bio-themes";
import type { BioTheme } from "./bio-themes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BioDraftEditorProps } from "./bio-editor-types";

export function BioAppearanceEditor({
  draft,
  plan,
  themes,
  onChange,
}: BioDraftEditorProps & { plan?: string; themes: BioTheme[] }) {
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="px-4 sm:px-5">
        <CardTitle className="font-display text-lg tracking-tight">Choose your look</CardTitle>
        <CardDescription className="mt-1 text-xs leading-5">
          Choose a preset that matches your brand. Four free themes are included.
          Premium themes are planned for Creator upgrades.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3 px-4 sm:px-5">
        {themes.map((theme) => {
          const allowed = canUseBioTheme(theme, plan);
          const selected = draft.preset === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              disabled={!allowed}
              aria-pressed={selected}
              title={allowed ? theme.name : "Premium theme — Coming soon"}
              onClick={() => onChange((previous) => ({ ...previous, preset: theme.id }))}
              className={cn(
                "relative min-w-0 rounded-lg border border-border bg-white p-2 text-left transition-colors hover:border-primary disabled:cursor-not-allowed",
                selected && "border-primary ring-1 ring-primary",
              )}
            >
              <div
                style={{
                  background: theme.background_to
                    ? `linear-gradient(135deg,${theme.background_from},${theme.background_to})`
                    : theme.background_from,
                  color: theme.text,
                }}
                className="flex h-[104px] flex-col items-center justify-center gap-1.5 rounded-md"
              >
                <span style={{ background: theme.accent }} className="size-6 rounded-full" />
                <span className="text-[9px] font-semibold">Your name</span>
                {[1, 2].map((value) => (
                  <span
                    key={value}
                    style={{
                      background: theme.button_bg,
                      color: theme.button_text,
                      border: `1px solid ${theme.button_style === "outline" ? theme.button_text : "transparent"}`,
                    }}
                    className="block h-2.5 w-[58%] rounded-full"
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between gap-1">
                <span className="min-w-0 truncate text-xs font-semibold">{theme.name}</span>
                {selected ? (
                  <Check size={14} className="shrink-0 text-primary" />
                ) : !allowed ? (
                  <LockKeyhole size={13} className="shrink-0 text-muted-foreground" />
                ) : (
                  <Badge variant="secondary" className="text-[9px]">
                    {theme.free ? "Free" : "Paid"}
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                {theme.free ? theme.mood : allowed ? "Premium theme" : "Creator · Coming soon"}
              </p>
            </button>
          );
        })}
        <div className="col-span-2 space-y-2 rounded-lg border border-border bg-muted/30 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">Advanced appearance</p>
            <Badge variant="secondary">Coming soon</Badge>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            Customize colors, backgrounds, fonts and button styles, and remove LinkPulse branding
            with the planned Creator plan.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
