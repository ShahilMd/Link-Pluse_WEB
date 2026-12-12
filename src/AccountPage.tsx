import { useEffect, useState } from "react";
import { getAccount, signOut } from "./lib/auth-client";
import type { Account } from "./lib/auth-client";
import { Brand } from "./components/Icons";
import { toast } from "./lib/toast";

export function AccountPage() {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    getAccount(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) {
          return;
        }
        setAccount(data);
        if (data && !data.profile) {
          toast.warning(
            "Creator profile unavailable",
            data.message ?? "Your session is active. Please try again later.",
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          toast.error("Could not load your account", "Please refresh and try again.");
          setAccount(null);
        }
      });
    return () => controller.abort();
  }, []);
  async function logout() {
    setPending(true);
    try {
      await signOut();
      window.location.assign("/login");
    } catch {
      toast.error("Could not sign out", "Please try again.");
      setPending(false);
    }
  }
  return (
    <main className="min-h-dvh bg-[#f8f8fa] px-5 py-8">
      <div className="mx-auto max-w-xl">
        <a href="/" aria-label="LinkPulse home">
          <Brand />
        </a>
        <section className="mt-10 rounded-xl border border-border bg-white p-7 shadow-sm">
          <h1 className="font-display text-2xl font-semibold">Your account</h1>
          {account === undefined ? (
            <p className="mt-4 text-sm text-muted-foreground" role="status">
              Loading your account…
            </p>
          ) : account ? (
            <>
              <p className="mt-4 font-semibold">{account.user.name}</p>
              <p className="mt-1 break-all text-sm text-muted-foreground">{account.user.email}</p>
              {account.profile && (
                <p className="mt-4 text-sm">{`Current plan: ${account.profile.plan}`}</p>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={logout}
                className="mt-6 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                {pending ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            <a
              href="/login"
              className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Sign in
            </a>
          )}
        </section>
      </div>
    </main>
  );
}
