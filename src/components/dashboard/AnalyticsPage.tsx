import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpRight, BarChart3, Bot, CalendarDays, Eye, Globe2, Link2, MousePointerClick, Smartphone, TrendingUp, UsersRound, Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { AnalyticsTrend } from "./AnalyticsTrend";
import { exampleAnalyticsCsv, formatSampleDate, getExampleAnalytics, percent, SAMPLE_CAMPAIGNS, SAMPLE_LINKS, type AnalyticsFilters, type AnalyticsRange, type AnalyticsScope, type Breakdown } from "./analytics-model";

const number = new Intl.NumberFormat("en");
const scopes: { id: AnalyticsScope; label: string; icon: typeof Link2 }[] = [
  {id:"links",label:"Smart links",icon:Link2},
  {id:"bio",label:"Bio page",icon:Smartphone},
  {id:"campaigns",label:"Campaigns",icon:Workflow},
];

function BreakdownCard({ title, description, icon, rows, total }: { title: string; description: string; icon: ReactNode; rows?: Breakdown[]; total: number }) {
  return <Card className="gap-4 py-5 shadow-none">
    <CardHeader className="gap-2 px-4 sm:px-5"><div className="flex items-center gap-2"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary">{icon}</span><CardTitle className="font-display text-base tracking-tight">{title}</CardTitle></div><CardDescription className="text-xs leading-5">{description}</CardDescription></CardHeader>
    <CardContent className="space-y-3 px-4 sm:px-5">
      {rows?.length ? rows.map((row,index)=><div key={row.label} className="space-y-1.5"><div className="flex items-center justify-between gap-2 text-xs"><span className="min-w-0 truncate font-medium">{row.label}</span><span className="shrink-0 text-muted-foreground tabular-nums">{number.format(row.value)} · {percent(row.value,total)}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#edf0f5]" aria-hidden="true"><div className="h-full rounded-full" style={{width:`${total?row.value/total*100:0}%`,backgroundColor:["#255de8","#7898ed","#a2b9f2","#c3d1f0"][index%4]}}/></div></div>) : <div className="flex min-h-[114px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-[#fafbfc] p-3 text-center"><p className="text-xs font-medium">No reporting data available</p><p className="mt-1 text-[11px] text-muted-foreground">Awaiting analytics connection</p></div>}
    </CardContent>
  </Card>;
}

export function AnalyticsPage({onNavigate, defaultRange = 30, defaultIncludeBots = false}: {onNavigate:(path:string)=>void; defaultRange?: AnalyticsRange; defaultIncludeBots?: boolean}) {
  const [preview,setPreview] = useState(false);
  const [scope,setScope] = useState<AnalyticsScope>("links");
  const [range,setRange] = useState<AnalyticsRange>(defaultRange);
  const [entity,setEntity] = useState("all");
  const [includeBots,setIncludeBots] = useState(defaultIncludeBots);
  const filters: AnalyticsFilters = {scope,range,entity,includeBots};
  const report = useMemo(()=>preview?getExampleAnalytics({scope,range,entity,includeBots}):undefined,[preview,scope,range,entity,includeBots]);
  const isBio = scope==="bio";
  const primaryLabel = isBio?"Page views":"Recorded clicks";
  const secondaryLabel = isBio?"Block clicks":"App-routing attempts";
  const primary = report?.primary ?? 0;
  const secondary = report?.secondary ?? 0;
  const metricCards = [
    {label:primaryLabel,value:report?number.format(primary):"—",detail:includeBots?"Includes known bots":"Known bots excluded",icon:isBio?Eye:MousePointerClick,color:"bg-[#edf3ff] text-primary"},
    {label:secondaryLabel,value:report?number.format(secondary):"—",detail:isBio?"Recorded bio block interactions":"Android intents + iOS interstitials",icon:isBio?Link2:Smartphone,color:"bg-[#edf7f4] text-[#317c60]"},
    {label:isBio?"Views → clicks rate":"Direct web redirects",value:report?(isBio?`${primary?((secondary/primary)*100).toFixed(1):"0.0"}%`:number.format(report.web)):"—",detail:isBio?"Block clicks divided by views":"Requests routed directly to web",icon:isBio?TrendingUp:Globe2,color:"bg-[#f3effc] text-[#7754b3]"},
    {label:isBio?"Known bot views":"Known bot clicks",value:report?number.format(report.knownBots):"—",detail:includeBots?"Included in the totals":"Excluded from headline totals",icon:Bot,color:"bg-[#fff6e6] text-[#9a6419]"},
  ];
  const entities = scope==="links"?SAMPLE_LINKS:SAMPLE_CAMPAIGNS;
  function changeScope(value: AnalyticsScope) {setScope(value);setEntity("all");}
  function selectPreview(value: boolean) {setPreview(value);setEntity("all");}
  function exportCsv() {
    if (!report) return;
    const url=URL.createObjectURL(new Blob([exampleAnalyticsCsv(filters,report)],{type:"text/csv;charset=utf-8;"}));
    const anchor=document.createElement("a");
    anchor.href=url;anchor.download=`linkpulse-example-${scope}-${range}d.csv`;
    document.body.append(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast.success("Example report prepared","The CSV contains illustrative data only.");
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">Creator insights</span><Badge variant="outline" className={preview?"border-[#d8e4ff] bg-[#f5f8ff] text-primary":""}>{preview?"Example data":"Not connected"}</Badge></div><h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">Analytics</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Understand where your audience comes from and what inspires their next click.</p></div>
      <Button variant="outline" disabled={!preview} onClick={exportCsv}><ArrowDownToLine/>{preview?"Export example CSV":"Export CSV"}</Button>
    </div>
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
        <div role="group" aria-label="Analytics sections" className="flex flex-wrap gap-1">
          {scopes.map(({id,label,icon:Icon})=><Button key={id} variant="ghost" size="sm" aria-pressed={scope===id} onClick={()=>changeScope(id)} className={scope===id?"bg-[#edf3ff] text-primary":"text-muted-foreground"}><Icon/>{label}</Button>)}
        </div>
        <div role="group" aria-label="Analytics data source" className="flex gap-1 rounded-lg border border-border bg-[#f8f9fb] p-1">
          <Button variant="ghost" size="sm" aria-pressed={!preview} onClick={()=>selectPreview(false)} className={!preview?"bg-white text-primary shadow-xs":"text-muted-foreground"}>Your data</Button>
          <Button variant="ghost" size="sm" aria-pressed={preview} onClick={()=>selectPreview(true)} className={preview?"bg-white text-primary shadow-xs":"text-muted-foreground"}>Example preview</Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
        <CalendarDays size={16} className="text-muted-foreground"/>
        <NativeSelect value={range} aria-label="Date range" onChange={event=>setRange(Number(event.target.value) as AnalyticsRange)}><NativeSelectOption value={7}>Last 7 days</NativeSelectOption><NativeSelectOption value={30}>Last 30 days</NativeSelectOption><NativeSelectOption value={90}>Last 90 days</NativeSelectOption></NativeSelect>
        {!isBio && <NativeSelect value={entity} aria-label={scope==="links"?"Select smart link":"Select campaign"} onChange={event=>setEntity(event.target.value)}><NativeSelectOption value="all">{scope==="links"?"All smart links":"All campaigns"}</NativeSelectOption>{preview&&entities.map(item=><NativeSelectOption key={item.id} value={item.id}>{item.label}</NativeSelectOption>)}</NativeSelect>}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground"><input type="checkbox" role="switch" checked={includeBots} onChange={event=>setIncludeBots(event.target.checked)} className="size-4 accent-primary"/>Include known bots</label>
      </CardContent>
      {preview?<div className="border-t border-border bg-[#f5f8ff] px-4 py-2.5 text-xs leading-5 text-primary sm:px-5">Illustrative data only · {report&&formatSampleDate(report.daily[0].date)} – Nov 30, 2026 · Asia/Kolkata. These numbers are not your actual performance.{scope==="campaigns" && " Campaign grouping uses current link membership."}</div>:<div className="border-t border-border bg-[#fafbfc] px-4 py-2.5 text-xs leading-5 text-muted-foreground sm:px-5">Live reporting is not connected yet. Empty metrics are shown as unavailable, not zero.</div>}
    </Card>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metricCards.map(({label,value,detail,icon:Icon,color})=><Card key={label} className="gap-3 py-4 shadow-none"><CardHeader className="flex items-center justify-between gap-2 px-4"><CardTitle className="text-xs font-medium sm:text-sm">{label}</CardTitle><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${color}`}><Icon size={18}/></span></CardHeader><CardContent className="px-4"><p className="font-display text-3xl font-semibold leading-none tracking-tight tabular-nums" aria-label={!preview?"Data unavailable":undefined}>{value}</p><p className="mt-2 text-[11px] leading-5 text-muted-foreground">{detail}</p></CardContent></Card>)}
    </div>

    <AnalyticsTrend points={report?.daily} primaryLabel={primaryLabel} secondaryLabel={secondaryLabel} onPreview={()=>selectPreview(true)}/>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <BreakdownCard title="Source apps" icon={<UsersRound size={17}/>} description={`Where your ${isBio?"page views":"recorded clicks"} came from.`} rows={report?.sources} total={primary}/>
      <BreakdownCard title="Referrers" icon={<Link2 size={17}/>} description="Recorded referring host, or direct/unknown." rows={report?.referrers} total={primary}/>
      <BreakdownCard title="Devices" icon={<Smartphone size={17}/>} description="Device categories, not unique people." rows={report?.devices} total={primary}/>
      <BreakdownCard title="Countries" icon={<Globe2 size={17}/>} description="Approximate country from available infrastructure data." rows={report?.countries} total={primary}/>
    </div>

    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-4 sm:px-5"><div><CardTitle className="font-display text-base tracking-tight">{isBio?"Top bio blocks":"Top smart links"}</CardTitle><CardDescription className="mt-1.5 text-xs">{isBio?"Recorded block clicks":"Recorded clicks by destination"}</CardDescription></div><Button variant="ghost" size="sm" className="text-primary" onClick={()=>onNavigate(isBio?"/dashboard/bio":"/dashboard/links")}>Manage {isBio?"bio":"links"}<ArrowUpRight/></Button></CardHeader>
        <Table className="min-w-[300px]" aria-label={isBio?"Top bio blocks":"Top smart links"}><TableHeader className="bg-[#fafbfc]"><TableRow className="hover:bg-transparent"><TableHead className="px-4 text-xs text-muted-foreground">{isBio?"Block":"Link"}</TableHead><TableHead className="text-right text-xs text-muted-foreground">Clicks</TableHead><TableHead className="pr-4 text-right text-xs text-muted-foreground">Share</TableHead></TableRow></TableHeader><TableBody>{report?.items.map(item=><TableRow key={item.label}><TableCell className="max-w-[180px] truncate px-4 py-3.5 text-xs font-medium">{item.label}</TableCell><TableCell className="text-right text-xs tabular-nums">{number.format(item.value)}</TableCell><TableCell className="pr-4 text-right text-xs text-muted-foreground">{percent(item.value,isBio?secondary:primary)}%</TableCell></TableRow>)}</TableBody></Table>
        {!report&&<CardContent className="flex min-h-[110px] flex-col items-center justify-center gap-2 px-4 py-5 text-center"><BarChart3 size={22} className="text-primary"/><p className="text-xs font-medium">No live rankings yet</p><p className="text-[11px] text-muted-foreground">Real rankings will come from your analytics data.</p></CardContent>}
      </Card>
      <Card className="gap-4 py-5 shadow-none">
        <CardHeader className="px-4 sm:px-5"><CardTitle className="font-display text-base tracking-tight">{isBio?"Bio engagement":"App-routing breakdown"}</CardTitle><CardDescription className="mt-1 text-xs leading-5">{isBio?"Views and clicks are separate recorded event types.":"Routing attempts are not confirmation that the app opened."}</CardDescription></CardHeader>
        <CardContent className="space-y-3 px-4 sm:px-5">
          {report?(isBio?[{label:"Page views",value:primary},{label:"Block clicks",value:secondary}]:[{label:"Android intents",value:report.androidIntent},{label:"iOS interstitials",value:report.iosInterstitial},{label:"Direct web redirects",value:report.web}]).map(item=><div key={item.label} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2.5"><span className="text-xs font-medium">{item.label}</span><span className="font-display text-base font-semibold tabular-nums">{number.format(item.value)}</span></div>):<div className="rounded-lg border border-dashed border-border bg-[#fafbfc] p-4 text-center text-xs text-muted-foreground">Awaiting event reporting</div>}
          <p className="text-[11px] leading-5 text-muted-foreground">{isBio?"A viewer can click more than one block, so this is not a unique-visitor conversion rate.":"App-opening success estimates require separate funnel beacons. No success percentage is inferred here."}</p>
        </CardContent>
      </Card>
    </div>
    <div className="flex flex-wrap items-center gap-2 text-[11px] leading-5 text-muted-foreground"><span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary"><ActivityIcon/></span>Recorded requests are not unique people. Bot detection and geographic data are approximate.</div>
  </div>;
}
function ActivityIcon(){return <BarChart3 size={14}/>;}
