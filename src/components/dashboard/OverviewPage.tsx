import {
  Activity, ArrowUpRight, BarChart3, CheckCircle2,
  ChevronRight, Circle, Link2, MousePointerClick, Smartphone, Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { Account } from "@/lib/auth-client";
import { QuickLinkCreator } from "./QuickLinkCreator";

type OverviewPageProps = {
  account?: Account;
  accountError: boolean;
  draft: string;
  draftAlias: string;
  defaultRouting: boolean;
  onLinkCreated: () => void;
  onNavigate: (path: string) => void;
  onPrepareLink: (destination: string, alias: string) => void;
};

const metrics = [
  { label: "Smart links", detail: "Links created in your workspace", icon: Link2, route: "/dashboard/links", color: "bg-[#edf3ff] text-primary" },
  { label: "Recorded clicks", detail: "Visits across your smart links", icon: MousePointerClick, route: "/dashboard/analytics", color: "bg-[#edf7f4] text-[#317c60]" },
  { label: "Bio page views", detail: "Visits to your creator page", icon: Smartphone, route: "/dashboard/bio", color: "bg-[#f3effc] text-[#7754b3]" },
] as const;

export function OverviewPage({ account, accountError, draft, draftAlias, defaultRouting, onLinkCreated, onNavigate, onPrepareLink }: OverviewPageProps) {
  const firstName = account?.user.name?.trim().split(/\s+/)[0];
  const verified = account?.user.emailVerified === true;
  const waiting = !account && !accountError;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-center gap-4">
        <div>
          {waiting ? <Skeleton aria-label="Loading your account" className="h-9 w-60 max-w-full motion-reduce:animate-none" /> : <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">{firstName ? `Welcome back, ${firstName}.` : "Your creator overview"}</h1>}
        </div>
      </div>

      <section
        aria-labelledby="overview-create-heading"
        className="flex flex-col items-center justify-center"
      >
        <div className="mb-3 w-full max-w-3xl text-center">
          <h2
            id="overview-create-heading"
            className="font-display text-[19px] font-semibold tracking-[-0.035em]"
          >
            What will you create today?
          </h2>
        </div>

        <div className="w-full max-w-3xl">
          <div className="min-w-0 space-y-3">
            <QuickLinkCreator
              destination={draft}
              alias={draftAlias}
              defaultRouting={defaultRouting}
              canCreate={account?.profile?.email_verified === true}
              onAdvanced={onPrepareLink}
              onCreated={onLinkCreated}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="overview-performance-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="overview-performance-heading" className="font-display text-[19px] font-semibold tracking-[-0.035em]">Performance at a glance</h2>
          </div>
            <Button variant="outline" className="border-border bg-white" type="button" onClick={() => onNavigate("/dashboard/links")}>Manage your links <ArrowUpRight /></Button>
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
