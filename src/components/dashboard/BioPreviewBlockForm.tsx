import { useLayoutEffect, useRef } from "react";
import { ArrowLeft } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { previewBlockCopy } from "./bio-preview-blocks";
import type { PreviewBlock, PreviewBlockType } from "./bio-preview-blocks";

export function BioPreviewBlockForm({
  type,
  onBack,
  onAdd,
}: {
  type: PreviewBlockType;
  onBack: () => void;
  onAdd: (block: PreviewBlock) => void;
}) {
  const titleInput = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    titleInput.current?.focus();
  }, []);

  return (
    <form
      className="mx-auto grid max-w-md gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const title = String(data.get("title") ?? "").trim();
        if (title) {
          onAdd({
            id: crypto.randomUUID(),
            type,
            title,
            description: String(data.get("description") ?? "").trim(),
          });
        }
      }}
    >
      <Button type="button" variant="ghost" onClick={onBack} className="justify-self-start">
        <ArrowLeft /> Browse blocks
      </Button>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl font-semibold">{previewBlockCopy[type].title}</h3>
          <Badge variant="secondary">Coming soon</Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Try this block in the phone preview. It won’t be saved or published.
        </p>
      </div>
      <label className="grid gap-2 text-sm font-medium">
        Title
        <Input ref={titleInput} name="title" maxLength={120} pattern=".*\S.*" required />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Description (optional)
        <Textarea name="description" maxLength={240} rows={3} />
      </label>
      <Button type="submit" className="justify-self-start">Add to preview</Button>
    </form>
  );
}
