import { test } from "node:test";
import assert from "node:assert/strict";
import { readConfig } from "./config.mjs";
const env = { BETTER_AUTH_SECRET: "x".repeat(40), AUTH_DATABASE_URL: "postgres://test" };
test("local frontend and identity origins are explicit", () => {
  const c = readConfig(env);
  assert.equal(c.baseURL, "http://localhost:3000");
  assert.equal(c.frontendOrigin, "http://localhost:5173");
  assert.equal(c.google, null);
});
test("both OAuth keys are required", () => {
  assert.throws(() => readConfig({ ...env, GOOGLE_CLIENT_ID: "example" }), /Both Google/);
  assert.ok(readConfig({ ...env, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" }).google);
});
test("reject unsafe public origins and missing secrets", () => {
  assert.throws(() => readConfig({ ...env, BETTER_AUTH_URL: "http://example.com" }));
  assert.throws(() => readConfig({ ...env, FRONTEND_ORIGIN: "https://example.com/path" }));
  assert.throws(() => readConfig({ ...env, BETTER_AUTH_SECRET: "short" }));
  assert.throws(() => readConfig({ ...env, NODE_ENV: "production", BETTER_AUTH_URL: "https://app.example.com", FRONTEND_ORIGIN: "https://example.com" }), /share the public origin/);
});

test("Resend is optional and development uses a test sender", () => {
  assert.equal(readConfig(env).resend, null);
  assert.equal(readConfig({ ...env, RESEND_API_KEY: "test" }).resend.from, "LinkPulse <onboarding@resend.dev>");
});

test("production email requires a configured non-test sender", () => {
  const production = { ...env, NODE_ENV: "production", BETTER_AUTH_URL: "https://example.com", RESEND_API_KEY: "test" };
  assert.throws(() => readConfig(production), /verified sender/);
  assert.throws(() => readConfig({ ...production, RESEND_FROM_EMAIL: "LinkPulse <onboarding@resend.dev>" }), /verified sender/);
  assert.equal(readConfig({ ...production, RESEND_FROM_EMAIL: "LinkPulse <auth@example.com>" }).resend.from, "LinkPulse <auth@example.com>");
  assert.equal(
    readConfig({
      ...production,
      RESEND_FROM_EMAIL: "LinkPulse <onboarding@resend.dev>",
      AUTH_ENABLE_MAGIC_LINK: "false",
    }).resend,
    null,
  );
});
