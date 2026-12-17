import { useCallback, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { Smartphone } from "@/components/icons";
import { getBioTheme } from "./bio-themes";
import type { BioTheme } from "./bio-themes";
import type { BioDraft } from "./bio-model";
import type { LinkOut } from "@/lib/links-client";
import type { BioHeaderLayout } from "./BioHeaderLayoutPicker";
import { bioNameFonts } from "./bio-name-style";
import type { BioNameStyle } from "./bio-name-style";
import {
  BIO_PREVIEW_DOCUMENT,
  buildBioPreview,
  renderBioPreviewContent,
} from "./bio-preview-model";
import "./bio-phone-mockup.css";

function PreviewFrame({
  markup,
  avatarPreview,
  bannerPreview,
  thumbnails,
  headerLayout,
  nameStyle,
}: {
  markup: string;
  avatarPreview?: string;
  bannerPreview?: string;
  thumbnails?: ReadonlyMap<string, string>;
  headerLayout: BioHeaderLayout;
  nameStyle?: BioNameStyle;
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
    if (thumbnails?.size) {
      for (const slot of body.querySelectorAll<HTMLElement>("[data-thumbnail-id]")) {
        const url = thumbnails.get(slot.dataset.thumbnailId ?? "");
        if (url) {
          const image = document.createElement("img");
          image.src = url;
          image.alt = "";
          image.className = "bio-thumbnail";
          slot.replaceChildren(image);
        }
      }
    }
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
      const slot = profile?.querySelector(".bio-avatar");
      slot?.querySelector(".bio-avatar-image")?.remove();
      slot?.append(image);
    }
    const bannerSource = bannerPreview ?? (profile?.querySelector(".bio-preview-banner") ? undefined : avatarPreview);
    if (profile && headerLayout === "banner" && bannerSource) {
      const banner = document.createElement("img");
      banner.src = bannerSource;
      banner.alt = "";
      banner.className = "bio-preview-banner";
      profile.querySelector(".bio-preview-banner")?.remove();
      profile.prepend(banner);
    }
    if (document.scrollingElement) {
      document.scrollingElement.scrollTop = scrollTop;
    }
  }, [markup, avatarPreview, bannerPreview, thumbnails, headerLayout, nameStyle]);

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
  avatarPreview?: string;
  bannerPreview?: string;
  thumbnails?: ReadonlyMap<string, string>;
  draft: BioDraft;
  themes?: BioTheme[];
  links: ReadonlyMap<number, LinkOut>;
  plan?: string;
  overrides?: Record<string, unknown>;
};

export function BioPagePreview({
  draft, themes, links, plan, overrides, avatarPreview, bannerPreview, thumbnails, headerLayout = "classic", nameStyle,
}: Props) {
  const theme = getBioTheme(draft.preset, themes);
  const page = buildBioPreview(draft, theme, links, plan, overrides);
  const markup = renderBioPreviewContent(page);
  return (
    <div className="bio-preview-stage relative flex min-w-0 flex-col items-center gap-4 rounded-2xl border border-border px-3 py-4 sm:px-6 sm:py-5">
      <h2 className="m-0 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Smartphone size={16} /> Live preview
      </h2>
      <link rel="stylesheet" href="/bio-theme.css" precedence="default" />
      <div className="bio-phone-preview">
        <div
          className="bio-phone-screen"
          data-pattern={page.theme.background.pattern}
          style={page.theme.css_variables as CSSProperties}
        >
          <div className="bio-phone-status" aria-hidden="true">
            <span className="bio-phone-notch" />
          </div>
          <div className="bio-phone-display">
            <PreviewFrame
              markup={markup}
              avatarPreview={avatarPreview}
              bannerPreview={bannerPreview}
              thumbnails={thumbnails}
              headerLayout={headerLayout}
              nameStyle={nameStyle}
            />
          </div>
        </div>
      </div>
      <p className="m-0 max-w-72 text-center text-xs leading-5 text-muted-foreground">
        Save changes to apply your design to the published page.
      </p>
    </div>
  );
}
