import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BrandLoader } from "@/components/ui/brand-loader";
import { toast } from "@/lib/toast";
import { loadBioWorkspace, saveBioDraft, BioWriteConflict, setBioStatus } from "@/lib/bio-client";
import type { BioProfile } from "@/lib/bio-client";
import { emptyBioDraft } from "./bio-model";
import type { BioDraft } from "./bio-model";
import type { BioTheme } from "./bio-themes";
import { BioPageEditor } from "./BioPageEditor";

export function BioPageWorkspace({ plan, verified }: { plan?: string; verified: boolean }) {
  const [draft, setDraft] = useState(emptyBioDraft);
  const [profile, setProfile] = useState<BioProfile | null>(null);
  const [themes, setThemes] = useState<BioTheme[]>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [retry, setRetry] = useState(0);
  const [resetVersion, setResetVersion] = useState(0);
  const lifecycle = useRef<AbortController | null>(null);
  const lock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    lifecycle.current = controller;
    loadBioWorkspace(controller.signal)
      .then(({ profile: data, themes: catalogue }) => {
        if (controller.signal.aborted) {
          return;
        }
        setProfile(data);
        setThemes(catalogue);
        setDraft(data?.draft ?? emptyBioDraft());
        setUncertain(false);
        setError(null);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Could not load bio page.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [retry]);

  function reload() {
    setLoading(true);
    setError(null);
    setResetVersion((v) => v + 1);
    setRetry((v) => v + 1);
  }
  async function save(next: BioDraft, publish: boolean) {
    const signal = lifecycle.current?.signal;
    if (!signal || signal.aborted || lock.current || !verified || uncertain || error) {
      return;
    }
    lock.current = true;
    setBusy(true);
    setDraft(next);
    try {
      const result = await saveBioDraft(next, profile, publish, signal);
      if (signal.aborted) {
        return;
      }
      setProfile(result);
      setDraft(result.draft);
      setResetVersion((v) => v + 1);
      toast.success(publish ? "Bio page published" : "Bio page saved");
    } catch (cause) {
      if (signal.aborted) {
        return;
      }
      if (cause instanceof BioWriteConflict) {
        setUncertain(true);
      }
      toast.error(
        "Could not confirm Bio save",
        cause instanceof Error ? cause.message : "Please retry.",
      );
    } finally {
      lock.current = false;
      if (!signal.aborted) {
        setBusy(false);
      }
    }
  }
  async function unpublish() {
    const signal = lifecycle.current?.signal;
    if (!signal || signal.aborted || lock.current || !verified || error || uncertain || !profile) {
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const result = await setBioStatus("draft", profile, signal);
      if (!signal.aborted) {
        setProfile(result);
        toast.success("Bio page unpublished");
      }
    } catch (cause) {
      if (!signal.aborted) {
        toast.error(
          "Could not unpublish",
          cause instanceof Error ? cause.message : "Please try again.",
        );
        if (cause instanceof BioWriteConflict) {
          setUncertain(true);
        }
      }
    } finally {
      lock.current = false;
      if (!signal.aborted) {
        setBusy(false);
      }
    }
  }
  if (loading) {
    return <BrandLoader className="flex-1" label="Loading your bio page…" />;
  }
  if (!themes) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{error || "Bio page unavailable."}</p>
        <Button variant="outline" onClick={reload}>
          Retry
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {!verified && (
        <p className="text-sm text-muted-foreground">
          Verify your email before saving or publishing.
        </p>
      )}
      {(uncertain || error) && (
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-sm font-medium">
            {uncertain ? "Your saved Bio page changed. Reload it before continuing." : error}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Your current edits are retained until you choose to discard them.
          </p>
          <Button
            className="mt-3"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Discard unsaved edits and reload the saved bio page?")) {
                reload();
              }
            }}
          >
            Reload saved version
          </Button>
        </div>
      )}
      <BioPageEditor
        key={resetVersion}
        draft={draft}
        saved={profile?.draft ?? emptyBioDraft()}
        onChange={setDraft}
        onSave={save}
        onUnpublish={unpublish}
        plan={plan}
        themes={themes}
        busy={busy}
        blocked={busy || !verified || uncertain || !!error}
        status={profile?.status}
        claimed={!!profile}
        overrides={profile?.overrides}
      />
    </div>
  );
}
