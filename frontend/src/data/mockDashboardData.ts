import type {
  AccessPointInfo,
  BlockUsage,
  NavItem,
  NetworkNotification,
  NetworkOverviewData,
  StatCardData,
} from "@/types/dashboard";

export const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    description:
      "Monitor hostel occupancy, active Wi-Fi sessions, and network health.",
  },
  {
    id: "students",
    label: "Students",
    description:
      "Manage resident profiles, room assignments, and campus ID records.",
  },
  {
    id: "rooms",
    label: "Rooms",
    description:
      "Track room occupancy across hostel blocks and floor allocations.",
  },
  {
    id: "wifi-accounts",
    label: "Wi-Fi Accounts",
    description:
      "Manage student Wi-Fi credentials, device limits, and session access.",
  },
  {
    id: "access-points",
    label: "Access Points",
    description:
      "Inspect wireless access point placement, channels, and client load.",
  },
  {
    id: "network-monitoring",
    label: "Network Monitoring",
    description:
      "View simulated bandwidth trends, latency checks, and traffic alerts.",
  },
  {
    id: "reports",
    label: "Reports",
    description:
      "Review monthly occupancy, usage summaries, and exportable logs.",
  },
  {
    id: "settings",
    label: "Settings",
    description:
      "Configure hostel network policies, bandwidth caps, and admin access.",
  },
];

/**
 * Demonstration statistics for the HostelNet admin overview.
 * Values are static sample data for UI preview purposes.
 */
export const DASHBOARD_STATS: StatCardData[] = [
  {
    id: "students",
    label: "Total Students",
    value: 250,
    detail: "Registered hostel residents (demo)",
    badge: "100% verified",
  },
  {
    id: "rooms",
    label: "Occupied Rooms",
    value: 85,
    detail: "85 of 100 rooms occupied (demo)",
    badge: "85% occupancy",
  },
  {
    id: "wifi-users",
    label: "Active Wi-Fi Users",
    value: 180,
    detail: "72% of residents connected (demo)",
    badge: "Peak evening",
  },
  {
    id: "access-points",
    label: "Access Points",
    value: 12,
    detail: "12 of 12 APs active across 3 blocks",
    badge: "All online",
  },
];

/**
 * Simulated network metrics for demonstration only.
 * Not connected to live router or controller hardware.
 */
export const NETWORK_OVERVIEW: NetworkOverviewData = {
  statusLabel: "Operational (Simulated)",
  uptimePercent: "99.94%",
  averageLatencyMs: 14,
  gatewayName: "Core-GW-01 (Demo)",
  connectedUsers: 180,
  maxUserCapacity: 300,
  band5GhzUsers: 128,
  band24GhzUsers: 52,
  activeAccessPoints: 12,
  totalAccessPoints: 12,
  downloadMbps: 640,
  uploadMbps: 185,
  totalThroughputCapacityMbps: 1000,
  dailyTrafficTb: 1.42,
};

export const ACCESS_POINTS: AccessPointInfo[] = [
  {
    id: "ap-a1",
    name: "AP-BlockA-F1",
    location: "Block A • Floor 1",
    status: "Online",
    connectedUsers: 34,
    band: "Dual-Band (5 / 2.4 GHz)",
    utilizationPercent: 62,
  },
  {
    id: "ap-a2",
    name: "AP-BlockA-F2",
    location: "Block A • Floor 2",
    status: "High Load",
    connectedUsers: 48,
    band: "5 GHz Priority",
    utilizationPercent: 84,
  },
  {
    id: "ap-b1",
    name: "AP-BlockB-F1",
    location: "Block B • Floor 1",
    status: "Online",
    connectedUsers: 39,
    band: "Dual-Band (5 / 2.4 GHz)",
    utilizationPercent: 68,
  },
  {
    id: "ap-c1",
    name: "AP-Common-Hall",
    location: "Study & Common Area",
    status: "Online",
    connectedUsers: 59,
    band: "Wi-Fi 6 (5 GHz)",
    utilizationPercent: 74,
  },
];

export const USAGE_BY_BLOCK: BlockUsage[] = [
  {
    block: "Block A (Rooms 101–135)",
    connectedUsers: 68,
    bandwidthUsedGbps: 3.8,
    bandwidthLimitGbps: 5.0,
    utilizationPercent: 76,
  },
  {
    block: "Block B (Rooms 201–235)",
    connectedUsers: 61,
    bandwidthUsedGbps: 3.1,
    bandwidthLimitGbps: 5.0,
    utilizationPercent: 62,
  },
  {
    block: "Block C & Study Hall",
    connectedUsers: 51,
    bandwidthUsedGbps: 2.7,
    bandwidthLimitGbps: 4.0,
    utilizationPercent: 68,
  },
];

export const DEMO_NOTIFICATIONS: NetworkNotification[] = [
  {
    id: "notif-1",
    title: "High load on AP-BlockA-F2 (Demo)",
    description:
      "48 simulated client sessions connected during evening study hours.",
    timeAgo: "6 mins ago",
    severity: "warning",
  },
  {
    id: "notif-2",
    title: "12/12 Access Points responding (Demo)",
    description:
      "Scheduled demonstration health check completed with 14 ms avg latency.",
    timeAgo: "24 mins ago",
    severity: "info",
  },
  {
    id: "notif-3",
    title: "5 new student Wi-Fi accounts ready (Demo)",
    description:
      "Pending orientation review in the Wi-Fi Accounts module.",
    timeAgo: "1 hour ago",
    severity: "info",
  },
];
