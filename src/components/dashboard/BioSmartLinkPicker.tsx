import { useState } from "react";
import type { LinkOut } from "@/lib/links-client";
import { usePagedLinks } from "./use-paged-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { BrandLoader } from "@/components/ui/brand-loader";
import type { SmartLinkBlock } from "./bio-model";

type Props = {
  block: SmartLinkBlock;
  reference?: LinkOut;
  onChange: (next: SmartLinkBlock) => void;
};
export function BioSmartLinkPicker({ block, reference, onChange }: Props) {
  const [input, setInput] = useState("");
  const { state, items, searchLinks, loadMore, retry } = usePagedLinks();
  const startSearch = () => searchLinks({ q: input });

  const selected = block.short_link_id === null ? "" : String(block.short_link_id);
  const selectedOutsidePage = selected && !items.some((link) => String(link.id) === selected);
  const selectedTitle =
    reference?.title ||
    reference?.short_code ||
    block.title ||
    (selected ? "Selected smart link #" + selected : "");
  return (
    <div className="space-y-2">
      <label htmlFor={`smart-ref-${block.id}`} className="block text-xs font-semibold">
        Smart link
      </label>
      <div className="flex gap-2">
        <Input
          aria-label="Search smart links"
          placeholder="Search your links…"
          maxLength={120}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              startSearch();
            }
          }}
        />
        <Button variant="outline" size="sm" onClick={() => startSearch()}>
          Search
        </Button>
      </div>
      <NativeSelect
        id={`smart-ref-${block.id}`}
        value={selected}
        onChange={(event) => {
          const link = items.find((item) => String(item.id) === event.target.value);
          if (event.target.value === "") {
            onChange({ ...block, short_link_id: null, title: "" });
          } else if (link) {
            onChange({ ...block, short_link_id: link.id, title: link.title || link.short_code });
          }
        }}
      >
        <NativeSelectOption value="">Choose a link</NativeSelectOption>
        {selectedOutsidePage && (
          <NativeSelectOption value={selected}>
            {selectedTitle}
            {reference?.status === "deleted"
              ? " (deleted)"
              : reference?.status === "disabled"
                ? " (disabled)"
                : ""}
          </NativeSelectOption>
        )}
        {items.map((link) => (
          <NativeSelectOption key={link.id} value={String(link.id)}>
            {link.title || link.short_code}
            {link.status === "disabled" ? " (disabled)" : ""}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {reference?.status === "deleted" && (
        <p className="text-xs text-muted-foreground">
          This reference has been deleted. Choose another link or remove the block.
        </p>
      )}
      {state.status === "loading" && <BrandLoader variant="inline" label="Loading smart links…" />}
      {state.status === "error" && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Could not load links. Your selection is unchanged.
          </p>
          <Button size="sm" variant="outline" onClick={retry}>
            Retry
          </Button>
        </div>
      )}
      {state.status === "ready" && !items.length && (
        <p className="text-xs text-muted-foreground">No matching smart links.</p>
      )}
      {state.status === "ready" && state.page.next_cursor && (
        <Button size="sm" variant="outline" onClick={() => void loadMore()}>
          Load more
        </Button>
      )}
    </div>
  );
}
