import { useRef, useState, type FormEvent } from "react";
import { ChevronDown, Globe2, Link2, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/lib/toast";
import { emptyLinkDraft, validateLinkDraft, type LinkDraft, type LinkDraftFields } from "./smart-links-model";

type Props = { destination?: string; draft?: LinkDraft; onSave: (fields: LinkDraftFields) => void; onClose: () => void };

export function LinkDraftForm({ destination, draft, onSave, onClose }: Props) {
  const [fields, setFields] = useState<LinkDraftFields>(() => draft ? { original_url: draft.original_url, title: draft.title, alias: draft.alias, deep_link_enabled: draft.deep_link_enabled, og_title: draft.og_title, og_description: draft.og_description, og_image: draft.og_image } : emptyLinkDraft(destination));
  const [invalid, setInvalid] = useState<keyof LinkDraftFields | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function change<K extends keyof LinkDraftFields>(key: K, value: LinkDraftFields[K]) {
    setFields(previous => ({ ...previous, [key]: value }));
    setInvalid(previous => previous === key ? null : previous);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateLinkDraft(fields);
    if (!result.ok) {
      setInvalid(result.field);
      toast.error("Check your link details", result.message);
      const input = formRef.current?.elements.namedItem(result.field);
      if (input instanceof HTMLElement) {
        const detail = input.closest("details");
        if (detail) detail.open = true;
        input.focus();
      }
      return;
    }
    onSave(result.fields);
  }

  return (
    <Card className="gap-0 overflow-hidden border-[#dce5fa] py-0 shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border bg-[#fbfcff] px-4 py-5 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-[#d8e5ff] bg-[#edf3ff] text-primary"><Link2 size={20} /></span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><CardTitle className="font-display text-lg tracking-[-0.035em]">{draft ? "Edit link draft" : "Create a smart link"}</CardTitle><Badge variant="outline" className="border-[#dce6fa] text-primary">Draft only</Badge></div>
            <CardDescription className="mt-1.5 text-xs leading-5">Prepare your destination and routing preferences. Publishing will be enabled with the API.</CardDescription>
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close link editor"><X /></Button>
      </CardHeader>
      <form ref={formRef} onSubmit={submit} noValidate>
        <CardContent className="space-y-5 px-4 py-5 sm:px-6">
          <div className="space-y-2">
            <label className="block text-sm font-semibold" htmlFor="link-destination">Destination URL <span className="text-destructive">*</span></label>
            <div className="relative">
              <Globe2 aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input id="link-destination" name="original_url" type="url" required inputMode="url" autoComplete="url" maxLength={2048} value={fields.original_url} onChange={event => change("original_url", event.target.value)} aria-invalid={invalid === "original_url"} placeholder="https://www.youtube.com/watch?v=..." className="h-11 pl-10" />
            </div>
            <p className="text-xs text-muted-foreground">The original address your audience should reach.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="link-title" className="block text-sm font-semibold">Link title <span className="text-xs font-normal text-muted-foreground">(optional)</span></label>
              <Input id="link-title" name="title" maxLength={120} value={fields.title} onChange={event => change("title", event.target.value)} aria-invalid={invalid === "title"} placeholder="My latest video" />
              <p className="text-xs leading-5 text-muted-foreground">A friendly name for your workspace.</p>
            </div>
            <div className="space-y-2">
              <label htmlFor="link-alias" className="block text-sm font-semibold">Custom alias <span className="text-xs font-normal text-muted-foreground">(optional)</span></label>
              <Input id="link-alias" name="alias" maxLength={12} value={fields.alias} onChange={event => change("alias", event.target.value)} aria-invalid={invalid === "alias"} placeholder="latest-video" spellCheck={false} autoCapitalize="none" />
              <p className="text-xs leading-5 text-muted-foreground">3–12 letters, digits or hyphens. Availability checked at publishing.</p>
            </div>
          </div>
          <Separator />
          <div>
            <div className="mb-2 flex items-center gap-2"><Smartphone size={17} className="text-primary" /><p className="text-sm font-semibold">Smart app routing</p></div>
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-border bg-[#f8faff] p-3.5">
              <span className="min-w-0">
                <span className="block text-sm font-medium">Open supported apps directly</span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground">Where supported, visitors open the native app; otherwise they continue on the web.</span>
              </span>
              <input name="deep_link_enabled" type="checkbox" role="switch" checked={fields.deep_link_enabled} onChange={event => change("deep_link_enabled", event.target.checked)} className="mt-1 size-5 shrink-0 cursor-pointer accent-primary" />
            </label>
          </div>
          <details className="group rounded-lg border border-border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">Social preview <span className="ml-auto text-xs font-normal text-muted-foreground">Optional</span><ChevronDown size={16} className="text-muted-foreground transition-transform group-open:rotate-180" /></summary>
            <div className="space-y-4 border-t border-border px-3.5 py-4">
              <div className="space-y-2">
                <label htmlFor="link-og-title" className="block text-xs font-semibold">Preview title</label>
                <Input id="link-og-title" name="og_title" value={fields.og_title} onChange={event => change("og_title", event.target.value)} aria-invalid={invalid === "og_title"} maxLength={200} placeholder="Your shared link title" />
              </div>
              <div className="space-y-2">
                <label htmlFor="link-og-description" className="block text-xs font-semibold">Preview description</label>
                <Textarea id="link-og-description" name="og_description" value={fields.og_description} onChange={event => change("og_description", event.target.value)} aria-invalid={invalid === "og_description"} maxLength={300} placeholder="Tell people what they’ll find after clicking." rows={3} />
              </div>
              <div className="space-y-2">
                <label htmlFor="link-og-image" className="block text-xs font-semibold">Preview image URL</label>
                <Input id="link-og-image" name="og_image" type="url" value={fields.og_image} onChange={event => change("og_image", event.target.value)} aria-invalid={invalid === "og_image"} maxLength={2048} placeholder="https://example.com/preview.jpg" />
              </div>
            </div>
          </details>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-between gap-3 border-t border-border bg-[#fbfcff] px-4 py-4 sm:px-6">
          <p className="text-xs text-muted-foreground">Drafts stay in this tab until refresh.</p>
          <div className="flex gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit">{draft ? "Save changes" : "Save draft"}</Button></div>
        </CardFooter>
      </form>
    </Card>
  );
}
