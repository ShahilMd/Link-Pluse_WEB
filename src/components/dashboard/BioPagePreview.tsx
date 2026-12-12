import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Globe2, Monitor, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBioTheme } from "./bio-themes";
import type { BioTheme } from "./bio-themes";
import type { BioDraft } from "./bio-model";
import type { LinkOut } from "@/lib/links-client";
import {
  BIO_PREVIEW_DOCUMENT,
  buildBioPreview,
  renderBioPreviewContent,
} from "./bio-preview-model";
import "./bio-phone-mockup.css";

function PreviewFrame({ markup, device }: { markup: string; device: "mobile" | "desktop" }) {
  const frame = useRef<HTMLIFrameElement>(null);

  const syncContent = useCallback(() => {
    const document = frame.current?.contentDocument;
    const body = document?.body;
    if (!document || !body?.hasAttribute("data-bio-preview-root")) {
      return;
    }
    const scrollTop = document.scrollingElement?.scrollTop ?? 0;
    body.innerHTML = markup;
    if (document.scrollingElement) {
      document.scrollingElement.scrollTop = scrollTop;
    }
  }, [markup]);

  // Keep the document and stylesheet mounted while the draft changes.
  // The shared renderer escapes text and emits only inert preview markup.
  useLayoutEffect(syncContent, [syncContent]);

  return (
    <iframe
      ref={frame}
      title={`${device === "mobile" ? "Mobile" : "Desktop"} bio preview`}
      sandbox="allow-same-origin"
      srcDoc={BIO_PREVIEW_DOCUMENT}
      onLoad={syncContent}
      className={`block w-full border-0 ${device === "mobile" ? "h-full" : "h-[420px]"}`}
    />
  );
}

type Props = {
  draft: BioDraft;
  themes?: BioTheme[];
  links: ReadonlyMap<number, LinkOut>;
  plan?: string;
  overrides?: Record<string, unknown>;
};

export function BioPagePreview({ draft, themes, links, plan, overrides }: Props) {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const theme = getBioTheme(draft.preset, themes);
  const markup = renderBioPreviewContent(buildBioPreview(draft, theme, links, plan, overrides));
  const screen = <PreviewFrame markup={markup} device={device} />;
  return (
    <Card className="gap-4 py-5 shadow-none xl:sticky xl:top-5">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5">
        <div>
          <CardTitle className="font-display text-base tracking-[-0.025em]">Live preview</CardTitle>
          <CardDescription className="mt-1.5 text-xs">
            Your changes appear here instantly.
          </CardDescription>
        </div>
        <div
          role="group"
          aria-label="Preview device"
          className="flex items-center gap-1 rounded-lg border border-border bg-[#f8f9fb] p-1"
        >
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Mobile preview"
            aria-pressed={device === "mobile"}
            className={
              device === "mobile" ? "bg-white text-primary shadow-xs" : "text-muted-foreground"
            }
            onClick={() => setDevice("mobile")}
          >
            <Smartphone />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Desktop preview"
            aria-pressed={device === "desktop"}
            className={
              device === "desktop" ? "bg-white text-primary shadow-xs" : "text-muted-foreground"
            }
            onClick={() => setDevice("desktop")}
          >
            <Monitor />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-4 sm:px-5">
        <div className="rounded-lg border border-border bg-[#f4f6fa] p-3 sm:p-5">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="flex min-w-0 items-center gap-1 truncate">
              <Globe2 size={13} className="shrink-0" /> /@{draft.username.trim() || "username"}
            </span>
            <Badge variant="outline" className="bg-white">
              Draft
            </Badge>
          </div>
          {device === "mobile" ? (
            <div className="mockup-phone bio-phone-preview mx-auto shadow-[0_10px_28px_#19263b1f]">
              <div className="mockup-phone-camera" aria-hidden="true" />
              <div className="mockup-phone-display">{screen}</div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-full overflow-hidden rounded-[12px] border-[5px] border-[#202633] bg-[#202633] shadow-[0_10px_28px_#19263b1f]">
              {screen}
            </div>
          )}
        </div>
        <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
          Uses the published page layout. External media is represented by placeholders; links and
          analytics are inactive in preview.
        </p>
      </CardContent>
    </Card>
  );
}
