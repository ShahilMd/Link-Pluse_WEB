import type { UIIcon } from "@/components/icons";
import {
  ArrowRight, ArrowUpRight, BarChart3, CalendarDays, Check, ChevronDown, ChevronRight,
  Copy, Ellipsis, Eye, Globe2, LayoutGrid, Link2, LockKeyhole, Mail, Menu,
  MousePointerClick, Palette, Play, Plus, Settings, ShieldCheck, Smartphone, Sparkles,
  TrendingUp, UserRound, X, Zap,
} from "@/components/icons";
import type { Platform } from "../config";

const icons: Record<string, UIIcon> = {
  arrow: ArrowRight,
  diagonal: ArrowUpRight,
  down: ChevronDown,
  chevron: ChevronRight,
  link: Link2,
  grid: LayoutGrid,
  chart: BarChart3,
  phone: Smartphone,
  globe: Globe2,
  bolt: Zap,
  check: Check,
  plus: Plus,
  copy: Copy,
  cursor: MousePointerClick,
  menu: Menu,
  close: X,
  palette: Palette,
  shield: ShieldCheck,
  calendar: CalendarDays,
  user: UserRound,
  play: Play,
  spark: Sparkles,
  eye: Eye,
  lock: LockKeyhole,
  more: Ellipsis,
  trend: TrendingUp,
  settings: Settings,
  mail: Mail,
};

export function Icon({ name, size = 20, className = "" }: {
  name: string;
  size?: number;
  className?: string;
}) {
  const Glyph = icons[name];
  return Glyph ? <Glyph className={className} size={size} strokeWidth={1.7} /> : null;
}
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="#255de8" />
      <path
        d="M8 21h7l4-9 4 16 4-9h5"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="21" r="1.6" fill="white" />
      <circle cx="32" cy="19" r="1.6" fill="white" />
    </svg>
  );
}
export function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className={"brand" + (small ? " brand-small" : "")} translate="no">
      <img
        src="/logo.svg"
        alt=""
        className="brand-logo"
      />
      <span>
        LinkPulse
      </span>
    </span>
  );
}
export function PlatformIcon({
  name,
  size = 32,
}: {
  name: Platform;
  size?: number;
}) {
  const shape = (() => {
    switch (name) {
      case "YouTube":
        return (
          <>
            <rect x="3" y="7" width="26" height="18" rx="5" fill="#ff1538" />
            <path d="m13 11.5 8 4.5-8 4.5Z" fill="white" />
          </>
        );
      case "Instagram":
        return (
          <>
            <rect x="4" y="4" width="24" height="24" rx="7" fill="#df4279" />
            <circle
              cx="16"
              cy="16"
              r="6"
              fill="none"
              stroke="white"
              strokeWidth="2"
            />
            <circle cx="23" cy="9" r="1.6" fill="white" />
          </>
        );
      case "Spotify":
        return (
          <>
            <circle cx="16" cy="16" r="14" fill="#1ed760" />
            <path
              d="M8 13c6.5-2.5 12.5-1 17 1.5M9.5 17c5-1.8 10.5-.8 14 1.3M11 21c4-1.2 8-.5 11 1"
              stroke="#153a22"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        );
      case "TikTok":
        return (
          <>
            <rect x="3" y="3" width="26" height="26" rx="7" fill="#15161a" />
            <path
              d="M18 8v13a4.5 4.5 0 1 1-4.5-4.5M18 8c1 4 3.5 5.5 7 5.5"
              fill="none"
              stroke="#4de2db"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M17 7v13a4.5 4.5 0 1 1-4.5-4.5M17 7c1 4 3.5 5.5 7 5.5"
              fill="none"
              stroke="#fff"
              strokeWidth="2.7"
              strokeLinecap="round"
            />
          </>
        );
      case "WhatsApp":
        return (
          <>
            <circle cx="16" cy="16" r="13" fill="#20b966" />
            <path
              d="m7 26 2-5m3-12 3 4-2 2c1 2 2 3 4.5 4l2-2 4 3c-1 3-4 4-8.5 1.3C10 18.4 8 12 12 9Z"
              fill="white"
            />
          </>
        );
      case "Telegram":
        return (
          <>
            <circle cx="16" cy="16" r="13" fill="#299ed9" />
            <path d="m7 15 19-7-4 17-6-5-4 4v-7L24 10 11 18Z" fill="white" />
          </>
        );
      case "Amazon":
        return (
          <>
            <text
              x="16"
              y="21"
              textAnchor="middle"
              fontFamily="Arial,sans-serif"
              fontSize="24"
              fontWeight="700"
              fill="#20252e"
            >
              a
            </text>
            <path
              d="M6 24c6 4 13 4 20-1m-5-1 5 1-2 4"
              stroke="#ff9822"
              fill="none"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        );
      case "X":
        return (
          <>
            <rect x="3" y="3" width="26" height="26" rx="7" fill="#17191f" />
            <path
              d="M9 8h4l11 16h-4L9 8Zm14 0L9 24"
              stroke="white"
              strokeWidth="1.6"
              fill="none"
            />
          </>
        );
      default:
        return (
          <>
            <rect x="3" y="3" width="26" height="26" rx="7" fill="#e7efff" />
            <circle
              cx="16"
              cy="16"
              r="9"
              stroke="#255de8"
              fill="none"
              strokeWidth="1.7"
            />
            <path
              d="M7 16h18M16 7a13 13 0 0 1 0 18 13 13 0 0 1 0-18Z"
              fill="none"
              stroke="#255de8"
              strokeWidth="1.7"
            />
          </>
        );
    }
  })();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className="platform-icon"
    >
      {shape}
    </svg>
  );
}
// An original illustrated sample creator, rather than a real person's photograph.
export function Avatar({ size = 48 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <rect width="96" height="96" rx="48" fill="#efd2a9" />
      <path d="M19 96c0-20 9-34 29-34s29 14 29 34" fill="#325bd0" />
      <path
        d="M30 60c-10-2-13-10-12-23 1-18 13-28 30-28 21 0 31 14 31 32 0 10-5 21-15 23Z"
        fill="#382820"
      />
      <path d="M39 58h18v13c-4 5-14 5-18 0Z" fill="#bd7851" />
      <path
        d="M31 34c1-12 9-18 17-18 13 0 19 9 19 22v8c0 14-7 22-19 22S29 58 29 45Z"
        fill="#de9e72"
      />
      <path
        d="M28 38c-4-15 3-23 16-25 10-2 20 2 25 13-12-1-22-6-24-11-1 11-9 18-17 23Z"
        fill="#382820"
      />
      <path
        d="M38 43h.1m20 0h.1"
        stroke="#30231e"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M43 54c3 3 7 3 10 0"
        stroke="#8a4032"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M37 73c4 7 18 7 22 0" stroke="#f5e6b5" strokeWidth="2" />
    </svg>
  );
}
export function Thumbnail({
  kind = "video",
}: {
  kind?: "video" | "shop" | "news";
}) {
  return (
    <svg
      className="thumb"
      width="56"
      height="56"
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      {kind === "video" ? (
        <>
          <rect width="64" height="64" rx="8" fill="#d7c7f0" />
          <circle cx="41" cy="21" r="18" fill="#f0ac83" />
          <path d="M-5 59 21 22 48 64H-5Z" fill="#284fbe" />
          <path d="M22 64 50 26 65 40v24H22Z" fill="#6587e7" />
          <circle cx="32" cy="32" r="11" fill="white" />
          <path d="m29 26 9 6-9 6V26Z" fill="#255de8" />
        </>
      ) : kind === "shop" ? (
        <>
          <rect width="64" height="64" rx="8" fill="#e4bc93" />
          <rect x="11" y="14" width="42" height="38" rx="5" fill="#f4e3ce" />
          <path
            d="M21 14a11 11 0 0 1 22 0"
            fill="none"
            stroke="#7b4b34"
            strokeWidth="3"
          />
          <path d="M20 35h24" stroke="#7b4b34" strokeWidth="2" />
          <circle cx="32" cy="30" r="6" fill="#d57b58" />
        </>
      ) : (
        <>
          <rect width="64" height="64" rx="8" fill="#cbdccb" />
          <rect
            x="16"
            y="11"
            width="33"
            height="42"
            rx="3"
            transform="rotate(7 16 11)"
            fill="#fffdf5"
          />
          <path
            d="m22 24 17 2m-18 5 14 2m-15 5 18 2"
            stroke="#74947a"
            strokeWidth="2"
          />
          <circle cx="48" cy="45" r="10" fill="#315e49" />
          <path
            d="m44 45 3 3 5-6"
            fill="none"
            stroke="white"
            strokeWidth="1.7"
          />
        </>
      )}
    </svg>
  );
}
