import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  RefreshCw,
  ChevronRight,
  Circle,
  Link2,
  MousePointerClick,
  Smartphone,
  Sparkles,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { Account } from "@/lib/auth-client";
import { QuickLinkCreator } from "./QuickLinkCreator";
import { getOverview } from "@/lib/analytics-client";
import { useResourceQuery } from "@/lib/hooks/use-resource-query";
import { AnalyticsTrend } from "./AnalyticsTrend";
import { RankingCard, RoutingBreakdown } from "./AnalyticsDetails";
import { analyticsNumber } from "./analytics-model";

type OverviewPageProps = {
  account?: Account;
  accountError: boolean;
  refreshRevision: number;
  draft: string;
  draftAlias: string;
  defaultRouting: boolean;
  onLinkCreated: () => void;
  onNavigate: (path: string) => void;
  onPrepareLink: (destination: string, alias: string) => void;
};

const metrics = [
  {
    key: "totalLinks",
    label: "Smart links",
    detail: "Current active and disabled links",
    icon: Link2,
    route: "/dashboard/links",
    color: "bg-[#edf3ff] text-primary",
  },
  {
    key: "totalClicks",
    label: "Recorded clicks",
    detail: "Last 30 calendar days · known bots excluded",
    icon: MousePointerClick,
    route: "/dashboard/analytics",
    color: "bg-[#edf7f4] text-[#317c60]",
  },
  {
    key: "bioPageViews",
    label: "Bio page views",
    detail: "Last 30 calendar days · known bots excluded",
    icon: Smartphone,
    route: "/dashboard/bio",
    color: "bg-[#f3effc] text-[#7754b3]",
  },
] as const;

export function OverviewPage({
  account,
  accountError,
  refreshRevision,
  draft,
  draftAlias,
  defaultRouting,
  onLinkCreated,
  onNavigate,
  onPrepareLink,
}: OverviewPageProps) {
  const firstName = account?.user.name?.trim().split(/\s+/)[0];
  const verified = account?.user.emailVerified === true;
  const waiting = !account && !accountError;
  const { query, refresh } = useResourceQuery(
    account?.profile ? JSON.stringify([account.profile.id, refreshRevision]) : null,
    getOverview,
  );
  const report = query.status === "ready" ? query.data : undefined;
  const delta = report ? report.todayClicks - report.yesterdayClicks : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-center gap-4">
        <div>
          {waiting ? (
            <Skeleton
              aria-label="Loading your account"
              className="h-9 w-60 max-w-full motion-reduce:animate-none"
            />
          ) : (
            <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">
              {firstName ? `Welcome back, ${firstName}.` : "Your creator overview"}
            </h1>
          )}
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
              onCreated={() => {
                onLinkCreated();
                refresh();
              }}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="overview-performance-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="overview-performance-heading"
              className="font-display text-[19px] font-semibold tracking-[-0.035em]"
            >
              Performance at a glance
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={query.status === "loading" || query.status === "disabled"}
              onClick={refresh}
            >
              <RefreshCw />
              Refresh
            </Button>
            <Button
              variant="outline"
              className="border-border bg-white"
              type="button"
              onClick={() => onNavigate("/dashboard/links")}
            >
              Manage your links <ArrowUpRight />
            </Button>
          </div>
        </div>
        {query.status === "error" && (
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-white p-3">
            <p role="alert" className="text-sm">
              {query.message}
            </p>
            <Button variant="outline" size="sm" onClick={refresh}>
              Retry overview
            </Button>
          </div>
        )}
        {report && (
          <p className="mb-3 text-xs text-muted-foreground">
            {report.range.from} – {report.range.to} · Asia/Kolkata · Today may be incomplete.
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map((metric) => {
            const MetricIcon = metric.icon;
            return (
              <Card key={metric.label} className="gap-3 py-4 shadow-none">
                <CardHeader className="flex flex-row items-center justify-between gap-2 px-4">
                  <CardTitle className="text-sm font-medium text-foreground">
                    {metric.label}
                  </CardTitle>
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-lg ${metric.color}`}
                  >
                    <MetricIcon size={18} />
                  </span>
                </CardHeader>
                <CardContent className="px-4">
                  {query.status === "loading" ? (
                    <Skeleton aria-label={`Loading ${metric.label}`} className="h-8 w-20" />
                  ) : (
                    <p
                      className="font-display text-3xl leading-none font-semibold tracking-tight tabular-nums"
                      aria-label={!report ? "Data unavailable" : undefined}
                    >
                      {report ? analyticsNumber.format(report[metric.key]) : "—"}
                    </p>
                  )}
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{metric.detail}</p>
                  {report && metric.key === "totalLinks" && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {report.activeLinks} active · {report.disabledLinks} disabled
                    </p>
                  )}
                </CardContent>
                <CardFooter className="px-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-0 text-xs text-primary hover:bg-transparent"
                    type="button"
                    onClick={() => onNavigate(metric.route)}
                  >
                    View details <ChevronRight />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          {report && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-white px-4 py-3 text-xs">
              <span>
                Today: <strong>{analyticsNumber.format(report.todayClicks)}</strong> clicks ·
                Yesterday: <strong>{analyticsNumber.format(report.yesterdayClicks)}</strong>
              </span>
              <span className="text-muted-foreground">
                {delta > 0 ? "+" : ""}
                {analyticsNumber.format(delta)} clicks
                {report.yesterdayClicks > 0
                  ? ` (${((delta / report.yesterdayClicks) * 100).toFixed(1)}%)`
                  : ""}{" "}
                · partial day
              </span>
            </div>
          )}
          <AnalyticsTrend
            title="Recent activity"
            description="Last 7 Asia/Kolkata calendar days · known bots excluded."
            points={report?.daily}
            loading={query.status === "loading"}
            primaryLabel="Recorded clicks"
            secondaryLabel="App-routing attempts"
          />
        </div>

        <Card className="gap-3 py-5 shadow-none">
          <CardHeader className="px-5">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-[#edf3ff] text-primary">
                <Sparkles size={16} />
              </span>
              <CardTitle className="font-display text-base tracking-[-0.025em]">
                Build your workspace
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 px-5">
            <div className="flex items-center gap-2.5">
              {verified ? (
                <CheckCircle2 size={18} className="shrink-0 text-[#15803d]" />
              ) : (
                <Circle size={18} className="shrink-0 text-muted-foreground/50" />
              )}
              <span className="min-w-0 flex-1 text-sm font-medium">Verify your email</span>
              <Badge variant="secondary" className={verified ? "bg-[#edf7f0] text-[#15803d]" : ""}>
                {verified ? "Verified" : account ? "Pending" : "Unknown"}
              </Badge>
            </div>
            <Separator />
            {[
              { title: "Create your first smart link", route: "/dashboard/links" },
              { title: "Set up your bio page", route: "/dashboard/bio" },
            ].map((step) => (
              <div key={step.route} className="flex min-w-0 items-center gap-2.5">
                {step.route === "/dashboard/links" && report && report.totalLinks > 0 ? (
                  <CheckCircle2 size={18} className="shrink-0 text-[#15803d]" />
                ) : (
                  <Circle
                    size={18}
                    strokeDasharray="2 3"
                    className="shrink-0 text-muted-foreground/50"
                  />
                )}
                <span className="min-w-0 flex-1 text-sm font-medium">{step.title}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 text-primary"
                  aria-label={step.title}
                  type="button"
                  onClick={() => onNavigate(step.route)}
                >
                  <ChevronRight />
                </Button>
              </div>
            ))}
            <Separator />
            <div className="flex items-center gap-2 text-xs leading-5 text-muted-foreground">
              <BarChart3 size={16} className="shrink-0 text-primary" /> Create smart links and
              publish your Bio page to collect analytics.
            </div>
          </CardContent>
        </Card>
      </div>
      {report && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <RankingCard
            items={report.topLinks.map((link) => ({
              key: String(link.id),
              label: link.title,
              value: link.clicks,
            }))}
            total={report.totalClicks}
            isBio={false}
            onNavigate={() => onNavigate("/dashboard/links")}
          />
          <RoutingBreakdown funnel={report.deepLink} />
        </div>
      )}
    </div>
  );
}
