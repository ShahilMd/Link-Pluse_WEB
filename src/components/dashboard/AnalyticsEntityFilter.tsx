import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { listCampaigns } from "@/lib/campaigns-client";
import { usePagedLinks } from "./use-paged-links";
import { useResourceQuery } from "@/lib/hooks/use-resource-query";

export type ReportEntity = { id: string; label: string };
type Props = { selected: ReportEntity; onChange: (entity: ReportEntity) => void };

function EntitySelect({
  selected,
  onChange,
  options,
  label,
  allLabel,
}: Props & { options: ReportEntity[]; label: string; allLabel: string }) {
  const choices =
    selected.id !== "all" && !options.some((option) => option.id === selected.id)
      ? [selected, ...options]
      : options;
  return (
    <NativeSelect
      className="max-w-[220px]"
      value={selected.id}
      aria-label={label}
      onChange={(event) => {
        const id = event.target.value;
        onChange(choices.find((option) => option.id === id) ?? { id: "all", label: allLabel });
      }}
    >
      <NativeSelectOption value="all">{allLabel}</NativeSelectOption>
      {choices.map((option) => (
        <NativeSelectOption key={option.id} value={option.id}>
          {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

export function AnalyticsLinkFilter(props: Props) {
  const [input, setInput] = useState("");
  const { state, items, searchLinks, loadMore, retry } = usePagedLinks();
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <EntitySelect
        {...props}
        label="Select smart link"
        allLabel="All smart links"
        options={items.map((link) => ({
          id: String(link.id),
          label: link.title || link.short_code,
        }))}
      />
      <form
        className="flex items-center gap-1"
        onSubmit={(event) => {
          event.preventDefault();
          searchLinks({ q: input });
        }}
      >
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          aria-label="Search smart links"
          placeholder="Find a link"
          maxLength={120}
          className="h-8 w-32"
        />
        <Button variant="outline" size="sm" type="submit">
          Search
        </Button>
      </form>
      {state.status === "loading" && (
        <span role="status" className="text-xs text-muted-foreground">
          Loading links…
        </span>
      )}
      {state.status === "error" && (
        <Button variant="outline" size="sm" onClick={retry}>
          Retry links
        </Button>
      )}
      {state.status === "ready" && state.page.next_cursor && (
        <Button variant="outline" size="sm" onClick={() => void loadMore()}>
          More links
        </Button>
      )}
    </div>
  );
}

export function AnalyticsCampaignFilter({ ownerKey, ...props }: Props & { ownerKey: string }) {
  const { query, refresh } = useResourceQuery(ownerKey, listCampaigns);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <EntitySelect
        {...props}
        label="Select campaign"
        allLabel="All campaigns"
        options={
          query.status === "ready"
            ? query.data.map((campaign) => ({ id: String(campaign.id), label: campaign.name }))
            : []
        }
      />
      {query.status === "loading" && (
        <span role="status" className="text-xs text-muted-foreground">
          Loading campaigns…
        </span>
      )}
      {query.status === "error" && (
        <Button variant="outline" size="sm" onClick={refresh}>
          Retry campaigns
        </Button>
      )}
    </div>
  );
}
