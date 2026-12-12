// Shared presentation only. No requests, authentication, document scripts or analytics.
const colorPattern = /^#[0-9a-f]{6}$/i;
const fonts = new Set([
  "inter",
  "space-grotesk",
  "dm-sans",
  "plus-jakarta-sans",
  "sora",
  "fraunces",
]);
const styles = new Set(["filled", "outline", "soft-shadow", "hard-shadow", "glass"]);
const socialNames = {
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  x: "X",
  facebook: "Facebook",
  spotify: "Spotify",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  email: "Email",
  website: "Website",
};
const socialGlyphs = {
  instagram:
    '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  youtube:
    '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M14 3v12a4 4 0 1 1-4-4m4-8c0 3 2 5 5 5"/>',
  x: '<path d="M4 3h4l12 18h-4ZM20 3 4 21"/>',
  facebook:
    '<path d="M14 21v-9h3l.5-3H14V7c0-1 .5-2 2-2h2V2h-3c-3 0-5 2-5 5v2H7v3h3v9" fill="currentColor" stroke="none"/>',
  spotify:
    '<circle cx="12" cy="12" r="10"/><path d="M6 9c5-2 9-1 12 1M7 13c4-1.5 7-.5 10 1M9 16c3-1 5 0 7 1"/>',
  telegram: '<path d="m3 11 18-7-4 16-6-5-4 3v-5l10-6-8 7Z"/>',
  whatsapp:
    '<path d="M21 11.5a9 9 0 0 1-13.4 8L3 21l1.5-4.5A9 9 0 1 1 21 11.5Z"/><path d="M8 7c-1 3 3 8 6 9l2-2-3-2-1 1-2-2 1-1-2-3Z"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  website:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/>',
};
export const isSocialPlatform = (platform) => Object.hasOwn(socialNames, platform);
function socialIcon(platform) {
  return (
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    socialGlyphs[platform] +
    "</svg>"
  );
}

export function safePublicUrl(value, email = false) {
  if (typeof value !== "string" || value.length > 2048 || /[\u0000-\u0020\u007f]/.test(value)) {
    return null;
  }
  if (email && /^mailto:[^@?<>\s]+@[^@?<>\s]+\.[^@?<>\s]+$/i.test(value)) {
    return value;
  }
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );
export const txt = (value, max = 300) => (typeof value === "string" ? value.slice(0, max) : "");
export const object = (value) => value && typeof value === "object" && !Array.isArray(value);
export function videoEmbed(provider, value) {
  const safe = safePublicUrl(value);
  if (!safe) {
    return null;
  }
  const url = new URL(safe),
    host = url.hostname.toLowerCase();
  if (provider === "youtube") {
    let id = null;
    if (host === "youtu.be") {
      id = url.pathname.split("/")[1];
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) {
      if (url.pathname === "/watch") {
        id = url.searchParams.get("v");
      } else {
        id = /^\/(?:shorts|embed|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
      }
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id ?? "")
      ? "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1"
      : null;
  }
  if (provider === "instagram" && ["instagram.com", "www.instagram.com"].includes(host)) {
    const match = /^\/(p|reel|tv)\/([a-zA-Z0-9_-]{1,64})\/?$/.exec(url.pathname);
    return match ? "https://www.instagram.com/" + match[1] + "/" + match[2] + "/embed/" : null;
  }
  if (provider === "tiktok" && ["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host)) {
    const id = /^\/@[^/]+\/video\/([0-9]{1,25})\/?$/.exec(url.pathname)?.[1];
    return id ? "https://www.tiktok.com/player/v1/" + id : null;
  }
  return null;
}

export function parsePresentationTheme(theme) {
  if (
    !object(theme) ||
    !object(theme.css_variables) ||
    !object(theme.button) ||
    !object(theme.background)
  ) {
    throw new Error("Invalid bio theme");
  }
  const vars = theme.css_variables;
  const keys = ["--lp-bg", "--lp-text", "--lp-btn-bg", "--lp-btn-text", "--lp-accent"];
  if (
    keys.some((key) => typeof vars[key] !== "string" || !colorPattern.test(vars[key])) ||
    !["0px", "8px", "12px", "999px"].includes(vars["--lp-radius"]) ||
    !fonts.has(theme.font) ||
    !styles.has(theme.button.style) ||
    !["none", "grid"].includes(theme.background.pattern)
  ) {
    throw new Error("Invalid bio theme");
  }
  const image = vars["--lp-bg-image"];
  if (
    image !== "none" &&
    (typeof image !== "string" ||
      !/^linear-gradient\(160deg, #[0-9a-f]{6}, #[0-9a-f]{6}\)$/i.test(image))
  ) {
    throw new Error("Invalid bio background");
  }
  const tokens = Object.fromEntries(
    [...keys, "--lp-radius", "--lp-bg-image"].map((key) => [key, vars[key]]),
  );
  return {
    preset: theme.preset,
    background: {
      type: theme.background.type,
      from: theme.background.from,
      to: theme.background.to,
      pattern: theme.background.pattern,
    },
    text: vars["--lp-text"],
    accent: vars["--lp-accent"],
    button: { style: theme.button.style, radius: theme.button.radius },
    font: theme.font,
    css_variables: tokens,
  };
}

function action(href, inner, id, preview, className = "bio-button") {
  if (preview) {
    return '<span class="' + className + '">' + inner + "</span>";
  }
  return (
    '<a class="' +
    className +
    '" href="' +
    esc(href) +
    '" rel="noopener" referrerpolicy="strict-origin"' +
    (id ? ' data-bio-block="' + esc(id) + '"' : "") +
    ">" +
    inner +
    "</a>"
  );
}

function image(src, alt, className, eager = false) {
  return (
    '<img class="' +
    className +
    '" src="' +
    esc(src) +
    '" alt="' +
    esc(alt) +
    '" decoding="async" ' +
    (eager ? 'fetchpriority="high"' : 'loading="lazy"') +
    ' referrerpolicy="no-referrer">'
  );
}

function mediaPlaceholder(alt, className) {
  return (
    '<span class="' +
    className +
    ' bio-media-placeholder" role="img" aria-label="' +
    esc(alt || "Image preview") +
    '">' +
    esc(alt || "Image") +
    "</span>"
  );
}

function socials(page, id, preview) {
  const items = page.social_icons.flatMap((social) => {
    if (!object(social) || !Object.hasOwn(socialNames, social.platform)) {
      return [];
    }
    const href = safePublicUrl(social.url, social.platform === "email");
    return href || preview
      ? [
          action(
            href,
            socialIcon(social.platform) +
              '<span class="bio-sr-only">' +
              socialNames[social.platform] +
              "</span>",
            id,
            preview,
            "bio-social",
          ),
        ]
      : [];
  });
  return items.length
    ? '<nav class="bio-socials" aria-label="Social profiles">' + items.join("") + "</nav>"
    : "";
}

function renderBlock(block, page, preview) {
  const p = block.payload,
    id = block.id,
    href = safePublicUrl(block.href);
  switch (block.type) {
    case "link":
    case "smart_link_ref": {
      if (!href && !preview) {
        return "";
      }
      const thumbnail = safePublicUrl(p.thumbnail);
      const icon = thumbnail
        ? preview
          ? mediaPlaceholder("Thumbnail", "bio-thumbnail")
          : image(thumbnail, "", "bio-thumbnail")
        : '<span class="bio-link-symbol" aria-hidden="true">↗</span>';
      return action(
        href,
        icon +
          '<span class="bio-link-title">' +
          esc(txt(block.title, 120) || (preview ? "Your link title" : "Open link")) +
          '</span><span aria-hidden="true">↗</span>',
        id,
        preview,
        "bio-button" + (p.style === "featured" ? " bio-featured" : ""),
      );
    }
    case "header":
      return (
        '<h2 class="bio-heading">' +
        esc(txt(p.text, 120) || (preview ? "Section heading" : "")) +
        "</h2>"
      );
    case "text":
      return (
        '<p class="bio-text">' +
        esc(txt(p.text) || (preview ? "Your text goes here." : "")) +
        "</p>"
      );
    case "image": {
      const src = safePublicUrl(p.image_url);
      if (!src && !preview) {
        return "";
      }
      const content = preview
        ? mediaPlaceholder(txt(p.alt), "bio-image")
        : image(src, txt(p.alt), "bio-image");
      const destination = safePublicUrl(p.link_url);
      return destination ? action(destination, content, id, preview, "bio-image-link") : content;
    }
    case "video_embed": {
      const url = safePublicUrl(p.video_url),
        provider = p.provider;
      if ((!url && !preview) || !["youtube", "instagram", "tiktok"].includes(provider)) {
        return "";
      }
      const embed = videoEmbed(provider, url),
        title = socialNames[provider] + " video";
      const facade = action(
        url,
        '<span class="bio-play" aria-hidden="true">▶</span><span>Watch ' + esc(title) + "</span>",
        id,
        preview,
        "bio-button bio-video-facade",
      );
      const trigger = embed
        ? preview
          ? '<span class="bio-embed-trigger bio-preview-trigger">Play here</span>'
          : '<button type="button" class="bio-embed-trigger" data-bio-block="' +
            esc(id) +
            '" data-embed="' +
            esc(embed) +
            '" data-video-title="' +
            esc(title) +
            '" hidden>Play here</button><div class="bio-player" hidden></div>'
        : "";
      return '<div class="bio-video">' + facade + trigger + "</div>";
    }
    case "social_icons":
      return socials(page, id, preview);
    case "divider":
      return '<hr class="bio-divider">';
    default:
      return "";
  }
}

// Both surfaces use identical structure and style tokens. Preview mode never
// emits navigation targets, third-party image URLs, embeds or beacon hooks.
export function renderBioContent(page, { preview = false } = {}) {
  const theme = parsePresentationTheme(page.theme);
  const name =
    txt(page.display_name, 60) || (preview && !page.username ? "Your name" : "@" + page.username);
  const bio = txt(page.bio, 160),
    avatar = safePublicUrl(page.avatar_url);
  const style = Object.entries(theme.css_variables)
    .map(([key, value]) => key + ":" + value)
    .join(";");
  const blocks = page.blocks.map((block) => renderBlock(block, page, preview)).join("");
  const headerSocials = page.blocks.some((block) => block.type === "social_icons")
    ? ""
    : socials(page, undefined, preview);
  const brand = '<img src="/logo.svg" alt="" width="22" height="22">Made with LinkPulse';
  const footer = page.show_badge
    ? '<footer class="bio-footer">' +
      (preview
        ? '<span class="bio-footer-brand">' + brand + "</span>"
        : '<a class="bio-footer-brand" href="/">' + brand + "</a>") +
      "</footer>"
    : "";
  return (
    '<main class="bio-page"' +
    (preview ? ' data-preview="true"' : ' data-bio-username="' + esc(page.username) + '"') +
    ' data-font="' +
    esc(theme.font) +
    '" data-button-style="' +
    esc(theme.button.style) +
    '" data-pattern="' +
    esc(theme.background.pattern) +
    '" style="' +
    esc(style) +
    '"><div class="bio-content"><header class="bio-profile"><div class="bio-avatar"><span aria-hidden="true">' +
    esc(name.replace(/^@/, "").slice(0, 1).toUpperCase()) +
    "</span>" +
    (avatar && !preview ? image(avatar, "", "bio-avatar-image", true) : "") +
    "</div><h1>" +
    esc(name) +
    '</h1><p class="bio-handle">@' +
    esc(page.username || (preview ? "username" : "")) +
    "</p>" +
    (bio ? '<p class="bio-description">' + esc(bio) + "</p>" : "") +
    headerSocials +
    '</header><section class="bio-blocks" aria-label="Creator links">' +
    (blocks ||
      (preview ? '<p class="bio-text bio-empty">Add blocks to build your page.</p>' : "")) +
    "</section>" +
    footer +
    "</div></main>"
  );
}
