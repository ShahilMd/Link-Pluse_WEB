# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

## UI conventions

- Existing landing-page components keep their original CSS; new UI uses Tailwind CSS v4 and shadcn/ui.
- Use `font-sans` (Geist) for primary UI text and `font-display` (Manrope) for emphasis.
- Use the shared semantic tokens, e.g. `bg-primary`, `text-foreground`, and `border-border`.
- Add shadcn components with `pnpm exec shadcn add button` (or another component name).
- Tailwind Preflight is disabled to preserve the current reset. New files in `src/` are scanned automatically; existing landing component files are excluded in `src/tailwind.css` until migrated.

## Authentication

The backend repository is Python FastAPI only. The React/Vite app uses
the standalone Better Auth identity service in `auth-service/`.
No Next.js application is required. The service owns sessions and OAuth,
and passwordless magic links; Python verifies its RS256 JWTs at the existing protected
`GET /api/v1/links/me` endpoint. The browser receives only its session
cookie and profile; resource JWTs stay on the identity server.

For local development:

1. Set the server environment values in the repository's ignored
   `.env.local` (see `.env.example`). Google needs both OAuth credentials
   and the authorized redirect URI `http://localhost:3000/api/auth/callback/google`.
2. Install identity service dependencies with `pnpm --dir auth-service install --frozen-lockfile`.
3. Configure the Python backend environment: `AUTH_JWKS_URL=http://localhost:3000/api/auth/jwks`,
   `AUTH_ISSUER=http://localhost:3000`, and `AUTH_AUDIENCE=http://localhost:3000`.
   Then start FastAPI independently on port 5001.
4. Run `pnpm dev` here. This starts Better Auth, waits for its health endpoint, then starts Vite. The Vite proxy sends `/api/auth`, `/api/account`, `/api/resource` and `/api/public` to the identity service. The identity service watches source changes in development. Stop both with Ctrl+C. For separate terminals, use `pnpm dev:auth` and `pnpm dev:web`.

Identity database migrations are independent of Alembic. Run
`pnpm --dir auth-service migrate` to review the SQL; only after confirming
the target and reviewing the plan, run `pnpm --dir auth-service migrate --apply`. Existing auth
table names are preserved. Password-based authentication remains disabled.

### Passwordless email authentication

Both login and signup use `POST /api/auth/sign-in/magic-link` to send a
Resend email. Better Auth stores a hashed single-use token for 10 minutes.
Opening the verification URL creates or resumes the verified identity
session and redirects to `/account`. The existing profile request
`GET /api/account/me` calls Python's `GET /api/v1/links/me`, which
validates the RS256 token via JWKS and creates or updates the local creator
identity. FastAPI remains responsible for owner-scoped links, campaigns,
bio pages, redirects, and analytics; no resource API changes are needed.

- Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in the server environment
  or ignored web repository `.env.local`. Do not put these variables in
  the Python backend's `.env`: its strict Pydantic settings reject unknown
  fields. If needed, use `AUTH_RESEND_ENV_FILE` to load a dedicated email-only
  configuration file. Explicit environment values take precedence.
- If no sender is set in development, the service uses
  `LinkPulse <onboarding@resend.dev>` (Resend's restricted test sender).
  For real users, verify a sending domain in Resend, configure a sender
  from that domain, and turn off email click tracking for authentication.
- The service rate limits magic-link requests and applies a 60-second,
  per-address cooldown. The cooldown is process-local; before scaling to
  multiple instances, move rate limits/cooldown to shared storage.
- In production, set `AUTH_TRUST_PROXY_IP` to the exact immediately
  connected reverse proxy IP and configure that proxy to **overwrite**
  `X-Forwarded-For` with the single trusted client address. Keep identity
  service access private. Without an explicit trusted proxy, rate limits
  use the direct socket IP. Do not log magic-link query strings at the
  reverse proxy or analytics layer.

For deployment serve the SPA and proxy `/api/auth/*`, `/api/account/*`, `/api/resource/*` and `/api/public/*`
to the identity service on the same public HTTPS origin, with SPA fallback
for `/login`, `/signup`, and `/account`. Route `/@*` and `/u/*` to the identity service before SPA fallback for server-rendered public bio pages. Serve `/bio-public.css`, `/bio-public.js`, the logo and fonts from Vite dist. If short links share the domain, send their short-code paths to FastAPI. Use the public HTTPS origin for
`BETTER_AUTH_URL` and `FRONTEND_ORIGIN`, and set the Python issuer and audience
to that same exact origin. Do not put server secrets in VITE_* variables.

Run `pnpm --dir auth-service test` for configuration, OAuth initiation, magic-link delivery (mocked), token replay/expiry, JWT signature and claims, and HTTP origin protection checks. Tests use an isolated in-memory adapter and never modify the configured PostgreSQL database or send a real email.
The old Next.js handoff patch is obsolete because the Next.js directory
has been removed.

## Dashboard UI — sidebar slice

The React dashboard is available at `/dashboard`. The existing authentication
callback `/account` is a compatibility alias that moves the browser to the
dashboard without changing Better Auth's callback validation. The sidebar uses
the shared LinkPulse type and color tokens and the BEUI animated sidebar
registry component (`@beui/animated-sidebar`), with an animated desktop icon
rail, animated nested menus, and a focus-managed mobile sheet. Only the existing account/session
endpoint is consulted in this slice; 401 redirects to sign-in, a resource
profile failure preserves the verified identity, and feedback uses the global
toast system.

Navigation is centralized in `src/components/dashboard/navigation.ts`:
Overview, Smart links, Bio page, Campaigns, Analytics and Settings. Create-new
choices navigate to their respective sections; feature forms and the overview
content are deliberately deferred. No new resource API or fabricated metric is
introduced. The existing sign-out action is available from the account menu.

Backend route inventory informed navigation: links CRUD/lifecycle, bio profile
and block editing, campaign CRUD, and per-link analytics. QR codes and custom
domains are not included in this slice. Complete each dashboard section and
integrate its API in a separate step.


### Overview UI (first content slice)

The overview at `/dashboard` composes shadcn's Card, Button, Input, Badge,
Separator and Skeleton registry components. The existing BEUI sidebar and
account endpoint remain in place. The draft form validates HTTP(S) URLs and
keeps the destination in React state when navigating to the Smart links
editor; it does not create a link or communicate with the resource API.
Performance cards and activity are explicitly unavailable until API integration;
account plan and verification status use the existing account response.
Other dashboard destinations remain placeholders until their individual UI slices.

The upstream shadcn components are in `src/components/ui/`. The package
installer was blocked by a read-only store lock, so the Button and Badge
use the registry variants with native elements rather than the optional Radix
Slot, and Separator uses a native semantic element. Restore the Radix-based
versions when the dependency can be installed. The dashboard is lazy-loaded
so its UI does not inflate the landing-page entry chunk.


### Smart links UI (second content slice)

`/dashboard/links` uses the existing shadcn primitives plus the official
Table, Textarea, and NativeSelect registry components. The editor mirrors
the backend's current destination, title, optional alias, app-routing and
OG metadata fields. The overview draft opens the editor with its destination
prefilled. Saved drafts live only in dashboard React state and can be edited,
copied (original destination only), or removed after confirmation. The
opt-in example table shows read-only illustrative rows; search, routing,
status (example mode), and sort are local UI interactions. No fabricated
click counts or published links are displayed for drafts.

No requests to link creation, listing, lifecycle, or analytics endpoints
are made; future API integration remains responsible for destination policy,
alias availability, authorization, persistence, and actual short URLs.

### Bio page UI (third content slice)

`/dashboard/bio` adds the profile, links/blocks, and appearance editor
using the shared shadcn primitives and the existing BEUI dashboard.
The theme catalogue is a static snapshot of the ten backend presets;
four are free, and Creator/Pro plans can select the paid presets.
The editor supports seven configurable block types: link, header, text,
image, video embed, social icons, and divider. Blocks can be edited,
reordered with up/down controls, hidden, and removed after confirmation.
Smart-link references need published backend link IDs and are not enabled.

The live mobile/desktop preview uses the draft and the selected preset
without fetching external avatar, thumbnail, image, or video URLs. The mobile
frame uses DaisyUI’s official phone mockup source, scoped to the editor with
a scrollable display; the global DaisyUI theme is not imported.
Font fallbacks and media placeholders are deliberate; the actual public
renderer, drag-and-drop reordering, theme overrides, handle availability,
publishing, and API persistence are deferred. Save validates the draft and
updates an in-memory saved snapshot. Draft edits remain while navigating
the dashboard, but refresh discards them. No bio API is called.

### Campaigns UI (fourth content slice)

`/dashboard/campaigns` composes the shared shadcn Card, Badge, Button,
Input, NativeSelect, Table, and Separator. Campaign names are trimmed,
non-blank, at most 80 characters, and unique among the local drafts.
Create and rename campaigns, search/filter/sort the list, and select
existing link drafts to group them. A draft link has one optional local
`campaignDraftId`; changing the selected links moves or ungroups them.
Removing a campaign after confirmation ungroups its links without deleting
any link draft, matching the backend contract.

The displayed campaign/grouped/ungrouped counts are derived from local
React state only. Click totals and reports are not connected. Campaigns
and assignments remain while navigating the dashboard but are discarded
on refresh, and no campaign API calls or database mutations are made.

### Analytics UI (fifth content slice)

`/dashboard/analytics` provides Smart links, Bio page, and Campaigns
views with 7/30/90-day range selection, example entity selection, and a
known-bot inclusion toggle. The live view defaults to unavailable (not
zero) until reporting APIs are integrated. The opt-in sample mode uses a
deterministic synthetic fixture ending November 30, 2026, with daily series,
source apps, referrers, devices, countries, top links/blocks, and app-routing
attempts. Totals are consistent across the selected scope and filters.
Recorded requests are not unique visitors; app-routing attempts are not
confirmed app opens. Campaign examples use current group membership.

The UI reuses the shared shadcn primitives. The activity trend uses the
official EvilCharts `@evilcharts/payouts-echarts-line-chart` block and its
ECharts 6.1.0 dependencies, adapted to the daily report series and LinkPulse
colors. The chart is lazy-loaded; the daily-values table remains accessible.
Example CSV export is local and clearly labeled; live export is disabled.
No real analytics APIs, event production, or database changes are performed.


### Public bio pages (FE-05)

Publish a saved page from **Dashboard → Bio page**, then use **View page**
or **Copy link**. The canonical visitor URL is `http://localhost:5173/@username`
in development. No login is required. Drafts and unknown handles return
HTTP 404; uppercase/legacy `/u/username` routes redirect to the canonical
handle. The identity service renders public HTML and metadata from FastAPI,
with separate lightweight CSS/JS; the React editor remains separate.

Same-origin POST analytics flow through `/api/public/bio/{username}/page-view`
and `/block-click` to FastAPI, without credentials. Direct cross-origin beacon
CORS setup is not needed for this implementation. Configure the trusted proxy
as described above for accurate per-visitor rate limiting. The server does
not fetch creator media or destinations. No-store HTML avoids serving stale
unpublished pages; future CDN caching requires explicit invalidation.
Run `node auth-service/public-bio.test.mjs` for socket-free renderer and
visitor-tracking checks.
