# Frontend maintainability

## Ownership boundaries

- `src/lib/*-client.ts`: transport, endpoint contracts and response parsing.
  Treat external JSON as unknown; use the small shared guards in
  `response-validation.ts`, then construct the actual domain value. Do not
  cast unvalidated responses to application models.
- `src/lib/hooks/use-resource-query.ts`: key-based, cancellable read lifecycle.
  Ensure the caller includes owner/filter/revision in its key when data is
  scoped to them. It intentionally has no shared cross-owner cache. Keep
  pagination and resource-specific writes in the owning feature.
- `src/components/dashboard/*-model.ts`: pure domain transformations and
  validation. Use discriminated unions and exhaustive branching for Bio blocks.
- Dashboard page components: own feature orchestration, filters, navigation,
  optimistic updates, and mutations. Rendering components receive typed data
  and event callbacks, rather than making implicit requests or hiding mutations
  inside JSX.

Bio editing keeps `BioPageEditor` as the coordinator with separate profile,
content and appearance components. Analytics separates fetching/filtering
from the report body; its data-source union distinguishes real and example
reports. Smart Link table actions are delegated to the page's named mutation
handlers. The campaign editor owns its draft and explicit membership edits,
independent of campaign listing.

Public Bio SSR and the isolated preview continue sharing the presentation
module with separate public/preview side-effect boundaries.

## Style and validation

- Two-space indentation, double quotes, semicolons, descriptive names and
  explicit braces. Keep single-expression callbacks concise; expand complex
  conditions and rendering into readable blocks.
- Keep type-only imports separate from runtime imports. Prefer the existing
  `T[]` syntax over mechanical churn to `Array<T>`.
- Do not change CSS classes, API contracts, routes or feature behavior merely
  to satisfy a stylistic lint rule. Keep comments that explain real invariants.
- Before changes are considered complete: `pnpm lint`, `pnpm typecheck`,
  `pnpm build`, and affected regression scripts. Review failure cases and
  pending lint exceptions in [the migration notes](oxlint-migration.md).

## Current verification

Combined Oxlint/ESLint, compiler, production build and all eight frontend
regression scripts passed (including the added auth-boundary test). Auth
configuration and public renderer in-process tests also passed. Actual
authenticated browser/API flows were not exercised in this restricted
environment. The pre-existing ECharts bundle-size warning remains.

This pass restores 12 of the 37 previously excepted Oxlint rules. The
remaining exceptions are explicit migration debt, not a claim that all
production-quality issues have been resolved.
