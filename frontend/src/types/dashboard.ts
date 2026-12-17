export type NavItemId =
  | "dashboard"
  | "students"
  | "rooms"
  | "wifi-accounts"
  | "access-points"
  | "network-monitoring"
  | "reports"
  | "settings";

export interface NavItem {
  id: NavItemId;
  label: string;
  description: string;
}

export interface StatCardData {
  id: "students" | "rooms" | "wifi-users" | "access-points";
  label: string;
  value: number;
  detail: string;
  badge: string;
}

export interface AccessPointInfo {
  id: string;
  name: string;
  location: string;
  status: "Online" | "High Load";
  connectedUsers: number;
  band: string;
  utilizationPercent: number;
}

export interface BlockUsage {
  block: string;
  connectedUsers: number;
  bandwidthUsedGbps: number;
  bandwidthLimitGbps: number;
  utilizationPercent: number;
}

export interface NetworkOverviewData {
  statusLabel: string;
  uptimePercent: string;
  averageLatencyMs: number;
  gatewayName: string;
  connectedUsers: number;
  maxUserCapacity: number;
  band5GhzUsers: number;
  band24GhzUsers: number;
  activeAccessPoints: number;
  totalAccessPoints: number;
  downloadMbps: number;
  uploadMbps: number;
  totalThroughputCapacityMbps: number;
  dailyTrafficTb: number;
}

export interface NetworkNotification {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  severity: "info" | "warning";
}
