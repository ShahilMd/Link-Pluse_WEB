import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, Copy, Globe2, Link2, SlidersHorizontal, Sparkles } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandSpinner } from "@/components/ui/brand-loader";
import { toast } from "@/lib/toast";
import { createLink } from "@/lib/links-client";
import type { LinkOut } from "@/lib/links-client";
import { emptyLinkDraft, generateLinkAlias, validateLinkDraft } from "./smart-links-model";
import type { LinkDraftFields } from "./smart-links-model";
import { shortLinkDomain } from "./short-link-domain";

type Props = {
  destination?: string;
  alias?: string;
  defaultRouting: boolean;
  canCreate: boolean;
  onAdvanced: (destination: string, alias: string) => void;
  onCreated: () => void;
};

export function QuickLinkCreator({
  destination: initialDestination = "",
  alias: initialAlias = "",
  defaultRouting,
  canCreate,
  onAdvanced,
  onCreated,
}: Props) {
  const [destination, setDestination] = useState(initialDestination);
  const [alias, setAlias] = useState(initialAlias);
  const [invalid, setInvalid] = useState<keyof LinkDraftFields | null>(null);
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<LinkOut | null>(null);
  const [copied, setCopied] = useState(false);
  const lock = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  function validate() {
    const result = validateLinkDraft({
      ...emptyLinkDraft(destination),
      alias,
      deep_link_enabled: defaultRouting,
    });
    if (!result.ok) {
      setInvalid(result.field);
      toast.error("Check your link details", result.message);
      const field = formRef.current?.elements.namedItem(result.field);
      if (field instanceof HTMLElement) {
        field.focus();
      }
      return null;
    }
    setInvalid(null);
    return result.fields;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !canCreate) {
      return;
    }
    const fields = validate();
    if (!fields) {
      return;
    }
    lock.current = true;
    setPending(true);
    try {
      const result = await createLink(fields);
      setCreated(result);
      setCopied(false);
      setDestination("");
      setAlias("");
      onCreated();
      toast.success("Smart link created", result.short_url);
    } catch (error) {
      toast.error(
        "Could not create link",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  function advanced() {
    if (lock.current || !canCreate) {
      return;
    }
    if (!destination.trim()) {
      return;
    }
    const fields = validate();
    if (fields) {
      onAdvanced(fields.original_url, fields.alias);
    }
  }

  async function copy() {
    if (!created) {
      return;
    }
    try {
      await navigator.clipboard.writeText(created.short_url);
      setCopied(true);
      toast.success("Short link copied");
    } catch {
      toast.error("Could not copy", "Select the short URL and copy it manually.");
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dce5fa] bg-[#f0f6ff] shadow-[0_3px_14px_#255de809]">
      <form
        ref={formRef}
        onSubmit={submit}
        noValidate
        aria-busy={pending}
        className="rounded-2xl border-b border-[#dce5fa] bg-white px-4 py-4 sm:px-5"
      >
        <fieldset disabled={pending} className="m-0 min-w-0 space-y-3 border-0 p-0">
          <div className="relative">
            <label className="sr-only" htmlFor="overview-destination">
              Destination URL
            </label>
            <Link2
              aria-hidden="true"
              size={20}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary"
            />
            <Input
              id="overview-destination"
              name="original_url"
              type="url"
              inputMode="url"
              maxLength={2048}
              value={destination}
              onChange={(event) => {
                setDestination(event.target.value);
                setInvalid(null);
              }}
              aria-invalid={invalid === "original_url"}
              placeholder="Enter your long URL…"
              autoComplete="url"
              className="h-12 border-transparent bg-[#f8faff] pl-11 shadow-none focus-visible:border-ring"
            />
          </div>
          <div className="border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex min-w-0 basis-[270px] flex-1 items-center gap-2 rounded-lg bg-[#f8faff] px-2.5 py-1">
                <Globe2 aria-hidden="true" size={17} className="shrink-0 text-muted-foreground" />
                <span
                  title="Default domain; assigned by LinkPulse"
                  className="max-w-[110px] shrink-0 truncate text-xs font-medium sm:text-sm"
                >
                  {shortLinkDomain(created?.short_url)}
                </span>
                <span aria-hidden="true" className="text-sm text-muted-foreground">
                  /
                </span>
                <label className="sr-only" htmlFor="overview-alias">
                  Custom alias (optional)
                </label>
                <Input
                  id="overview-alias"
                  name="alias"
                  value={alias}
                  maxLength={12}
                  onChange={(event) => {
                    setAlias(event.target.value);
                    setInvalid(null);
                  }}
                  aria-invalid={invalid === "alias"}
                  placeholder="Custom alias"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-9 flex-1 border-transparent px-1 shadow-none focus-visible:border-ring"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Generate an alias suggestion"
                  aria-label="Generate an alias suggestion"
                  onClick={() => {
                    setAlias(generateLinkAlias());
                    setInvalid(null);
                  }}
                >
                  <Sparkles className="text-primary" />
                </Button>
              </div>
              <div className="flex shrink-0 items-stretch gap-1.5">
                <Button
                  type="submit"
                  size="lg"
                  disabled={!canCreate || pending || !destination.trim()}
                  className="h-10 px-4"
                >
                  {pending ? (
                    <>
                      <BrandSpinner size="sm" /> Creating…
                    </>
                  ) : (
                    "Create link"
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon-lg"
                  disabled={!canCreate || pending || !destination.trim()}
                  title="Advanced link options"
                  aria-label="Advanced link options"
                  onClick={advanced}
                >
                  <SlidersHorizontal />
                </Button>
              </div>
            </div>
          </div>
        </fieldset>
        {created && (
          <div className="mt-4 rounded-lg border border-[#d9e5fa] bg-[#f8faff] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#15803d]">
              <Check size={14} /> Last link created
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <Input
                aria-label="Your created short link"
                readOnly
                value={created.short_url}
                onFocus={(event) => event.currentTarget.select()}
                className="h-9 min-w-0 bg-white text-primary"
              />
              <Button variant="outline" size="sm" onClick={() => void copy()}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>
        )}
      </form>
      <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-3 text-center text-xs text-primary">
        <Sparkles size={15} aria-hidden="true" />
        <span>
          {canCreate
            ? defaultRouting
              ? "Smart routing is enabled for new links."
              : "New links use standard web redirects."
            : "A verified creator profile is required to create links."}
        </span>
      </div>
    </div>
  );
}
