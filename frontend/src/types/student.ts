export type WifiStatus = "Active" | "Inactive";

export interface Student {
  id: string;
  fullName: string;
  email: string;
  roomNumber: string;
  phone: string;
  wifiStatus: WifiStatus;
}

export interface StudentFormValues {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  roomNumber: string;
  wifiStatus: WifiStatus;
}

export type StudentFormErrors = Partial<Record<keyof StudentFormValues, string>>;
