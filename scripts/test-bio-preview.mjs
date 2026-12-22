import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { renderBioContent } from "../auth-service/bio-presentation.mjs";

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: "custom" });
try {
  const { BIO_THEMES } = await vite.ssrLoadModule("/src/components/dashboard/bio-themes.ts");
  const { emptyBioDraft, newBioBlock, socialUrl } = await vite.ssrLoadModule("/src/components/dashboard/bio-model.ts");
  const { resolvePreviewTheme, buildBioPreview, renderBioPreviewContent } = await vite.ssrLoadModule("/src/components/dashboard/bio-preview-model.ts");
  const { BioPagePreview } = await vite.ssrLoadModule("/src/components/dashboard/BioPagePreview.tsx");

  assert.equal(socialUrl("instagram", " @creator "), "https://www.instagram.com/creator");
  assert.equal(socialUrl("youtube", "creator"), "https://www.youtube.com/@creator");
  assert.equal(socialUrl("telegram", "https://t.me/creator"), "https://t.me/creator");
  assert.equal(socialUrl("whatsapp", "+1 (555) 123-4567"), "https://wa.me/15551234567");
  assert.equal(socialUrl("email", "creator@example.com"), "mailto:creator@example.com");
  assert.equal(socialUrl("spotify", "@creator"), null);
  assert.equal(socialUrl("instagram", "../creator"), null);
  assert.equal(socialUrl("instagram", "javascript:alert(1)"), null);

  for (const preset of BIO_THEMES) {
    const theme = resolvePreviewTheme(preset);
    assert.equal(theme.css_variables["--lp-bg"], preset.background_from);
    assert.equal(theme.css_variables["--lp-radius"], { none: "0px", sm: "8px", md: "12px", full: "999px" }[preset.button_radius]);
    assert.equal(theme.button.style, preset.button_style);
    assert.equal(theme.background.pattern, preset.pattern);
    assert.equal(theme.font, preset.font);
    assert.equal(theme.css_variables["--lp-bg-image"], preset.background_type === "gradient" ? `linear-gradient(160deg, ${preset.background_from}, ${preset.background_to})` : "none");
  }
  const overrides = {
    background: { type: "gradient", from: "#abcdef", to: "#123456" },
    colors: { bg: "#aabbcc", text: "#112233", accent: "#445566", button_bg: "#778899", button_text: "#ffffff" },
    button: { style: "outline", radius: "sm" },
    font: "fraunces",
  };
  const custom = resolvePreviewTheme(BIO_THEMES[0], overrides);
  assert.deepEqual(custom.css_variables, {
    "--lp-bg": "#AABBCC", "--lp-text": "#112233", "--lp-btn-bg": "#778899",
    "--lp-btn-text": "#FFFFFF", "--lp-accent": "#445566", "--lp-radius": "8px", "--lp-bg-image": "none",
  });
  assert.equal(custom.font, "fraunces");
  assert.equal(custom.button.style, "outline");
  assert.equal(resolvePreviewTheme(BIO_THEMES[0], { colors: { bg: "red;url(https://example.com)" } }).css_variables["--lp-bg"], BIO_THEMES[0].background_from);

  const draft = {
    ...emptyBioDraft(), username: "creator", display_name: "<Creator>", bio: "My links",
    avatar_url: "https://example.com/avatar.png",
    socials: [{ platform: "instagram", url: "https://instagram.com/creator" }],
    blocks: [
      { ...newBioBlock("link", "1"), title: "Website", url: "https://example.com", thumbnail: "https://example.com/thumb.png", style: "featured" },
      { ...newBioBlock("smart_link_ref", "2"), short_link_id: 42, title: "Custom label" },
      { ...newBioBlock("smart_link_ref", "3"), short_link_id: 42, title: "" },
      { ...newBioBlock("header", "4"), text: "Heading" },
      { ...newBioBlock("text", "5"), text: "<script>alert(1)</script>" },
      { ...newBioBlock("image", "6"), image_url: "https://example.com/p.png", alt: "Photo", link_url: "https://example.com" },
      { ...newBioBlock("video_embed", "7"), provider: "youtube", video_url: "https://youtu.be/dQw4w9WgXcQ" },
      newBioBlock("social_icons", "8"),
      newBioBlock("divider", "9"),
      { ...newBioBlock("text", "10"), text: "Hidden block", is_visible: false },
      { ...newBioBlock("smart_link_ref", "11"), short_link_id: 43 },
      { ...newBioBlock("smart_link_ref", "12"), short_link_id: 44 },
    ],
  };
  const links = new Map([
    [42, { status: "active", title: "Internal title", og_title: "Public title", short_code: "short", short_url: "https://example.com/short" }],
    [43, { status: "disabled" }],
    [44, { status: "deleted" }],
  ]);
  const page = buildBioPreview(draft, BIO_THEMES[0], links, "free", overrides);
  assert.equal(page.blocks.length, 9);
  assert.deepEqual(page.blocks.slice(1, 3).map(block => block.title), ["Custom label", "Public title"]);
  const preview = renderBioPreviewContent(page);
  const published = renderBioContent(page);
  for (const markup of [preview, published]) {
    assert.match(markup, /data-font="fraunces" data-button-style="outline"/);
    assert.match(markup, /--lp-bg:#AABBCC/);
    for (const name of ["bio-profile", "bio-featured", "bio-heading", "bio-text", "bio-image", "bio-video", "bio-social", "bio-divider", "bio-footer-brand"]) {
      assert.ok(markup.includes(name), name);
    }
    assert.match(markup, /&lt;Creator&gt;/);
    assert.match(markup, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(markup, /Hidden block|Internal title/);
  }
  assert.match(published, /href="https:\/\/example.com/);
  assert.match(published, /data-bio-block="2"/);
  assert.match(published, /data-embed="https:\/\/www.youtube-nocookie.com/);
  assert.match(preview, /bio-media-placeholder/);
  assert.match(preview, /data-thumbnail-id="1"/);
  assert.doesNotMatch(renderBioContent(page), /data-thumbnail-id/);
  assert.doesNotMatch(preview, /<a\s|href=|data-bio-block|data-bio-username|data-embed|<script|<iframe|https?:\/\//);
  assert.doesNotMatch(renderBioPreviewContent(buildBioPreview(draft, BIO_THEMES[0], links, "pro")), /Made with LinkPulse/);
  const customized = buildBioPreview({ ...draft, themeOverrides: { font: "sora", show_badge: true } }, BIO_THEMES[0], links, "pro");
  assert.equal(customized.theme.font, "sora");
  assert.equal(customized.show_badge, true);
  const BIO_PREVIEW_DOCUMENT = readFileSync(new URL("../public/bio-preview.html", import.meta.url), "utf8");
  assert.match(BIO_PREVIEW_DOCUMENT, /default-src 'none'/);
  assert.match(BIO_PREVIEW_DOCUMENT, /href="\/bio-public.css"/);
  assert.doesNotMatch(BIO_PREVIEW_DOCUMENT, /<script/);
  const editor = renderToStaticMarkup(React.createElement(BioPagePreview, { draft, links, plan: "free" }));
  assert.match(editor, /src="\/bio-preview.html"/);
  assert.doesNotMatch(editor, /srcDoc=/i);
  assert.match(editor, /sandbox="allow-same-origin"/);
  assert.match(editor, /title="Mobile bio preview"/);
  assert.doesNotMatch(editor, /allow-scripts|allow-forms|allow-popups/);
  console.log("Bio preview: preset/override parity, all block types, smart link filtering, escaping, and preview isolation passed.");
} finally {
  await vite.close();
}
