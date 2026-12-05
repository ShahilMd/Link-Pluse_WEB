import { useState, type CSSProperties } from "react";
import { ArrowUpRight, AtSign, Globe2, Image as ImageIcon, Link2, Mail, Monitor, Play, Smartphone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBioTheme, type BioTheme } from "./bio-themes";
import type { BioBlock, BioDraft, SocialPlatform } from "./bio-model";
import { PlatformIcon } from "../Icons";
import type { Platform } from "@/config";
import "./bio-phone-mockup.css";

function themeButton(theme: BioTheme): CSSProperties {
  const radius = { none: 0, sm: 6, md: 12, full: 999 }[theme.button_radius];
  return {
    backgroundColor: theme.button_bg, color: theme.button_text, borderRadius: radius,
    border: `1px solid ${theme.button_style === "outline" ? theme.button_text : "transparent"}`,
    boxShadow: theme.button_style === "hard-shadow" ? `3px 3px 0 ${theme.accent}` : theme.button_style === "soft-shadow" ? "0 4px 12px #0003" : undefined,
    opacity: theme.button_style === "glass" ? 0.92 : 1,
  };
}

const socialPlatforms: Partial<Record<SocialPlatform, Platform>> = {
  instagram: "Instagram", youtube: "YouTube", tiktok: "TikTok", x: "X",
  spotify: "Spotify", telegram: "Telegram", whatsapp: "WhatsApp",
};
function SocialRow({ draft }: { draft: BioDraft }) {
  return <div className="flex flex-wrap justify-center gap-2">{draft.socials.length ? draft.socials.map(social => {
    const platform = socialPlatforms[social.platform];
    return <span key={social.id} title={social.platform} aria-label={social.platform} className="grid size-8 place-items-center rounded-full border border-white/30 bg-white text-[#202633]">{platform ? <PlatformIcon name={platform} size={17}/> : social.platform === "email" ? <Mail size={15}/> : social.platform === "facebook" ? <span className="text-lg font-bold text-[#1877f2]">f</span> : <Globe2 size={15}/>}</span>;
  }) : <span className="text-[11px] opacity-70">Social icons will appear here</span>}</div>;
}

function PreviewBlock({ block, theme, draft }: { block: BioBlock; theme: BioTheme; draft: BioDraft }) {
  switch (block.type) {
    case "smart_link_ref":
    case "link": return <div style={themeButton(theme)} className={`flex min-h-11 items-center gap-2 px-3 py-2 text-left text-[12px] font-semibold ${block.type === "link" && block.style === "featured" ? "min-h-16" : ""}`}><Link2 size={15} className="shrink-0"/><span className="min-w-0 flex-1 break-words">{block.title || "Your link title"}</span><ArrowUpRight size={14} className="shrink-0"/></div>;
    case "header": return <h3 className="break-words pt-2 text-[14px] font-semibold">{block.text || "Section heading"}</h3>;
    case "text": return <p className="break-words whitespace-pre-wrap text-[12px] leading-5">{block.text || "Your text goes here."}</p>;
    case "image": return <div style={themeButton(theme)} className="flex min-h-[88px] flex-col items-center justify-center gap-2 px-3 py-3 text-xs"><ImageIcon size={23}/><span className="break-words text-center">{block.alt || "Image preview"}</span><span className="text-[9px] opacity-70">Media not loaded</span></div>;
    case "video_embed": return <div style={themeButton(theme)} className="flex min-h-[84px] flex-col items-center justify-center gap-2 px-3 py-3 text-xs"><span className="grid size-9 place-items-center rounded-full border border-current/35"><Play size={17}/></span><span className="capitalize">{block.provider} video</span><span className="text-[9px] opacity-70">Embed placeholder</span></div>;
    case "social_icons": return <SocialRow draft={draft}/>;
    case "divider": return <hr className="my-2 w-full border-0 border-t border-current/25"/>;
  }
}

export function BioPagePreview({ draft, themes }: { draft: BioDraft; themes?: BioTheme[] }) {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const theme = getBioTheme(draft.preset, themes);
  const visible = draft.blocks.filter(block => block.is_visible);
  const bg = theme.background_to ? `linear-gradient(160deg,${theme.background_from},${theme.background_to})` : theme.background_from;
  const screen = (
    <div style={{ background: bg, color: theme.text, fontFamily: "var(--font-primary)" }} className={`relative flex flex-col items-center overflow-hidden px-4 pb-5 text-center ${device === "mobile" ? "min-h-full pt-12" : "min-h-[420px] rounded-[7px] pt-9"}`}>
      {theme.pattern === "grid" && <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-15 [background-image:linear-gradient(#ffffff44_1px,transparent_1px),linear-gradient(90deg,#ffffff44_1px,transparent_1px)] [background-size:20px_20px]" />}
      <div className="relative flex w-full max-w-[350px] flex-1 flex-col items-center">
        <span style={{ backgroundColor: theme.button_bg, color: theme.button_text }} className="grid size-[60px] shrink-0 place-items-center rounded-full border-2 border-white/35 text-xl font-semibold">{draft.display_name.trim() ? draft.display_name.trim().slice(0, 1).toUpperCase() : <UserRound size={28}/>}</span>
        {draft.avatar_url && <span className="mt-1 text-[9px] opacity-70">Avatar URL configured</span>}
        <h2 className="mt-3 max-w-full break-words font-display text-[18px] font-semibold tracking-tight">{draft.display_name || "Your name"}</h2>
        <p className="mt-1 flex items-center justify-center gap-0.5 text-[11px] opacity-80"><AtSign size={10}/>{draft.username || "username"}</p>
        <p className="mt-3 max-w-full break-words whitespace-pre-wrap text-[12px] leading-5">{draft.bio || "A little about you and what you create."}</p>
        {!!draft.socials.length && !draft.blocks.some(block => block.type === "social_icons") && <div className="mt-3"><SocialRow draft={draft}/></div>}
        <div className="mt-5 flex w-full flex-col gap-2.5">
          {visible.length ? visible.map(block => <PreviewBlock key={block.id} block={block} theme={theme} draft={draft}/>) : <div className="rounded-lg border border-dashed border-current/30 px-3 py-5 text-[11px] opacity-75">Add blocks to build your page.</div>}
        </div>
        <span className="mt-auto pt-8 text-[10px] font-semibold opacity-80">Made with LinkPulse</span>
      </div>
    </div>
  );
  return (
    <Card className="gap-4 py-5 shadow-none xl:sticky xl:top-5">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5">
        <div><CardTitle className="font-display text-base tracking-[-0.025em]">Live preview</CardTitle><CardDescription className="mt-1.5 text-xs">Your changes appear here instantly.</CardDescription></div>
        <div role="group" aria-label="Preview device" className="flex items-center gap-1 rounded-lg border border-border bg-[#f8f9fb] p-1">
          <Button variant="ghost" size="icon-sm" aria-label="Mobile preview" aria-pressed={device === "mobile"} className={device === "mobile" ? "bg-white text-primary shadow-xs" : "text-muted-foreground"} onClick={() => setDevice("mobile")}><Smartphone /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="Desktop preview" aria-pressed={device === "desktop"} className={device === "desktop" ? "bg-white text-primary shadow-xs" : "text-muted-foreground"} onClick={() => setDevice("desktop")}><Monitor /></Button>
        </div>
      </CardHeader>
      <CardContent className="px-4 sm:px-5">
        <div className="rounded-lg border border-border bg-[#f4f6fa] p-3 sm:p-5">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2 text-[11px] text-muted-foreground"><span className="flex min-w-0 items-center gap-1 truncate"><Globe2 size={13} className="shrink-0"/> /@{draft.username.trim() || "username"}</span><Badge variant="outline" className="bg-white">Draft</Badge></div>
          {device === "mobile" ? (
            <div className="mockup-phone bio-phone-preview mx-auto shadow-[0_10px_28px_#19263b1f]">
              <div className="mockup-phone-camera" aria-hidden="true" />
              <div className="mockup-phone-display">
                <div role="region" aria-label="Scrollable mobile bio preview" tabIndex={0} className="h-full min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {screen}
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-full overflow-hidden rounded-[12px] border-[5px] border-[#202633] bg-[#202633] shadow-[0_10px_28px_#19263b1f]">
              {screen}
            </div>
          )}
        </div>
        <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">Local design preview only. External images and video embeds are not fetched; fonts use available fallbacks.</p>
      </CardContent>
    </Card>
  );
}
