import { useState } from "react";
import { Button } from "@/components/ui/button";
import { resource } from "@/lib/resource-client";
import { isPositiveId, isRecord } from "@/lib/response-validation";
import { toast } from "@/lib/toast";

type Submission = { id: number; email: string; created_at: string };

export function BioFormInbox({ id }: { id: string }) {
  const [rows, setRows] = useState<Submission[]>();
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const path = `/bio/forms/${id}/submissions`;
  async function load(after = 0) {
    setBusy(true);
    try {
      const next = await resource(`${path}?after_id=${after}&limit=25`, (value) => {
        if (!Array.isArray(value)) throw new Error("Invalid submission list.");
        return value.map((item: unknown) => {
          if (!isRecord(item) || !isPositiveId(item.id) || typeof item.email !== "string" || typeof item.created_at !== "string") {
            throw new Error("Invalid submission.");
          }
          return { id: item.id, email: item.email, created_at: item.created_at };
        });
      });
      setRows((previous) => after ? [...(previous ?? []), ...next] : next);
      setMore(next.length === 25);
    } catch (error) {
      toast.error("Could not load submissions", error instanceof Error ? error.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(submission: Submission) {
    if (!window.confirm("Delete this submission?")) return;
    setBusy(true);
    try {
      await resource(`${path}/${submission.id}`, () => undefined, { method: "DELETE" });
      setRows((previous) => previous?.filter((row) => row.id !== submission.id));
    } catch (error) {
      toast.error("Could not delete submission", error instanceof Error ? error.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Form submissions" className="space-y-2 rounded-lg border border-border p-3">
      <Button variant="outline" size="sm" disabled={busy} onClick={() => void load()}>View submissions</Button>
      {rows?.length === 0 && <p className="text-sm text-muted-foreground">No submissions yet.</p>}
      {rows && rows.length > 0 && (
        <ul className="m-0 list-none divide-y divide-border p-0">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="break-all">{row.email}</span>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => void remove(row)}>Delete</Button>
            </li>
          ))}
        </ul>
      )}
      {more && rows?.length && <Button size="sm" variant="outline" disabled={busy} onClick={() => void load(rows[rows.length - 1].id)}>Load more</Button>}
    </section>
  );
}
