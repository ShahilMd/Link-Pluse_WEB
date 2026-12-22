import { useRef, useState } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import {
  CalendarDays, ChevronRight, LayoutGrid, Link2, Mail, Plus, Search, Share2, Sparkles, Tag, Text, Video, X,
} from "@/components/icons";
import type { UIIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { BioBlockType } from "./bio-model";
import { parseDraftUrl } from "./overview-model";

const categories = [
  { id: "suggested", label: "Suggested", icon: Sparkles },
  { id: "commerce", label: "Commerce", icon: Tag },
  { id: "social", label: "Social", icon: Share2 },
  { id: "media", label: "Media", icon: Video },
  { id: "contact", label: "Contact", icon: Mail },
  { id: "events", label: "Events", icon: CalendarDays },
  { id: "text", label: "Text", icon: Text },
  { id: "all", label: "View all", icon: LayoutGrid },
] as const;
type Category = (typeof categories)[number]["id"];
const suggestedBlocks: readonly BioBlockType[] = ["collection", "link", "product", "form"];

type BlockOption = {
  title: string;
  description: string;
  icon: UIIcon;
  category: Exclude<Category, "suggested" | "all"> | null;
  type: BioBlockType;
};

export function BioBlockPicker({
  options,
  canAdd,
  onAdd,
  disabled,
}: {
  options: readonly BlockOption[];
  canAdd: (type: BioBlockType) => boolean;
  onAdd: (type: BioBlockType, url?: string) => void;
  disabled: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("suggested");
  const term = query.trim().toLowerCase();
  const url = parseDraftUrl(query);
  const candidates = category === "suggested" && !term
    ? suggestedBlocks.flatMap((type) => options.filter((option) => option.type === type))
    : options;
  const matches = candidates.filter(
    (option) =>
      (category === "all" || category === "suggested" || option.category === category) &&
      (!term || (option.title + " " + option.description).toLowerCase().includes(term)),
  );

  const categoryLabel = categories.find(({ id }) => id === category)?.label;

  function add(type: BioBlockType, destination?: string) {
    dialog.current?.close();
    onAdd(type, destination);
  }

  return (
    <>
      <AnimateIcon asChild animateOnHover>
        <Button
          size="sm"
          disabled={disabled}
          aria-haspopup="dialog"
          onClick={() => {
            setQuery("");
            setCategory("suggested");
            dialog.current?.showModal();
            search.current?.focus();
          }}
        >
          <Plus /> Add block
        </Button>
      </AnimateIcon>
      <dialog
        ref={dialog}
        aria-labelledby="bio-block-picker-title"
        className="m-auto max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background p-0 text-foreground shadow-xl backdrop:bg-black/40 motion-safe:open:animate-in motion-safe:open:fade-in motion-safe:open:zoom-in-95"
      >
        <div className="sticky top-0 z-10 border-b border-border bg-background px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="bio-block-picker-title" className="font-display text-xl font-semibold tracking-tight">
              Block library
            </h2>
            <Button variant="ghost" size="icon" aria-label="Close block library" onClick={() => dialog.current?.close()}>
              <X />
            </Button>
          </div>
          <form
            className="relative mt-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (url && canAdd("link")) {
                add("link", url);
              }
            }}
          >
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={search}
              type="search"
              aria-label="Paste a URL or search blocks"
              placeholder="Paste a URL or search blocks"
              className="h-11 bg-muted/45 pl-10"
              maxLength={2048}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </form>
        </div>
        <div className="px-4 py-4 sm:px-6 sm:py-5">
          {url ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
              <span className="min-w-0 flex-1 break-all text-sm text-muted-foreground">{url}</span>
              <Button disabled={!canAdd("link")} onClick={() => add("link", url)}>
                <Link2 /> Add pasted link
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5">
              <div
                role="group"
                aria-label="Block categories"
                className="flex min-w-0 flex-wrap gap-1 sm:flex-col"
              >
                {categories.map(({ id, label, icon: Icon }) => (
                  <Button
                    key={id}
                    size="sm"
                    variant={category === id ? "secondary" : "ghost"}
                    aria-pressed={category === id}
                    onClick={() => setCategory(id)}
                    className={cn("justify-start rounded-lg", category === id && "font-semibold text-primary")}
                  >
                    <Icon /> {label}
                  </Button>
                ))}
              </div>
              <section aria-labelledby="bio-block-category-title" className="min-w-0 space-y-2.5">
                <h3 id="bio-block-category-title" className="text-sm font-semibold">
                  {category === "all" ? "All blocks" : category === "suggested" && term ? "Search results" : categoryLabel}
                </h3>
                <div className="grid gap-2.5 lg:grid-cols-2">
                  {matches.map((option) => (
                    <Button
                      key={option.type}
                      variant="outline"
                      disabled={!canAdd(option.type)}
                      onClick={() => add(option.type)}
                      className="h-auto min-h-16 w-full min-w-0 justify-start gap-3 rounded-xl p-3 text-left whitespace-normal hover:border-primary/40"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                        <option.icon />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{option.title}</span>
                        <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{option.description}</span>
                      </span>
                      <ChevronRight className="shrink-0 text-muted-foreground" />
                    </Button>
                  ))}
                </div>
                {matches.length === 0 && (
                  <p role="status" className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                    {category === "events"
                      ? "Event blocks aren’t available yet."
                      : "No matching blocks. Try another search or category."}
                  </p>
                )}
              </section>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
