import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryAdapter } from "better-auth/adapters/memory";
import { createAuth } from "./create-auth.mjs";
import { readConfig } from "./config.mjs";
import { createIdentityServer } from "./http-server.mjs";

function fixture() {
  const config = readConfig({
    BETTER_AUTH_SECRET: "isolated-test-secret-".repeat(3),
    AUTH_DATABASE_URL: "postgresql://test",
    GOOGLE_CLIENT_ID: "isolated-test-client.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "isolated-test-secret",
  });
  const db = {
    auth_user: [],
    auth_session: [],
    auth_account: [],
    auth_verification: [],
    jwks: [],
    rateLimit: [],
  };
  return { config, db, auth: createAuth(config, memoryAdapter(db)) };
}

async function initiate(
  { auth, config },
  origin = config.frontendOrigin,
  callbackURL = config.frontendOrigin + "/account",
) {
  return auth.handler(
    new Request(config.baseURL + "/api/auth/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({
        provider: "google",
        callbackURL,
        errorCallbackURL: config.frontendOrigin + "/login",
      }),
    }),
  );
}

test("Google redirect includes registered callback, PKCE, state and cookie", async () => {
  const f = fixture();
  const response = await initiate(f);
  assert.equal(response.status, 200);
  const { url } = await response.json();
  const google = new URL(url);
  assert.equal(google.hostname, "accounts.google.com");
  assert.equal(google.searchParams.get("client_id"), f.config.google.clientId);
  assert.equal(
    google.searchParams.get("redirect_uri"),
    f.config.baseURL + "/api/auth/callback/google",
  );
  assert.ok(google.searchParams.get("state"));
  assert.equal(google.searchParams.get("code_challenge_method"), "S256");
  assert.ok(google.searchParams.get("code_challenge"));
  assert.ok(response.headers.has("set-cookie"));
  assert.ok(f.db.auth_verification.length > 0);
});

test("OAuth rejects an untrusted callback", async () => {
  const f = fixture();
  const badCallback = await initiate(
    f,
    f.config.frontendOrigin,
    "https://untrusted.example/account",
  );
  assert.equal(badCallback.status, 403);
  assert.equal(f.db.auth_verification.length, 0);
});

test("Resource JWT endpoint remains unavailable to the browser", async () => {
  const f = fixture();
  const response = await f.auth.handler(new Request(f.config.baseURL + "/api/auth/token"));
  assert.equal(response.status, 404);
});

test("HTTP boundary rejects missing and untrusted origins before OAuth starts", async () => {
  const f = fixture();
  const server = createIdentityServer(f.auth, f.config);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const endpoint = `http://127.0.0.1:${server.address().port}/api/auth/sign-in/social`;
    for (const origin of [undefined, "https://untrusted.example"]) {
      const headers = { "content-type": "application/json" };
      if (origin) {
        headers.origin = origin;
      }
      const result = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          provider: "google",
          callbackURL: f.config.frontendOrigin + "/account",
        }),
      });
      assert.equal(result.status, 403);
    }
    assert.equal(f.db.auth_verification.length, 0);
    const result = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", origin: f.config.frontendOrigin },
      body: JSON.stringify({
        provider: "google",
        callbackURL: f.config.frontendOrigin + "/account",
      }),
      redirect: "error",
    });
    assert.equal(result.status, 200);
    assert.equal(new URL((await result.json()).url).hostname, "accounts.google.com");
    assert.ok(result.headers.has("set-cookie"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
