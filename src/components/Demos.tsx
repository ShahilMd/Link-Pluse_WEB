import { useState } from "react";
import type { FormEvent, CSSProperties, ReactNode } from "react";
import { Avatar, Icon, Mark, PlatformIcon } from "./Icons";
import { BioPhone, ThemeChoices, TrafficChart } from "./ProductPreview";
import { detectPlatform } from "../config";
import type { Platform, ThemeId } from "../config";
import { toast } from "../lib/toast";

function Panel({
  title,
  icon,
  tag = "Interactive demo",
  children,
  note,
}: {
  title: string;
  icon: string;
  tag?: string;
  children: ReactNode;
  note: ReactNode;
}) {
  return (
    <div className="demo-panel">
      <div className="panel-toolbar">
        <span>
          <Icon name={icon} size={17} />
          {title}
        </span>
        <span className="sample-label">{tag}</span>
      </div>
      {children}
      <div className="panel-note">{note}</div>
    </div>
  );
}
const destinations = ["YouTube", "Spotify", "TikTok"] as const;
const actions = {
  YouTube: "Watch · Like · Subscribe",
  Spotify: "Listen · Save · Follow",
  TikTok: "Watch · Like · Follow",
};
export function RoutingDemo() {
  const [destination, setDestination] =
    useState<(typeof destinations)[number]>("YouTube");
  const [mode, setMode] = useState<"smart" | "ordinary">("smart");
  const [run, setRun] = useState(0);
  const [played, setPlayed] = useState(false);
  return (
    <Panel
      title="Link journey simulator"
      icon="bolt"
      note="Simulation only. Native app opening depends on the device, app, and browser; web fallback remains available."
    >
      <div className="route-controls">
        <div>
          <span className="field-label">Destination</span>
          <div
            className="platform-options"
            role="group"
            aria-label="Destination app"
          >
            {destinations.map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={destination === n}
                onClick={() => {
                  setDestination(n);
                  setPlayed(false);
                }}
              >
                <PlatformIcon name={n} size={21} />
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="segmented" role="group" aria-label="Link type">
          <button
            type="button"
            aria-pressed={mode === "ordinary"}
            onClick={() => {
              setMode("ordinary");
              setPlayed(false);
            }}
          >
            Ordinary
          </button>
          <button
            type="button"
            aria-pressed={mode === "smart"}
            onClick={() => {
              setMode("smart");
              setPlayed(false);
            }}
          >
            Smart link
          </button>
        </div>
      </div>
      <div
        className={"route-flow " + mode}
        key={`${destination}-${mode}-${run}`}
      >
        <div className="route-node">
          <div className="route-node-icon">
            <PlatformIcon name="Instagram" size={35} />
          </div>
          <strong>Instagram</strong>
          <small>Tap a shared link</small>
        </div>
        <div className="route-connector">
          <span />
          <Icon name="chevron" size={15} />
        </div>
        <div className="route-node">
          <div className="route-node-icon route-mid">
            {mode === "smart" ? (
              <Mark size={36} />
            ) : (
              <Icon name="globe" size={34} />
            )}
          </div>
          <strong>{mode === "smart" ? "LinkPulse" : "In-app browser"}</strong>
          <small>{mode === "smart" ? "Smart routing" : "Web session"}</small>
        </div>
        <div className="route-connector">
          <span />
          <Icon name="chevron" size={15} />
        </div>
        <div className={"route-node " + (played ? "routed" : "")}>
          <div className="route-node-icon">
            <PlatformIcon name={destination} size={35} />
          </div>
          <strong>{destination}</strong>
          <small>{mode === "smart" ? "Native app" : "Web version"}</small>
        </div>
      </div>
      <div
        className={
          "route-result " + (mode === "ordinary" ? "ordinary-result" : "")
        }
      >
        <span className="result-icon">
          <Icon name={mode === "smart" ? "check" : "lock"} size={18} />
        </span>
        <span aria-live="polite">
          <strong>
            {mode === "smart"
              ? played
                ? "App-opening attempt simulated"
                : "A more direct path"
              : played
                ? "Browser journey simulated"
                : "Extra steps to engagement"}
          </strong>
          <small>
            {mode === "smart"
              ? actions[destination]
              : "A visitor may need to sign in again."}
          </small>
        </span>
        <button
          type="button"
          onClick={() => {
            setPlayed(true);
            setRun((n) => n + 1);
          }}
        >
          <Icon name={played ? "arrow" : "play"} size={14} />
          {played ? "Replay" : "Simulate tap"}
        </button>
      </div>
    </Panel>
  );
}
function alias(url: string) {
  let hash = 2166136261;
  for (let i = 0; i < url.length; i++)
    hash = Math.imul(hash ^ url.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36).padStart(6, "0").slice(0, 7);
}
export function ShortLinkDemo() {
  const [url, setUrl] = useState(
    "https://www.youtube.com/watch?v=creator-demo",
  );
  const [result, setResult] = useState<{ code: string; platform: Platform }>({
    code: "my-video",
    platform: "YouTube",
  });
  const [smart, setSmart] = useState(true);
  const [error, setError] = useState("");
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const shortUrl = `https://linkpulse.example/${result.code}`;
  function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCopiedUrl(null);
    try {
      const u = new URL(url.trim());
      if (
        !["http:", "https:"].includes(u.protocol) ||
        !u.hostname.includes(".") ||
        u.username ||
        u.password
      )
        throw Error();
      setResult({ code: alias(u.href), platform: detectPlatform(u) });
      setError("");
      toast.success("Preview created", "This is not a live redirect.");
    } catch {
      const reason = "Enter a valid web address beginning with https:// or http://.";
      setError(reason);
      toast.error("Invalid destination URL", reason);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopiedUrl(shortUrl);
      toast.success("Example link copied");
    } catch {
      setCopiedUrl(null);
      toast.warning("Could not copy the link", "Select the example URL to copy it manually.");
    }
  }
  return (
    <Panel
      title="Create a smart link"
      icon="link"
      note="Try a URL. This preview does not create a live redirect."
    >
      <form className="short-form" onSubmit={preview} noValidate>
        <label htmlFor="destination-url">Destination URL</label>
        <div className="url-input">
          <Icon name="globe" size={19} />
          <input
            id="destination-url"
            name="destination"
            type="url"
            value={url}
            autoComplete="off"
            spellCheck={false}
            placeholder="https://youtube.com/…"
            aria-invalid={!!error}
            aria-describedby={error ? "url-error" : undefined}
            onChange={(e) => {
              setUrl(e.target.value);
              setCopiedUrl(null);
              setError("");
            }}
          />
        </div>
        {error && (
          <p id="url-error" className="sr-only">{error}</p>
        )}
        <div className="smart-toggle">
          <span className="feature-mini-icon">
            <Icon name="bolt" size={21} />
          </span>
          <span>
            <strong>Open in the app</strong>
            <small>Use app routing when supported</small>
          </span>
          <button
            type="button"
            className={"switch " + (smart ? "on" : "")}
            role="switch"
            aria-label="Open in the app"
            aria-checked={smart}
            onClick={() => setSmart((v) => !v)}
          >
            <i />
          </button>
        </div>
        <button className="button primary short-submit" type="submit">
          <Icon name="spark" size={17} />
          Preview short link
          <Icon name="arrow" size={17} />
        </button>
      </form>
      <div className="short-output">
        <div>
          <span className="live-label">
            <i /> Example link
          </span>
          <span
            className={
              "status " +
              (!smart || result.platform === "Website" ? "neutral" : "")
            }
          >
            <i />
            {smart && result.platform !== "Website"
              ? "App enabled"
              : "Web link"}
          </span>
        </div>
        <div className="short-result">
          <PlatformIcon name={result.platform} size={31} />
          <span>
            <strong>{shortUrl.replace("https://", "")}</strong>
            <small>{result.platform} destination</small>
          </span>
          <button
            className="icon-button"
            type="button"
            aria-label="Copy example short link"
            onClick={copy}
          >
            <Icon
              name={copiedUrl === shortUrl ? "check" : "copy"}
              size={18}
            />
          </button>
        </div>
      </div>
    </Panel>
  );
}
export function BioShowcase() {
  const [theme, setTheme] = useState<ThemeId>("daylight");
  return (
    <Panel
      title="Make it yours"
      icon="palette"
      tag="Live theme preview"
      note="Illustrative bio page. Select a theme to see it change instantly."
    >
      <div className="bio-canvas">
        <div className="theme-menu">
          <div className="editor-profile">
            <Avatar size={38} />
            <span>
              <strong>Maya Chen</strong>
              <small>Example profile</small>
            </span>
          </div>
          <span className="field-label">Choose a theme</span>
          <ThemeChoices theme={theme} onChange={setTheme} large />
          <p className="theme-note">
            <Icon name="spark" size={15} /> Your style, not a template everyone
            else has.
          </p>
        </div>
        <div className="theme-phone">
          <BioPhone theme={theme} />
        </div>
      </div>
    </Panel>
  );
}
export function AnalyticsShowcase() {
  const [range, setRange] = useState<7 | 30>(30);
  const month = range === 30;
  return (
    <Panel
      title="Performance overview"
      icon="chart"
      tag="Sample data"
      note="Illustrative analytics. App-open attempts are not confirmed conversions."
    >
      <div className="analytics-demo">
        <div className="analytics-top">
          <div>
            <span className="field-label">Total link clicks</span>
            <div className="analytics-value" aria-live="polite">
              {month ? "12,842" : "3,184"}{" "}
              <span>
                <Icon name="trend" size={14} />
                {month ? "18.4%" : "9.2%"}
              </span>
            </div>
          </div>
          <div
            className="segmented"
            role="group"
            aria-label="Analytics time range"
          >
            <button
              type="button"
              aria-pressed={range === 7}
              onClick={() => setRange(7)}
            >
              7 days
            </button>
            <button
              type="button"
              aria-pressed={range === 30}
              onClick={() => setRange(30)}
            >
              30 days
            </button>
          </div>
        </div>
        <TrafficChart range={range} />
        <div className="breakdowns">
          <div className="breakdown">
            <div className="table-title">
              <strong>Top sources</strong>
              <span>Share of taps</span>
            </div>
            {(
              [
                { n: "Instagram", v: month ? 48 : 42 },
                { n: "YouTube", v: month ? 28 : 34 },
                { n: "WhatsApp", v: 16 },
              ] as { n: Platform; v: number }[]
            ).map((r) => (
              <div className="source-row" key={r.n}>
                <PlatformIcon name={r.n} size={20} />
                <span>{r.n}</span>
                <i>
                  <b style={{ width: r.v + "%" }} />
                </i>
                <strong>{r.v}%</strong>
              </div>
            ))}
          </div>
          <div className="breakdown donut-card">
            <div className="table-title">
              <strong>Link routing</strong>
            </div>
            <div
              className="donut"
              style={{ "--progress": month ? "72%" : "68%" } as CSSProperties}
            >
              <div>
                <strong>{month ? "72%" : "68%"}</strong>
                <small>App attempt</small>
              </div>
            </div>
            <div className="donut-legend">
              <span>
                <i /> App attempt
              </span>
              <span>
                <i /> Web fallback
              </span>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}
