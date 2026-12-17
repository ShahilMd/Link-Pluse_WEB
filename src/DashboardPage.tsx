import { resource } from "@/lib/resource-client";
import { parseDashboardPreferences } from "./components/dashboard/settings-model";
import { useEffect, useState } from "react";
import { AlertCircle, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen } from "@/components/icons";
import { DashboardSidebar } from "./components/dashboard/DashboardSidebar";
import { OverviewPage } from "./components/dashboard/OverviewPage";
import { SmartLinksPage } from "./components/dashboard/SmartLinksPage";
import { BioPageWorkspace } from "./components/dashboard/BioPageWorkspace";
import { CampaignsPage } from "./components/dashboard/CampaignsPage";
import { SettingsPage } from "./components/dashboard/SettingsPage";
import { DEFAULT_DASHBOARD_PREFERENCES } from "./components/dashboard/settings-model";
import { AnalyticsPage } from "./components/dashboard/AnalyticsPage";
import { Button } from "./components/ui/button";
import { BrandLoader, BrandSpinner } from "./components/ui/brand-loader";
import { getDashboardSection } from "./components/dashboard/navigation";
import { getAccount, signOut } from "./lib/auth-client";
import type { Account } from "./lib/auth-client";
import { toast } from "./lib/toast";
import {
  AnimatedSidebarProvider,
  AnimatedSidebarInset,
  AnimatedSidebarTrigger,
  useAnimatedSidebar,
} from "./components/motion/animated-sidebar";

function DashboardNavigationTrigger() {
  const { open, isMobile } = useAnimatedSidebar();
  return (
    <AnimatedSidebarTrigger
      className="size-9 rounded-md border border-border bg-white p-0 text-muted-foreground hover:text-primary"
      aria-label={
        isMobile ? "Open dashboard navigation" : open ? "Collapse sidebar" : "Expand sidebar"
      }
    >
      {isMobile ? (
        <Menu size={18} />
      ) : open ? (
        <PanelLeftClose size={18} />
      ) : (
        <PanelLeftOpen size={18} />
      )}
    </AnimatedSidebarTrigger>
  );
}

export function DashboardPage() {
  const [path, setPath] = useState(window.location.pathname);
  const [account, setAccount] = useState<Account>();
  const [accountError, setAccountError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [retryingAccount, setRetryingAccount] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [linkDraft, setLinkDraft] = useState("");
  const [linkDraftAlias, setLinkDraftAlias] = useState("");
  const [reportRevision, setReportRevision] = useState(0);
  const [preferences, setPreferences] = useState(DEFAULT_DASHBOARD_PREFERENCES);

  const section = getDashboardSection(path);
  const label = section?.label ?? "Page not found";

  useEffect(() => {
    const controller = new AbortController();
    getAccount(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) {
          return;
        }
        if (!data) {
          window.location.replace("/login");
          return;
        }
        setAccount(data);
        if (data.profile) void resource("/preferences", parseDashboardPreferences, { signal: controller.signal })
          .then(setPreferences)
          .catch(() => {
            if (!controller.signal.aborted) toast.error("Could not load workspace preferences");
          });
        setRetryingAccount(false);
        if (!data.profile) {
          toast.warning(
            "Creator profile unavailable",
            "Your session is active. Please try again later.",
          );
        }
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return;
        }
        setAccountError(true);
        setRetryingAccount(false);
        toast.error("Could not load your account", "Please try again.");
      });
    return () => controller.abort();
  }, [retry]);

  // A session can change in another tab. Never retain that account's
  // dashboard state after a detected identity change.
  useEffect(() => {
    if (!account) {
      return;
    }
    let controller: AbortController | undefined;
    const revalidate = () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      getAccount(current.signal)
        .then((fresh) => {
          if (current.signal.aborted) {
            return;
          }
          if (!fresh) {
            window.location.replace("/login");
            return;
          }
          if (
            fresh.user.email !== account.user.email ||
            (fresh.profile && account.profile && fresh.profile.id !== account.profile.id)
          ) {
            window.location.reload();
          } else {
            setAccount(fresh);
            setReportRevision((value) => value + 1);
          }
        })
        .catch(() => {
          /* Keep the last session state; private API calls fail closed. */
        });
    };
    window.addEventListener("focus", revalidate);
    return () => {
      window.removeEventListener("focus", revalidate);
      controller?.abort();
    };
  }, [account]);

  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);

  function navigate(next: string) {
    if (window.location.pathname !== next) {
      window.history.pushState(null, "", next);
      setPath(next);
    }
  }

  async function logout() {
    if (signingOut) {
      return;
    }
    setSigningOut(true);
    try {
      await signOut();
      window.location.assign("/login");
    } catch {
      toast.error("Could not sign out", "Please try again.");
      setSigningOut(false);
    }
  }

  if (!account && !accountError) {
    return <BrandLoader variant="page" label="Loading your workspace…" />;
  }

  const common = {
    active: section?.id,
    account,
    onNavigate: navigate,
    onSignOut: logout,
    signingOut,
  };
  const profile = account?.profile;
  const creatorUnavailable = retryingAccount ? (
    <BrandLoader label="Connecting your creator account…" />
  ) : (
    <p className="text-sm text-muted-foreground">
      Creator profile unavailable. Retry account connection.
    </p>
  );
  return (
    <div className="min-h-dvh bg-[#f8f9fb] text-foreground">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:p-3"
      >
        Skip to dashboard content
      </a>
      <AnimatedSidebarProvider
        className="min-h-dvh"
        style={{
          "--sidebar-width": "16rem",
          "--sidebar-width-icon": "4.75rem",
          "--sidebar-width-mobile": "18rem",
        }}
      >
        <DashboardSidebar {...common} />
        <AnimatedSidebarInset className="bg-[#f8f9fb]">
          <header className="flex h-[72px] items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-7">
            <div className="flex min-w-0 items-center gap-3 text-[13px]">
              <DashboardNavigationTrigger />
              <span className="hidden text-muted-foreground sm:inline">Workspace</span>
              <span className="hidden text-muted-foreground/45 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-medium">{label}</span>
            </div>
          </header>

          <section
            aria-label="Dashboard content"
            id="dashboard-main"
            tabIndex={-1}
            className={
              "mx-auto w-full px-4 py-7 sm:px-8 sm:py-9 " +
              (section?.id === "bio" ? "flex max-w-[1520px] flex-1 flex-col" : "max-w-[1280px]")
            }
          >
            {(accountError || (account && !account.profile)) && (
              <div className="mb-5 flex justify-end">
                <Button
                  variant="outline"
                  disabled={retryingAccount}
                  onClick={() => {
                    setAccountError(false);
                    setRetryingAccount(true);
                    setRetry((value) => value + 1);
                  }}
                >
                  {retryingAccount ? (
                    <>
                      <BrandSpinner size="sm" /> Connecting…
                    </>
                  ) : (
                    <>
                      <AlertCircle /> Retry account connection
                    </>
                  )}
                </Button>
              </div>
            )}
            {section?.id === "overview" ? (
              <OverviewPage
                key={profile?.id ?? "unavailable"}
                refreshRevision={reportRevision}
                account={account}
                accountError={accountError}
                draft={linkDraft}
                draftAlias={linkDraftAlias}
                defaultRouting={preferences.smartRouting}
                onLinkCreated={() => {
                  setLinkDraft("");
                  setLinkDraftAlias("");
                }}
                onNavigate={navigate}
                onPrepareLink={(destination, alias) => {
                  setLinkDraft(destination);
                  setLinkDraftAlias(alias);
                  navigate("/dashboard/links");
                }}
              />
            ) : section?.id === "links" ? (
              profile ? (
                <SmartLinksPage
                  key={profile.id}
                  defaultRouting={preferences.smartRouting}
                  initialDestination={linkDraft}
                  initialAlias={linkDraftAlias}
                  verified={profile.email_verified}
                  onClearDestination={() => {
                    setLinkDraft("");
                    setLinkDraftAlias("");
                  }}
                />
              ) : (
                creatorUnavailable
              )
            ) : section?.id === "bio" ? (
              profile ? (
                <BioPageWorkspace
                  key={profile.id}
                  plan={profile.plan}
                  verified={profile.email_verified}
                />
              ) : (
                creatorUnavailable
              )
            ) : section?.id === "campaigns" ? (
              profile ? (
                <CampaignsPage
                  key={profile.id}
                  verified={profile.email_verified}
                  onNavigate={navigate}
                />
              ) : (
                creatorUnavailable
              )
            ) : section?.id === "analytics" ? (
              profile ? (
                <AnalyticsPage
                  key={`${profile.id}:${preferences.analyticsRange}:${preferences.includeBots}`}
                  ownerKey={profile.id}
                  refreshRevision={reportRevision}
                  onNavigate={navigate}
                  defaultRange={preferences.analyticsRange}
                  defaultIncludeBots={preferences.includeBots}
                />
              ) : (
                creatorUnavailable
              )
            ) : section?.id === "settings" ? (
              <SettingsPage
                account={account}
                accountError={accountError}
                preferences={preferences}
                key={JSON.stringify(preferences)}
                onSavePreferences={async (value) => {
                  setPreferences(await resource("/preferences", parseDashboardPreferences, { method: "PUT", body: JSON.stringify(value) }));
                }}
                onNavigate={navigate}
                onSignOut={logout}
                signingOut={signingOut}
              />
            ) : (
              <>
                <p className="mb-2 text-[11px] font-semibold tracking-[0.1em] uppercase text-primary">
                  Your workspace
                </p>
                <h1 className="font-display text-[clamp(1.65rem,3vw,2.25rem)] font-semibold tracking-[-0.045em]">
                  {label}
                </h1>
                <div className="relative mt-7 flex min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-[12px] border border-dashed border-[#dfe4ed] bg-white/60 px-6 py-12 text-center sm:min-h-[440px]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.3] [background-image:radial-gradient(#cbd5e8_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_65%)]"
                  />
                  <div className="relative grid size-12 place-items-center rounded-xl border border-border bg-white text-primary shadow-sm">
                    <LayoutDashboard size={22} strokeWidth={1.7} />
                  </div>
                  <p className="relative mt-4 font-display text-base font-semibold">
                    {section ? `${label} workspace` : "This page does not exist"}
                  </p>
                  <p className="relative mt-1.5 max-w-xs text-sm leading-6 text-muted-foreground">
                    {section
                      ? "This section will be built in the next dashboard iterations."
                      : "Choose a section from your navigation."}
                  </p>
                  {!section && (
                    <Button
                      variant="outline"
                      onClick={() => navigate("/dashboard")}
                      className="relative mt-4"
                    >
                      Go to overview
                    </Button>
                  )}
                </div>
              </>
            )}
          </section>
        </AnimatedSidebarInset>
      </AnimatedSidebarProvider>
    </div>
  );
}
