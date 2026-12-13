import { createHash } from "node:crypto";
import { APIError } from "better-auth/api";

export const MAGIC_LINK_TTL_SECONDS = 600;
const COOLDOWN_MS = 60_000;
const MAX_RECIPIENTS = 10_000;
export const escapeHtml = (value) =>
  value.replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );

export function createMagicLinkSender(config, fetcher = fetch) {
  const cooldowns = new Map();
  return async ({ email, url }) => {
    if (!config.resend) {
      throw new APIError("SERVICE_UNAVAILABLE", {
        message: "Email sign-in is temporarily unavailable.",
      });
    }
    const now = Date.now();
    for (const [key, expires] of cooldowns) {
      if (expires <= now) {
        cooldowns.delete(key);
      }
    }
    const key = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
    if (cooldowns.has(key) || cooldowns.size >= MAX_RECIPIENTS) {
      throw new APIError("TOO_MANY_REQUESTS", {
        message: "Please wait a minute before requesting another link.",
      });
    }

    const link = new URL(url);
    if (
      link.origin !== config.baseURL ||
      link.pathname !== "/api/auth/magic-link/verify" ||
      !link.searchParams.has("token")
    ) {
      throw new APIError("INTERNAL_SERVER_ERROR", { message: "Could not prepare a sign-in link." });
    }
    // Only redirect to the application-owned account and auth routes.
    link.searchParams.set("callbackURL", config.frontendOrigin + "/account");
    link.searchParams.set("newUserCallbackURL", config.frontendOrigin + "/account");
    const expectedSignup =
      link.searchParams.get("errorCallbackURL") === config.frontendOrigin + "/signup";
    link.searchParams.set(
      "errorCallbackURL",
      config.frontendOrigin + (expectedSignup ? "/signup" : "/login"),
    );
    // Email previews can open a link before the recipient does. Redeem only
    // after the recipient submits the confirmation form.
    link.pathname = "/api/auth/magic-link/confirm";
    const safeLink = escapeHtml(link.href);

    // Reserve before network I/O so concurrent requests cannot send duplicates.
    cooldowns.set(key, now + COOLDOWN_MS);
    try {
      const response = await fetcher("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resend.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: config.resend.from,
          to: [email],
          subject: "Your LinkPulse sign-in link",
          text: `Sign in to LinkPulse: ${link.href}\n\nThis one-time link expires in 10 minutes. If you did not request it, ignore this email.`,
          html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:32px auto;color:#17191f"><div style="font-size:22px;font-weight:bold;color:#255de8">LinkPulse</div><h1 style="font-size:24px">Your next click starts here.</h1><p>Use this secure link to sign in to your LinkPulse account.</p><p style="margin:28px 0"><a href="${safeLink}" style="display:inline-block;background:#255de8;color:white;padding:14px 22px;border-radius:8px;text-decoration:none">Sign in to LinkPulse</a></p><p style="color:#555d6a;font-size:14px">This one-time link expires in 10 minutes. If you did not request it, ignore this email.</p></div>`,
        }),
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      });
      if (!response.ok) {
        throw new Error("Email provider rejected the request");
      }
    } catch {
      // Do not expose the provider response, email address, or token in logs.
      throw new APIError("SERVICE_UNAVAILABLE", {
        message: "Could not send the sign-in link. Please try again later.",
      });
    }
  };
}
