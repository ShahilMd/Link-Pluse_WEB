import { useState } from "react";
import { Link2 } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandLoader } from "@/components/ui/brand-loader";
import type { CampaignOut } from "@/lib/campaigns-client";
import { changeMembership, isCampaignMember, membershipChanges } from "./campaigns-model";
import { usePagedLinks } from "./use-paged-links";

type Props = {
  campaignId?: number;
  campaigns: CampaignOut[];
  edits: ReadonlyMap<number, boolean>;
  onChange: (next: Map<number, boolean>) => void;
};

export function CampaignLinkPicker({ campaignId, campaigns, edits, onChange }: Props) {
  const [input, setInput] = useState("");
  const [membersOnly, setMembersOnly] = useState(false);
  const { state, items, searchLinks, loadMore, retry } = usePagedLinks();
  const changes = membershipChanges(edits);
  const search = (members = membersOnly) =>
    searchLinks({ q: input, campaignId: members ? campaignId : undefined });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Group your smart links</h3>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Optional — selecting a link from another campaign will move it here. Unshown links are
            unchanged.
          </p>
        </div>
        <Badge variant="secondary">
          {changes.add_link_ids.length} to add · {changes.remove_link_ids.length} to remove
        </Badge>
      </div>
      {!!edits.size && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(new Map())}>
          Clear membership changes
        </Button>
      )}
      <div className="flex gap-2">
        <Input
          aria-label="Find smart links"
          placeholder="Find a smart link..."
          maxLength={120}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              search();
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => search()}>
          Search
        </Button>
      </div>
      {campaignId !== undefined && (
        <div role="group" aria-label="Link membership filter" className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant={!membersOnly ? "secondary" : "ghost"}
            aria-pressed={!membersOnly}
            onClick={() => {
              setMembersOnly(false);
              search(false);
            }}
          >
            All links
          </Button>
          <Button
            type="button"
            size="sm"
            variant={membersOnly ? "secondary" : "ghost"}
            aria-pressed={membersOnly}
            onClick={() => {
              setMembersOnly(true);
              search(true);
            }}
          >
            Current members
          </Button>
        </div>
      )}
      <div className="max-h-[260px] space-y-1 overflow-y-auto rounded-lg border border-border p-1.5">
        {items.map((link) => {
          const group = campaigns.find((item) => item.id === link.campaign_id);
          return (
            <label
              key={link.id}
              className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 hover:bg-muted"
            >
              <input
                type="checkbox"
                checked={edits.get(link.id) ?? isCampaignMember(link, campaignId)}
                onChange={(event) =>
                  onChange(changeMembership(edits, link, event.target.checked, campaignId))
                }
                className="size-4 shrink-0 accent-primary"
              />
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary">
                <Link2 size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">
                  {link.title || new URL(link.original_url).hostname}
                </span>
                <span
                  className="mt-1 block truncate text-[11px] text-muted-foreground"
                  title={link.original_url}
                >
                  {link.original_url}
                </span>
              </span>
              <Badge variant="outline" className="max-w-[116px] truncate">
                {group?.name ?? (link.campaign_id === null ? "Ungrouped" : "Another campaign")}
              </Badge>
            </label>
          );
        })}
        {state.status === "ready" && !items.length && (
          <p className="p-3 text-center text-xs text-muted-foreground">No matching links.</p>
        )}
      </div>
      {state.status === "loading" && <BrandLoader variant="inline" label="Loading smart links…" />}
      {state.status === "error" && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Could not load links. Your changes are unchanged.
          </p>
          <Button type="button" size="sm" variant="outline" onClick={retry}>
            Retry
          </Button>
        </div>
      )}
      {state.status === "ready" && state.page.next_cursor && (
        <Button type="button" size="sm" variant="outline" onClick={() => void loadMore()}>
          Load more
        </Button>
      )}
    </div>
  );
}
