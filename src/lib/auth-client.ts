export type Account = { user: { name: string; email: string; emailVerified: boolean }; profile: { id: string; plan: string; email_verified: boolean } | null; message?: string };

async function post(path: string, body: object) {
  const response = await fetch(path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000), redirect: "error" });
  return { response, payload: await response.json().catch(() => null) };
}

export async function startGoogleAuth(mode: "login" | "signup") {
  const capabilities = await fetch("/api/account/capabilities", { credentials: "same-origin", signal: AbortSignal.timeout(8000) });
  if (!capabilities.ok) throw new Error("Account access is temporarily unavailable.");
  const settings = await capabilities.json();
  if (settings.google !== true) throw new Error("Google sign-in is not configured yet. Please try again later.");
  const { response, payload } = await post("/api/auth/sign-in/social", { provider: "google", callbackURL: `${window.location.origin}/account`, errorCallbackURL: `${window.location.origin}/${mode}` });
  if (!response.ok || typeof payload?.url !== "string") throw new Error("Could not start Google sign-in. Please try again.");
  const destination = new URL(payload.url);
  if (destination.protocol !== "https:" || destination.hostname !== "accounts.google.com" || destination.username || destination.password) throw new Error("Unexpected authentication destination.");
  window.location.assign(destination.href);
}

export async function startMagicLink(email: string, mode: "login" | "signup") {
  const origin = window.location.origin;
  const { response, payload } = await post("/api/auth/sign-in/magic-link", {
    email: email.trim(),
    callbackURL: `${origin}/account`,
    newUserCallbackURL: `${origin}/account`,
    errorCallbackURL: `${origin}/${mode}`,
  });
  if (response.status === 429) throw new Error("Please wait a minute before requesting another link.");
  if (response.status === 404 || response.status === 503) throw new Error("Email sign-in is temporarily unavailable. Please try again later.");
  if (!response.ok || payload?.status !== true) throw new Error("Could not send your sign-in link. Please try again.");
}

export async function getAccount(signal?: AbortSignal): Promise<Account | null> {
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch("/api/account/me", { credentials: "same-origin", signal: signal ? AbortSignal.any([signal, timeout]) : timeout, cache: "no-store" });
  if (response.status === 401) return null;
  const data = await response.json().catch(() => null);
  if (!data?.user || (!response.ok && response.status !== 503)) throw new Error("Could not load your account. Please try again.");
  return data as Account;
}

export async function signOut() {
  const { response } = await post("/api/auth/sign-out", {});
  if (!response.ok) throw new Error("Could not sign out. Please try again.");
}
