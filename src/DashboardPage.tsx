import { useEffect, useState } from "react";
import { ArrowRight, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { DashboardSidebar } from "./components/dashboard/DashboardSidebar";
import { OverviewPage } from "./components/dashboard/OverviewPage";
import { SmartLinksPage } from "./components/dashboard/SmartLinksPage";
import { BioPageEditor } from "./components/dashboard/BioPageEditor";
import { CampaignsPage } from "./components/dashboard/CampaignsPage";
import { AnalyticsPage } from "./components/dashboard/AnalyticsPage";
import { assignCampaignLinks, ungroupCampaignLinks, type CampaignDraft } from "./components/dashboard/campaigns-model";
import { emptyBioDraft } from "./components/dashboard/bio-model";
import type { LinkDraft, LinkDraftFields } from "./components/dashboard/smart-links-model";
import { Button } from "./components/ui/button";
import { AlertCircle } from "lucide-react";
import { getDashboardSection } from "./components/dashboard/navigation";
import { getAccount, signOut, type Account } from "./lib/auth-client";
import { toast } from "./lib/toast";
import { AnimatedSidebarProvider, AnimatedSidebarInset, AnimatedSidebarTrigger, useAnimatedSidebar } from "./components/motion/animated-sidebar";

function DashboardNavigationTrigger() {
  const { open, isMobile } = useAnimatedSidebar();
  return (
    <AnimatedSidebarTrigger className="size-9 rounded-md border border-border bg-white p-0 text-muted-foreground hover:text-primary" aria-label={isMobile ? "Open dashboard navigation" : open ? "Collapse sidebar" : "Expand sidebar"}>
      {isMobile ? <Menu size={18} /> : open ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
    </AnimatedSidebarTrigger>
  );
}

export function DashboardPage() {
  const [path, setPath] = useState(window.location.pathname);
  const [account, setAccount] = useState<Account>();
  const [accountError, setAccountError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [linkDraft, setLinkDraft] = useState("");
  const [linkDrafts, setLinkDrafts] = useState<LinkDraft[]>([]);
  const [bioDraft, setBioDraft] = useState(emptyBioDraft);
  const [savedBioDraft, setSavedBioDraft] = useState(emptyBioDraft);
  const [campaigns, setCampaigns] = useState<CampaignDraft[]>([]);

  function saveCampaign(name: string, selectedIds: string[], id?: string) {
    const campaignId = id ?? crypto.randomUUID();
    if (id) setCampaigns(previous => previous.map(campaign => campaign.id === id ? { ...campaign, name } : campaign));
    else {
      const newCampaign = { id: campaignId, name, createdAt: new Date().toISOString() };
      setCampaigns(previous => [newCampaign, ...previous]);
    }
    setLinkDrafts(previous => assignCampaignLinks(previous, campaignId, selectedIds));
  }

  function removeCampaign(id: string) {
    setCampaigns(previous => previous.filter(campaign => campaign.id !== id));
    setLinkDrafts(previous => ungroupCampaignLinks(previous, id));
  }

  function saveLinkDraft(fields: LinkDraftFields, id?: string) {
    const timestamp = new Date().toISOString();
    if (id) {
      setLinkDrafts(previous => previous.map(draft => draft.id === id ? { ...draft, ...fields, updatedAt: timestamp } : draft));
    } else {
      const newDraft = { ...fields, id: crypto.randomUUID(), createdAt: timestamp, updatedAt: timestamp };
      setLinkDrafts(previous => [newDraft, ...previous]);
    }
  }
  const section = getDashboardSection(path);
  const label = section?.label ?? "Page not found";

  useEffect(() => {
    const controller = new AbortController();
    getAccount(controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (!data) {
        window.location.replace("/login");
        return;
      }
      setAccount(data);
      if (!data.profile) toast.warning("Creator profile unavailable", "Your session is active. Please try again later.");
    }).catch(() => {
      if (controller.signal.aborted) return;
      setAccountError(true);
      toast.error("Could not load your account", "Please try again.");
    });
    return () => controller.abort();
  }, [retry]);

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
    if (signingOut) return;
    setSigningOut(true);
    try { await signOut(); window.location.assign("/login"); }
    catch { toast.error("Could not sign out", "Please try again."); setSigningOut(false); }
  }

  const common = { active: section?.id, account, onNavigate: navigate, onSignOut: logout, signingOut };
  return (
    <div className="min-h-dvh bg-[#f8f9fb] text-foreground">
      <a href="#dashboard-main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:p-3">Skip to dashboard content</a>
      <AnimatedSidebarProvider className="min-h-dvh" style={{ "--sidebar-width": "16rem", "--sidebar-width-icon": "4.75rem", "--sidebar-width-mobile": "18rem" }}>
        <DashboardSidebar {...common} />
        <AnimatedSidebarInset className="bg-[#f8f9fb]">
          <header className="flex h-[72px] items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-7">
            <div className="flex min-w-0 items-center gap-3 text-[13px]">
              <DashboardNavigationTrigger />
              <span className="hidden text-muted-foreground sm:inline">Workspace</span>
              <span className="hidden text-muted-foreground/45 sm:inline" aria-hidden="true">/</span>
              <span className="truncate font-medium">{label}</span>
            </div>
            <a href="/" className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-primary">Website <ArrowRight size={13} /></a>
          </header>

          <section aria-label="Dashboard content" id="dashboard-main" tabIndex={-1} className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-8 sm:py-9">
            {accountError && (
              <div className="mb-5 flex justify-end"><Button variant="outline" onClick={() => { setAccountError(false); setRetry(value => value + 1); }}><AlertCircle /> Retry account connection</Button></div>
            )}
            {section?.id === "overview" ? (
              <OverviewPage account={account} accountError={accountError} draft={linkDraft} onNavigate={navigate} onPrepareLink={destination => { setLinkDraft(destination); navigate("/dashboard/links"); }} />
            ) : section?.id === "links" ? (
              <SmartLinksPage initialDestination={linkDraft} drafts={linkDrafts} onSave={saveLinkDraft} onRemove={id => setLinkDrafts(previous => previous.filter(draft => draft.id !== id))} onClearDestination={() => setLinkDraft("")} />
            ) : section?.id === "bio" ? (
              <BioPageEditor draft={bioDraft} saved={savedBioDraft} onChange={setBioDraft} onSave={draft => { setBioDraft(draft); setSavedBioDraft(draft); }} plan={account?.profile?.plan} />
            ) : section?.id === "campaigns" ? (
              <CampaignsPage campaigns={campaigns} links={linkDrafts} onSave={saveCampaign} onRemove={removeCampaign} onNavigate={navigate} />
            ) : section?.id === "analytics" ? (
              <AnalyticsPage onNavigate={navigate} />
            ) : (
              <>
                <p className="mb-2 text-[11px] font-semibold tracking-[0.1em] uppercase text-primary">Your workspace</p>
                <h1 className="font-display text-[clamp(1.65rem,3vw,2.25rem)] font-semibold tracking-[-0.045em]">{label}</h1>
                <div className="relative mt-7 flex min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-[12px] border border-dashed border-[#dfe4ed] bg-white/60 px-6 py-12 text-center sm:min-h-[440px]">
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.3] [background-image:radial-gradient(#cbd5e8_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_65%)]" />
                  <div className="relative grid size-12 place-items-center rounded-xl border border-border bg-white text-primary shadow-sm"><LayoutDashboard size={22} strokeWidth={1.7} /></div>
                  <p className="relative mt-4 font-display text-base font-semibold">{section ? `${label} workspace` : "This page does not exist"}</p>
                  <p className="relative mt-1.5 max-w-xs text-sm leading-6 text-muted-foreground">{section ? "This section will be built in the next dashboard iterations." : "Choose a section from your navigation."}</p>
                  {!section && <Button variant="outline" onClick={() => navigate("/dashboard")} className="relative mt-4">Go to overview</Button>}
                </div>
              </>
            )}
          </section>
        </AnimatedSidebarInset>
      </AnimatedSidebarProvider>
    </div>
  );
}
