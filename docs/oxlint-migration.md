# Oxlint migration

Status: **passing baseline adopted; individual rule review in progress**.

The project uses the installed `@cloudflare/oxlint-config` preset (0.2.0),
Oxlint (1.96.0) and tsrs (7.1.0-beta.tsrs9). It uses standalone Oxlint rather
than Vite+. Type-aware rules run through tsrs.

## Commands

- `pnpm lint` runs Oxlint and the existing ESLint checks.
- `pnpm exec oxlint .` runs only the new preset.
- `pnpm typecheck` checks application, Vite and Oxlint configuration types.
- `pnpm build` retains the compiler gate before Vite builds.

ESLint is deliberately retained during migration: its existing React Hooks
compiler rules and recommended TypeScript checks remain authoritative until
coverage parity is demonstrated. Oxlint also runs the existing React Refresh
plugin with the same Vite rule options; unused disable-directive reporting
stays enabled. There is no tracked CI workflow to change.

## Baseline evidence

The pre-install scan of 97 TS/TSX files with an older Oxlint version reported
202 findings. That was only a selected-rule preflight.

The installed preset checked 125 files (including JavaScript) and initially
reported 937 errors: 930 rule findings across 37 rules and seven unused
ESLint React Refresh directives. The directives became valid when the actual
React Refresh plugin and its Vite rule options were registered.

The original baseline config disabled only rules that reported findings. Thirty
rules were temporarily disabled at root; seven used targeted file overrides.
The full Oxlint baseline then reported zero diagnostics and 203 active rules
(the count is the tool's reported rule count, not per-file coverage).

Final validation passed: combined lint, TypeScript, production build, all seven
frontend regression scripts and Git diff validation. The existing ECharts
bundle-size warning remains.

### Original root temporary exceptions (historical baseline)

| Rule | Original findings |
| --- | ---: |
| curly | 440 |
| typescript/array-type | 127 |
| import/consistent-type-specifier-style | 108 |
| typescript/no-unsafe-type-assertion | 42 |
| unicorn/numeric-separators-style | 22 |
| quality/no-unsafe-dictionary-type | 20 |
| import/no-namespace | 16 |
| eqeqeq | 12 |
| unicorn/consistent-function-scoping | 11 |
| typescript/no-misused-promises | 9 |
| quality/no-known-value-widening | 8 |
| typescript/no-non-null-assertion | 7 |
| typescript/no-unsafe-assignment | 7 |
| unicorn/catch-error-name | 7 |
| quality/no-conditional-empty-object-spread | 6 |
| typescript/no-unnecessary-type-assertion | 5 |
| typescript/no-unsafe-member-access | 5 |
| react/button-has-type | 4 |
| unicorn/prefer-at | 4 |
| unicorn/prefer-string-replace-all | 4 |
| typescript/use-unknown-in-catch-callback-variable | 3 |
| react/preserve-manual-memoization | 2 |
| react/purity | 2 |
| typescript/no-unsafe-argument | 2 |
| quality/no-object-parameters | 1 |
| typescript/consistent-type-imports | 1 |
| typescript/unbound-method | 1 |

### Scoped exceptions

- `no-console`: operator-facing scripts and identity server startup.
- `no-control-regex`: URL validation deliberately rejects control characters.
- `@nkzw/no-instanceof`: existing DOM and error type guards in six files.
- `typescript/no-floating-promises`, `no-promise-executor-return`:
  existing Node test registration and test server setup.
- `prefer-const`, `typescript/require-array-sort-compare`: existing developer
  scripts and test fixtures.

The first three exceptions preserve deliberate behavior; reassess their
scope during individual rule review. Do not disable promise rules globally
because of Node test registration.

## Rules re-enabled

- `typescript/no-import-type-side-effects`: import the annotation model as a type.
- `unicorn/prefer-dom-node-append`: use `append` for the chart's temporary color probe.
- `unicorn/prefer-number-properties`: use `Number.parseInt` and `Number.parseFloat` in chart color parsing.

## Maintainability follow-up

The subsequent user-requested readability pass re-enabled 12 rules:
`curly`, `eqeqeq`, `import/consistent-type-specifier-style`,
`typescript/consistent-type-imports`, `typescript/no-import-type-side-effects`,
`typescript/no-unsafe-assignment`, `typescript/no-unsafe-member-access`,
`typescript/no-unsafe-argument`, `typescript/no-non-null-assertion`,
`typescript/no-unnecessary-type-assertion`, `unicorn/prefer-dom-node-append`
and `unicorn/prefer-number-properties`.

The active configuration now has 18 root rule exceptions (including the
intentional `T[]` style choice) and seven scoped exceptions. The table above
records the original baseline, not the current unresolved finding counts.
The new auth-boundary regression test and existing seven frontend suites,
the build, compiler and combined lint pass.

Further work should re-enable one rule at a time and validate real behavior;
prefer narrowing/validation over unsafe type assertions. Preserve deliberate
Node test registration, URL sanitization and DOM guard semantics. Resolve
React compiler discrepancies before dropping ESLint.

The earlier baseline and feature work are now present in the development
branch history. Git metadata is read-only in this session, so this
maintainability pass remains uncommitted.
See [architecture conventions](code-quality.md) for the new ownership boundaries.

Reference: [Cloudflare preset](https://github.com/cloudflare/oxlint-config).
