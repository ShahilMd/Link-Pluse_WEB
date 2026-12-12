import { useEffect, useRef, useState } from "react";
import { getLink } from "@/lib/links-client";
import type { LinkOut } from "@/lib/links-client";
import type { BioBlock } from "./bio-model";

export function referencedLinkIds(blocks: readonly BioBlock[]) {
  const ids = blocks.flatMap((block) =>
    block.type === "smart_link_ref" && block.short_link_id !== null ? [block.short_link_id] : [],
  );
  return [...new Set(ids)].sort((a, b) => a - b);
}

// Enrichment only: the profile and theme editor never waits for these reads.
export function useBioLinkReferences(blocks: readonly BioBlock[]) {
  const key = referencedLinkIds(blocks).join(",");
  const cache = useRef(new Map<number, LinkOut>());
  const [links, setLinks] = useState<ReadonlyMap<number, LinkOut>>(new Map());

  useEffect(() => {
    if (!key) {
      return;
    }
    const controller = new AbortController();
    const ids = key
      .split(",")
      .map(Number)
      .filter((id) => !cache.current.has(id));
    async function load() {
      for (let offset = 0; offset < ids.length; offset += 4) {
        if (controller.signal.aborted) {
          return;
        }
        const results = await Promise.allSettled(
          ids.slice(offset, offset + 4).map((id) => getLink(id, controller.signal)),
        );
        if (controller.signal.aborted) {
          return;
        }
        for (const result of results) {
          if (result.status === "fulfilled") {
            cache.current.set(result.value.id, result.value);
          }
        }
        setLinks(new Map(cache.current));
      }
    }
    void load();
    return () => controller.abort();
  }, [key]);

  return links;
}
