# LinkPulse — QA Test Report

**App:** https://linkpulse.workxshahil.in (production, not live for real users yet)
**Date:** 13 Dec 2026
**Tested by:** TestSprite QA agent
**Environment:** "default", signed in by magic link (owner account "Md Shahil", Free plan, plus a separate TestSprite test account)
**How:** Hands-on testing in a real browser, plus direct HTTP checks of short links and API endpoints

---

## 1. Summary

| Area | Status | Notes |
|---|---|---|
| Sign-in (magic link) | ✅ Works | Email arrives; link signs in; used link can't be reused |
| Sign-in (Google) | ✅ Reaches Google | Full Google sign-in not completed by the agent |
| Sign out | ✅ Works | Session is ended on the server too |
| Smart links (create / edit / deactivate / activate / delete) | ✅ Works | Tested on owner account and test account |
| Short-link redirects | ⚠️ **Release-blocking bug** | Edge cache can serve the wrong response (see B1) |
| Campaigns | ✅ Works | Create, duplicate name check, move link, delete |
| Analytics | ✅ Works | Counts matched the clicks we made exactly |
| Overview | ✅ Works | Quick create and counters correct |
| Settings | ✅ Works | Plan, read-only identity, preferences |
| **Bio page** | ❌ **Broken** | Editor does not load at all (see B2) |
| Public bio pages (/@handle, /u/handle) | ⚠️ Partly untested | Blocked by B2; one URL issue seen (B3) |
| Automated test runs | ⏳ Not yet run successfully | Earlier 2 runs blocked by sign-in; now fixed |

**Overall:** the core link features (create, redirect, edit, analytics, campaigns) work correctly. Two problems should be fixed before launch: **Bio page doesn't load (B2)** and **short links can get stuck on a cached preview page (B1)**.

---

## 2. What is broken

### B1 — Short links can stop redirecting for real visitors (edge cache) — 🔴 Release-blocking
- **What happens:** When a social-media crawler (e.g. Facebook's `facebookexternalhit`) opens a short link, the app correctly returns an HTML preview page. But that page is sent with `cache-control: public, max-age=600`, so Vercel's edge stores it. For up to 10 minutes, **real visitors in that region get the cached preview page instead of the redirect** (`x-vercel-cache: HIT`). Clicking "Open …" on that page goes back to the same short URL, so the visitor goes round in a loop and never reaches the destination.
- **Same cause after deactivating:** after a link was deactivated, a request that skipped the cache got 404, but the cached path still served the old preview page.
- **How to reproduce:** 1) Create a short link. 2) `curl -A "facebookexternalhit/1.1" https://linkpulse.workxshahil.in/<code>`. 3) Within 10 min, open the same URL with a normal browser user-agent from the same region: you get HTML (200) instead of a 302.
- **Why it matters:** sharing a link on Facebook/WhatsApp/LinkedIn (which triggers a crawler) can break the link for everyone near that edge. This is the "broken public redirects" case your test plan marks as release-blocking.
- **Suggested fix:** don't cache short-link responses at the edge (`cache-control: private, no-store`), or add `Vary: User-Agent` and never cache the bot preview.

### B2 — Bio page editor doesn't load — 🔴 Blocker
- **What happens:** Dashboard → Bio page shows only *"Theme catalogue endpoint not found. Check that the identity and API services are running the latest version."* with a Retry button that doesn't help.
- **Cause:** `GET /api/public/themes` returns **404 {"message":"Not found."}** in production (checked again today, after the magic-link fix was deployed).
- **Impact:** users can't claim a username, build a bio page, choose a theme or publish. Bio analytics also stays empty ("Claim your username…"). Bio items B01–B07 in your plan can't be tested.
- **Suggested fix:** deploy the identity service version that serves the theme catalogue.

### B3 — /u/<handle> redirect leaks internal parameters — 🟠 Medium
- `/u/<handle>` redirects to `/@<handle>?__identity_path=%2Fapi%2F_bio-page%2Fu%2F<handle>&handle=<handle>`. Your spec (FE-05) says it should redirect to the clean lowercase `/@handle`. The internal path shows up in the address bar and in shared links.
- Could not be confirmed with a real published bio because of B2.

### B4 — Unknown short link shows raw JSON — 🟡 Low
- Opening a short link that doesn't exist (or is deactivated or deleted) shows `{"detail":"Short link not found"}` instead of a branded page. The app already has a nice 404 page for unknown bio handles ("This page isn't here"), so short links should use it too.

### B5 — Smaller issues — 🟡 Low
- **Magic link reuse gives no message:** opening an already-used magic link lands on /login with no explanation (e.g. "This link has expired, request a new one").
- **Deactivate gives no feedback:** Deactivate/Activate show no toast, and the status updates only after a short delay. Create, edit and delete all show toasts.
- **Dates use the browser's timezone:** the "Updated" column shows Dec 12 in a US browser while the account timezone (Asia/Kolkata) is already Dec 13. Analytics uses Asia/Kolkata, so the two screens can show different dates.
- **Slow first load:** the dashboard can show "Loading your workspace…" for several seconds, and saving a link takes a few seconds ("Saving…"). Text typed right after clicking *New link* can be lost because the form isn't ready yet.
- **Landing page text:** step 01 says "Sign up with Google or an email link". This is fine now, but magic link was turned off in production earlier today and the text didn't change.

---

## 3. What works (verified)

**Sign-in & session**
- Magic link email arrives; the link signs in and lands on the dashboard. Tested with your Gmail link and with a TestSprite inbox.
- An account created by magic link has a verified email and is on the Free plan.
- Signed-out users who open /dashboard or /account are sent to /login.
- Sign out → /login; pressing Back stays on /login; the old session cookie gets 401, so the session is really ended on the server.
- "Continue with Google" opens Google's sign-in.

**Smart links** (tested again today on the owner account)
- Create with destination, custom alias and title → toast "Smart link created" with the correct production URL (no localhost) → **302 redirect** to the destination.
- Edit destination → toast "Link updated" → the redirect follows the new destination. The alias can't be changed ("A published short code cannot be changed").
- Deactivate → status Disabled, link returns 404. Activate → redirects again.
- Delete asks for confirmation; Cancel keeps the link; confirm → "Link deleted", link returns 404.
- Validation: invalid URL, bad alias format and duplicate alias each show a clear message, and the form keeps the values entered.
- Query strings are passed on to the destination (`?x=1` → `destination/?x=1`).
- Search, filters and sort work. Note: search runs on the Search button; Enter may not submit.

**Campaigns**
- Create a campaign with 2 links. A duplicate name is rejected ("A campaign already uses that name.") and no links change.
- Adding a link that is already in another campaign moves it.
- Deleting a campaign asks for confirmation ("Links will be kept."). Its links become ungrouped and still redirect.

**Analytics**
- Click counts matched our test clicks exactly. Real-browser redirects count; requests to a disabled link don't; crawlers are counted separately as "Known bot clicks".
- The 7, 30 and 90-day ranges update the date labels correctly (Asia/Kolkata).
- Owner account: 11 recorded clicks, 6 from bots, 11 direct web redirects.

**Overview & Settings**
- Overview quick-create works and generates a 7-character code. Smart link, active, disabled and click counters match.
- Settings: name and email are read-only, the Free plan is shown, and Creator plan says "Coming soon". Preferences (date range, bots, routing default) are saved only in that browser tab.

---

## 4. Insights / observations

1. **Core link features are solid.** Create → redirect → edit → analytics behaved correctly every time, and the counts were accurate. This is the strongest part of the app.
2. **The biggest risk is caching, not app logic.** B1 is caused by response headers, not by the redirect code. It won't show up in normal manual testing and appears only after a crawler visits, which happens every time someone shares a link on social media.
3. **Deployments are out of sync.** Magic link was off and then on during the same day, and the theme endpoint is still missing. The frontend and identity service seem to get deployed separately. A post-deploy smoke check (capabilities + themes + a redirect) would catch this.
4. **Error and empty states are less polished than the main flows:** raw JSON 404s, no message for a used magic link, and no toast on deactivate.
5. **Not tested yet:** two-account privacy (can user A see user B's links/analytics?) — release-blocking in your plan, needs a second account; bio-page features (blocked by B2); mobile layout and keyboard use; completing Google sign-in.

---

## 5. Automated test suite status

- **15 test cases** in TestSprite: Smart links ×6, Overview ×1, Campaigns ×3, Bio page ×2, Analytics ×2, Settings ×1.
- Earlier runs (`a62d7c01…` 15 cases, `5d9eceae…` 1 case) were **all blocked**: the environment had no way to sign in. **Fixed today:** the "default" environment now uses the saved sign-in from your magic link.
- **Expected results on the next run:** the 2 Bio page cases will fail until B2 is deployed.
- ⚠️ **SETTINGS-001 clicks Sign out**, which ends the saved session on the server. Run it last or leave it out, otherwise later runs start signed out.

## 6. Recommended next steps
1. Fix B1 (edge caching of short links) — release-blocking.
2. Deploy the theme catalogue endpoint (B2), then re-test the Bio page flows.
3. Run the 14 cases except SETTINGS-001 on "default".
4. Provide a second test account so cross-account privacy can be tested.
5. Polish error states (B3–B5).
