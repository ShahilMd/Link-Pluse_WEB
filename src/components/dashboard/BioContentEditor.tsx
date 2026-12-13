import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutList,
  Link2,
  Minus,
  Share2,
  Text as TextIcon,
  Trash2,
  Type,
  Video,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import type { LinkOut } from "@/lib/links-client";
import { BioBlockPicker } from "./BioBlockPicker";
import { previewBlockCopy } from "./bio-preview-blocks";
import type { PreviewBlock } from "./bio-preview-blocks";
import { BioSmartLinkPicker } from "./BioSmartLinkPicker";
import { bioBlockLabel, moveBioBlock, newBioBlock, VIDEO_PROVIDERS } from "./bio-model";
import type { BioBlock, BioBlockType } from "./bio-model";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BioDraftEditorProps } from "./bio-editor-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

const blockTypes = {
  smart_link_ref: {
    type: "smart_link_ref",
    category: "links",
    title: "Smart link",
    icon: Link2,
    description: "Use an existing smart link",
  },
  link: { type: "link", category: "links", title: "Link", icon: Link2, description: "Share a destination" },
  header: { type: "header", category: "layout", title: "Heading", icon: Type, description: "Organize sections" },
  text: { type: "text", category: "layout", title: "Text", icon: TextIcon, description: "Tell your story" },
  image: { type: "image", category: "media", title: "Image", icon: ImageIcon, description: "Add visual content" },
  video_embed: { type: "video_embed", category: "media", title: "Video", icon: Video, description: "Feature a video" },
  social_icons: {
    type: "social_icons", category: "engage",
    title: "Social icons",
    icon: Share2,
    description: "Show social profiles",
  },
  divider: { type: "divider", category: "layout", title: "Divider", icon: Minus, description: "Separate content" },
} as const;

function BlockFields({
  block,
  change,
  reference,
}: {
  block: BioBlock;
  reference?: LinkOut;
  change: (next: BioBlock) => void;
}) {
  return (
    <div className="space-y-3">
      {block.type === "smart_link_ref" && (
        <BioSmartLinkPicker block={block} reference={reference} onChange={change} />
      )}
      {block.type === "link" && (
        <>
          <label className="block text-xs font-semibold">
            Link title
            <Input
              className="mt-1.5"
              value={block.title}
              maxLength={120}
              onChange={(event) => change({ ...block, title: event.target.value })}
              placeholder="Watch my latest video"
            />
          </label>
          <label className="block text-xs font-semibold">
            Destination URL
            <Input
              className="mt-1.5"
              type="url"
              value={block.url}
              maxLength={2048}
              onChange={(event) => change({ ...block, url: event.target.value })}
              placeholder="https://..."
            />
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 text-xs font-semibold">
              Thumbnail URL (optional)
              <Input
                className="mt-1.5"
                type="url"
                value={block.thumbnail}
                maxLength={2048}
                onChange={(event) => change({ ...block, thumbnail: event.target.value })}
                placeholder="https://..."
              />
            </label>
            <div className="space-y-1.5">
              <label htmlFor={`style-${block.id}`} className="block text-xs font-semibold">
                Style
              </label>
              <NativeSelect
                id={`style-${block.id}`}
                value={block.style}
                onChange={(event) =>
                  change({
                    ...block,
                    style: event.target.value === "featured" ? "featured" : "normal",
                  })
                }
              >
                <NativeSelectOption value="normal">Normal</NativeSelectOption>
                <NativeSelectOption value="featured">Featured</NativeSelectOption>
              </NativeSelect>
            </div>
          </div>
        </>
      )}
      {(block.type === "header" || block.type === "text") && (
        <label className="block text-xs font-semibold">
          {block.type === "header" ? "Heading" : "Text"}
          <Textarea
            className="mt-1.5"
            value={block.text}
            maxLength={block.type === "header" ? 120 : 300}
            rows={block.type === "header" ? 2 : 3}
            onChange={(event) => change({ ...block, text: event.target.value })}
            placeholder={
              block.type === "header" ? "My favorite things" : "Write something for your audience."
            }
          />
        </label>
      )}
      {block.type === "image" && (
        <>
          <label className="block text-xs font-semibold">
            Image URL
            <Input
              className="mt-1.5"
              type="url"
              value={block.image_url}
              maxLength={2048}
              onChange={(event) => change({ ...block, image_url: event.target.value })}
              placeholder="https://example.com/photo.jpg"
            />
            <span className="mt-1.5 block text-xs font-normal text-muted-foreground">
              Use a hosted image URL. Direct uploads · Coming soon
            </span>
          </label>
          <label className="block text-xs font-semibold">
            Image description
            <Input
              className="mt-1.5"
              value={block.alt}
              maxLength={300}
              onChange={(event) => change({ ...block, alt: event.target.value })}
              placeholder="Describe the image for accessibility"
            />
          </label>
          <label className="block text-xs font-semibold">
            Link URL (optional)
            <Input
              className="mt-1.5"
              type="url"
              value={block.link_url}
              maxLength={2048}
              onChange={(event) => change({ ...block, link_url: event.target.value })}
              placeholder="https://..."
            />
          </label>
        </>
      )}
      {block.type === "video_embed" && (
        <>
          <div className="space-y-1.5">
            <label htmlFor={`provider-${block.id}`} className="block text-xs font-semibold">
              Video provider
            </label>
            <NativeSelect
              id={`provider-${block.id}`}
              value={block.provider}
              onChange={(event) => {
                const provider = VIDEO_PROVIDERS.find((item) => item === event.target.value);
                if (provider) {
                  change({ ...block, provider });
                }
              }}
            >
              {VIDEO_PROVIDERS.map((provider) => (
                <NativeSelectOption key={provider} value={provider}>
                  {provider.charAt(0).toUpperCase() + provider.slice(1)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <label className="block text-xs font-semibold">
            Video URL
            <Input
              className="mt-1.5"
              type="url"
              value={block.video_url}
              maxLength={2048}
              onChange={(event) => change({ ...block, video_url: event.target.value })}
              placeholder="https://..."
            />
          </label>
        </>
      )}
      {block.type === "social_icons" && (
        <p className="text-xs leading-5 text-muted-foreground">
          Uses the social destinations from Header.
        </p>
      )}
      {block.type === "divider" && (
        <p className="text-xs leading-5 text-muted-foreground">
          Adds a visual break between your blocks.
        </p>
      )}
    </div>
  );
}

export function BioContentEditor({
  draft,
  onChange,
  links,
  selected,
  onSelect,
  previewBlocks,
  onAddPreview,
  onRemovePreview,
}: BioDraftEditorProps & {
  links: ReadonlyMap<number, LinkOut>;
  selected: string | null;
  onSelect: (id: string | null) => void;
  previewBlocks: readonly PreviewBlock[];
  onAddPreview: (block: PreviewBlock) => void;
  onRemovePreview: (id: string) => void;
}) {
  const [removeId, setRemoveId] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  function canAdd(type: BioBlockType) {
    return (
      draft.blocks.length < 50 &&
      (type !== "social_icons" || !draft.blocks.some((block) => block.type === type))
    );
  }
  function add(type: BioBlockType, url?: string) {
    if (!canAdd(type)) {
      return;
    }
    const block = newBioBlock(type, crypto.randomUUID());
    if (url && block.type === "link") {
      block.url = url;
    }
    pendingFocus.current = block.id;
    onChange((previous) => ({ ...previous, blocks: [...previous.blocks, block] }));
    onSelect(block.id);
  }
  function change(next: BioBlock) {
    onChange((previous) => ({
      ...previous,
      blocks: previous.blocks.map((block) => (block.id === next.id ? next : block)),
    }));
  }
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-2 px-4 sm:px-5">
        <div>
          <CardTitle className="font-display text-lg tracking-tight">Your blocks</CardTitle>
          <CardDescription className="mt-1.5 text-xs">
            Edit, reorder and choose what appears on your page.
          </CardDescription>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <Badge variant="secondary">{draft.blocks.length}/50</Badge>
          <BioBlockPicker
            options={Object.values(blockTypes)}
            canAdd={canAdd}
            onAdd={add}
            onAddPreview={onAddPreview}
            previewLimitReached={previewBlocks.length >= 8}
            disabled={draft.blocks.length >= 50 && previewBlocks.length >= 8}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-2 px-4 sm:px-5">
        {!draft.blocks.length && !previewBlocks.length && (
          <div className="flex min-h-[110px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-[#fafbfc] p-4 text-center">
            <LayoutList size={20} className="text-primary" />
            <p className="text-sm font-medium">Your page is ready to build.</p>
            <p className="text-xs text-muted-foreground">Use Add block to get started.</p>
          </div>
        )}
        {draft.blocks.map((block, index) => {
          const Icon = blockTypes[block.type].icon;
          const expanded = selected === block.id;
          return (
            <div
              key={block.id}
              className={cn(
                "rounded-lg border border-border",
                expanded && "border-[#cdddfc]",
                !block.is_visible && "bg-muted/40",
              )}
            >
              <div className="flex flex-wrap items-center gap-1.5 p-2">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => onSelect(expanded ? null : block.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md border-0 bg-transparent p-1 text-left hover:bg-muted"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-white text-primary">
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">
                      {bioBlockLabel(block)}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">
                      {blockTypes[block.type].title}
                      {!block.is_visible ? " · Hidden" : ""}
                    </span>
                  </span>
                  <ChevronDown
                    size={15}
                    className={cn(
                      "shrink-0 text-muted-foreground transition-transform",
                      expanded && "rotate-180",
                    )}
                  />
                </button>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === 0}
                    title="Move up"
                    aria-label={`Move block ${index + 1} up`}
                    onClick={() =>
                      onChange((previous) => ({
                        ...previous,
                        blocks: moveBioBlock(previous.blocks, block.id, -1),
                      }))
                    }
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === draft.blocks.length - 1}
                    title="Move down"
                    aria-label={`Move block ${index + 1} down`}
                    onClick={() =>
                      onChange((previous) => ({
                        ...previous,
                        blocks: moveBioBlock(previous.blocks, block.id, 1),
                      }))
                    }
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title={block.is_visible ? "Hide block" : "Show block"}
                    aria-label={`${block.is_visible ? "Hide" : "Show"} block ${index + 1}`}
                    onClick={() => change({ ...block, is_visible: !block.is_visible })}
                  >
                    {block.is_visible ? <Eye /> : <EyeOff />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title="Remove block"
                    aria-label={`Remove block ${index + 1}`}
                    onClick={() => setRemoveId(block.id)}
                    className="hover:text-destructive"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
              {removeId === block.id && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-[#fff8f7] px-3 py-2">
                  <span className="text-xs text-muted-foreground">
                    Remove this block from your draft?
                  </span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setRemoveId(null)}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        onChange((previous) => ({
                          ...previous,
                          blocks: previous.blocks.filter((item) => item.id !== block.id),
                        }));
                        setRemoveId(null);
                        if (expanded) {
                          onSelect(null);
                        }
                        toast.success("Block removed");
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              )}
              {expanded && (
                <div
                  tabIndex={-1}
                  ref={(panel) => {
                    if (panel && pendingFocus.current === block.id) {
                      pendingFocus.current = null;
                      const field = panel.querySelector<HTMLElement>("input, textarea, select");
                      (field ?? panel).focus();
                    }
                  }}
                  className="border-t border-border p-3 motion-safe:animate-in motion-safe:fade-in"
                >
                  <BlockFields
                    block={block}
                    reference={
                      block.type === "smart_link_ref" && block.short_link_id !== null
                        ? links.get(block.short_link_id)
                        : undefined
                    }
                    change={change}
                  />
                </div>
              )}
            </div>
          );
        })}
        {previewBlocks.length > 0 && (
          <section aria-label="Preview-only blocks" className="grid gap-2 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-semibold text-muted-foreground">Preview-only blocks</h3>
              <Badge variant="secondary">Coming soon</Badge>
            </div>
            {previewBlocks.map((block) => (
              <div key={block.id} className="flex items-center gap-3 rounded-lg border border-dashed border-border px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{block.title}</p>
                  <p className="text-xs text-muted-foreground">{previewBlockCopy[block.type].title}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove preview block: ${block.title}`}
                  onClick={() => onRemovePreview(block.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </section>
        )}
      </CardContent>
    </Card>
  );
}
