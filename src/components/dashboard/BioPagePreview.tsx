import { useCallback, useLayoutEffect, useRef } from "react";
import { Globe2, Smartphone } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBioTheme } from "./bio-themes";
import type { BioTheme } from "./bio-themes";
import type { BioDraft } from "./bio-model";
import type { LinkOut } from "@/lib/links-client";
import type { BioHeaderLayout } from "./BioHeaderLayoutPicker";
import { bioNameFonts } from "./bio-name-style";
import type { BioNameStyle } from "./bio-name-style";
import { appendPreviewBlocks } from "./bio-preview-blocks";
import type { PreviewBlock } from "./bio-preview-blocks";
import {
  BIO_PREVIEW_DOCUMENT,
  buildBioPreview,
  renderBioPreviewContent,
} from "./bio-preview-model";
import "./bio-phone-mockup.css";

function PreviewFrame({
  markup,
  avatarPreview,
  headerLayout,
  nameStyle,
  previewBlocks,
}: {
  markup: string;
  avatarPreview?: string;
  headerLayout: BioHeaderLayout;
  nameStyle?: BioNameStyle;
  previewBlocks: readonly PreviewBlock[];
}) {
  const frame = useRef<HTMLIFrameElement>(null);

  const syncContent = useCallback(() => {
    const document = frame.current?.contentDocument;
    const body = document?.body;
    if (!document || !body?.hasAttribute("data-bio-preview-root")) {
      return;
    }
    const scrollTop = document.scrollingElement?.scrollTop ?? 0;
    body.innerHTML = markup;
    appendPreviewBlocks(body, previewBlocks);
    const profile = body.querySelector<HTMLElement>(".bio-profile");
    if (profile) {
      profile.dataset.photoLayout = headerLayout;
    }
    const name = profile?.querySelector("h1");
    if (name && nameStyle) {
      name.style.fontFamily = bioNameFonts.find(({ id }) => id === nameStyle.font)?.family ?? "";
      name.style.color = nameStyle.color ?? "";
    }
    if (avatarPreview) {
      const image = document.createElement("img");
      image.src = avatarPreview;
      image.alt = "";
      image.className = "bio-avatar-image";
      profile?.querySelector(".bio-avatar")?.append(image);
      if (headerLayout === "banner") {
        const banner = document.createElement("img");
        banner.src = avatarPreview;
        banner.alt = "";
        banner.className = "bio-preview-banner";
        profile?.prepend(banner);
      }
    }
    if (document.scrollingElement) {
      document.scrollingElement.scrollTop = scrollTop;
    }
  }, [markup, avatarPreview, headerLayout, nameStyle, previewBlocks]);

  // Keep the document and stylesheet mounted while the draft changes.
  // The shared renderer escapes text and emits only inert preview markup.
  useLayoutEffect(syncContent, [syncContent]);

  return (
    <iframe
      ref={frame}
      title="Mobile bio preview"
      sandbox="allow-same-origin"
      srcDoc={BIO_PREVIEW_DOCUMENT}
      onLoad={syncContent}
      className="block h-full w-full border-0"
    />
  );
}

type Props = {
  headerLayout?: BioHeaderLayout;
  nameStyle?: BioNameStyle;
  previewBlocks: readonly PreviewBlock[];
  avatarPreview?: string;
  draft: BioDraft;
  themes?: BioTheme[];
  links: ReadonlyMap<number, LinkOut>;
  plan?: string;
  overrides?: Record<string, unknown>;
};

export function BioPagePreview({
  draft, themes, links, plan, overrides, avatarPreview, previewBlocks, headerLayout = "classic", nameStyle,
}: Props) {
  const theme = getBioTheme(draft.preset, themes);
  const markup = renderBioPreviewContent(buildBioPreview(draft, theme, links, plan, overrides));
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5">
        <div>
          <CardTitle className="font-display text-base tracking-[-0.025em]">Live preview</CardTitle>
          <CardDescription className="mt-1.5 text-xs">
            Your changes appear here instantly.
          </CardDescription>
        </div>
        <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-[#f8f9fb] text-primary">
          <Smartphone size={16} role="img" aria-label="Mobile preview" />
        </span>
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
          <div className="mockup-phone bio-phone-preview mx-auto shadow-[0_10px_28px_#19263b1f]">
            <div className="mockup-phone-camera" aria-hidden="true" />
            <div className="mockup-phone-display">
              <PreviewFrame
                markup={markup}
                avatarPreview={avatarPreview}
                headerLayout={headerLayout}
                nameStyle={nameStyle}
                previewBlocks={previewBlocks}
              />
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
          External media uses placeholders. Local photos and preview styling aren’t published.
        </p>
      </CardContent>
    </Card>
  );
}
