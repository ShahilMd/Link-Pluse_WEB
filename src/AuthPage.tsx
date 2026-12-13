import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, BarChart3, CheckCircle2, Link2, Sparkles } from "@/components/icons";
import { FrameRow } from "./components/FrameRow";
import { HeroDither } from "./components/HeroDither";
import { Brand, PlatformIcon } from "./components/Icons";
import { startGoogleAuth, startMagicLink } from "./lib/auth-client";
import { toast } from "./lib/toast";

type AuthPageProps = { mode: "login" | "signup" };

const benefits = [
  { title: "Share smarter links", description: "Help followers reach content with fewer steps." },
  {
    title: "Build a page that feels like you",
    description: "Bring your content and profiles into one place.",
  },
  {
    title: "Understand what gets attention",
    description: "See how your audience interacts with your links.",
  },
];

function AuthBenefits() {
  return (
    <aside
      aria-label="LinkPulse benefits"
      className="hidden min-w-0 flex-col justify-center bg-white px-[clamp(2rem,4vw,5rem)] py-14 lg:flex"
    >
      <div className="mx-auto w-full max-w-[540px]">
        <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-primary">
          <Sparkles size={18} /> Built for creators, everywhere
        </div>
        <h2 className="font-display text-[clamp(2rem,2.5vw,2.65rem)] font-semibold leading-[1.15] tracking-[-0.045em]">
          One place for everything <span className="text-primary">you create.</span>
        </h2>
        <p className="mt-5 text-[16px] leading-7 text-muted-foreground">
          Bring your content together, connect followers to the right places, and learn what
          inspires them to click.
        </p>
        <ul className="mt-8 space-y-5">
          {benefits.map((benefit) => (
            <li key={benefit.title} className="flex items-start gap-3.5">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-primary" strokeWidth={1.7} />
              <div>
                <div className="font-semibold text-[15px]">{benefit.title}</div>
                <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
                  {benefit.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-9 border-t border-[#ebedf1] pt-6">
          <p className="mb-4 text-sm text-muted-foreground">
            Connect the platforms where you already create
          </p>
          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            {(["YouTube", "Instagram", "Spotify"] as const).map((platform) => (
              <div key={platform} className="flex items-center gap-1.5 text-[14px] font-semibold">
                <PlatformIcon name={platform} size={21} />
                {platform}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <article className="min-w-0 rounded-xl border border-[#e3e6ed] bg-[linear-gradient(150deg,#fff_50%,#edf3ff)] p-4">
            <div className="mb-6 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Link2 size={15} className="text-primary" /> Smart link preview
            </div>
            <div className="mb-1 text-lg font-semibold tracking-tight">Share anywhere.</div>
            <p className="truncate rounded-md border border-[#dce4f3] bg-white px-2 py-2 text-xs text-primary">
              linkpulse.example/my-video
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[#358162]">
              <span className="size-1.5 rounded-full bg-[#358162]" /> App routing enabled
            </div>
          </article>
          <article className="min-w-0 rounded-xl border border-[#e3e6ed] bg-[linear-gradient(150deg,#fff_50%,#eaf5f2)] p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <BarChart3 size={15} className="text-primary" /> Sample analytics
            </div>
            <div className="font-display text-3xl font-semibold tracking-tight">12.8K</div>
            <p className="mt-1 text-xs text-muted-foreground">Illustrative link clicks</p>
            <div aria-hidden="true" className="mt-4 flex h-9 items-end gap-1.5">
              {[32, 55, 43, 75, 60, 83, 69, 100].map((height, index) => (
                <span
                  key={index}
                  style={{ height: `${height}%` }}
                  className="flex-1 rounded-t-sm bg-[#8daaf2]"
                />
              ))}
            </div>
          </article>
        </div>
      </div>
    </aside>
  );
}

export function AuthPage({ mode }: AuthPageProps) {
  const signup = mode === "signup";
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("error")) {
      return;
    }
    url.searchParams.delete("error");
    url.searchParams.delete("error_description");
    window.history.replaceState(window.history.state, "", url);
    toast.error("Sign-in unsuccessful", "Your link may have expired. Please try again.");
  }, []);
  const [pending, setPending] = useState<"google" | "email" | null>(null);
  const [email, setEmail] = useState("");
  const sendEmailLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) {
      return;
    }
    setPending("email");
    try {
      await startMagicLink(email, mode);
      toast.success(
        "Check your inbox",
        "Your sign-in link expires in 10 minutes. Check spam if you don’t see it.",
      );
    } catch (error) {
      toast.error(
        "Could not send link",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setPending(null);
    }
  };
  const continueToAuth = async () => {
    if (pending) {
      return;
    }
    setPending("google");
    try {
      await startGoogleAuth(mode);
    } catch (error) {
      toast.error(
        "Google sign-in unavailable",
        error instanceof Error ? error.message : "Please try again.",
      );
      setPending(null);
    }
  };

  return (
    <main className="min-h-dvh bg-white text-foreground lg:grid lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)]">
      <section
        className="auth-rail relative grid min-h-dvh grid-rows-[minmax(96px,1fr)_auto_minmax(76px,1fr)] overflow-hidden"
        aria-labelledby="auth-title"
      >
        <HeroDither />
        <FrameRow className="auth-brand-row">
          <div className="relative z-2 flex h-full items-end justify-between gap-3 px-5 pb-5 sm:px-9 sm:pb-7">
            <a href="/" aria-label="LinkPulse home">
              <Brand />
            </a>
            <a
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 pb-1 text-xs text-muted-foreground hover:text-primary"
            >
              <ArrowLeft size={14} /> Home
            </a>
          </div>
        </FrameRow>
        <FrameRow className="auth-form-row">
          <div className="px-5 py-9 sm:px-9 sm:py-11">
            <div className="mb-7">
              <span className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <Sparkles size={14} /> {signup ? "Your creator journey" : "Your creator workspace"}
              </span>
              <h1
                id="auth-title"
                className="font-display text-[clamp(1.55rem,3vw,2rem)] font-semibold leading-tight tracking-[-0.035em]"
              >
                {signup ? "Create your free account" : "Welcome back to LinkPulse"}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {signup
                  ? "One page. Smarter links. More connections."
                  : "Access your bio page, smart links and analytics."}
              </p>
            </div>
            <form onSubmit={sendEmailLink} className="space-y-3">
              <label htmlFor="auth-email" className="block text-sm font-semibold">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={pending !== null}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-[#d6dbe3] bg-white px-3 text-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={pending !== null}
                className="flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
              >
                {pending === "email" ? "Sending secure link…" : "Send magic link"}
              </button>
              <p className="text-xs leading-5 text-muted-foreground">
                We’ll email you a secure sign-in link. No password needed.
              </p>
            </form>
            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span aria-hidden="true" className="h-px flex-1 bg-[#e3e6ed]" />
              or continue with
              <span aria-hidden="true" className="h-px flex-1 bg-[#e3e6ed]" />
            </div>
            <button
              type="button"
              onClick={continueToAuth}
              disabled={pending !== null}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#d6dbe3] bg-white px-4 text-sm font-semibold shadow-[0_1px_2px_#141b2b0a] transition hover:border-[#a8b9d7] hover:bg-[#f8faff] disabled:opacity-60"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5 shrink-0">
                <path
                  fill="#4285F4"
                  d="M43.61 24.46c0-1.43-.13-2.8-.37-4.12H24v7.8h11a9.4 9.4 0 0 1-4.08 6.17v5.1h6.6c3.85-3.55 6.09-8.78 6.09-14.95Z"
                />
                <path
                  fill="#34A853"
                  d="M24 44c5.51 0 10.13-1.83 13.5-4.96l-6.6-5.1c-1.83 1.23-4.17 1.96-6.9 1.96-5.33 0-9.85-3.6-11.47-8.43H5.72v5.28A20 20 0 0 0 24 44Z"
                />
                <path
                  fill="#FBBC05"
                  d="M12.53 27.47a12 12 0 0 1 0-6.94v-5.28H5.72a20 20 0 0 0 0 17.5l6.81-5.28Z"
                />
                <path
                  fill="#EA4335"
                  d="M24 12.1c3 0 5.68 1.03 7.8 3.05l5.85-5.85A19.2 19.2 0 0 0 24 4a20 20 0 0 0-18.28 11.25l6.81 5.28C14.15 15.7 18.67 12.1 24 12.1Z"
                />
              </svg>
              {pending === "google" ? "Connecting to Google…" : "Continue with Google"}
            </button>
            <p className="mt-6 text-center text-sm leading-6 text-muted-foreground">
              {signup ? "Already have an account?" : "New to LinkPulse?"}{" "}
              <a
                className="font-semibold text-primary hover:underline"
                href={signup ? "/login" : "/signup"}
              >
                {signup ? "Sign in" : "Create an account"}
              </a>
            </p>
          </div>
        </FrameRow>
        <FrameRow className="auth-footer-row">
          <div className="relative z-2 flex items-center justify-between gap-3 px-5 pt-5 text-[11px] text-muted-foreground sm:px-9 sm:text-xs">
            <span>© {new Date().getFullYear()} LinkPulse</span>
            <span>Made for creators.</span>
          </div>
        </FrameRow>
      </section>
      <AuthBenefits />
    </main>
  );
}
