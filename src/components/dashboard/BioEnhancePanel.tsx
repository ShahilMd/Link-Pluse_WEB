import { ArrowRight, CheckCircle2 } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BioDraft } from "./bio-model";

export function BioEnhancePanel({
  draft,
  onOpenSection,
}: {
  draft: BioDraft;
  onOpenSection: (section: "profile" | "content" | "appearance") => void;
}) {
  const suggestions = [
    {
      section: "profile",
      title: "Introduce yourself",
      description: "Add a display name and a short bio so visitors know what they’ll find here.",
      action: "Edit header",
      show: !draft.display_name.trim() || !draft.bio.trim(),
    },
    {
      section: "content",
      title: "Give visitors a next step",
      description: "Add or show a link to the place you most want people to visit.",
      action: "Edit content",
      show: !draft.blocks.some(
        (block) =>
          block.is_visible &&
          ((block.type === "link" && block.url.trim()) ||
            (block.type === "smart_link_ref" && block.short_link_id !== null)),
      ),
    },
    {
      section: "appearance",
      title: "Make your page recognizable",
      description: "Explore themes and check how the colors and buttons look in the phone preview.",
      action: "Browse themes",
      show: draft.preset === "midnight",
    },
  ] as const;
  const available = suggestions.filter((suggestion) => suggestion.show);

  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="px-4 sm:px-5">
        <CardTitle className="font-display text-lg tracking-tight">Enhance your page</CardTitle>
        <CardDescription className="text-xs">
          Suggestions based on your current draft.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 px-4 sm:px-5">
        {available.map(({ section, title, description, action }) => (
          <div key={section} className="rounded-lg border border-border p-3">
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
            <Button className="mt-2" variant="outline" size="sm" onClick={() => onOpenSection(section)}>
              {action} <ArrowRight />
            </Button>
          </div>
        ))}
        {available.length === 0 && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 size={17} className="shrink-0 text-primary" />
            Your draft covers the essentials.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
