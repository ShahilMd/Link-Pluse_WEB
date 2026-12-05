// Public bio renderer: no identity session, no creator-owned resource reads,
// and no server-side requests to creator-provided destinations.
const handlePattern = /^[a-z0-9_.]{3,30}$/;
const colorPattern = /^#[0-9a-f]{6}$/i;
const fonts = new Set(["inter", "space-grotesk", "dm-sans", "plus-jakarta-sans", "sora", "fraunces"]);
const styles = new Set(["filled", "outline", "soft-shadow", "hard-shadow", "glass"]);
const socialNames = { instagram:"Instagram", youtube:"YouTube", tiktok:"TikTok", x:"X", facebook:"Facebook", spotify:"Spotify", telegram:"Telegram", whatsapp:"WhatsApp", email:"Email", website:"Website" };
const socialGlyphs = {
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  youtube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none"/>',
  tiktok:'<path d="M14 3v12a4 4 0 1 1-4-4m4-8c0 3 2 5 5 5"/>',
  x:'<path d="M4 3h4l12 18h-4ZM20 3 4 21"/>',
  facebook:'<path d="M14 21v-9h3l.5-3H14V7c0-1 .5-2 2-2h2V2h-3c-3 0-5 2-5 5v2H7v3h3v9" fill="currentColor" stroke="none"/>',
  spotify:'<circle cx="12" cy="12" r="10"/><path d="M6 9c5-2 9-1 12 1M7 13c4-1.5 7-.5 10 1M9 16c3-1 5 0 7 1"/>',
  telegram:'<path d="m3 11 18-7-4 16-6-5-4 3v-5l10-6-8 7Z"/>',
  whatsapp:'<path d="M21 11.5a9 9 0 0 1-13.4 8L3 21l1.5-4.5A9 9 0 1 1 21 11.5Z"/><path d="M8 7c-1 3 3 8 6 9l2-2-3-2-1 1-2-2 1-1-2-3Z"/>',
  email:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  website:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/>',
};
function socialIcon(platform) {
  return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+socialGlyphs[platform]+'</svg>';
}

export const normalizeHandle = value => typeof value === "string" && handlePattern.test(value.toLowerCase()) ? value.toLowerCase() : null;
export function publicPageHandle(target) {
  const match = /^\/(?:@|u\/)([a-zA-Z0-9_.]{3,30})\/?(?:\?[^#\r\n]*)?$/.exec(target ?? "");
  return match ? normalizeHandle(match[1]) : null;
}
export function safePublicUrl(value, email = false) {
  if (typeof value !== "string" || value.length > 2048 || /[\u0000-\u0020\u007f]/.test(value)) return null;
  if (email && /^mailto:[^@?<>\s]+@[^@?<>\s]+\.[^@?<>\s]+$/i.test(value)) return value;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const txt = (value, max = 300) => typeof value === "string" ? value.slice(0, max) : "";
const object = value => value && typeof value === "object" && !Array.isArray(value);
const isId = value => Number.isSafeInteger(value) && value > 0;

export function parsePublicBio(value, handle) {
  if (!object(value) || value.username !== handle || typeof value.show_badge !== "boolean" || !Array.isArray(value.blocks) || value.blocks.length > 50 || !Array.isArray(value.social_icons) || value.social_icons.length > 8 || !object(value.theme) || !object(value.theme.css_variables) || !object(value.theme.button) || !object(value.theme.background)) throw new Error("Invalid public bio response");
  const theme = value.theme, vars = theme.css_variables;
  const keys = ["--lp-bg","--lp-text","--lp-btn-bg","--lp-btn-text","--lp-accent"];
  if (keys.some(key => typeof vars[key] !== "string" || !colorPattern.test(vars[key])) || !["0px","8px","12px","999px"].includes(vars["--lp-radius"]) || !fonts.has(theme.font) || !styles.has(theme.button.style) || !["none","grid"].includes(theme.background.pattern)) throw new Error("Invalid bio theme");
  const image = vars["--lp-bg-image"];
  if (image !== "none" && (typeof image !== "string" || !/^linear-gradient\(160deg, #[0-9a-f]{6}, #[0-9a-f]{6}\)$/i.test(image))) throw new Error("Invalid bio background");
  // Keep only explicitly validated CSS tokens; never interpolate arbitrary CSS.
  const tokens = Object.fromEntries([...keys,"--lp-radius","--lp-bg-image"].map(key => [key,vars[key]]));
  const ids = new Set();
  for (const block of value.blocks) {
    if (!object(block) || !isId(block.id) || ids.has(block.id) || !object(block.payload) || typeof block.type !== "string") throw new Error("Invalid bio block");
    ids.add(block.id);
  }
  const profile = Object.fromEntries(["display_name","bio","avatar_url","seo_title","seo_description"].map(key => [key,typeof value[key] === "string" ? value[key] : null]));
  return { ...profile, username:handle, show_badge:value.show_badge,
    social_icons:value.social_icons.filter(social=>object(social)&&Object.hasOwn(socialNames,social.platform)&&safePublicUrl(social.url,social.platform==="email")).map(({platform,url})=>({platform,url})),
    theme:{preset:theme.preset,background:{type:theme.background.type,from:theme.background.from,to:theme.background.to,pattern:theme.background.pattern},text:vars["--lp-text"],accent:vars["--lp-accent"],button:{style:theme.button.style,radius:theme.button.radius},font:theme.font,css_variables:tokens},
    blocks:value.blocks.map(({id,type,title,href,payload})=>({id,type,title:typeof title==="string"?title:null,href:safePublicUrl(href),payload})),
  };
}

export function videoEmbed(provider, value) {
  const safe = safePublicUrl(value);
  if (!safe) return null;
  const url = new URL(safe), host = url.hostname.toLowerCase();
  if (provider === "youtube") {
    let id = null;
    if (host === "youtu.be") id = url.pathname.split("/")[1];
    else if (["youtube.com","www.youtube.com","m.youtube.com"].includes(host)) {
      if(url.pathname === "/watch") id = url.searchParams.get("v");
      else id = /^\/(?:shorts|embed|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id ?? "") ? "https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1" : null;
  }
  if (provider === "instagram" && ["instagram.com","www.instagram.com"].includes(host)) {
    const match = /^\/(p|reel|tv)\/([a-zA-Z0-9_-]{1,64})\/?$/.exec(url.pathname);
    return match ? "https://www.instagram.com/"+match[1]+"/"+match[2]+"/embed/" : null;
  }
  if (provider === "tiktok" && ["tiktok.com","www.tiktok.com","m.tiktok.com"].includes(host)) {
    const id = /^\/@[^/]+\/video\/([0-9]{1,25})\/?$/.exec(url.pathname)?.[1];
    return id ? "https://www.tiktok.com/player/v1/"+id : null;
  }
  return null;
}

function anchor(href, inner, id, className = "bio-button") {
  return '<a class="'+className+'" href="'+esc(href)+'" rel="noopener" referrerpolicy="strict-origin"'+(id ? ' data-bio-block="'+id+'"' : "")+'>'+inner+'</a>';
}
function image(src, alt, className, eager = false) {
  return '<img class="'+className+'" src="'+esc(src)+'" alt="'+esc(alt)+'" decoding="async" '+(eager?'fetchpriority="high"':'loading="lazy"')+' referrerpolicy="no-referrer">';
}
function socials(page, id) {
  const items = page.social_icons.flatMap(social => {
    if(!object(social) || !Object.hasOwn(socialNames,social.platform)) return [];
    const href = safePublicUrl(social.url, social.platform === "email");
    return href ? [anchor(href,socialIcon(social.platform)+'<span class="bio-sr-only">'+socialNames[social.platform]+'</span>',id,"bio-social")] : [];
  });
  return items.length ? '<nav class="bio-socials" aria-label="Social profiles">'+items.join("")+'</nav>' : "";
}
function renderBlock(block, page) {
  const p=block.payload, id=block.id, href=safePublicUrl(block.href);
  switch (block.type) {
    case "link": case "smart_link_ref": {
      if(!href) return "";
      const thumbnail = safePublicUrl(p.thumbnail);
      return anchor(href,(thumbnail ? image(thumbnail,"","bio-thumbnail") : '<span class="bio-link-symbol" aria-hidden="true">↗</span>')+'<span class="bio-link-title">'+esc(txt(block.title,120)||"Open link")+'</span><span aria-hidden="true">↗</span>',id,"bio-button"+(p.style==="featured"?" bio-featured":""));
    }
    case "header": return '<h2 class="bio-heading">'+esc(txt(p.text,120))+'</h2>';
    case "text": return '<p class="bio-text">'+esc(txt(p.text))+'</p>';
    case "image": {
      const src=safePublicUrl(p.image_url);
      if(!src) return "";
      const content=image(src,txt(p.alt),"bio-image"), destination=safePublicUrl(p.link_url);
      return destination ? anchor(destination,content,id,"bio-image-link") : content;
    }
    case "video_embed": {
      const url=safePublicUrl(p.video_url), provider=p.provider;
      if(!url || !["youtube","instagram","tiktok"].includes(provider)) return "";
      const embed=videoEmbed(provider,url), title=socialNames[provider]+" video";
      // The iframe is created only on explicit activation; the actual link
      // always works without JS or when the provider refuses embeddings.
      return '<div class="bio-video">'+anchor(url,'<span class="bio-play" aria-hidden="true">▶</span><span>Watch '+esc(title)+'</span>',id,"bio-button bio-video-facade")+(embed?'<button type="button" class="bio-embed-trigger" data-bio-block="'+id+'" data-embed="'+esc(embed)+'" data-video-title="'+esc(title)+'" hidden>Play here</button><div class="bio-player" hidden></div>':"")+'</div>';
    }
    case "social_icons": return socials(page,id);
    case "divider": return '<hr class="bio-divider">';
    default: return ""; // Forward-compatible: unknown block types never inject markup.
  }
}
function shell({ title, description, canonical, avatar, body, published = false }) {
  const meta = (key,content,property=false) => '<meta '+(property?'property':'name')+'="'+key+'" content="'+esc(content)+'">';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title>'+meta("description",description)+meta("robots",published?"index, follow":"noindex, nofollow")+
    (published?meta("og:title",title,true)+meta("og:description",description,true)+meta("og:type","website",true)+meta("og:url",canonical,true)+meta("twitter:card",avatar?"summary_large_image":"summary")+meta("twitter:title",title)+meta("twitter:description",description)+(avatar?meta("og:image",avatar,true)+meta("twitter:image",avatar):"")+'<link rel="canonical" href="'+esc(canonical)+'">':"")+
    '<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/bio-public.css">'+(published?'<script src="/bio-public.js" defer></script>':"")+'</head><body>'+body+'</body></html>';
}
export function renderPublicBio(page, origin) {
  const name=txt(page.display_name,60)||"@"+page.username, bio=txt(page.bio,160), avatar=safePublicUrl(page.avatar_url);
  const style=Object.entries(page.theme.css_variables).map(([key,value])=>key+":"+value).join(";");
  const content=page.blocks.map(block=>renderBlock(block,page)).join("");
  const headerSocials=page.blocks.some(block=>block.type==="social_icons")?"":socials(page);
  return shell({title:txt(page.seo_title,70)||name+" | LinkPulse",description:txt(page.seo_description,160)||bio||"Discover "+name+"'s links.",canonical:origin+"/@"+page.username,avatar,published:true,
    body:'<main class="bio-page" data-bio-username="'+esc(page.username)+'" data-font="'+esc(page.theme.font)+'" data-button-style="'+esc(page.theme.button.style)+'" data-pattern="'+esc(page.theme.background.pattern)+'" style="'+esc(style)+'"><div class="bio-content"><header class="bio-profile"><div class="bio-avatar"><span aria-hidden="true">'+esc(name.replace(/^@/,"").slice(0,1).toUpperCase())+'</span>'+(avatar?image(avatar,"","bio-avatar-image",true):"")+'</div><h1>'+esc(name)+'</h1><p class="bio-handle">@'+esc(page.username)+'</p>'+(bio?'<p class="bio-description">'+esc(bio)+'</p>':"")+headerSocials+'</header><section class="bio-blocks" aria-label="Creator links">'+content+'</section>'+(page.show_badge?'<footer class="bio-footer"><a href="/"><img src="/logo.svg" alt="" width="22" height="22">Made with LinkPulse</a></footer>':"")+'</div></main>'});
}
export function renderPublicError(status) {
  const missing=status===404, title=missing?"This page isn’t here":"This page is temporarily unavailable";
  return shell({title:title+" | LinkPulse",description:title,body:'<main class="bio-error"><img src="/logo.svg" width="52" height="52" alt="LinkPulse"><p class="bio-error-code">'+status+'</p><h1>'+title+'</h1><p>'+(missing?"The link may be incorrect, or this creator hasn’t published their page yet.":"Please try again in a moment.")+'</p><a class="bio-error-action" href="'+(missing?"/signup":"")+'">'+(missing?"Create your own LinkPulse page":"Try again")+'</a><a href="/">Back to LinkPulse</a></main>'});
}
export async function loadPublicBio(config, username) {
  const upstream=await fetch(config.apiBaseURL+"/api/v1/public/bio/"+username,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(10000),redirect:"error",cache:"no-store"});
  if(upstream.status===404) { await upstream.body?.cancel(); return null; }
  if(!upstream.ok || !upstream.headers.get("content-type")?.includes("application/json")) { await upstream.body?.cancel(); throw new Error("Public bio unavailable"); }
  return parsePublicBio(await upstream.json(),username);
}
export async function handlePublicPage(req,res,config) {
  const username=publicPageHandle(req.url);
  let status=404, html;
  if(username) {
    const canonical = "/@" + username;
    const queryIndex = req.url.indexOf("?");
    const rawPath = queryIndex < 0 ? req.url : req.url.slice(0,queryIndex);
    if(rawPath !== canonical) {
      res.writeHead(301,{"Location":canonical+(queryIndex < 0 ? "" : req.url.slice(queryIndex)),"Cache-Control":"no-store"});
      return res.end();
    }
    try {
      const page=await loadPublicBio(config,username);
      if(page) {html=renderPublicBio(page,config.frontendOrigin);status=200;}
    } catch {status=503;}
  }
  if(!html) html=renderPublicError(status);
  res.writeHead(status,{
    "Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin",
    "Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: http:; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://www.instagram.com https://www.tiktok.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    ...(status===503?{"Retry-After":"30"}:{}),
  });
  res.end(req.method==="HEAD"?undefined:html);
}
