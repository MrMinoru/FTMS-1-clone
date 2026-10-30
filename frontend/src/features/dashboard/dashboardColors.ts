import type { DashboardValue } from "./api";

const colors = ["#8f1d35", "#247ba0", "#16827a", "#d69e2e", "#7656a7", "#c05640", "#4f6d7a"];

const semanticColors: Record<string, string> = {
  ACTIVE: "#2f855a", APPROVED: "#2f855a", PASSED: "#2f855a", COMPLETED_TODAY: "#2f855a",
  READY_FOR_DISPATCH: "#16827a", CURRENTLY_ASSIGNED: "#247ba0", BOUND: "#247ba0", REGISTERED: "#247ba0", GENUINE_RECENT: "#16827a",
  FOR_APPROVAL: "#d69e2e", NEEDS_MORE_DETAILS: "#d69e2e", NEEDS_ATTENTION: "#d69e2e", SCHEDULED: "#d69e2e", FLEET_REFERENCE_BASELINE: "#d69e2e",
  REJECTED: "#8f1d35", CANCELLED: "#8f1d35", FAILED: "#b83248", INACTIVE: "#8f1d35", UNAVAILABLE: "#8f1d35", RESTRICTED_ENTRY: "#b83248",
  CURRENT_AI: "#16827a", HISTORICAL_AI_BASELINE: "#7656a7", IN_PROGRESS: "#7656a7", OPEN: "#c05640",
};

export const colorFor = (item: DashboardValue, index: number) =>
  semanticColors[item.value] ?? colors[index % colors.length];
