import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  appType: "custom",
});
const render = (Component, props = {}) =>
  renderToStaticMarkup(React.createElement(Component, props));

try {
  const { Pricing, FeatureSections } = await vite.ssrLoadModule(
    "/src/components/LandingSections.tsx",
  );
  const pricing = render(Pricing);
  const cards = pricing.match(/<article\b[^>]*>[\s\S]*?<\/article>/g);
  assert.equal(cards?.length, 2);
  const [free, creator] = cards;
  assert.match(free, /\$0/);
  assert.match(free, /href="\/signup"/);
  assert.doesNotMatch(free, /Coming soon/);
  assert.match(creator, /Coming soon/);
  assert.match(creator, /Planned Creator benefits/);
  assert.match(creator, /Pricing to be announced/);
  assert.match(creator, /CSV analytics exports/);
  assert.match(creator, /href="\/signup"[^>]*>Start with Free/);
  assert.doesNotMatch(pricing, /Unlimited|announced at launch/i);

  const features = render(FeatureSections);
  for (const title of ["QR codes and custom domains", "Advanced bio customization", "CSV exports"]) {
    assert.ok(features.includes(title + '<span class="feature-coming-soon">Coming soon</span>'));
  }

  const { BioAppearanceEditor } = await vite.ssrLoadModule(
    "/src/components/dashboard/BioAppearanceEditor.tsx",
  );
  const { BIO_THEMES } = await vite.ssrLoadModule("/src/components/dashboard/bio-themes.ts");
  const { emptyBioDraft } = await vite.ssrLoadModule("/src/components/dashboard/bio-model.ts");
  const props = { draft: emptyBioDraft(), themes: BIO_THEMES, onChange() {} };
  const freeAppearance = render(BioAppearanceEditor, { ...props, plan: "free" });
  assert.equal(
    (freeAppearance.match(/disabled=""/g) ?? []).length,
    BIO_THEMES.filter((theme) => !theme.free).length,
  );
  assert.match(freeAppearance, /Creator · Coming soon/);
  assert.match(freeAppearance, /Advanced appearance/);
  const paidAppearance = render(BioAppearanceEditor, { ...props, plan: "creator" });
  assert.doesNotMatch(paidAppearance, /disabled=""/);

  const { SettingsPage } = await vite.ssrLoadModule("/src/components/dashboard/SettingsPage.tsx");
  const { DEFAULT_DASHBOARD_PREFERENCES } = await vite.ssrLoadModule(
    "/src/components/dashboard/settings-model.ts",
  );
  const settings = render(SettingsPage, {
    account: {
      user: { name: "Creator", email: "creator@example.com", emailVerified: true },
      profile: { id: "owner", plan: "free", email_verified: true },
    },
    accountError: false,
    preferences: DEFAULT_DASHBOARD_PREFERENCES,
    onSavePreferences() {},
    onNavigate() {},
    onSignOut() {},
    signingOut: false,
  });
  for (const title of [
    "Account profile editing",
    "Account-wide preferences",
    "Creator plan",
    "Self-service account data export and deletion",
  ]) {
    assert.match(settings, new RegExp(String.raw`${title}[\s\S]*?Coming soon`));
  }
  assert.match(settings, /Free plan/);
  assert.match(settings, /Save preferences/);

  const { LinkDraftForm } = await vite.ssrLoadModule("/src/components/dashboard/LinkDraftForm.tsx");
  const linkForm = render(LinkDraftForm, { onSave: async () => {}, onClose() {} });
  assert.match(linkForm, /Custom domains · Coming soon/);
  assert.match(linkForm, /Direct campaign assignment · Coming soon/);
  assert.match(linkForm, /Create link/);

  console.log("Launch availability, pricing CTA, theme entitlement and settings checks passed.");
} finally {
  await vite.close();
}
