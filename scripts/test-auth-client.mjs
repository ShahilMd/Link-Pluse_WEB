import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  appType: "custom",
});
const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;

try {
  const auth = await vite.ssrLoadModule("/src/lib/auth-client.ts");
  const { resourceMessage } = await vite.ssrLoadModule("/src/lib/resource-client.ts");
  const user = { name: "Creator", email: "creator@example.com", emailVerified: true };
  const account = { user, profile: { id: "creator-id", plan: "free", email_verified: true } };
  const calls = [];
  const responses = [];
  const redirects = [];
  globalThis.window = {
    location: { origin: "https://linkpulse.example", assign: (url) => redirects.push(url) },
  };
  globalThis.fetch = async (path, init) => {
    calls.push({ path, init });
    assert.ok(responses.length, "Unexpected fetch");
    return responses.shift();
  };

  responses.push(Response.json(account));
  assert.deepEqual(await auth.getAccount(), account);
  responses.push(
    Response.json({ user, profile: null, message: "Temporarily unavailable" }, { status: 503 }),
  );
  assert.deepEqual(await auth.getAccount(), {
    user,
    profile: null,
    message: "Temporarily unavailable",
  });
  responses.push(new Response(null, { status: 401 }));
  assert.equal(await auth.getAccount(), null);
  responses.push(Response.json({ user: { ...user, emailVerified: "true" }, profile: null }));
  await assert.rejects(auth.getAccount(), /Could not load your account/);
  responses.push(Response.json({ user, profile: { ...account.profile, id: 12 } }));
  await assert.rejects(auth.getAccount(), /Could not load your account/);
  responses.push(Response.json({ user, profile: null }, { status: 500 }));
  await assert.rejects(auth.getAccount(), /Could not load your account/);

  responses.push(
    Response.json({ google: true }),
    Response.json({ url: "https://accounts.google.com/o/oauth2/auth" }),
  );
  await auth.startGoogleAuth("login");
  assert.equal(redirects.at(-1), "https://accounts.google.com/o/oauth2/auth");
  assert.equal(JSON.parse(calls.at(-1).init.body).provider, "google");
  responses.push(
    Response.json({ google: true }),
    Response.json({ url: "https://example.com/redirect" }),
  );
  await assert.rejects(auth.startGoogleAuth("login"), /Unexpected authentication destination/);
  responses.push(Response.json({ google: "true" }));
  await assert.rejects(auth.startGoogleAuth("login"), /Google sign-in is not configured/);
  responses.push(Response.json({ status: true }));
  await auth.startMagicLink(" creator@example.com ", "signup");
  assert.equal(JSON.parse(calls.at(-1).init.body).email, "creator@example.com");
  responses.push(Response.json({ status: false }, { status: 429 }));
  await assert.rejects(auth.startMagicLink(user.email, "login"), /Please wait a minute/);
  responses.push(Response.json({ status: "true" }));
  await assert.rejects(auth.startMagicLink(user.email, "login"), /Could not send/);
  responses.push(Response.json({ success: true }));
  await auth.signOut();
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), {});

  assert.equal(resourceMessage({ error: { message: "Bad input" } }, "fallback"), "Bad input");
  assert.equal(
    resourceMessage({ detail: [{ msg: "First" }, {}, null, { msg: "Second" }] }, "fallback"),
    "First. Second",
  );
  assert.equal(resourceMessage(null, "fallback"), "fallback");
  console.log(
    "Auth response validation, redirect allowlist, partial account and error contracts passed.",
  );
} finally {
  globalThis.fetch = originalFetch;
  globalThis.window = originalWindow;
  await vite.close();
}
