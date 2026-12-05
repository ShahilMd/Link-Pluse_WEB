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
