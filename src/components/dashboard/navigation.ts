export const DASHBOARD_SECTIONS = [
  { id: "overview", label: "Overview", path: "/dashboard", group: "workspace" },
  { id: "links", label: "Smart links", path: "/dashboard/links", group: "workspace" },
  { id: "bio", label: "Bio page", path: "/dashboard/bio", group: "workspace" },
  { id: "campaigns", label: "Campaigns", path: "/dashboard/campaigns", group: "insights" },
  { id: "analytics", label: "Analytics", path: "/dashboard/analytics", group: "insights" },
  { id: "settings", label: "Settings", path: "/dashboard/settings", group: "account" },
] as const;

export type DashboardSection = (typeof DASHBOARD_SECTIONS)[number];
export type DashboardSectionId = DashboardSection["id"];

export function getDashboardSection(pathname: string): DashboardSection | undefined {
  const path = pathname.replace(/\/+$/, "");
  return DASHBOARD_SECTIONS.find((section) => section.path === path);
}

export function isDashboardPath(pathname: string) {
  const path = pathname.replace(/\/+$/, "");
  return path === "/dashboard" || path.startsWith("/dashboard/");
}

export function accountInitials(name: string, email: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (
    words.length
      ? words
          .slice(0, 2)
          .map((word) => Array.from(word)[0])
          .join("")
      : Array.from(email.trim())[0] || "?"
  ).toLocaleUpperCase();
}
