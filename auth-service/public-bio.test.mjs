import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createIdentityServer } from "./http-server.mjs";
import { matchPublicResource } from "./resource-bridge.mjs";
import {
  parsePublicBio,
  renderPublicBio,
  publicPageHandle,
  videoEmbed,
  safePublicUrl,
} from "./public-bio.mjs";

const config = {
  baseURL: "http://localhost:3000",
  frontendOrigin: "http://localhost:5173",
  apiBaseURL: "http://127.0.0.1:5001",
  trustedProxyIP: "127.0.0.1",
};
const fixture = {
  username: "creator",
  display_name: "Creator <script>alert(1)</script>",
  bio: "All my links",
  avatar_url: "https://example.com/avatar.png",
  seo_title: 'Creator "official"',
  seo_description: "Creator & links",
  show_badge: true,
  social_icons: [
    { platform: "instagram", url: "https://www.instagram.com/creator" },
    { platform: "email", url: "mailto:creator@example.com" },
  ],
  theme: {
    preset: "midnight",
    background: { type: "gradient", from: "#0F172A", to: "#312E81", pattern: "none" },
    font: "inter",
    button: { style: "filled", radius: "full" },
    css_variables: {
      "--lp-bg": "#0F172A",
      "--lp-text": "#F2F4F8",
      "--lp-btn-bg": "#FFFFFF",
      "--lp-btn-text": "#14171F",
      "--lp-accent": "#8B73FF",
      "--lp-radius": "999px",
      "--lp-bg-image": "linear-gradient(160deg, #0F172A, #312E81)",
    },
  },
  blocks: [
    { id: 1, type: "header", title: null, href: null, payload: { text: "Latest" } },
    {
      id: 2,
      type: "smart_link_ref",
      title: "Smart link",
      href: "https://short.example/abc",
      payload: {},
    },
    {
      id: 3,
      type: "link",
      title: "Website",
      href: "https://example.com",
      payload: { style: "featured", thumbnail: "https://example.com/thumb.png" },
    },
    { id: 4, type: "text", title: null, href: null, payload: { text: "Plain <b>text</b>" } },
    {
      id: 5,
      type: "image",
      title: null,
      href: null,
      payload: {
        image_url: "https://example.com/photo.png",
        alt: "My photo",
        link_url: "https://example.com/photo",
      },
    },
    {
      id: 6,
      type: "video_embed",
      title: null,
      href: null,
      payload: { provider: "youtube", video_url: "https://youtu.be/dQw4w9WgXcQ" },
    },
    { id: 7, type: "social_icons", title: null, href: null, payload: {} },
    { id: 8, type: "divider", title: null, href: null, payload: {} },
    { id: 9, type: "link", title: "Unsafe link", href: "javascript:alert(1)", payload: {} },
  ],
};
test("render public page with SSR metadata, all eight block types, resolved theme and escaped content", () => {
  const html = renderPublicBio(parsePublicBio(fixture, "creator"), config.frontendOrigin);
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<title>Creator &quot;official&quot;<\/title>/);
  assert.match(html, /property="og:image" content="https:\/\/example.com\/avatar.png"/);
  assert.match(html, /rel="canonical" href="http:\/\/localhost:5173\/@creator"/);
  assert.match(html, /Creator &lt;script&gt;/);
  assert.ok(!html.includes("<script>alert(1)"));
  assert.match(html, /Plain &lt;b&gt;text&lt;\/b&gt;/);
  assert.match(html, /--lp-bg-image:linear-gradient\(160deg, #0F172A, #312E81\)/);
  assert.match(html, /href="https:\/\/short.example\/abc"[^>]*data-bio-block="2"/);
  assert.match(html, /bio-featured/);
  assert.match(html, /alt="My photo"/);
  assert.match(
    html,
    /data-embed="https:\/\/www.youtube-nocookie.com\/embed\/dQw4w9WgXcQ\?autoplay=1"/,
  );
  assert.ok(!html.includes("<iframe"));
  assert.match(html, /mailto:creator@example.com/);
  assert.match(html, /bio-divider/);
  assert.ok(!html.includes("Unsafe link"));
  assert.match(html, /Made with LinkPulse/);
  assert.ok(html.indexOf("Latest") < html.indexOf("Smart link"));
  assert.equal((html.match(/aria-label="Social profiles"/g) || []).length, 1);
  assert.ok(
    !renderPublicBio(
      parsePublicBio({ ...fixture, show_badge: false }, "creator"),
      config.frontendOrigin,
    ).includes("Made with LinkPulse"),
  );
  assert.throws(() =>
    parsePublicBio(
      {
        ...fixture,
        theme: {
          ...fixture.theme,
          css_variables: {
            ...fixture.theme.css_variables,
            "--lp-bg": "red;background:url(https://evil.example)",
          },
        },
      },
      "creator",
    ),
  );
  assert.throws(() => parsePublicBio({ ...fixture, username: "another_user" }, "creator"));
});
test("strict URL and route allowlists; provider iframe origins are fixed", () => {
  assert.equal(publicPageHandle("/@Creator?utm_source=test"), "creator");
  assert.equal(publicPageHandle("/u/creator"), "creator");
  for (const bad of ["/@ab", "/@%2e%2e", "/@creator/extra", "/@creator%2f..", "/@vite/client"]) {
    assert.equal(publicPageHandle(bad), null);
  }
  for (const bad of [
    "javascript:alert(1)",
    "data:text/html,hello",
    "//evil.example",
    "https://user:pw@example.com",
  ]) {
    assert.equal(safePublicUrl(bad), null);
  }
  assert.equal(videoEmbed("youtube", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ"), null);
  assert.equal(
    videoEmbed("youtube", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1",
  );
  assert.equal(
    videoEmbed("instagram", "https://www.instagram.com/reel/abc123/"),
    "https://www.instagram.com/reel/abc123/embed/",
  );
  assert.equal(
    videoEmbed("tiktok", "https://www.tiktok.com/@creator/video/123456789"),
    "https://www.tiktok.com/player/v1/123456789",
  );
  for (const [method, path] of [
    ["POST", "/api/public/bio/creator"],
    ["GET", "/api/public/bio/creator/page-view"],
    ["POST", "/api/public/bio/creator/../block-click"],
    ["GET", "/api/public/bio/creator?url=evil"],
    ["POST", "/api/public/bio/creator%2f/page-view"],
  ]) {
    assert.equal(matchPublicResource(method, path), null);
  }
});
test("SSR and anonymous proxy enforce status, no identity, validated beacons and trusted request metadata", async (t) => {
  const oldFetch = globalThis.fetch,
    requests = [];
  t.after(() => {
    globalThis.fetch = oldFetch;
  });
  let responseStatus = 200;
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url.endsWith("/page-view") || url.endsWith("/block-click")) {
      return responseStatus === 429
        ? Response.json(
            { detail: "Too many requests" },
            { status: 429, headers: { "retry-after": "60" } },
          )
        : new Response(null, { status: 204 });
    }
    return Response.json(
      responseStatus === 200 ? fixture : { detail: "That page does not exist." },
      { status: responseStatus },
    );
  };
  const server = createIdentityServer(
    {
      handler: async () => new Response(null, { status: 404 }),
      api: {
        getSession: async () => {
          throw new Error("no auth");
        },
        getToken: async () => {
          throw new Error("no JWT");
        },
      },
    },
    config,
  );
  function call(url, method = "GET", headers = {}, body) {
    return new Promise((resolve) => {
      const req = Readable.from(body === undefined ? [] : [Buffer.from(body)]);
      Object.assign(req, {
        url,
        method,
        headers: { cookie: "secret", authorization: "Bearer secret", ...headers },
        socket: { remoteAddress: "127.0.0.1" },
      });
      let status;
      const resultHeaders = new Headers();
      server.emit("request", req, {
        setHeader: (key, value) => resultHeaders.set(key, value),
        writeHead: (code, values = {}) => {
          status = code;
          for (const [key, value] of Object.entries(values)) {
            resultHeaders.set(key, value);
          }
        },
        end: (body) => resolve({ status, headers: resultHeaders, body }),
      });
    });
  }
  let result = await call("/@creator");
  assert.equal(result.status, 200);
  assert.match(result.body, /<h1>/);
  assert.match(result.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, config.apiBaseURL + "/api/v1/public/bio/creator");
  assert.equal(requests[0].options.headers.Authorization, undefined);
  result = await call("/@Creator?utm_source=test");
  assert.equal(result.status, 301);
  assert.equal(result.headers.get("location"), "/@creator?utm_source=test");
  assert.equal(requests.length, 1);
  result = await call("/u/creator");
  assert.equal(result.status, 301);
  result = await call("/@creator", "HEAD");
  assert.equal(result.status, 200);
  assert.equal(result.body, undefined);
  result = await call("/api/public/bio/creator");
  assert.equal(result.status, 200);
  assert.equal(JSON.parse(result.body).username, "creator");
  responseStatus = 404;
  result = await call("/@creator");
  assert.equal(result.status, 404);
  assert.match(result.body, /noindex/);
  assert.ok(!result.body.includes("bio-public.js"));
  assert.match(result.body, /Create your own/);
  responseStatus = 503;
  result = await call("/@creator");
  assert.equal(result.status, 503);
  responseStatus = 200;
  const headers = {
    origin: config.frontendOrigin,
    "user-agent": "Visitor UA",
    "x-forwarded-for": "203.0.113.10",
    "x-linkpulse-referrer": "https://social.example/path?secret=abc",
    "x-country-code": "ZZ",
  };
  result = await call("/api/public/bio/creator/page-view", "POST", headers);
  assert.equal(result.status, 204);
  assert.equal(result.body, undefined);
  const forwarded = requests.at(-1).options.headers;
  assert.equal(forwarded.Referer, "https://social.example");
  assert.equal(forwarded["User-Agent"], "Visitor UA");
  assert.equal(forwarded["X-Forwarded-For"], "203.0.113.10");
  assert.equal(forwarded.Cookie, undefined);
  assert.equal(forwarded.Authorization, undefined);
  assert.equal(forwarded["x-country-code"], undefined);
  result = await call(
    "/api/public/bio/creator/block-click",
    "POST",
    { ...headers, "content-type": "application/json" },
    '{"block_id":2}',
  );
  assert.equal(result.status, 204);
  assert.equal(requests.at(-1).options.body, '{"block_id":2}');
  const before = requests.length;
  assert.equal(
    (
      await call(
        "/api/public/bio/creator/block-click",
        "POST",
        { ...headers, "content-type": "application/json" },
        '{"block_id":0}',
      )
    ).status,
    422,
  );
  assert.equal(
    (
      await call(
        "/api/public/bio/creator/block-click",
        "POST",
        { ...headers, "content-type": "application/json" },
        '{"block_id":2,"user_id":123}',
      )
    ).status,
    422,
  );
  assert.equal(
    (await call("/api/public/bio/creator/page-view", "POST", { origin: "https://bad.example" }))
      .status,
    403,
  );
  assert.equal(requests.length, before);
  responseStatus = 429;
  result = await call("/api/public/bio/creator/page-view", "POST", headers);
  assert.equal(result.status, 429);
  assert.equal(result.headers.get("retry-after"), "60");
});
test("visitor script counts after visibility/paint once and tracks a real link interaction without retry", () => {
  const code = readFileSync(new URL("../public/bio-public.js", import.meta.url), "utf8");
  const calls = [],
    frames = [],
    listeners = {},
    pageListeners = {};
  class Element {
    closest() {
      return this;
    }
    matches() {
      return false;
    }
  }
  const link = new Element();
  link.dataset = { bioBlock: "2" };
  const page = {
    dataset: { bioUsername: "creator" },
    querySelectorAll: () => [],
    querySelector: () => null,
    contains: () => true,
    addEventListener: (type, fn) => {
      pageListeners[type] = fn;
    },
  };
  const document = {
    visibilityState: "hidden",
    referrer: "https://social.example/post?secret=abc",
    querySelector: () => page,
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
    removeEventListener: (type) => {
      delete listeners[type];
    },
  };
  const context = {
    document,
    Element,
    URL,
    fetch: (url, options) => {
      calls.push({ url, options });
      return Promise.resolve(new Response(null, { status: 204 }));
    },
    requestAnimationFrame: (fn) => frames.push(fn),
  };
  vm.runInNewContext(code, context);
  vm.runInNewContext(code, context);
  assert.equal(calls.length, 0);
  document.visibilityState = "visible";
  listeners.visibilitychange();
  listeners.visibilitychange();
  while (frames.length) {
    frames.shift()();
  }
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /page-view$/);
  assert.equal(calls[0].options.credentials, "omit");
  assert.equal(calls[0].options.keepalive, true);
  assert.equal(calls[0].options.headers["X-LinkPulse-Referrer"], "https://social.example");
  pageListeners.click({ target: link, type: "click", defaultPrevented: false });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.body, '{"block_id":2}');
  pageListeners.auxclick({ target: link, type: "auxclick", button: 2, defaultPrevented: false });
  assert.equal(calls.length, 2);
});


test("renders persisted bio header, collection, product and signup blocks", () => {
  const page = parsePublicBio({
    ...fixture, header: { layout: "banner", name_font: "geist", name_color: "#123456", banner_url: "https://example.com/banner.jpg" },
    blocks: [
      { id: 101, type: "collection", title: "Portfolio", payload: { links: [{ title: "Safe", url: "https://example.com/work" }, { title: "Unsafe", url: "javascript:alert(1)" }] } },
      { id: 102, type: "product", title: "Guide", href: "https://example.com/guide", payload: {} },
      { id: 103, type: "form", title: "Updates", payload: {} },
    ],
  }, "creator");
  const html = renderPublicBio(page, config.frontendOrigin);
  assert.match(html, /data-photo-layout="banner"/);
  assert.match(html, /src="https:\/\/example.com\/banner.jpg"/);
  assert.match(html, /data-name-font="geist" style="color:#123456"/);
  assert.match(html, /href="https:\/\/example.com\/work"/);
  assert.match(html, /href="https:\/\/example.com\/guide"/);
  assert.match(html, /<form class="bio-signup" data-bio-form="103">/);
  assert.doesNotMatch(html, /javascript:alert|>Unsafe</);
});
