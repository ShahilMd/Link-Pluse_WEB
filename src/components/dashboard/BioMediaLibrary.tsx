import { useState } from "react";
import { Button } from "@/components/ui/button";
import { resource } from "@/lib/resource-client";
import { isRecord } from "@/lib/response-validation";
import { toast } from "@/lib/toast";
import { parseDraftUrl } from "./overview-model";

type Asset = { id: string; url: string };

export function BioMediaLibrary() {
  const [items, setItems] = useState<Asset[]>();
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    try {
      setItems(await resource("/bio/media", (value) => {
        if (!Array.isArray(value)) throw new Error("Invalid image list.");
        return value.map((item: unknown) => {
          if (!isRecord(item) || typeof item.id !== "string" || !/^[0-9a-f-]{36}$/.test(item.id)) {
            throw new Error("Invalid image identifier.");
          }
          const url = typeof item.url === "string" ? parseDraftUrl(item.url) : null;
          if (!url) throw new Error("Invalid image URL.");
          return { id: item.id, url };
        });
      }));
    } catch (error) {
      toast.error("Could not load uploaded images", error instanceof Error ? error.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Permanently delete this image? It will stop displaying anywhere it is used.")) return;
    setBusy(true);
    try {
      await resource(`/bio/media/${id}`, () => undefined, { method: "DELETE" });
      setItems((previous) => previous?.filter((item) => item.id !== id));
    } catch (error) {
      toast.error("Could not delete image", error instanceof Error ? error.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-border p-3" aria-label="Uploaded bio images">
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void load()}>Manage uploaded images</Button>
      {items?.length === 0 && <p className="text-sm text-muted-foreground">No uploaded images yet.</p>}
      {items && items.length > 0 && (
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2">
              <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label="View uploaded image">
                <img className="size-12 rounded object-cover" src={item.url} alt="" loading="lazy" />
              </a>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void remove(item.id)}>Delete</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
