import { listCampaigns } from "@/lib/campaigns-client";
import type { CampaignOut } from "@/lib/campaigns-client";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ChevronDown, Globe2, Link2, Smartphone, Sparkles, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { BrandSpinner } from "@/components/ui/brand-loader";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/lib/toast";
import { emptyLinkDraft, generateLinkAlias, validateLinkDraft } from "./smart-links-model";
import type { LinkDraftFields } from "./smart-links-model";

import { shortLinkDomain } from "./short-link-domain";

type Props = {
  destination?: string;
  initialAlias?: string;
  shortUrl?: string;
  defaultRouting?: boolean;
  draft?: LinkDraftFields;
  busy?: boolean;
  saving?: boolean;
  onSave: (fields: LinkDraftFields) => Promise<void>;
  onClose: () => void;
};

export function LinkDraftForm({
  destination,
  initialAlias = "",
  shortUrl,
  defaultRouting = true,
  draft,
  busy = false,
  saving = busy,
  onSave,
  onClose,
}: Props) {
  const [campaigns, setCampaigns] = useState<CampaignOut[]>();
  useEffect(() => {
    if (draft) return;
    const controller = new AbortController();
    void listCampaigns(controller.signal).then(setCampaigns).catch(() => {
      if (!controller.signal.aborted) toast.error("Could not load campaigns");
    });
    return () => controller.abort();
  }, [draft]);
  const [fields, setFields] = useState<LinkDraftFields>(() =>
    draft
      ? {
          original_url: draft.original_url,
          title: draft.title,
          alias: draft.alias,
          deep_link_enabled: draft.deep_link_enabled,
          og_title: draft.og_title,
          og_description: draft.og_description,
          og_image: draft.og_image,
        }
      : { ...emptyLinkDraft(destination), alias: initialAlias, deep_link_enabled: defaultRouting },
  );
  const [invalid, setInvalid] = useState<keyof LinkDraftFields | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function change<K extends keyof LinkDraftFields>(key: K, value: LinkDraftFields[K]) {
    setFields((previous) => ({ ...previous, [key]: value }));
    setInvalid((previous) => (previous === key ? null : previous));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }
    const result = validateLinkDraft(draft ? { ...fields, alias: "" } : fields);
    if (!result.ok) {
      setInvalid(result.field);
      toast.error("Check your link details", result.message);
      const input = formRef.current?.elements.namedItem(result.field);
      if (input instanceof HTMLElement) {
        const detail = input.closest("details");
        if (detail) {
          detail.open = true;
        }
        input.focus();
      }
      return;
    }
    void onSave(result.fields);
  }

  return (
    <Card className="gap-0 overflow-hidden border-[#dce5fa] py-0 shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border bg-[#fbfcff] px-4 py-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-[#d8e5ff] bg-[#edf3ff] text-primary">
            <Link2 size={20} />
          </span>
          <div className="min-w-0">
            <div className="gap-2">
              <CardTitle className="font-display text-lg tracking-[-0.035em]">
                {draft ? "Edit smart link" : "Create a smart link"}
              </CardTitle>
            </div>
          </div>
        </div>
        <Button
          disabled={busy}
          variant="destructive"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close link editor"
        >
          <X />
        </Button>
      </CardHeader>
      <form ref={formRef} onSubmit={submit} aria-busy={saving} noValidate>
        <CardContent className="px-4 py-5 sm:px-6">
          <fieldset disabled={busy} className="m-0 min-w-0 space-y-5 border-0 p-0">
            <div className="space-y-2">
              <label className="block text-sm font-semibold" htmlFor="link-destination">
                Destination URL <span className="text-destructive">*</span>
              </label>
              <Input
                id="link-destination"
                name="original_url"
                type="url"
                required
                inputMode="url"
                autoComplete="url"
                maxLength={2048}
                value={fields.original_url}
                onChange={(event) => change("original_url", event.target.value)}
                aria-invalid={invalid === "original_url"}
                placeholder="https://example.com/my-long-url"
                className="h-11 bg-white"
              />
            </div>
            <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4">
              <div className="min-w-0 space-y-2">
                <div className="flex h-8 items-center">
                  <label htmlFor="link-domain" className="block text-sm font-semibold">
                    Short link domain
                  </label>
                </div>
                <div className="relative">
                  <Globe2
                    aria-hidden="true"
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id="link-domain"
                    value={shortLinkDomain(shortUrl)}
                    readOnly
                    className="h-11 bg-[#f8faff] pl-10"
                  />
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Custom domains · Coming soon
                </p>
              </div>
              <span
                aria-hidden="true"
                className="mt-[50px] hidden text-xl font-medium text-muted-foreground sm:block"
              >
                /
              </span>
              <div className="min-w-0 space-y-2">
                <div className="flex h-8 items-center justify-between gap-2">
                  <label htmlFor="link-alias" className="block text-sm font-semibold">
                    Custom alias{" "}
                    <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                  </label>
                  {!draft && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => change("alias", generateLinkAlias())}
                      className="border-[#d6e2ff] text-primary"
                    >
                      <Sparkles /> Generate
                    </Button>
                  )}
                </div>
                <Input
                  id="link-alias"
                  name="alias"
                  readOnly={!!draft}
                  maxLength={12}
                  value={fields.alias}
                  onChange={(event) => change("alias", event.target.value)}
                  aria-invalid={invalid === "alias"}
                  placeholder="latest-video"
                  spellCheck={false}
                  autoCapitalize="none"
                  className="h-11 bg-white"
                />
                <p className="text-xs leading-5 text-muted-foreground">
                  {draft
                    ? "A published short code cannot be changed."
                    : "3–12 letters, digits or hyphens. Availability checked at publishing."}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="link-title" className="block text-sm font-semibold">
                Link title{" "}
                <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="link-title"
                name="title"
                maxLength={120}
                value={fields.title}
                onChange={(event) => change("title", event.target.value)}
                aria-invalid={invalid === "title"}
                placeholder="My latest video"
                className="h-11 bg-white"
              />
            </div>
            <Separator />
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Smartphone size={17} className="text-primary" />
                <p className="text-sm font-semibold">Smart app routing</p>
              </div>
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-border bg-[#f8faff] p-3.5">
                <span className="min-w-0">
                  <span className="block text-sm font-medium">Open supported apps directly</span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    Where supported, visitors open the native app; otherwise they continue on the
                    web.
                  </span>
                </span>
                <input
                  name="deep_link_enabled"
                  type="checkbox"
                  role="switch"
                  checked={fields.deep_link_enabled}
                  onChange={(event) => change("deep_link_enabled", event.target.checked)}
                  className="mt-1 size-5 shrink-0 cursor-pointer accent-primary"
                />
              </label>
            </div>
            <details className="group rounded-lg border border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                Social preview{" "}
                <span className="ml-auto text-xs font-normal text-muted-foreground">Optional</span>
                <ChevronDown
                  size={16}
                  className="text-muted-foreground transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="space-y-4 border-t border-border px-3.5 py-4">
                <div className="space-y-2">
                  <label htmlFor="link-og-title" className="block text-xs font-semibold">
                    Preview title
                  </label>
                  <Input
                    id="link-og-title"
                    name="og_title"
                    value={fields.og_title}
                    onChange={(event) => change("og_title", event.target.value)}
                    aria-invalid={invalid === "og_title"}
                    maxLength={200}
                    placeholder="Your shared link title"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="link-og-description" className="block text-xs font-semibold">
                    Preview description
                  </label>
                  <Textarea
                    id="link-og-description"
                    name="og_description"
                    value={fields.og_description}
                    onChange={(event) => change("og_description", event.target.value)}
                    aria-invalid={invalid === "og_description"}
                    maxLength={300}
                    placeholder="Tell people what they’ll find after clicking."
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="link-og-image" className="block text-xs font-semibold">
                    Preview image URL
                  </label>
                  <Input
                    id="link-og-image"
                    name="og_image"
                    type="url"
                    value={fields.og_image}
                    onChange={(event) => change("og_image", event.target.value)}
                    aria-invalid={invalid === "og_image"}
                    maxLength={2048}
                    placeholder="https://example.com/preview.jpg"
                  />
                </div>
              </div>
            </details>
            {!draft && (
              <label className="grid gap-2 text-sm font-medium">
                Campaign
                <NativeSelect disabled={!campaigns} value={fields.campaign_id ?? ""} onChange={(event) => {
                  const value = event.target.value;
                  setFields((previous) => ({ ...previous, campaign_id: value ? Number(value) : null }));
                }}>
                  <NativeSelectOption value="">No campaign</NativeSelectOption>
                  {campaigns?.map((campaign) => <NativeSelectOption key={campaign.id} value={campaign.id}>{campaign.name}</NativeSelectOption>)}
                </NativeSelect>
              </label>
            )}
          </fieldset>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-end gap-3 border-t border-border bg-[#fbfcff] px-4 py-4 sm:px-6">
          <div className="flex gap-2">
            <Button disabled={busy} variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button disabled={busy} type="submit">
              {saving ? (
                <>
                  <BrandSpinner size="sm" /> Saving…
                </>
              ) : draft ? (
                "Save changes"
              ) : (
                "Create link"
              )}
            </Button>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
