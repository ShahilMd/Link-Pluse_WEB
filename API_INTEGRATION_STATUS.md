# Frontend API integration — FE-01 through FE-05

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
| Overview / analytics | All report scopes exist | FE-06 pending |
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
  preserved but not editable or previewed; external media remains a placeholder
  in the editor. Unsaved edits are page-local and are lost on navigation.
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

Next slice: FE-06 — Overview and analytics API integration.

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
  remain unverified. CQ-04 (shared preview/public renderer), CQ-05 (chart
  decomposition) and FE-06 (analytics UI) remain open.
