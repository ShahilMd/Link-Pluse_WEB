import { useEffect, useRef, useState } from "react";
import { listLinks } from "@/lib/links-client";
import type { LinkPage } from "@/lib/links-client";

type Search = { q: string; campaignId?: number };
type PageState =
  | { status: "loading"; page?: LinkPage }
  | { status: "ready"; page: LinkPage }
  | { status: "error"; page?: LinkPage };

export function usePagedLinks(initialSearch: Search = { q: "" }) {
  const [search, setSearch] = useState(initialSearch);
  const [state, setState] = useState<PageState>({ status: "loading" });
  const request = useRef<AbortController | null>(null);
  const cursors = useRef(new Set<string>());

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    cursors.current.clear();
    listLinks(null, controller.signal, { ...search, limit: 25 })
      .then((page) => {
        if (controller.signal.aborted) {
          return;
        }
        if (page.next_cursor) {
          cursors.current.add(page.next_cursor);
        }
        setState({ status: "ready", page });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: "error" });
        }
      });
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, [search]);

  function searchLinks(filters: Search) {
    request.current?.abort();
    setState({ status: "loading" });
    setSearch({ ...filters, q: filters.q.trim() });
  }

  async function loadMore() {
    const previous = state.page;
    if (!previous?.next_cursor || state.status === "loading") {
      return;
    }
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setState({ status: "loading", page: previous });
    try {
      const next = await listLinks(previous.next_cursor, controller.signal, {
        ...search,
        limit: 25,
      });
      if (controller.signal.aborted) {
        return;
      }
      if (next.next_cursor && cursors.current.has(next.next_cursor)) {
        throw new Error("Repeated link cursor.");
      }
      if (next.next_cursor) {
        cursors.current.add(next.next_cursor);
      }
      const items = [
        ...new Map([...previous.items, ...next.items].map((link) => [link.id, link])).values(),
      ];
      setState({ status: "ready", page: { items, next_cursor: next.next_cursor } });
    } catch {
      if (!controller.signal.aborted) {
        setState({ status: "error", page: previous });
      }
    }
  }

  return {
    state,
    items: (state.page?.items ?? []).filter((link) => link.status !== "deleted"),
    searchLinks,
    loadMore,
    retry: () => (state.page ? void loadMore() : searchLinks(search)),
  };
}
