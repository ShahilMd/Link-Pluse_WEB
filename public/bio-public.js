// Public visits only. No cookies, storage, visitor IDs, or retry queue.
(() => {
  const page = document.querySelector("[data-bio-username]");
  if (!page || page.dataset.analyticsReady === "true") {
    return;
  }
  page.dataset.analyticsReady = "true";
  const endpoint = "/api/public/bio/" + encodeURIComponent(page.dataset.bioUsername);
  // Browser-derived acquisition referrer, reduced to an origin before sending.
  let source = "";
  try {
    const url = new URL(document.referrer);
    if (["http:", "https:"].includes(url.protocol)) {
      source = url.origin;
    }
  } catch {
    /* Direct visit. */
  }
  function send(event, blockId) {
    const headers = { "X-LinkPulse-Referrer": source };
    const body = blockId === undefined ? undefined : JSON.stringify({ block_id: blockId });
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    void fetch(endpoint + "/" + event, {
      method: "POST",
      headers,
      body,
      credentials: "omit",
      keepalive: true,
      cache: "no-store",
      redirect: "error",
    }).catch(() => {});
  }
  let counted = false;
  function viewAfterPaint() {
    if (counted || document.visibilityState !== "visible") {
      return;
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (counted || document.visibilityState !== "visible") {
          return;
        }
        counted = true;
        document.removeEventListener("visibilitychange", viewAfterPaint);
        send("page-view");
      }),
    );
  }
  document.addEventListener("visibilitychange", viewAfterPaint);
  viewAfterPaint();
  for (const button of page.querySelectorAll("[data-embed]")) {
    button.hidden = false;
  }
  page.addEventListener("submit", async (event) => {
    const form = event.target;
    if (!form?.matches?.("form[data-bio-form]")) return;
    event.preventDefault();
    const button = form.querySelector("button");
    const status = form.querySelector("[role=status]");
    if (button.disabled) return;
    button.disabled = true;
    try {
      const response = await fetch(endpoint + "/forms/" + encodeURIComponent(form.dataset.bioForm) + "/submissions", {
        method: "POST", credentials: "omit", redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: new FormData(form).get("email") }),
      });
      if (!response.ok) throw new Error("Submission failed");
      form.reset();
      status.textContent = "Thanks for subscribing.";
    } catch {
      status.textContent = "Could not submit your email. Please try again.";
    } finally {
      button.disabled = false;
    }
  });
  function track(event) {
    if (event.type === "auxclick" && event.button !== 1) {
      return;
    }
    const target =
      event.target instanceof Element ? event.target.closest("[data-bio-block]") : null;
    if (!target || !page.contains(target) || event.defaultPrevented) {
      return;
    }
    if (target.matches("button[data-embed]")) {
      if (event.type !== "click") {
        return;
      }
      const player = target.parentElement.querySelector(".bio-player");
      if (!player || player.firstChild) {
        return;
      }
      const frame = document.createElement("iframe");
      frame.src = target.dataset.embed;
      frame.title = target.dataset.videoTitle;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.setAttribute("allowfullscreen", "");
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      if (!frame.src.startsWith("https://www.youtube-nocookie.com/")) {
        player.dataset.portrait = "";
      }
      player.append(frame);
      player.hidden = false;
      target.hidden = true;
      frame.focus();
    }
    const blockId = Number(target.dataset.bioBlock);
    if (Number.isSafeInteger(blockId) && blockId > 0) {
      send("block-click", blockId);
    }
  }
  page.addEventListener("click", track);
  page.addEventListener("auxclick", track);
  const avatar = page.querySelector(".bio-avatar-image");
  if (avatar) {
    const hideBroken = () => {
      avatar.hidden = true;
    };
    avatar.addEventListener("error", hideBroken);
    if (avatar.complete && !avatar.naturalWidth) {
      hideBroken();
    }
  }
})();
