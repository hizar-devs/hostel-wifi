export type AccessPointStatus = "Online" | "Offline" | "Maintenance";

export interface AccessPoint {
  id: string;
  name: string;
  floor: number;
  location: string;
  ipAddress: string;
  model: string;
  connectedUsers: number;
  status: AccessPointStatus;
  lastSeen: string;
  band: string;
  channel: string;
  downloadMbps: number;
  uploadMbps: number;
  uptimePercent: string;
}

export interface AccessPointFormValues {
  id: string;
  name: string;
  floor: string;
  location: string;
  ipAddress: string;
  model: string;
  status: AccessPointStatus;
}

export type AccessPointFormErrors = Partial<
  Record<keyof AccessPointFormValues, string>
>;

export interface AccessPointStatCardData {
  id: "total" | "online" | "offline" | "maintenance";
  label: string;
  value: number;
  detail: string;
  badge: string;
}
