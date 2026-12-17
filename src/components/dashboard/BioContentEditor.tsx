import { BioFormInbox } from "./BioFormInbox";
import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  LayoutList,
  Link2,
  Minus,
  Plus,
  Share2,
  Text as TextIcon,
  Trash2,
  Type,
  Video,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import type { LinkOut } from "@/lib/links-client";
import { BioBlockPicker } from "./BioBlockPicker";
import { BioSmartLinkPicker } from "./BioSmartLinkPicker";
import { bioBlockLabel, moveBioBlock, newBioBlock, VIDEO_PROVIDERS } from "./bio-model";
import type { BioBlock, BioBlockType } from "./bio-model";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { parseDraftUrl } from "./overview-model";
import type { BioDraftEditorProps } from "./bio-editor-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

const blockTypes = {
  collection: { type: "collection", category: "layout", title: "Collection", icon: LayoutList, description: "Group related links" },
  product: { type: "product", category: "links", title: "Product", icon: Link2, description: "Feature a product link" },
  form: { type: "form", category: "engage", title: "Form", icon: TextIcon, description: "Collect email submissions" },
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
  thumbnail,
  onThumbnailChange,
  onImageUpload,
}: {
  block: BioBlock;
  reference?: LinkOut;
  thumbnail?: string;
  onThumbnailChange: (file?: File) => void;
  onImageUpload: (file: File) => void;
  change: (next: BioBlock) => void;
}) {
  const [thumbnailError, setThumbnailError] = useState(false);
  return (
    <div className="space-y-3">
      {block.type === "smart_link_ref" && (
        <BioSmartLinkPicker block={block} reference={reference} onChange={change} />
      )}
      {"description" in block && (
        <>
          <label className="block text-xs font-semibold">
            Title
            <Input className="mt-1.5" maxLength={120} value={block.title} onChange={(event) => change({ ...block, title: event.target.value })} />
          </label>
          <label className="block text-xs font-semibold">
            Description (optional)
            <Textarea className="mt-1.5" maxLength={240} value={block.description} onChange={(event) => change({ ...block, description: event.target.value })} />
          </label>
          {block.type === "form" && /^\d+$/.test(block.id) && <BioFormInbox id={block.id} />}
          {block.type === "product" && <label className="block text-xs font-semibold">
            Product URL
            <Input className="mt-1.5" type="url" value={block.url} onChange={(event) => change({ ...block, url: event.target.value })} />
          </label>}
          {block.type === "collection" && <>
            {block.links.map((link, index) => (
              <div key={index} className="grid gap-2 rounded-lg border border-border p-3">
                {(["title", "url"] as const).map((field) => (
                  <label key={field} className="grid gap-1.5 text-xs">
                    {field === "title" ? "Link title" : "Link URL"}
                    <Input value={link[field]} type={field === "url" ? "url" : "text"} onChange={(event) => change({
                      ...block, links: block.links.map((item, i) => i === index ? { ...item, [field]: event.target.value } : item),
                    })} />
                  </label>
                ))}
                <Button size="sm" variant="ghost" disabled={block.links.length === 1} onClick={() => change({ ...block, links: block.links.filter((_, i) => i !== index) })}>Remove link</Button>
              </div>
            ))}
            <Button size="sm" variant="outline" disabled={block.links.length >= 20} onClick={() => change({ ...block, links: [...block.links, { title: "", url: "" }] })}>Add link to collection</Button>
          </>}
        </>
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
          <div className="space-y-2 rounded-lg border border-border p-3">
            <label htmlFor={`thumbnail-file-${block.id}`} className="block text-xs font-semibold">
              Upload thumbnail
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {thumbnail && <img src={thumbnail} alt="Selected thumbnail" className="size-12 shrink-0 rounded-md object-cover" />}
              <Input
                id={`thumbnail-file-${block.id}`}
                className="min-w-0 flex-1"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-describedby={`thumbnail-note-${block.id}`}
                aria-invalid={thumbnailError}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (!file) return;
                  const valid = ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
                    file.size > 0 && file.size <= 5 * 1024 * 1024;
                  setThumbnailError(!valid);
                  if (valid) onThumbnailChange(file);
                }}
              />
              {(thumbnail || block.thumbnail) && (
                <Button size="sm" variant="outline" onClick={() => {
                  setThumbnailError(false);
                  onThumbnailChange();
                }}>Remove thumbnail</Button>
              )}
            </div>
            <p id={`thumbnail-note-${block.id}`} className="text-xs text-muted-foreground">
              Choose a JPG, PNG, or WebP up to 5 MB.
            </p>
            {thumbnailError && <p role="alert" className="text-xs text-destructive">Choose a JPG, PNG, or WebP image up to 5 MB.</p>}
          </div>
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
            Upload image
            <Input className="mt-1.5" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) onImageUpload(file);
            }} />
          </label>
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
              Paste a hosted image URL or upload an image below.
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
          Uses the social destinations from Profile.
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
  thumbnails,
  onThumbnailChange,
  onImageUpload,
}: BioDraftEditorProps & {
  links: ReadonlyMap<number, LinkOut>;
  selected: string | null;
  onSelect: (id: string | null) => void;
  thumbnails: ReadonlyMap<string, string>;
  onThumbnailChange: (id: string, file?: File) => void;
  onImageUpload: (id: string, file: File) => void;
}) {
  const [destination, setDestination] = useState("");
  const [urlError, setUrlError] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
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
      block.title = new URL(url).hostname.replace(/^www\./, "").slice(0, 120);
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
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 px-4 sm:px-5">
        <CardTitle className="font-display text-xl tracking-tight">Links &amp; blocks</CardTitle>
        <BioBlockPicker
          options={Object.values(blockTypes).filter(({ type }) => type !== "smart_link_ref")}
          canAdd={canAdd}
          onAdd={add}
          disabled={draft.blocks.length >= 50}
        />
      </CardHeader>
      <CardContent className="space-y-3 px-4 sm:px-5">
        {canAdd("link") ? (
          <form
            noValidate
            className="space-y-2 rounded-xl border border-primary/20 bg-accent/60 p-3 sm:p-4"
            onSubmit={(event) => {
              event.preventDefault();
              const url = parseDraftUrl(destination);
              if (!url) {
                setUrlError(true);
                return;
              }
              add("link", url);
              setDestination("");
              setUrlError(false);
            }}
          >
            <label htmlFor="bio-quick-link" className="block text-sm font-semibold">Add a link</label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="bio-quick-link"
                type="url"
                className="min-w-40 flex-1 bg-background"
                placeholder="https://example.com"
                value={destination}
                maxLength={2048}
                aria-invalid={urlError}
                aria-describedby={urlError ? "bio-quick-link-error" : undefined}
                onChange={(event) => {
                  setDestination(event.target.value);
                  setUrlError(false);
                }}
              />
              <Button type="submit" disabled={!destination.trim()}><Plus /> Add link</Button>
            </div>
            {urlError && (
              <p id="bio-quick-link-error" role="alert" className="text-xs text-destructive">
                Enter a valid link starting with https:// or http://.
              </p>
            )}
          </form>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">You’ve reached the 50-block limit.</p>
        )}
        {!draft.blocks.length && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-8 text-center">
            <LayoutList size={22} className="text-primary" />
            <p className="text-sm font-medium">No links or blocks yet</p>
            <p className="text-xs text-muted-foreground">Paste a URL above or choose a block for your page.</p>
          </div>
        )}
        {draft.blocks.map((block, index) => {
          const Icon = blockTypes[block.type].icon;
          const expanded = selected === block.id;
          return (
            <div
              key={block.id}
              onDragOver={(event) => {
                if (draggedId && draggedId !== block.id) {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }
              }}
              onDrop={(event) => {
                if (!draggedId || draggedId === block.id) {
                  return;
                }
                event.preventDefault();
                onChange((previous) => {
                  const from = previous.blocks.findIndex((item) => item.id === draggedId);
                  const to = previous.blocks.findIndex((item) => item.id === block.id);
                  if (from < 0 || to < 0) {
                    return previous;
                  }
                  const blocks = previous.blocks.filter((item) => item.id !== draggedId);
                  blocks.splice(to, 0, previous.blocks[from]);
                  return { ...previous, blocks };
                });
                setDraggedId(null);
              }}
              className={cn(
                "rounded-xl border border-border bg-background",
                expanded && "border-primary/40",
                !block.is_visible && "bg-muted/40",
                draggedId === block.id && "opacity-50",
              )}
            >
              <div className="flex flex-wrap items-center gap-2 p-2.5">
                <span
                  aria-hidden="true"
                  title="Drag to reorder"
                  draggable
                  className="hidden shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing [@media(pointer:fine)]:inline-flex"
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", block.id);
                    event.dataTransfer.effectAllowed = "move";
                    setDraggedId(block.id);
                  }}
                  onDragEnd={() => setDraggedId(null)}
                >
                  <GripVertical size={16} />
                </span>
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
                    <span className="block truncate text-sm font-semibold">
                      {bioBlockLabel(block)}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {block.type === "link" && block.url ? block.url : blockTypes[block.type].title}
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
                    role="switch"
                    aria-checked={block.is_visible}
                    title={block.is_visible ? "Hide block" : "Show block"}
                    aria-label={`Show ${bioBlockLabel(block)} on bio page`}
                    className={cn(block.is_visible && "bg-accent text-primary")}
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
                        if (thumbnails.has(block.id)) onThumbnailChange(block.id);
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
                  className="border-t border-border p-4 motion-safe:animate-in motion-safe:fade-in"
                >
                  <BlockFields
                    key={block.id}
                    block={block}
                    reference={
                      block.type === "smart_link_ref" && block.short_link_id !== null
                        ? links.get(block.short_link_id)
                        : undefined
                    }
                    thumbnail={thumbnails.get(block.id)}
                    onThumbnailChange={(file) => onThumbnailChange(block.id, file)}
                    onImageUpload={(file) => onImageUpload(block.id, file)}
                    change={change}
                  />
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
