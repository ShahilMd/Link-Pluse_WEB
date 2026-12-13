import { test } from "node:test";
import assert from "node:assert/strict";
import { createPublicKey, verify as verifySignature } from "node:crypto";
import { memoryAdapter } from "better-auth/adapters/memory";
import { createAuth } from "./create-auth.mjs";
import { readConfig } from "./config.mjs";
import { createIdentityServer } from "./http-server.mjs";
import { createMagicLinkSender } from "./resend.mjs";

let fixtureNumber = 0;
async function fixture(t, providerStatus = 200) {
  const clientIP = "192.0.2." + (++fixtureNumber);
  const config = readConfig({
    BETTER_AUTH_SECRET: "isolated-test-secret-".repeat(3),
    AUTH_DATABASE_URL: "postgresql://test",
    RESEND_API_KEY: "re_test_only",
    AUTH_TRUST_PROXY_IP: "127.0.0.1",
  });
  const db = { auth_user: [], auth_session: [], auth_account: [], auth_verification: [], jwks: [], rateLimit: [] };
  const sent = [];
  const sendMagicLink = createMagicLinkSender(config, async (url, options) => {
    sent.push({ url, headers: options.headers, payload: JSON.parse(options.body) });
    return new Response(JSON.stringify({ id: "test-mail" }), { status: providerStatus });
  });
  const auth = createAuth(config, memoryAdapter(db), { sendMagicLink });
  const server = createIdentityServer(auth, config);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, options) => fetch(base + path, { redirect: "manual", ...options, headers: { "x-forwarded-for": clientIP, ...options?.headers } });
  const initiate = (options = {}) => request("/api/auth/sign-in/magic-link", {
    method: "POST",
    headers: { "content-type": "application/json", origin: config.frontendOrigin },
    body: JSON.stringify({
      email: "creator@example.com",
      callbackURL: config.frontendOrigin + "/account",
      newUserCallbackURL: config.frontendOrigin + "/account",
      errorCallbackURL: config.frontendOrigin + "/signup",
      ...options.body,
    }),
    ...options.request,
  });
  const link = () => new URL(sent[0].payload.text.match(/https?:\/\/[^\s]+/)[0]);
  const verify = (url = link()) => request("/api/auth/magic-link/verify" + url.search);
  return { config, db, sent, request, initiate, link, verify, auth };
}

test("magic link delivers a branded one-time URL, hashes token, verifies email, creates session and rejects replay", async t => {
  const f = await fixture(t);
  assert.equal((await (await f.request("/api/account/capabilities")).json()).magicLink, true);
  const response = await f.initiate();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, true);
  assert.equal(f.sent.length, 1);
  assert.equal(f.sent[0].url, "https://api.resend.com/emails");
  assert.equal(f.sent[0].headers.Authorization, "Bearer re_test_only");
  assert.deepEqual(f.sent[0].payload.to, ["creator@example.com"]);
  assert.match(f.sent[0].payload.html, /Sign in to LinkPulse/);
  const url = f.link();
  assert.equal(url.origin, f.config.baseURL);
  assert.equal(url.pathname, "/api/auth/magic-link/confirm");
  for (let visit = 0; visit < 2; visit++) {
    const preview = await f.request(url.pathname + url.search);
    assert.equal(preview.status, 200);
    assert.equal(preview.headers.get("set-cookie"), null);
    assert.equal(preview.headers.get("referrer-policy"), "no-referrer");
    assert.match(await preview.text(), /<form method="get" action="\/api\/auth\/magic-link\/verify">/);
    assert.equal(f.db.auth_verification.length, 1);
    assert.equal(f.db.auth_session.length, 0);
  }
  assert.equal(url.searchParams.get("callbackURL"), f.config.frontendOrigin + "/account");
  assert.equal(f.db.auth_verification.length, 1);
  assert.ok(url.searchParams.get("token"));
  assert.notEqual(f.db.auth_verification[0].identifier, url.searchParams.get("token"));
  assert.ok(new Date(f.db.auth_verification[0].expiresAt).getTime() - Date.now() <= 600000);
  assert.ok(new Date(f.db.auth_verification[0].expiresAt).getTime() - Date.now() > 590000);

  const missingCallback = new URL(url);
  missingCallback.searchParams.delete("callbackURL");
  assert.equal((await f.verify(missingCallback)).status, 400);
  const duplicate = new URL(url);
  duplicate.searchParams.append("callbackURL", f.config.frontendOrigin + "/login");
  assert.equal((await f.verify(duplicate)).status, 400);
  const redirected = await f.verify();
  assert.ok([302, 303].includes(redirected.status));
  assert.equal(redirected.headers.get("location"), f.config.frontendOrigin + "/account");
  assert.match(redirected.headers.get("set-cookie"), /linkpulse\.session_token=/);
  assert.match(redirected.headers.get("set-cookie"), /HttpOnly/i);
  assert.equal(f.db.auth_user.length, 1);
  assert.equal(f.db.auth_user[0].emailVerified, true);
  assert.equal(f.db.auth_session.length, 1);
  const cookie = redirected.headers.get("set-cookie").split(";")[0];
  const { token } = await f.auth.api.getToken({ headers: new Headers({ cookie }) });
  const [header, payload, signature] = token.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url"));
  const metadata = JSON.parse(Buffer.from(header, "base64url"));
  const { keys } = await (await f.request("/api/auth/jwks")).json();
  const key = keys.find(key => key.kid === metadata.kid);
  assert.equal(metadata.alg, "RS256");
  assert.ok(verifySignature("RSA-SHA256", Buffer.from(header + "." + payload), createPublicKey({ key, format: "jwk" }), Buffer.from(signature, "base64url")));
  assert.equal(claims.sub, f.db.auth_user[0].id);
  assert.equal(claims.email, "creator@example.com");
  assert.equal(claims.emailVerified, true);
  assert.equal(claims.iss, f.config.baseURL);
  assert.equal(claims.aud, f.config.baseURL);
  const replay = await f.verify();
  assert.ok([302, 303].includes(replay.status));
  const failure = new URL(replay.headers.get("location"));
  assert.equal(failure.pathname, "/signup");
  assert.ok(failure.searchParams.has("error"));
  assert.equal(f.db.auth_session.length, 1);
});

test("expired magic link cannot create a user or session", async t => {
  const f = await fixture(t);
  assert.equal((await f.initiate()).status, 200);
  f.db.auth_verification[0].expiresAt = new Date(Date.now() - 1000);
  const response = await f.verify();
  assert.ok([302, 303].includes(response.status));
  assert.ok(new URL(response.headers.get("location")).searchParams.has("error"));
  assert.equal(f.db.auth_user.length, 0);
  assert.equal(f.db.auth_session.length, 0);
});

test("untrusted origins and redirects cannot send email", async t => {
  const f = await fixture(t);
  const response = await f.initiate({ request: { headers: { "content-type": "application/json", origin: "https://evil.example" } } });
  assert.equal(response.status, 403);
  assert.equal((await f.initiate({ body: { callbackURL: "https://evil.example" } })).status, 403);
  assert.equal(f.sent.length, 0);
});

test("repeated email requests are cooled down and provider errors are not reported as success", async t => {
  const f = await fixture(t, 503);
  const failure = await f.initiate();
  assert.equal(failure.status, 503);
  assert.doesNotMatch(await failure.text(), /re_test_only|test-mail/);
  assert.equal((await f.initiate()).status, 429);
  assert.equal(f.sent.length, 1);
  assert.equal(f.db.auth_user.length, 0);
});

test("email sign-in reuses an existing verified account", async t => {
  const f = await fixture(t);
  const context = await f.auth.$context;
  const existing = await context.internalAdapter.createUser({
    email: "creator@example.com",
    name: "Existing creator",
    emailVerified: true,
  });
  assert.equal((await f.initiate()).status, 200);
  assert.ok([302, 303].includes((await f.verify()).status));
  assert.equal(f.db.auth_user.length, 1);
  assert.equal(f.db.auth_user[0].id, existing.id);
  assert.equal(f.db.auth_session[0].userId, existing.id);
});
