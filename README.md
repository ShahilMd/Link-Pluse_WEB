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
4. Run `pnpm dev` here. This starts Better Auth, waits for its health endpoint, then starts Vite. The Vite proxy sends `/api/auth` and `/api/account` to the identity service. Stop both with Ctrl+C. For separate terminals, use `pnpm dev:auth` and `pnpm dev:web`.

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

For deployment serve the SPA and proxy `/api/auth/*` and `/api/account/*`
to the identity service on the same public HTTPS origin, with SPA fallback
for `/login`, `/signup`, and `/account`. Use the public HTTPS origin for
`BETTER_AUTH_URL` and `FRONTEND_ORIGIN`, and set the Python issuer and audience
to that same exact origin. Do not put server secrets in VITE_* variables.

Run `pnpm --dir auth-service test` for configuration, OAuth initiation, magic-link delivery (mocked), token replay/expiry, JWT signature and claims, and HTTP origin protection checks. Tests use an isolated in-memory adapter and never modify the configured PostgreSQL database or send a real email.
The old Next.js handoff patch is obsolete because the Next.js directory
has been removed.
