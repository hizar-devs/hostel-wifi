import type { Room, RoomStatCardData } from "@/types/room";

export const HOSTELNET_ROOMS_STORAGE_KEY = "hostelnet_rooms_demo_v1";

/**
 * Hostel-wide demonstration room statistics.
 * Static sample figures for UI preview purposes.
 */
export const ROOM_OVERVIEW_STATS: RoomStatCardData[] = [
  {
    id: "total",
    label: "Total Rooms",
    value: 100,
    detail: "Across Blocks A, B, and C (demo)",
    badge: "Hostel total",
  },
  {
    id: "available",
    label: "Available Rooms",
    value: 15,
    detail: "Ready for student check-in (demo)",
    badge: "15% open",
  },
  {
    id: "occupied",
    label: "Occupied Rooms",
    value: 75,
    detail: "Currently assigned to residents (demo)",
    badge: "75% occupied",
  },
  {
    id: "maintenance",
    label: "Maintenance Rooms",
    value: 10,
    detail: "Scheduled inspection or Wi-Fi work (demo)",
    badge: "10% offline",
  },
];

/**
 * 12 demonstration rooms aligned with the student room assignments
 * in mockStudents.ts. Changes in the UI persist only in localStorage.
 */
export const DEMO_ROOMS: Room[] = [
  { roomNumber: "A-101", floor: 1, capacity: 3, status: "Occupied" },
  { roomNumber: "A-104", floor: 1, capacity: 2, status: "Occupied" },
  { roomNumber: "A-108", floor: 1, capacity: 2, status: "Available" },
  { roomNumber: "A-202", floor: 2, capacity: 2, status: "Occupied" },
  { roomNumber: "A-206", floor: 2, capacity: 3, status: "Maintenance" },
  { roomNumber: "B-105", floor: 1, capacity: 2, status: "Occupied" },
  { roomNumber: "B-109", floor: 1, capacity: 2, status: "Available" },
  { roomNumber: "B-210", floor: 2, capacity: 2, status: "Occupied" },
  { roomNumber: "B-304", floor: 3, capacity: 4, status: "Available" },
  { roomNumber: "C-102", floor: 1, capacity: 2, status: "Occupied" },
  { roomNumber: "C-208", floor: 2, capacity: 3, status: "Occupied" },
  { roomNumber: "C-312", floor: 3, capacity: 2, status: "Maintenance" },
];
