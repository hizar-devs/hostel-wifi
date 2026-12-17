export type RoomStatus = "Available" | "Occupied" | "Maintenance";

export interface Room {
  roomNumber: string;
  floor: number;
  capacity: number;
  status: RoomStatus;
}

export interface RoomFormValues {
  roomNumber: string;
  floor: string;
  capacity: string;
  status: RoomStatus;
}

export type RoomFormErrors = Partial<Record<keyof RoomFormValues, string>>;

export interface RoomStatCardData {
  id: "total" | "available" | "occupied" | "maintenance";
  label: string;
  value: number;
  detail: string;
  badge: string;
}
