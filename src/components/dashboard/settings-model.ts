import type { AnalyticsRange } from "./analytics-model";

export type DashboardPreferences = {
  analyticsRange: AnalyticsRange;
  includeBots: boolean;
  smartRouting: boolean;
};

export const DEFAULT_DASHBOARD_PREFERENCES: DashboardPreferences = {
  analyticsRange: 30,
  includeBots: false,
  smartRouting: true,
};


export function parseDashboardPreferences(value: unknown): DashboardPreferences {
  if (typeof value !== "object" || value === null) throw new Error("Invalid workspace preferences.");
  const { analyticsRange, includeBots, smartRouting } = value as Record<string, unknown>;
  if ((analyticsRange !== 7 && analyticsRange !== 30 && analyticsRange !== 90) ||
      typeof includeBots !== "boolean" || typeof smartRouting !== "boolean") {
    throw new Error("Invalid workspace preferences.");
  }
  return { analyticsRange, includeBots, smartRouting };
}
