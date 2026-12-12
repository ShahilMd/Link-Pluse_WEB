import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { Avatar, Brand, Icon, Mark, PlatformIcon, Thumbnail } from "./Icons";
import { FrameRow } from "./FrameRow";
import { themes } from "../config";
import type { Platform, ThemeId } from "../config";

const links: {
  name: string;
  url: string;
  platform: Platform;
  clicks: string;
}[] = [
  {
    name: "My latest video",
    url: "youtube.com/watch",
    platform: "YouTube",
    clicks: "4,208",
  },
  {
    name: "The weekend playlist",
    url: "open.spotify.com/playlist",
    platform: "Spotify",
    clicks: "2,516",
  },
  {
    name: "My favorite finds",
    url: "amazon.com/shop",
    platform: "Amazon",
    clicks: "1,842",
  },
  {
    name: "Join my newsletter",
    url: "example.com/newsletter",
    platform: "Website",
    clicks: "906",
  },
];
export function BioPhone({ theme = "daylight" }: { theme?: ThemeId }) {
  return (
    <div
      className={"bio-phone theme-" + theme}
      aria-label="Illustrative creator bio page for Maya Chen"
    >
      <div className="phone-shell">
        <div className="phone-top">
          <span>9:41</span>
          <span className="phone-notch" />
          <span>••• ▰</span>
        </div>
        <div className="phone-content">
          <div className="phone-decoration" />
          <Avatar size={60} />
          <strong className="phone-name">
            Maya Chen <span>✳</span>
          </strong>
          <span className="phone-tagline">Making little things feel big.</span>
          <div className="phone-socials">
            {(["Instagram", "YouTube", "TikTok"] as const).map((name) => (
              <PlatformIcon name={name} size={18} key={name} />
            ))}
          </div>
          <div className="phone-feature">
            <Thumbnail />
            <div>
              <strong>My latest video</strong>
              <small>Watch on YouTube</small>
            </div>
            <Icon name="diagonal" size={13} />
          </div>
          <div className="phone-link">
            <Thumbnail kind="shop" />
            <span>Things I love</span>
            <Icon name="diagonal" size={12} />
          </div>
          <div className="phone-link">
            <Thumbnail kind="news" />
            <span>Join my newsletter</span>
            <Icon name="diagonal" size={12} />
          </div>
          <div className="phone-link">
            <PlatformIcon name="Spotify" size={25} />
            <span>Weekend playlist</span>
            <Icon name="diagonal" size={12} />
          </div>
          <span className="phone-footer">
            <Mark size={13} /> Made with LinkPulse
          </span>
        </div>
      </div>
    </div>
  );
}
const scaleToTotal = (weights: number[], total: number) => {
  const sum = weights.reduce((a, b) => a + b, 0);
  const values = weights.map((v) => Math.round((v * total) / sum));
  values[values.length - 1] += total - values.reduce((a, b) => a + b, 0);
  return values;
};
const trend7 = scaleToTotal([45, 61, 48, 69, 64, 80, 94], 3184);
const trend30 = [
  ...scaleToTotal(
    [23, 29, 24, 38, 35, 43, 29, 47, 52, 40, 46, 33, 44, 59, 54, 61, 45, 55, 69, 51, 63, 57, 73],
    9658,
  ),
  ...trend7,
];
export function TrafficChart({
  range = 30,
  compact = false,
}: {
  range?: 7 | 30;
  compact?: boolean;
}) {
  const values = range === 7 ? trend7 : trend30;
  const x = (i: number) => 43 + (i * 506) / (values.length - 1);
  const y = (v: number) => 143 - v * 0.112;
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const bw = range === 7 ? 32 : 10;
  return (
    <svg
      className={"traffic-chart" + (compact ? " compact-chart" : "")}
      viewBox="0 0 570 172"
      role="img"
      aria-label={`Illustrative ${range}-day link click chart trending upward`}
    >
      {[31, 59, 87, 115, 143].map((v, i) => (
        <g key={v}>
          <line x1="35" x2="559" y1={v} y2={v} stroke="#e7ecf4" strokeDasharray="3 3" />
          <text x="27" y={v + 3} textAnchor="end" fontSize="9" fill="#7c899d">
            {["1k", "750", "500", "250", "0"][i]}
          </text>
        </g>
      ))}
      <polygon points={`43,143 ${line} 549,143`} fill="#edf2ff" />
      {values.map((v, i) => (
        <rect
          key={i}
          x={x(i) - bw / 2}
          y={y(v)}
          width={bw}
          height={v * 0.112}
          rx="2"
          fill={i === values.length - 1 ? "#6592f6" : "#b1c7fc"}
          opacity=".75"
        />
      ))}
      <polyline
        points={line}
        fill="none"
        stroke="#255de8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx="549"
        cy={y(values[values.length - 1])}
        r="4"
        fill="#255de8"
        stroke="white"
        strokeWidth="1.8"
      />
      {(range === 7
        ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        : ["Day 1", "Day 5", "Day 10", "Day 15", "Day 20", "Day 25", "Day 30"]
      ).map((label, i) => (
        <text
          key={label}
          x={43 + (i * 506) / 6}
          y="162"
          textAnchor={i === 0 ? "start" : i === 6 ? "end" : "middle"}
          fontSize="9"
          fill="#7c899d"
        >
          {label}
        </text>
      ))}
    </svg>
  );
}
function Metrics() {
  return (
    <div className="metrics">
      {[
        { label: "Total clicks", value: "12.8K", up: "+18.4%", icon: "cursor" },
        { label: "Page views", value: "8.4K", up: "+12.8%", icon: "eye" },
        { label: "App attempts", value: "7.2K", up: "+24.1%", icon: "bolt" },
      ].map((m) => (
        <div className="metric" key={m.label}>
          <span>
            {m.label}
            <Icon name={m.icon} size={13} />
          </span>
          <strong>{m.value}</strong>
          <small>
            <Icon name="trend" size={11} />
            {m.up} <em>vs last period</em>
          </small>
        </div>
      ))}
    </div>
  );
}
function LinkTable() {
  return (
    <div className="link-table">
      <div className="table-title">
        <strong>Top performing links</strong>
        <span>Last 30 days</span>
      </div>
      <div className="table-cols">
        <span>Link</span>
        <span>Routing</span>
        <span>Clicks</span>
      </div>
      {links.map((row) => (
        <div className="table-row" key={row.name}>
          <div className="row-link">
            <PlatformIcon name={row.platform} size={25} />
            <span>
              <strong>{row.name}</strong>
              <small>{row.url}</small>
            </span>
          </div>
          <span className={"status " + (row.platform === "Website" ? "neutral" : "")}>
            <i />
            {row.platform === "Website" ? "Web link" : "App enabled"}
          </span>
          <b>{row.clicks}</b>
        </div>
      ))}
    </div>
  );
}
const tabs = [
  { id: "overview", name: "Overview", icon: "grid" },
  { id: "links", name: "Smart links", icon: "link" },
  { id: "bio", name: "Bio page", icon: "phone" },
  { id: "analytics", name: "Analytics", icon: "chart" },
] as const;
type Tab = (typeof tabs)[number]["id"];
const PREVIEW_INTERVAL_MS = 6000;
export function ThemeChoices({
  theme,
  onChange,
  large = false,
}: {
  theme: ThemeId;
  onChange: (id: ThemeId) => void;
  large?: boolean;
}) {
  return (
    <div
      className={"theme-choices" + (large ? " large-choices" : "")}
      role="group"
      aria-label="Bio page themes"
    >
      {themes.map((t) => (
        <button
          type="button"
          key={t.id}
          aria-pressed={theme === t.id}
          className={theme === t.id ? "selected" : ""}
          onClick={() => onChange(t.id)}
        >
          <span className="theme-swatch" style={{ background: t.bg, color: t.ink }}>
            <b>Aa</b>
            <i />
            <i />
          </span>
          <span>{t.label}</span>
          {large && theme === t.id && <Icon name="check" size={14} />}
        </button>
      ))}
    </div>
  );
}
export function ProductPreview() {
  const [active, setActive] = useState<Tab>("overview");
  const [theme, setTheme] = useState<ThemeId>("daylight");
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const previewRef = useRef<HTMLElement>(null);
  const inView = useInView(previewRef, { amount: 0.15 });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!playing || hovered || focused || !inView || reduceMotion) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setActive((previous) => {
        const index = tabs.findIndex((tab) => tab.id === previous);
        return tabs[(index + 1) % tabs.length].id;
      });
    }, PREVIEW_INTERVAL_MS);

    return () => window.clearTimeout(timeout);
  }, [active, playing, hovered, focused, inView, reduceMotion]);

  const current = tabs.find((tab) => tab.id === active);
  if (!current) {
    throw new Error(`Unknown product preview tab: ${active}`);
  }
  return (
    <section
      ref={previewRef}
      className="product-preview"
      id="product-preview"
      aria-label="Interactive product preview with sample data"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") {
          setHovered(true);
        }
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
    >
      <FrameRow className="preview-nav-frame">
        <div className="preview-toolbar">
          <div role="group" aria-label="Dashboard preview sections" className="preview-tabs">
            {tabs.map((t) => (
              <button
                type="button"
                key={t.id}
                aria-pressed={active === t.id}
                onClick={() => setActive(t.id)}
                className={active === t.id ? "selected" : ""}
              >
                <Icon name={t.icon} size={16} />
                {t.name}
              </button>
            ))}
          </div>
          <span className="live-label">
            <i /> Interactive preview
          </span>
        </div>
      </FrameRow>
      <FrameRow className="preview-stage-frame">
        <div className="preview-stage">
          <div className="stage-dots" />
          <div className="dashboard">
            <div className="window-top">
              <span className="window-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="address">
                <Icon name="lock" size={10} /> app.linkpulse.example
              </span>
              {reduceMotion ? (
                <Icon name="more" size={15} />
              ) : (
                <button
                  type="button"
                  className="preview-autoplay-toggle"
                  aria-label={playing ? "Pause preview" : "Resume preview"}
                  onClick={() => setPlaying((previous) => !previous)}
                >
                  {playing ? "Pause" : "Resume"}
                </button>
              )}
            </div>
            <div className="dashboard-body">
              <aside className="dashboard-side">
                <Brand small />
                <div className="workspace">
                  <Avatar size={26} />
                  <span>
                    <strong>Maya Chen</strong>
                    <small>Creator workspace</small>
                  </span>
                  <Icon name="down" size={11} />
                </div>
                <span className="micro-label">Workspace</span>
                {tabs.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => setActive(t.id)}
                    aria-pressed={active === t.id}
                    className={active === t.id ? "selected" : ""}
                  >
                    <Icon name={t.icon} size={14} />
                    {t.name}
                  </button>
                ))}
                <div className="dashboard-side-bottom">
                  <span>
                    <Icon name="settings" size={14} /> Settings
                  </span>
                  <div>
                    <Icon name="spark" size={17} />
                    <span>
                      <strong>Free plan</strong>
                      <small>Creator essentials</small>
                    </span>
                  </div>
                </div>
              </aside>
              <div className="dashboard-main" key={active}>
                <div className="demo-crumb">
                  <span>
                    Workspace <Icon name="chevron" size={10} /> {current.name}
                  </span>
                  <span className="sample-label">Sample data</span>
                </div>
                <div className="demo-heading">
                  <div>
                    <h3>
                      {active === "overview"
                        ? "Good morning, Maya"
                        : active === "links"
                          ? "Your smart links"
                          : active === "bio"
                            ? "Your bio page"
                            : "Your analytics"}
                    </h3>
                    <p>
                      {active === "overview"
                        ? "Here’s how your links are performing."
                        : active === "links"
                          ? "Short links, built to go further."
                          : active === "bio"
                            ? "Make a space that feels like you."
                            : "See what happens after each tap."}
                    </p>
                  </div>
                  <span className="demo-date">
                    <Icon name={active === "links" ? "plus" : "calendar"} size={12} />
                    {active === "links" ? "Create link" : "Last 30 days"}
                  </span>
                </div>
                {active === "bio" ? (
                  <div className="editor">
                    <div className="editor-profile">
                      <Avatar size={46} />
                      <span>
                        <strong>Maya Chen</strong>
                        <small>@mayachen</small>
                      </span>
                    </div>
                    <span className="micro-label">Page theme</span>
                    <ThemeChoices theme={theme} onChange={setTheme} />
                    <span className="micro-label">Content blocks</span>
                    {links.map((row) => (
                      <div className="editor-row" key={row.name}>
                        <span>⠿</span>
                        <PlatformIcon name={row.platform} size={22} />
                        <strong>{row.name}</strong>
                        <Icon name="more" size={15} />
                      </div>
                    ))}
                  </div>
                ) : active === "links" ? (
                  <>
                    <div className="featured-link">
                      <span className="feature-mini-icon">
                        <Icon name="link" size={24} />
                      </span>
                      <div>
                        <strong>My latest video</strong>
                        <small>linkpulse.example/maya-video</small>
                      </div>
                      <span className="status">
                        <i /> App enabled
                      </span>
                    </div>
                    <Metrics />
                    <LinkTable />
                  </>
                ) : (
                  <>
                    <Metrics />
                    <div className="dashboard-chart">
                      <div className="table-title">
                        <strong>Link activity</strong>
                        <span className="chart-key">
                          <i /> Recorded clicks
                        </span>
                      </div>
                      <TrafficChart compact />
                    </div>
                    {active === "analytics" ? (
                      <div className="source-mini">
                        <strong>Top referring apps</strong>
                        {[
                          ["Instagram", 48],
                          ["YouTube", 28],
                          ["WhatsApp", 16],
                        ].map(([n, v]) => (
                          <div key={n}>
                            <PlatformIcon name={n as Platform} size={18} />
                            <span>{n}</span>
                            <i>
                              <b style={{ width: `${v}%` }} />
                            </i>
                            <strong>{v}%</strong>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <LinkTable />
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="hero-phone">
            <span className="phone-preview-label">
              <i /> Your live page <Icon name="diagonal" size={12} />
            </span>
            <BioPhone theme={theme} />
            <div className="phone-floating">
              <span className="float-icon">
                <Icon name="bolt" size={18} />
              </span>
              <span>
                <strong>App routing on</strong>
                <small>For supported apps</small>
              </span>
              <Icon name="check" size={16} />
            </div>
          </div>
        </div>
      </FrameRow>
    </section>
  );
}
