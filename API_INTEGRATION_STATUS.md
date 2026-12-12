# Frontend API integration — FE-01 through FE-06

Source of truth: backend `FRONTEND_INTEGRATION.md`, actual FastAPI route/schema source,
and generated OpenAPI (verified locally without connecting to a database).
This slice preserves the existing dashboard design and the identity service.

## Completed implementation

- Same-origin `/api/resource/*` BFF, explicit method/raw-route allowlist for
  private links, campaigns, bio editor and analytics contracts. Origin checks
  on mutations, 64 KiB JSON object limit, server-only cookie session and JWT,
  no arbitrary upstream URLs, no redirect following, private no-store,
  status/Retry-After/204 handling. Upstream 401 while identity is valid becomes
  503; absent session is 401. No mutation retries.
- Typed resource client, runtime link response validation, bounded timeout,
  AbortSignal cancellation, consistent error formatting and toast feedback.
- Smart Links: list, opaque cursor continuation, server title/URL/code search
  and status filters, create, patch, activate/deactivate, confirmed delete,
  copy actual short URL, and real rolling 30-day counts. Aliases are immutable
  on edits, optional fields map to null, campaign assignment remains unchanged
  during link PATCH. Create requires verified email. Failed saves retain form
  fields; failed reads retain the last result under the same filter only.
- The current account keys the private link page. Sign-out reloads the dashboard,
  and focus revalidates identity. Example data stays opt-in and read-only.

## API/UI fit and outstanding work

| Feature | Backend contract | Frontend status |
| --- | --- | --- |
| Link lifecycle | Fully supported | Integrated |
| Global routing and global sort | No API filters/sort; ascending ID cursor | Available only after all matching pages loaded |
| Alias edit/check | Not supported | Read-only alias when editing; server conflict on create |
| Campaign membership | Atomic campaign POST/PATCH | FE-03 integrated; persistent assignments |
| Bio editor | Profile/theme reads + versioned document PUT | FE-04 integrated; live verification pending |
| Public bio renderer | Published JSON + public beacons | FE-05 integrated, server-rendered HTML; live verification pending |
| Overview / analytics | All six report endpoints | FE-06 integrated; live verification pending |
| Live CSV, billing, settings persistence | Missing | Not advertised as available |
| Idempotency, shared quota/rate limits | Not implemented | No automatic mutation retries; launch gate |

Production reverse proxy must send `/api/resource/*` to the identity server on
the same public HTTPS origin, just like `/api/auth/*` and `/api/account/*`.
Do not directly proxy private FastAPI endpoints to the browser.

## Verification

- `pnpm --dir auth-service test`: 16 passed (including raw path allowlist,
  untrusted/missing session, JSON/size rejection, header isolation, 409,
  authenticated upstream 401 and 204 status behavior).
- `pnpm test:resource`: response validation, cursor encoding, create/patch
  mapping, status and deletion, error normalization.
- `pnpm build` and `pnpm lint`: passed. Existing lazy ECharts chunk size
  warning remains.
- Backend OpenAPI generated from the actual installed FastAPI application.
  All allowlisted endpoint paths/methods and LinkOut fields confirmed.
- Live end-to-end authenticated browser flow is **not verified**: neither
  local service was reachable at ports 3000/5001 during this slice. Tests use
  mock upstream and isolated identity fixtures; no live DB writes performed.

## FE-03 campaign integration

- Server campaign list/create/rename/delete and bulk membership are connected.
- Campaign names and management load independently from background rolling
  30-day counts. The link picker uses server-side search and member filtering,
  25 items per page, and sends explicit membership changes rather than a full
  account inventory. Counts scan bounded pages without retaining all link rows.
- A single campaign request commits the name and membership changes together.
  The editor retains pending changes on failure. Unshown links are untouched.
- Branded loading, verification gating, stale-data refresh and deletion confirmation.
- Mock contract test: `node scripts/test-campaigns-client.mjs`.
- Live authenticated end-to-end campaign flow remains to be checked.

## FE-04 bio editor integration

- Owner profile read/claim/update, debounced advisory username availability,
  live preset catalogue and plan restrictions, all eight block types, including
  references to existing smart links, and publish/unpublish are connected.
- The editor saves the changed profile fields, ordered blocks, and publication
  status in one versioned document request. The returned document supplies
  persisted IDs and a fresh version. The editor retains local edits on a
  conflict and offers an explicit reload. Status-only updates use the same
  version check.
- Existing phone/desktop preview is retained. Custom theme overrides are
  preserved and previewed through the shared public renderer; external media
  remains a placeholder in the editor. Override editing is not implemented. Unsaved edits are page-local and are lost on navigation.
- Verification: `node scripts/test-bio-client.mjs`, campaign regression test,
  all 16 auth/bridge tests, production build and ESLint passed. Live authenticated
  testing is pending (local backend/auth ports unreachable). No live writes.

FE-05 public bio renderer and public analytics beacons implemented below.

### FE-04 follow-up — Bio catalogue 404 and unclaimed profile

- Use the documented public same-origin route `GET /api/public/themes` →
  `GET /api/v1/bio/themes`. Only this exact public GET is allowed; no session,
  JWT, browser cookies, arbitrary URL, or authorization header is forwarded.
  Private bio routes remain session protected. The old authenticated theme
  route remains supported for compatibility.
- A profile 404 with detail `You have not claimed a username yet.` is
  intentionally the new-page state. Other profile 404 responses fail closed;
  they must not be interpreted as an unclaimed username.
- A missing catalogue route now gives a specific service-version diagnostic.
  The existing retry UI remains available; no fabricated catalogue fallback.
- Development identity service now watches source changes. Restart the existing
  `pnpm dev` process once to load the new public route and Vite proxy.
- Verification: bio and campaign mock integration tests, public proxy
  in-process handler tests (including 404/503 and auth isolation), build and
  lint passed. Live services were unreachable; existing socket-based auth
  tests are blocked by the environment's loopback listen EPERM. The original
  cause of the observed theme 404 could not be confirmed against a live server.
- Backend OpenAPI and direct theme route function verified: both routes are
  registered and the catalogue contains all ten presets. No backend or DB
  changes were needed.


## FE-05 — Public bio renderer

- `/@username` returns real HTML through the identity service, before any
  SPA or authentication route. `/u/username`, mixed case and trailing slash
  variants redirect to the canonical lowercase URL. Unpublished/unknown
  pages return branded HTTP 404; upstream failures return HTTP 503.
- Public JSON and the two anonymous beacons use exact allowlisted paths:
  `GET /api/public/bio/{username}`, `POST .../page-view` and
  `POST .../block-click`. No browser session, server token or cookies are
  needed/forwarded. The POST origin is checked, click body is bounded, and
  only the numeric block ID is accepted. Retry-After and 204 are preserved.
- HTML is rendered without React hydration, works with JavaScript disabled,
  and includes title/description, canonical URL, OG and Twitter metadata.
  Separate static CSS/JS ship in the Vite public directory. This replaces
  the old Next.js-specific renderer plan, not the existing dashboard.
- Render all eight block types in backend order, returned smart-link hrefs,
  validated resolved CSS tokens (including allowed paid overrides), profile
  avatar/socials, and backend-controlled free-plan branding. Externally hosted
  images load client-side only. Provider iframes are allowlisted and created
  on explicit click; short/unsupported video URLs and refused embeds retain
  the direct watch link. Current self-hosted fonts and system fallbacks are
  used; exact six font assets are not bundled.
- After a visible paint, the public script sends one view per document, not
  on JSON/SSR reads or the dashboard preview. Interactive block clicks send
  one fire-and-forget beacon and never block navigation. Header social icons
  without a social block ID and in-iframe playback are not block-click events.
  Browser-derived referrer origin and actual User-Agent are forwarded;
  client IP comes only from the established trusted-proxy boundary.
  No fabricated geo, visitor IDs, cookies, or retry. Geo is unknown unless
  integrated with a trusted edge in future.
- Copy/View page use the saved username, not unsaved handle edits. Existing
  preview remains isolated and does not fire public events.
- Deliberate cache policy: no-store public HTML/JSON for now to avoid showing
  stale published content immediately after unpublish. CDN caching requires
  an invalidation policy; backend advertises short edge caching.
- Deployment: route `/@*` and `/u/*` HTML requests to the identity service,
  along with `/api/public/*`; serve `/bio-public.css`, `/bio-public.js`,
  logo and fonts from the built Vite assets. Shared short-link domains must
  route actual short codes to FastAPI, not the SPA. Configure the existing
  trusted-proxy IP and single overwritten XFF in production.
- Verification: 4 FE-05 in-process tests (SSR/metadata, all block types,
  escaping, fixed video origins, canonical routing, 404/503, no auth,
  beacon status/header isolation and visibility dedupe); 10 real FastAPI
  theme models render correctly; bio/campaign client regression, public
  catalogue tests, production build and lint passed. Live services/socket
  binds are unavailable in this environment, so published-page browser
  checks, third-party embedding and real database event counts remain pending.
  No backend schema/route changes or live DB writes made.

FE-06 — Overview and analytics integration is documented below.

### FE-05 follow-up — Vite white-screen regression

The broad public-bio proxy also matched Vite's `/@react-refresh` module,
returning HTML instead of JavaScript. Restricted the development and preview
proxy to valid 3–30-character bio handles (letters, digits, underscores,
periods), keeping Vite's internal routes out of the SSR service.
`node scripts/test-public-bio-proxy.mjs` checks both proxy configurations and
the actual Vite middleware's 200 JavaScript response without binding a socket.
Build, lint, and the four public-renderer regression tests passed.
Live browser reload remains unverified because local ports are inaccessible
from this environment.

## Code-quality review follow-up — CQ-02a Bio data loading

- Bio startup now requests only profile and theme catalogue concurrently.
  The Smart Link selector loads 25 links per page with server-side search,
  explicit continuation, and local retry without blocking other editor tabs.
- Link details for existing smart-link references are enriched independently
  using the owner-scoped single-link endpoint, deduplicated by ID and fetched
  up to four concurrently. Selected references remain represented even when
  they are outside the loaded picker page or search results. The draft and
  saved baseline are not changed by lookup results.
- At this checkpoint campaign counts and membership originally relied on the
  complete inventory. CQ-02b below removes that dependency for editing.
- Checks: production build, ESLint, smart-link API contract, Bio startup
  dependency/reference-selection checks, campaign regression, public renderer
  and Vite proxy tests passed. Live browser/API verification remains pending.


## CQ-02b / CQ-03 — Campaign data loading and Bio contracts

- Verified CQ-01 backend implementation and existing frontend atomic
  `PUT /bio/document` and campaign POST/PATCH contracts against the current
  backend sources. No backend/schema edits made here.
- Campaign list and metrics are independent queries with separate retry
  actions. Campaign names, search, sorting and management are available as
  soon as the campaign list resolves. Membership-dependent filtering and
  counts wait for authoritative totals; missing totals display a dash.
- Shared cancellable 25-item link picker supports server-side search and
  pagination in Bio and Campaigns. Campaign picker also supports the
  owner-scoped `campaign_id` filter. Only explicitly toggled IDs are sent in
  the atomic add/remove arrays, including across search/page changes; the
  client never removes undisplayed members. Names can be saved without
  loading all choices. Editor identity and edits are independent of list reload.
- Counts preserve rolling 30-day semantics and current membership via a
  single-pass, bounded background scan of up to 100 link pages. This avoids
  the old full inventory retained in React or per-campaign N+1 reports.
  A lightweight backend grouped-count endpoint remains desirable to remove
  the scan itself; until then a failed scan does not prevent editing.
- Bio blocks now form a discriminated union; only fields relevant to each
  block type exist in the draft. Parsing and API serialization are exhaustive
  by type. Document and profile mutation payloads have explicit types; no
  generic write wrapper. All eight variants round-trip in contract tests.
- Validation: production build, ESLint, resource, Bio, Campaign, SSR, and
  Vite proxy tests passed; actual authenticated browser and database flows
  remain unverified. CQ-04, CQ-05 and FE-06 are completed below.


## CQ-04 — Shared Bio preview and public presentation

- Extracted the eight block renderers, social icons, escaped profile markup,
  validated theme tokens, and branding into `auth-service/bio-presentation.mjs`.
  Both server-rendered public pages and the editor use this pure module and
  `public/bio-public.css`; routing, metadata, analytics and public embeds remain
  in the public page boundary.
- The editor adapts its unsaved draft into the shared presentation contract,
  resolves saved overrides with backend precedence, uses public smart-link
  labels, and omits hidden blocks and known inactive references. Branding
  matches plan permissions.
- The existing phone and desktop frames contain a script-free sandboxed
  document. Preview mode emits no navigable links, analytics hooks, or
  third-party media URLs. Images use placeholders, avatars use initials,
  and video controls are inert. Draft changes update the content without
  reloading the frame or its stylesheet.
- Verification: `node scripts/test-bio-preview.mjs` covers all presets and
  block types, override precedence, reference filtering, escaping, shared
  layout, branding, and sandbox restrictions. Compared 30 theme resolution
  cases against the current backend's Python resolver. Production build,
  ESLint, all five frontend regression scripts, public SSR and config tests
  passed. Magic-link, OAuth and resource-bridge HTTP tests could not bind
  loopback sockets in this environment (EPERM). Live authenticated browser
  verification remains pending.


## CQ-05 — Chart component decomposition

- Decomposed the 2,112-line EvilCharts line chart into a 102-line compound
  component, declarative configuration, series and option builders, a
  dedicated lifecycle hook, event binding, animation loops, and typed
  engine/state contracts. The existing chart import and compound child API
  are unchanged.
- Option construction now returns the actual series and their interaction
  metadata together. Companion IDs are derived from emitted series rather
  than reimplementing the glow/buffer/reveal rules in the React component.
- Imperative event snapshots are published after React commits; selection
  callbacks use the latest committed handler and run outside state updaters.
  Renderer disposal unbinds events, disconnects observers, and clears the
  instance-specific entrance state; animation effects cancel their frames.
- Verification: `node scripts/test-line-chart.mjs` checks configuration,
  series/axes/tooltip options, loading, the SVG renderer, pointer and brush
  behavior, and event teardown. Compared 72 option combinations against
  the original implementation; all match. Production build, ESLint and
  the six frontend regression scripts passed. Live browser interaction
  remains unverified. The pre-existing ECharts bundle-size warning remains.


## FE-06 — Live overview and analytics

- Connected all six existing read endpoints through the authenticated resource
  bridge: overview, all/individual smart links, all/individual campaigns and
  bio analytics. No new backend route, migration or database write.
- Typed and validated report adapters use inclusive 7/30/90 Asia/Kolkata dates,
  explicit known-bot filtering, ordered zero-filled daily data, stable breakdown
  IDs (including separate unknown/Other), and backend totals. Malformed or
  inconsistent reports fail with retryable UI rather than being replaced by
  invented numbers.
- Overview displays current link inventory, 30-day clicks and bio views, today's
  and yesterday's clicks (no percentage when yesterday is zero), 7-day activity,
  top three links and the routing estimate. Direct web redirects exclude bots;
  estimates are never presented as confirmed opens.
- Analytics retains opt-in example mode; live entity choices use the existing
  paginated/searchable smart-link list and campaign list. Report filters update
  independently of entity lookup. Both sources use the shared chart and accessible
  daily table; only example mode enables the example CSV.
- Campaign member pagination uses the numeric after_id cursor and pins to the
  report dates; whole-scope totals and rankings do not change with member pages.
  Current membership semantics are labeled. Bio shows unclaimed CTA, all current
  blocks (including hidden/zero-click), nullable CTR/engagement, unattributed
  clicks, and traffic dimensions based on views rather than block clicks.
- Owner/filter/date/revision-keyed reports abort superseded requests, never
  render results under a different filter key, and refresh on demand, on
  navigation/remount after writes, after quick-link creation and on focus after
  identity revalidation. There is no cross-owner shared report cache.
- Verification: `node scripts/test-analytics-client.mjs` covers 30 combinations
  of report scope, date range and bot policy plus overview, member paging, bio
  edge cases, malformed responses, error handling and rendered tables. Compared
  36 actual backend Python report model serializations against the frontend
  adapter using synthetic SQL rows (no database). Production build, ESLint,
  seven frontend regression scripts passed. Localhost services are unreachable;
  real authenticated browser/API/SQL fixture comparison remains pending.

FE-07 (live CSV and remaining settings) depends on backend implementation; do
not enable unsupported controls or export example data as a live report.

## Contract coverage audit — December 6, 2026

Regenerated OpenAPI from the current backend application
(`0dec2c9`, no database connection needed). It exposes 27 paths and 35
method/path operations. All 27 resource operations match the resource bridge
allowlist, and all three published-Bio operations match the public bridge.
The public theme catalogue also matches `/api/public/themes`. The remaining
five operations are intentionally backend-only: two health checks, the
deep-link funnel beacon, and GET/HEAD short-code redirects.

FE-01 through FE-06 are implemented at the code/contract level. The old
profile and per-block write routes remain available but are intentionally
not called by the frontend, which uses the versioned atomic document write.

### Remaining frontend work with existing APIs

- Paid Bio appearance customization: the backend accepts and validates
  theme overrides (background, colors, button styles/radii and font).
  The editor currently provides preset selection and preserves/previews
  existing overrides; creating/editing overrides and contrast-validation
  feedback still need UI work.
- Optional Smart Link campaign shortcut: the create/PATCH schemas accept
  `campaign_id`. Campaign management already provides assignment/moving/
  ungrouping through atomic membership changes. Direct assignment from the
  Smart Link form is a convenience gap, not missing campaign integration.

### Backend dependencies and release verification

- AN-03 / FE-07: authenticated CSV export consistent with report filters and
  formula-injection protection. No export route exists in current OpenAPI.
- Account-wide preference/profile settings, data export/deletion and billing
  actions have no corresponding application API contracts. Current plan
  read and sign-out work; preferences are tab-local.
- AN-04 retention, shared rate limits, quotas, idempotency, error normalization
  and guarded database HTTP/auth tests remain backend/operational work.
  QR codes, custom domains, billing automation and media uploads are listed
  as post-launch work in the v2 implementation plan.
- The existing FE-01–06 acceptance checklist still needs authenticated
  browser verification and recorded-click/visitor-device evidence.
  Local frontend, identity and API ports (5173/3000/5001) were unreachable
  from this session; no live database or account mutations were attempted.

Recommended next backend slice: AN-03 CSV export; integrate it as FE-07
when the contract is available. Paid Bio customization can proceed using
the existing versioned document API independently.
