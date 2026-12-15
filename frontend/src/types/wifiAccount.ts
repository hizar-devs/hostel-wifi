export type WifiAccountStatus = "Active" | "Inactive" | "Suspended";

/**
 * Non-sensitive demonstration Wi-Fi account record.
 * Passwords are never persisted in browser localStorage.
 */
export interface WifiAccount {
  id: string;
  studentId: string;
  studentName: string;
  username: string;
  assignedRoom: string;
  status: WifiAccountStatus;
  createdDate: string;
  expiryDate: string;
}

export interface WifiAccountFormValues {
  studentId: string;
  username: string;
  password: string;
  assignedRoom: string;
  status: WifiAccountStatus;
  expiryDate: string;
}

export type WifiAccountFormErrors = Partial<
  Record<keyof WifiAccountFormValues, string>
>;

export interface WifiStatCardData {
  id: "total" | "active" | "inactive" | "suspended";
  label: string;
  value: number;
  detail: string;
  badge: string;
}
