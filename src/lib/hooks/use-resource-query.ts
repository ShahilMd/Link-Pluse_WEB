import { useEffect, useState } from "react";

export type ResourceQuery<T> =
  | { status: "loading" | "disabled" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

/** No shared cache: a new owner, filter or revision cannot expose an old result. */
export function useResourceQuery<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>) {
  const [revision, setRevision] = useState(0);
  const requestKey = key === null ? null : JSON.stringify([key, revision]);
  const [result, setResult] = useState<{ key: string; query: ResourceQuery<T> }>();

  useEffect(() => {
    if (requestKey === null) {
      return;
    }
    const controller = new AbortController();
    Promise.resolve()
      .then(() => {
        controller.signal.throwIfAborted();
        return load(controller.signal);
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, query: { status: "ready", data } });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            query: {
              status: "error",
              message: error instanceof Error ? error.message : "Could not load data.",
            },
          });
        }
      });
    return () => controller.abort();
  }, [requestKey, load]);

  const query: ResourceQuery<T> =
    requestKey === null
      ? { status: "disabled" }
      : result?.key === requestKey
        ? result.query
        : { status: "loading" };
  return { query, refresh: () => setRevision((value) => value + 1) };
}
