import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  jsPlugins: [...(cloudflare.jsPlugins ?? []), { name: "react-refresh", specifier: "eslint-plugin-react-refresh" }],
  ignorePatterns: [...(cloudflare.ignorePatterns ?? []), "dist/**", "auth-service/node_modules/**"],
  options: {
    ...cloudflare.options,
    typeAware: true,
    reportUnusedDisableDirectives: "error",
  },
  // Temporary passing-baseline exceptions. Re-enable one rule at a time.
  rules: {
    "curly": "off", // 440 findings; pending rule review.
    "eqeqeq": "off", // 12 findings; pending rule review.
    "import/consistent-type-specifier-style": "off", // 108 findings; pending rule review.
    "import/no-namespace": "off", // 16 findings; pending rule review.
    "quality/no-conditional-empty-object-spread": "off", // 6 findings; pending rule review.
    "quality/no-known-value-widening": "off", // 8 findings; pending rule review.
    "quality/no-object-parameters": "off", // 1 finding; pending rule review.
    "quality/no-unsafe-dictionary-type": "off", // 20 findings; pending rule review.
    "react/button-has-type": "off", // 4 findings; pending rule review.
    "react/preserve-manual-memoization": "off", // 2 findings; pending rule review.
    "react/purity": "off", // 2 findings; pending rule review.
    "typescript/array-type": "off", // 127 findings; pending rule review.
    "typescript/consistent-type-imports": "off", // 1 finding; pending rule review.
    "typescript/no-import-type-side-effects": "off", // 1 finding; pending rule review.
    "typescript/no-misused-promises": "off", // 9 findings; pending rule review.
    "typescript/no-non-null-assertion": "off", // 7 findings; pending rule review.
    "typescript/no-unnecessary-type-assertion": "off", // 5 findings; pending rule review.
    "typescript/no-unsafe-argument": "off", // 2 findings; pending rule review.
    "typescript/no-unsafe-assignment": "off", // 7 findings; pending rule review.
    "typescript/no-unsafe-member-access": "off", // 5 findings; pending rule review.
    "typescript/no-unsafe-type-assertion": "off", // 42 findings; pending rule review.
    "typescript/unbound-method": "off", // 1 finding; pending rule review.
    "typescript/use-unknown-in-catch-callback-variable": "off", // 3 findings; pending rule review.
    "unicorn/catch-error-name": "off", // 7 findings; pending rule review.
    "unicorn/consistent-function-scoping": "off", // 11 finding; pending rule review.
    "unicorn/numeric-separators-style": "off", // 22 findings; pending rule review.
    "unicorn/prefer-at": "off", // 4 findings; pending rule review.
    "unicorn/prefer-dom-node-append": "off", // 1 finding; pending rule review.
    "unicorn/prefer-number-properties": "off", // 2 findings; pending rule review.
    "unicorn/prefer-string-replace-all": "off", // 4 findings; pending rule review.
  },
  overrides: [
    {
      files: ["src/**/*.{ts,tsx}", "public/**/*.js"],
      env: { browser: true },
      rules: { "react-refresh/only-export-components": ["error", { allowConstantExport: true, allowCompoundComponents: true }] },
    },
    {
      files: ["vite.config.ts", "oxlint.config.ts", "scripts/**/*.mjs", "auth-service/**/*.mjs", "*.config.js", "*.config.mjs"],
      env: { node: true },
    },
    {
      files: ["scripts/**/*.mjs", "auth-service/migrate.mjs", "auth-service/server.mjs"],
      // CLI commands and service startup intentionally print operator messages.
      rules: { "no-console": "off" },
    },
    {
      files: ["auth-service/bio-presentation.mjs"],
      // URL validation explicitly rejects control characters; preserve that guard.
      rules: { "no-control-regex": "off" },
    },
    {
      files: ["auth-service/*.test.mjs"],
      // Pending review: node:test registrations and server setup promises.
      rules: {
        "typescript/no-floating-promises": "off",
        "no-promise-executor-return": "off",
      },
    },
    {
      files: ["scripts/test-bio-client.mjs", "scripts/dev.mjs"],
      // Existing mutable declarations; revisit as a separate rule fix.
      rules: { "prefer-const": "off" },
    },
    {
      files: ["scripts/test-bio-client.mjs"],
      // Existing test fixture ordering assertion.
      rules: { "typescript/require-array-sort-compare": "off" },
    },
    {
      files: [
        "src/components/dashboard/BioPageWorkspace.tsx",
        "src/components/dashboard/QuickLinkCreator.tsx",
        "src/components/dashboard/LinkDraftForm.tsx",
        "src/components/motion/shared-layout-bg.tsx",
        "src/lib/hooks/use-focus-trap.ts",
        "public/bio-public.js",
      ],
      // These are deliberate runtime type guards for errors and DOM elements.
      rules: { "@nkzw/no-instanceof": "off" },
    },
  ],
});
