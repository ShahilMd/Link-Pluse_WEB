import { useLayoutEffect, useRef, useState } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import {
  ChevronRight, Folder, LayoutGrid, Link2, MessageSquare, Plus, Search, Shapes, Tag, Video, X,
} from "@/components/icons";
import type { UIIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { BioPreviewBlockForm } from "./BioPreviewBlockForm";
import { previewBlockCopy } from "./bio-preview-blocks";
import type { PreviewBlock, PreviewBlockType } from "./bio-preview-blocks";
import type { BioBlockType } from "./bio-model";
import { parseDraftUrl } from "./overview-model";

const categories = [
  { id: "all", label: "All blocks", icon: LayoutGrid },
  { id: "links", label: "Links", icon: Link2 },
  { id: "media", label: "Media", icon: Video },
  { id: "layout", label: "Layout", icon: Shapes },
  { id: "engage", label: "Engagement", icon: MessageSquare },
] as const;
type Category = (typeof categories)[number]["id"];
type BlockOption = {
  title: string;
  description: string;
  icon: UIIcon;
  category: Exclude<Category, "all">;
} & (
  | { type: BioBlockType; preview?: false }
  | { type: PreviewBlockType; preview: true }
);

const previewOptions: BlockOption[] = [
  { ...previewBlockCopy.collection, type: "collection", category: "layout", icon: Folder, preview: true },
  { ...previewBlockCopy.product, type: "product", category: "links", icon: Tag, preview: true },
  { ...previewBlockCopy.form, type: "form", category: "engage", icon: MessageSquare, preview: true },
];

export function BioBlockPicker({
  options,
  canAdd,
  onAdd,
  onAddPreview,
  previewLimitReached,
  disabled,
}: {
  options: readonly BlockOption[];
  canAdd: (type: BioBlockType) => boolean;
  onAdd: (type: BioBlockType, url?: string) => void;
  onAddPreview: (block: PreviewBlock) => void;
  previewLimitReached: boolean;
  disabled: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [setup, setSetup] = useState<PreviewBlockType>();
  useLayoutEffect(() => {
    if (!setup && dialog.current?.open) {
      search.current?.focus();
    }
  }, [setup]);
  const term = query.trim().toLowerCase();
  const url = parseDraftUrl(query);
  const catalogue = [...options, ...previewOptions];
  const showShortcuts = !term && category === "all";
  const shortcuts = catalogue.filter(({ type }) =>
    ["smart_link_ref", "link", "collection", "product", "form"].includes(type),
  );
  const matches = catalogue.filter(
    (option) =>
      (category === "all" || option.category === category) &&
      (!term || (option.title + " " + option.description).toLowerCase().includes(term)),
  );

  function add(type: BioBlockType, destination?: string) {
    dialog.current?.close();
    onAdd(type, destination);
  }

  function choose(option: BlockOption) {
    if (option.preview) {
      setSetup(option.type);
      return;
    }
    add(option.type);
  }

  function isUnavailable(option: BlockOption) {
    return option.preview ? previewLimitReached : !canAdd(option.type);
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
            setCategory("all");
            setSetup(undefined);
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
        className="m-auto max-h-[88dvh] w-[calc(100%_-_2rem)] max-w-4xl overflow-y-auto rounded-2xl border border-border bg-background p-0 text-foreground shadow-xl backdrop:bg-black/40 motion-safe:open:animate-in motion-safe:open:fade-in motion-safe:open:zoom-in-95 [scrollbar-width:none]"
      >
        <div className="sticky top-0 z-10 border-b border-border bg-background px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="bio-block-picker-title" className="font-display text-xl font-semibold tracking-tight">
              Block library
            </h2>
            <Button variant="ghost" size="icon-sm" aria-label="Close block library" onClick={() => dialog.current?.close()}>
              <X />
            </Button>
          </div>
          <form
            hidden={!!setup}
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
              onChange={(event) => {
                setQuery(event.target.value);
                setCategory("all");
              }}
            />
          </form>
        </div>
        {setup ? (
          <div className="p-4 sm:p-6">
            <BioPreviewBlockForm
              type={setup}
              onBack={() => setSetup(undefined)}
              onAdd={(block) => {
                onAddPreview(block);
                dialog.current?.close();
              }}
            />
          </div>
        ) : (
          <div className="grid min-w-0 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <div
              role="group"
              aria-label="Block categories"
              className="flex flex-wrap gap-1 border-b border-border bg-muted/35 px-3 py-3 sm:flex-col sm:border-r sm:border-b-0"
            >
              {categories.map(({ id, label, icon: Icon }) => (
                <Button
                  key={id}
                  size="sm"
                  variant="ghost"
                  aria-pressed={category === id}
                  onClick={() => {
                    setCategory(id);
                    setQuery("");
                  }}
                  className={cn("justify-start", category === id && "bg-accent font-semibold text-primary")}
                >
                  <Icon /> {label}
                </Button>
              ))}
            </div>
            <div className="min-w-0 p-4 sm:p-5">
              {url ? (
                <Button disabled={!canAdd("link")} onClick={() => add("link", url)} className="max-w-full">
                  <Link2 /> Add pasted link
                </Button>
              ) : (
                <>
                  {showShortcuts && (
                    <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-5">
                      {shortcuts.map((option) => (
                        <Button
                          key={option.type}
                          variant="secondary"
                          disabled={isUnavailable(option)}
                          onClick={() => choose(option)}
                          className="h-auto min-w-0 flex-col items-start gap-2 px-3 py-3 text-left whitespace-normal"
                        >
                          <option.icon className="text-primary" />
                          {option.title}
                          {option.preview && <span className="text-xs font-normal text-muted-foreground">Coming soon</span>}
                        </Button>
                      ))}
                    </div>
                  )}
                  <h3 className="mb-1 px-2 text-sm font-semibold">
                    {term ? "Search results" : categories.find((item) => item.id === category)?.label}
                  </h3>
                  <div className="divide-y divide-border">
                    {matches.map((option) => (
                      <Button
                        key={option.type}
                        variant="ghost"
                        disabled={isUnavailable(option)}
                        onClick={() => choose(option)}
                        className="h-auto w-full min-w-0 justify-start gap-3 px-2 py-3 text-left whitespace-normal"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                          <option.icon />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{option.title}</span>
                          <span className="block text-xs font-normal text-muted-foreground">{option.description}</span>
                        </span>
                        {option.preview && <Badge variant="secondary">Coming soon</Badge>}
                        <ChevronRight className="text-muted-foreground" />
                      </Button>
                    ))}
                    {matches.length === 0 && (
                      <p role="status" className="px-2 py-4 text-sm text-muted-foreground">
                        No matching blocks. Try a different search.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
