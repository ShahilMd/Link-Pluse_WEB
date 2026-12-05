import { useState, type FormEvent } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, CheckCircle2,
  ChevronRight, Circle, Globe2, Link2, MousePointerClick, Plus, Smartphone, Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { Account } from "@/lib/auth-client";
import { toast } from "@/lib/toast";
import { parseDraftUrl } from "./overview-model";

type OverviewPageProps = {
  account?: Account;
  accountError: boolean;
  draft: string;
  onNavigate: (path: string) => void;
  onPrepareLink: (destination: string) => void;
};

const metrics = [
  { label: "Smart links", detail: "Links created in your workspace", icon: Link2, route: "/dashboard/links", color: "bg-[#edf3ff] text-primary" },
  { label: "Recorded clicks", detail: "Visits across your smart links", icon: MousePointerClick, route: "/dashboard/analytics", color: "bg-[#edf7f4] text-[#317c60]" },
  { label: "Bio page views", detail: "Visits to your creator page", icon: Smartphone, route: "/dashboard/bio", color: "bg-[#f3effc] text-[#7754b3]" },
] as const;

export function OverviewPage({ account, accountError, draft, onNavigate, onPrepareLink }: OverviewPageProps) {
  const [destination, setDestination] = useState(draft);
  const [invalid, setInvalid] = useState(false);
  const firstName = account?.user.name?.trim().split(/\s+/)[0];
  const plan = account?.profile?.plan;
  const verified = account?.user.emailVerified === true;
  const waiting = !account && !accountError;

  function prepareLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = parseDraftUrl(destination);
    if (!url) {
      setInvalid(true);
      toast.error("Invalid destination URL", "Enter a full HTTP or HTTPS address without credentials (maximum 2,048 characters).");
      return;
    }
    setInvalid(false);
    onPrepareLink(url);
    toast.info("Link draft ready", "Your destination is kept in this dashboard until refresh. No short link has been created.");
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.1em] uppercase text-primary">Creator workspace</span>
            {plan && <Badge variant="outline" className="border-[#d8e4ff] bg-[#f1f6ff] text-primary">{plan.charAt(0).toUpperCase() + plan.slice(1)} plan</Badge>}
          </div>
          {waiting ? <Skeleton aria-label="Loading your account" className="h-9 w-60 max-w-full motion-reduce:animate-none" /> : <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">{firstName ? `Welcome back, ${firstName}.` : "Your creator overview"}</h1>}
          <p className="mt-2 text-sm leading-6 text-muted-foreground">A little progress today can take your content a long way.</p>
        </div>
        <Button variant="outline" className="border-border bg-white" type="button" onClick={() => onNavigate("/dashboard/links")}>Manage your links <ArrowUpRight /></Button>
      </div>

      <section aria-labelledby="overview-create-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="overview-create-heading" className="font-display text-[19px] font-semibold tracking-[-0.035em]">What will you create today?</h2>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Sparkles size={14} className="text-primary" /> Designed for creators</span>
        </div>
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <Card className="gap-5 overflow-hidden border-[#dce5fa] bg-white py-5 shadow-none">
            <CardHeader className="gap-3 px-5 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-[#d8e5ff] bg-[#edf3ff] text-primary"><Link2 size={21} /></div>
                <Badge className="border-[#dce8fb] bg-[#f1f6ff] text-primary" variant="outline">Smart routing</Badge>
              </div>
              <div>
                <CardTitle className="font-display text-[21px] tracking-[-0.035em]">Make a smarter link.</CardTitle>
                <CardDescription className="mt-2 leading-6">Turn a long URL into a shareable link that helps your audience reach the right place.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-5 sm:px-6">
              <form onSubmit={prepareLink} noValidate className="space-y-2.5">
                <label htmlFor="overview-destination" className="block text-xs font-semibold text-foreground">Destination URL</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative min-w-0 flex-1">
                    <Globe2 aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input id="overview-destination" type="url" inputMode="url" maxLength={2048} value={destination} onChange={event => { setDestination(event.target.value); setInvalid(false); }} aria-invalid={invalid} placeholder="https://your-content.com/..." autoComplete="url" className="h-11 bg-white pl-10" />
                  </div>
                  <Button type="submit" disabled={!destination.trim()} size="lg" className="h-11 rounded-lg px-4"><Plus /> Continue</Button>
                </div>
                <p className="text-[11px] leading-5 text-muted-foreground">Prepare a link draft. Creation will be enabled when the Smart links page is connected.</p>
              </form>
            </CardContent>
            <CardFooter className="mt-auto gap-2 border-t border-[#edf0f6] px-5 pt-4 text-xs text-muted-foreground sm:px-6">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary"><ArrowDownRight size={14} /></span>
              <span>Shorter URLs, direct app routing, and one place to track clicks.</span>
            </CardFooter>
          </Card>

          <Card className="relative gap-3 overflow-hidden bg-white py-5 shadow-none">
            <CardHeader className="gap-3 px-5 sm:px-6">
              <div className="flex items-center justify-between gap-2">
                <span className="grid size-10 place-items-center rounded-[10px] border border-[#e3dff4] bg-[#f3effc] text-[#7754b3]"><Smartphone size={21} /></span>
                <Badge variant="outline">Your bio page</Badge>
              </div>
              <CardTitle className="font-display text-[21px] tracking-[-0.035em]">One page. All your links.</CardTitle>
              <CardDescription className="leading-6">Bring your profiles, videos and favorite destinations together in one creator page.</CardDescription>
            </CardHeader>
            <CardContent className="flex min-w-0 items-center gap-4 px-5 sm:px-6">
              <div aria-hidden="true" className="relative flex h-[106px] w-[80px] shrink-0 flex-col items-center gap-1.5 overflow-hidden rounded-[14px] border border-[#cddcf9] bg-[linear-gradient(150deg,#f6f8ff,#e6eeff)] p-2 shadow-[0_3px_12px_#255de80d]">
                <span className="h-1 w-7 rounded-full bg-[#cad6ec]" />
                <span className="size-7 rounded-full border border-white bg-[#aec4f5]" />
                <span className="h-1.5 w-9 rounded-full bg-[#a1b5dd]" />
                {[1, 2, 3].map(item => <span key={item} className="h-3 w-full rounded-[4px] border border-white bg-white/85" />)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Make it yours</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Customize your page and share a single link with your audience.</p>
              </div>
            </CardContent>
            <CardFooter className="mt-auto px-5 pt-1 sm:px-6">
              <Button variant="outline" className="w-full justify-between border-border" type="button" onClick={() => onNavigate("/dashboard/bio")}>Manage bio page <ArrowRight /></Button>
            </CardFooter>
          </Card>
        </div>
      </section>

      <section aria-labelledby="overview-performance-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="overview-performance-heading" className="font-display text-[19px] font-semibold tracking-[-0.035em]">Performance at a glance</h2>
            <p className="mt-1 text-xs text-muted-foreground">Understand how your content is connecting.</p>
          </div>
          <Badge variant="secondary" className="gap-1.5"><span className="size-1.5 rounded-full bg-[#94a3b8]" /> Awaiting live data</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map(metric => {
            const MetricIcon = metric.icon;
            return (
              <Card key={metric.label} className="gap-3 py-4 shadow-none">
                <CardHeader className="flex flex-row items-center justify-between gap-2 px-4">
                  <CardTitle className="text-sm font-medium text-foreground">{metric.label}</CardTitle>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${metric.color}`}><MetricIcon size={18} /></span>
                </CardHeader>
                <CardContent className="px-4">
                  <p className="font-display text-3xl leading-none font-semibold tracking-tight" aria-label="Data unavailable">—</p>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{metric.detail}</p>
                </CardContent>
                <CardFooter className="px-4">
                  <Button variant="ghost" size="sm" className="h-7 px-0 text-xs text-primary hover:bg-transparent" type="button" onClick={() => onNavigate(metric.route)}>View details <ChevronRight /></Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card className="gap-4 py-5 shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-2 px-5">
            <div>
              <CardTitle className="font-display text-base tracking-[-0.025em]">Recent activity</CardTitle>
              <CardDescription className="mt-1.5 text-xs leading-5">Your latest link engagement, once connected.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="shrink-0 text-xs text-primary" type="button" onClick={() => onNavigate("/dashboard/analytics")}>Analytics <ArrowUpRight /></Button>
          </CardHeader>
          <CardContent className="px-5">
            <div className="relative grid min-h-[176px] place-items-center overflow-hidden rounded-lg border border-border bg-[#fafbfe] px-4 py-6 text-center">
              <div aria-hidden="true" className="absolute inset-0 opacity-55 [background-image:linear-gradient(#e8ecf4_1px,transparent_1px)] [background-size:100%_32px] [mask-image:linear-gradient(to_right,black,transparent_80%)]" />
              <div className="relative flex max-w-[265px] flex-col items-center gap-2">
                <span className="grid size-10 place-items-center rounded-lg border border-border bg-white text-primary"><Activity size={20} /></span>
                <p className="text-sm font-semibold">Activity is not connected yet</p>
                <p className="text-xs leading-5 text-muted-foreground">Real clicks and trends will appear here when reporting is integrated.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-3 py-5 shadow-none">
          <CardHeader className="px-5">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-[#edf3ff] text-primary"><Sparkles size={16} /></span>
              <CardTitle className="font-display text-base tracking-[-0.025em]">Build your workspace</CardTitle>
            </div>
            <CardDescription className="text-xs leading-5">A few easy steps to get more from LinkPulse.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 px-5">
            <div className="flex items-center gap-2.5">
              {verified ? <CheckCircle2 size={18} className="shrink-0 text-[#15803d]" /> : <Circle size={18} className="shrink-0 text-muted-foreground/50" />}
              <span className="min-w-0 flex-1 text-sm font-medium">Verify your email</span>
              <Badge variant="secondary" className={verified ? "bg-[#edf7f0] text-[#15803d]" : ""}>{verified ? "Verified" : account ? "Pending" : "Unknown"}</Badge>
            </div>
            <Separator />
            {[
              { title: "Create your first smart link", route: "/dashboard/links" },
              { title: "Set up your bio page", route: "/dashboard/bio" },
            ].map(step => <div key={step.route} className="flex min-w-0 items-center gap-2.5">
              <Circle size={18} strokeDasharray="2 3" className="shrink-0 text-muted-foreground/50" />
              <span className="min-w-0 flex-1 text-sm font-medium">{step.title}</span>
              <Button variant="ghost" size="icon-sm" className="shrink-0 text-primary" aria-label={step.title} type="button" onClick={() => onNavigate(step.route)}><ChevronRight /></Button>
            </div>)}
            <Separator />
            <div className="flex items-center gap-2 text-xs leading-5 text-muted-foreground"><BarChart3 size={16} className="shrink-0 text-primary" /> Setup progress will reflect real activity after integration.</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
