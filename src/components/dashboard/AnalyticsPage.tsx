import { useCallback, useMemo, useState } from "react";
import { ArrowDownToLine, BarChart3, Bot, CalendarDays, Eye, Globe2, Link2, MousePointerClick, RefreshCw, Smartphone, TrendingUp, Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BrandLoader } from "@/components/ui/brand-loader";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/lib/toast";
import { analyticsDates, getAnalytics, type AnalyticsRange, type AnalyticsScope, type ReportFilters } from "@/lib/analytics-client";
import { AnalyticsTrend } from "./AnalyticsTrend";
import { AnalyticsCampaignFilter, AnalyticsLinkFilter, type ReportEntity } from "./AnalyticsEntityFilter";
import { BioBlockTable, CampaignMembers, MetricList, RankingCard, RoutingBreakdown, TrafficBreakdowns } from "./AnalyticsDetails";
import { analyticsNumber, formatRate, exampleAnalyticsCsv, formatReportDate, getExampleAnalytics, SAMPLE_CAMPAIGNS, SAMPLE_LINKS } from "./analytics-model";
import { useReportQuery } from "./use-report-query";

const scopes: { id: AnalyticsScope; label: string; icon: typeof Link2 }[] = [
  {id:"links",label:"Smart links",icon:Link2}, {id:"bio",label:"Bio page",icon:Smartphone}, {id:"campaigns",label:"Campaigns",icon:Workflow},
];
const ALL: ReportEntity = { id: "all", label: "All" };
type Props = { ownerKey: string; refreshRevision: number; onNavigate: (path: string) => void; defaultRange?: AnalyticsRange; defaultIncludeBots?: boolean };

export function AnalyticsPage({ownerKey, refreshRevision, onNavigate, defaultRange = 30, defaultIncludeBots = false}: Props) {
  const [preview,setPreview] = useState(false);
  const [scope,setScope] = useState<AnalyticsScope>("links");
  const [range,setRange] = useState<AnalyticsRange>(defaultRange);
  const [selected,setSelected] = useState<ReportEntity>(ALL);
  const [includeBots,setIncludeBots] = useState(defaultIncludeBots);
  const entity = selected.id;
  const filters: ReportFilters = {scope,range,entity,includeBots};
  const { from, to } = analyticsDates(range);
  const load = useCallback((signal: AbortSignal) => getAnalytics({scope,range,entity,includeBots}, signal, selected.label, 0, new Date(to + "T12:00:00+05:30")), [scope,range,entity,includeBots,selected.label,to]);
  const key = JSON.stringify([ownerKey,refreshRevision,scope,from,to,entity,includeBots,selected.label]);
  const { query, refresh } = useReportQuery(preview ? null : key, load);
  const example = useMemo(()=>preview?getExampleAnalytics({scope,range,entity,includeBots}):undefined,[preview,scope,range,entity,includeBots]);
  const live = !preview && query.status === "ready" ? query.data : undefined;
  const report = preview ? example : live;
  const isBio = scope==="bio";
  const primaryLabel = isBio?"Page views":"Recorded clicks";
  const secondaryLabel = isBio?"Block clicks":"App-routing attempts";
  const primary = report?.primary ?? 0;
  const secondary = report?.secondary ?? 0;
  const engagement = live?.kind === "bio" ? live.engagementRate : example && example.primary > 0 ? example.secondary/example.primary*100 : null;
  const web = live && live.kind !== "bio" ? live.deepLink.web : example?.web;
  const metricCards = [
    {label:primaryLabel,value:primary,detail:includeBots?"Includes known bots":"Known bots excluded",icon:isBio?Eye:MousePointerClick,color:"bg-[#edf3ff] text-primary"},
    {label:secondaryLabel,value:secondary,detail:isBio?"Recorded bio block interactions":"Android intents + iOS interstitials",icon:isBio?Link2:Smartphone,color:"bg-[#edf7f4] text-[#317c60]"},
    {label:isBio?"Views → clicks rate":"Direct web redirects",value:isBio?formatRate(engagement):web??"—",detail:isBio?"Block clicks divided by views":"Non-bot requests routed directly to web",icon:isBio?TrendingUp:Globe2,color:"bg-[#f3effc] text-[#7754b3]"},
    {label:isBio?"Known bot views":"Known bot clicks",value:report?.knownBots??0,detail:includeBots?"Included in the totals":"Excluded from headline totals",icon:Bot,color:"bg-[#fff6e6] text-[#9a6419]"},
  ];
  const sampleEntities = scope==="links"?SAMPLE_LINKS:SAMPLE_CAMPAIGNS;
  function changeScope(value: AnalyticsScope) {setScope(value);setSelected(ALL);}
  function selectPreview(value: boolean) {if (value === preview) return;setPreview(value);setSelected(ALL);if (!value) refresh();}
  function exportCsv() {
    if (!preview || !example) return;
    const url=URL.createObjectURL(new Blob([exampleAnalyticsCsv(filters,example)],{type:"text/csv;charset=utf-8;"}));
    const anchor=document.createElement("a");
    anchor.href=url;anchor.download=`linkpulse-example-${scope}-${range}d.csv`;
    document.body.append(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast.success("Example report prepared","The CSV contains illustrative data only.");
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">Creator insights</span><Badge variant="outline" className="border-[#d8e4ff] bg-[#f5f8ff] text-primary">{preview?"Example data":live?"Your data":"Live reporting"}</Badge></div><h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">Analytics</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Understand where your audience comes from and what inspires their next click.</p></div>
      <div className="flex flex-wrap gap-2">{!preview && <Button variant="outline" onClick={refresh} disabled={query.status==="loading"}><RefreshCw/>Refresh</Button>}<Button variant="outline" disabled={!preview} title={!preview?"Live CSV export is not available yet":undefined} onClick={exportCsv}><ArrowDownToLine/>{preview?"Export example CSV":"Export CSV"}</Button></div>
    </div>
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
        <div role="group" aria-label="Analytics sections" className="flex flex-wrap gap-1">{scopes.map(({id,label,icon:Icon})=><Button key={id} variant="ghost" size="sm" aria-pressed={scope===id} onClick={()=>changeScope(id)} className={scope===id?"bg-[#edf3ff] text-primary":"text-muted-foreground"}><Icon/>{label}</Button>)}</div>
        <div role="group" aria-label="Analytics data source" className="flex gap-1 rounded-lg border border-border bg-[#f8f9fb] p-1"><Button variant="ghost" size="sm" aria-pressed={!preview} onClick={()=>selectPreview(false)} className={!preview?"bg-white text-primary shadow-xs":"text-muted-foreground"}>Your data</Button><Button variant="ghost" size="sm" aria-pressed={preview} onClick={()=>selectPreview(true)} className={preview?"bg-white text-primary shadow-xs":"text-muted-foreground"}>Example preview</Button></div>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
        <CalendarDays size={16} className="text-muted-foreground"/>
        <NativeSelect value={range} aria-label="Date range" onChange={event=>setRange(Number(event.target.value) as AnalyticsRange)}><NativeSelectOption value={7}>Last 7 days</NativeSelectOption><NativeSelectOption value={30}>Last 30 days</NativeSelectOption><NativeSelectOption value={90}>Last 90 days</NativeSelectOption></NativeSelect>
        {!isBio && (preview ? <NativeSelect value={entity} aria-label={scope==="links"?"Select smart link":"Select campaign"} onChange={event=>{const id=event.target.value;setSelected(sampleEntities.find(item=>item.id===id)??ALL);}}><NativeSelectOption value="all">{scope==="links"?"All smart links":"All campaigns"}</NativeSelectOption>{sampleEntities.map(item=><NativeSelectOption key={item.id} value={item.id}>{item.label}</NativeSelectOption>)}</NativeSelect> : scope==="links" ? <AnalyticsLinkFilter key={refreshRevision} selected={selected} onChange={setSelected}/> : <AnalyticsCampaignFilter ownerKey={JSON.stringify([ownerKey,refreshRevision])} selected={selected} onChange={setSelected}/>)}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground"><input type="checkbox" role="switch" checked={includeBots} onChange={event=>setIncludeBots(event.target.checked)} className="size-4 accent-primary"/>Include known bots</label>
      </CardContent>
      <div className="border-t border-border bg-[#fafbfc] px-4 py-2.5 text-xs leading-5 text-muted-foreground sm:px-5">
        {preview ? "Illustrative data only · Not your actual performance. " : "Recorded requests, not unique people. "}
        {report ? `${formatReportDate(report.daily[0].date)} – ${formatReportDate(report.daily.at(-1)!.date)} · Asia/Kolkata.` : "Asia/Kolkata."}
        {!preview && " Today may be incomplete."}{scope==="campaigns" && " Campaign reports use current link membership."}
      </div>
    </Card>
    {!report ? query.status === "error" ? <Card className="py-5 shadow-none"><CardContent className="flex flex-col items-center gap-3 text-center"><p role="alert" className="text-sm font-medium">{query.message}</p><Button variant="outline" onClick={refresh}>Retry report</Button></CardContent></Card> : <BrandLoader label="Loading analytics report"/> : <>
      {live?.kind==="bio" && live.profileId===null && <Card className="py-4 shadow-none"><CardContent className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm">Claim your username to start collecting Bio page analytics.</p><Button onClick={()=>onNavigate("/dashboard/bio")}>Set up Bio page</Button></CardContent></Card>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metricCards.map(({label,value,detail,icon:Icon,color})=><Card key={label} className="gap-3 py-4 shadow-none"><CardHeader className="flex items-center justify-between gap-2 px-4"><CardTitle className="text-xs font-medium sm:text-sm">{label}</CardTitle><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${color}`}><Icon size={18}/></span></CardHeader><CardContent className="px-4"><p className="font-display text-3xl font-semibold leading-none tracking-tight tabular-nums">{typeof value==="number"?analyticsNumber.format(value):value}</p><p className="mt-2 text-[11px] leading-5 text-muted-foreground">{detail}</p></CardContent></Card>)}</div>
      <AnalyticsTrend points={report.daily} primaryLabel={primaryLabel} secondaryLabel={secondaryLabel} example={preview}/>
      <TrafficBreakdowns report={report} primary={primary} isBio={isBio} live={live}/>
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <RankingCard items={report.items} total={isBio?secondary:primary} isBio={isBio} unattributed={live?.kind==="bio"?live.unattributedClicks:0} onNavigate={()=>onNavigate(isBio?"/dashboard/bio":"/dashboard/links")}/>
        {live && live.kind!=="bio" ? <RoutingBreakdown funnel={live.deepLink}/> : <MetricList title={isBio?"Bio engagement":"App-routing breakdown"} description={isBio?"Views and clicks are separate recorded event types.":"Routing attempts are not confirmed app opens."} metrics={isBio?[{label:"Page views",value:primary},{label:"Block clicks",value:secondary},...(live?.kind==="bio"?[{label:"Known bot block clicks",value:live.knownBotBlockClicks}]:[])]:[{label:"Android intents",value:example?.androidIntent??0},{label:"iOS interstitials",value:example?.iosInterstitial??0},{label:"Direct web redirects",value:example?.web??0}]} note={isBio?"Clicks per view can exceed 100%. No views means no rate.":"No success percentage is inferred from example data."}/>}
      </div>
      {live?.kind==="bio" && <BioBlockTable report={live}/>}
      {live?.kind==="campaigns" && <CampaignMembers key={JSON.stringify([key,live.range.to,live.members.map(member=>member.id)])} report={live} filters={filters} ownerKey={ownerKey}/>}
    </>}
    <div className="flex flex-wrap items-center gap-2 text-[11px] leading-5 text-muted-foreground"><span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary"><BarChart3 size={14}/></span>Recorded requests are not unique people. Bot detection and geographic data are approximate.</div>
  </div>;
}
