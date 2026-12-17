// Public bio response validation, HTTP, and document metadata.
import {
  esc,
  txt,
  object,
  isSocialPlatform,
  safePublicUrl,
  parsePresentationTheme,
  renderBioContent,
} from "./bio-presentation.mjs";
export { videoEmbed, safePublicUrl } from "./bio-presentation.mjs";

const handlePattern = /^[a-z0-9_.]{3,30}$/;
const isId = (value) => Number.isSafeInteger(value) && value > 0;
export const normalizeHandle = (value) =>
  typeof value === "string" && handlePattern.test(value.toLowerCase()) ? value.toLowerCase() : null;
export function publicPageHandle(target) {
  const match = /^\/(?:@|u\/)([a-zA-Z0-9_.]{3,30})\/?(?:\?[^#\r\n]*)?$/.exec(target ?? "");
  return match ? normalizeHandle(match[1]) : null;
}
export function parsePublicBio(value, handle) {
  if (
    !object(value) ||
    value.username !== handle ||
    typeof value.show_badge !== "boolean" ||
    !Array.isArray(value.blocks) ||
    value.blocks.length > 50 ||
    !Array.isArray(value.social_icons) ||
    value.social_icons.length > 8 ||
    !object(value.theme) ||
    !object(value.theme.css_variables) ||
    !object(value.theme.button) ||
    !object(value.theme.background)
  ) {
    throw new Error("Invalid public bio response");
  }
  const theme = parsePresentationTheme(value.theme);
  const ids = new Set();
  for (const block of value.blocks) {
    if (
      !object(block) ||
      !isId(block.id) ||
      ids.has(block.id) ||
      !object(block.payload) ||
      typeof block.type !== "string"
    ) {
      throw new Error("Invalid bio block");
    }
    ids.add(block.id);
  }
  const profile = Object.fromEntries(
    ["display_name", "bio", "avatar_url", "seo_title", "seo_description"].map((key) => [
      key,
      typeof value[key] === "string" ? value[key] : null,
    ]),
  );
  return {
    ...profile,
    header: object(value.header) ? value.header : null,
    username: handle,
    show_badge: value.show_badge,
    social_icons: value.social_icons
      .filter(
        (social) =>
          object(social) &&
          isSocialPlatform(social.platform) &&
          safePublicUrl(social.url, social.platform === "email"),
      )
      .map(({ platform, url }) => ({ platform, url })),
    theme,
    blocks: value.blocks.map(({ id, type, title, href, payload }) => ({
      id,
      type,
      title: typeof title === "string" ? title : null,
      href: safePublicUrl(href),
      payload,
    })),
  };
}

function shell({ title, description, canonical, avatar, body, published = false }) {
  const meta = (key, content, property = false) =>
    "<meta " + (property ? "property" : "name") + '="' + key + '" content="' + esc(content) + '">';
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    esc(title) +
    "</title>" +
    meta("description", description) +
    meta("robots", published ? "index, follow" : "noindex, nofollow") +
    (published
      ? meta("og:title", title, true) +
        meta("og:description", description, true) +
        meta("og:type", "website", true) +
        meta("og:url", canonical, true) +
        meta("twitter:card", avatar ? "summary_large_image" : "summary") +
        meta("twitter:title", title) +
        meta("twitter:description", description) +
        (avatar ? meta("og:image", avatar, true) + meta("twitter:image", avatar) : "") +
        '<link rel="canonical" href="' +
        esc(canonical) +
        '">'
      : "") +
    '<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/bio-public.css">' +
    (published ? '<script src="/bio-public.js" defer></script>' : "") +
    "</head><body>" +
    body +
    "</body></html>"
  );
}
export function renderPublicBio(page, origin) {
  const name = txt(page.display_name, 60) || "@" + page.username,
    bio = txt(page.bio, 160),
    avatar = safePublicUrl(page.avatar_url);
  return shell({
    title: txt(page.seo_title, 70) || name + " | LinkPulse",
    description: txt(page.seo_description, 160) || bio || "Discover " + name + "'s links.",
    canonical: origin + "/@" + page.username,
    avatar,
    published: true,
    body: renderBioContent(page),
  });
}
export function renderPublicError(status) {
  const missing = status === 404,
    title = missing ? "This page isn’t here" : "This page is temporarily unavailable";
  return shell({
    title: title + " | LinkPulse",
    description: title,
    body:
      '<main class="bio-error"><img src="/logo.svg" width="52" height="52" alt="LinkPulse"><p class="bio-error-code">' +
      status +
      "</p><h1>" +
      title +
      "</h1><p>" +
      (missing
        ? "The link may be incorrect, or this creator hasn’t published their page yet."
        : "Please try again in a moment.") +
      '</p><a class="bio-error-action" href="' +
      (missing ? "/signup" : "") +
      '">' +
      (missing ? "Create your own LinkPulse page" : "Try again") +
      '</a><a href="/">Back to LinkPulse</a></main>',
  });
}
export async function loadPublicBio(config, username) {
  const upstream = await fetch(config.apiBaseURL + "/api/v1/public/bio/" + username, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
    redirect: "error",
    cache: "no-store",
  });
  if (upstream.status === 404) {
    await upstream.body?.cancel();
    return null;
  }
  if (!upstream.ok || !upstream.headers.get("content-type")?.includes("application/json")) {
    await upstream.body?.cancel();
    throw new Error("Public bio unavailable");
  }
  return parsePublicBio(await upstream.json(), username);
}
export async function handlePublicPage(req, res, config) {
  const username = publicPageHandle(req.url);
  let status = 404,
    html;
  if (username) {
    const canonical = "/@" + username;
    const queryIndex = req.url.indexOf("?");
    const rawPath = queryIndex < 0 ? req.url : req.url.slice(0, queryIndex);
    if (rawPath !== canonical) {
      res.writeHead(301, {
        Location: canonical + (queryIndex < 0 ? "" : req.url.slice(queryIndex)),
        "Cache-Control": "no-store",
      });
      return res.end();
    }
    try {
      const page = await loadPublicBio(config, username);
      if (page) {
        html = renderPublicBio(page, config.frontendOrigin);
        status = 200;
      }
    } catch {
      status = 503;
    }
  }
  if (!html) {
    html = renderPublicError(status);
  }
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy":
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: http:; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://www.instagram.com https://www.tiktok.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    ...(status === 503 ? { "Retry-After": "30" } : {}),
  });
  res.end(req.method === "HEAD" ? undefined : html);
}
