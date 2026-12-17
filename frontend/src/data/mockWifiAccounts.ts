import type { WifiAccount, WifiStatCardData } from "@/types/wifiAccount";

export const HOSTELNET_WIFI_ACCOUNTS_STORAGE_KEY =
  "hostelnet_wifi_accounts_demo_v1";

/**
 * Hostel-wide demonstration Wi-Fi account statistics.
 * Static sample numbers for frontend UI demonstration only.
 */
export const WIFI_ACCOUNT_STATS: WifiStatCardData[] = [
  {
    id: "total",
    label: "Total Wi-Fi Accounts",
    value: 250,
    detail: "Provisioned resident accounts (demo)",
    badge: "All residents",
  },
  {
    id: "active",
    label: "Active Accounts",
    value: 180,
    detail: "Simulated active access profiles (demo)",
    badge: "72% active",
  },
  {
    id: "inactive",
    label: "Inactive Accounts",
    value: 45,
    detail: "Pending check-in or disabled (demo)",
    badge: "18% inactive",
  },
  {
    id: "suspended",
    label: "Suspended Accounts",
    value: 25,
    detail: "Temporarily restricted in demo view",
    badge: "10% suspended",
  },
];

/**
 * 10 demonstration Wi-Fi accounts linked to the sample students in mockStudents.ts.
 * Contains only non-sensitive display metadata; no passwords are stored.
 */
export const DEMO_WIFI_ACCOUNTS: WifiAccount[] = [
  {
    id: "WIFI-001",
    studentId: "HN-2026-001",
    studentName: "Amina Khan",
    username: "amina.khan",
    assignedRoom: "A-101",
    status: "Active",
    createdDate: "2026-09-01",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-002",
    studentId: "HN-2026-002",
    studentName: "Bilal Ahmed",
    username: "bilal.ahmed",
    assignedRoom: "A-104",
    status: "Active",
    createdDate: "2026-09-02",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-003",
    studentId: "HN-2026-003",
    studentName: "Zara Malik",
    username: "zara.malik",
    assignedRoom: "A-202",
    status: "Inactive",
    createdDate: "2026-09-03",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-004",
    studentId: "HN-2026-004",
    studentName: "Hamza Tariq",
    username: "hamza.tariq",
    assignedRoom: "B-105",
    status: "Active",
    createdDate: "2026-09-04",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-005",
    studentId: "HN-2026-005",
    studentName: "Sara Iqbal",
    username: "sara.iqbal",
    assignedRoom: "B-105",
    status: "Active",
    createdDate: "2026-09-05",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-006",
    studentId: "HN-2026-006",
    studentName: "Usman Raza",
    username: "usman.raza",
    assignedRoom: "B-210",
    status: "Suspended",
    createdDate: "2026-09-06",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-007",
    studentId: "HN-2026-007",
    studentName: "Hira Siddiqui",
    username: "hira.siddiqui",
    assignedRoom: "C-102",
    status: "Active",
    createdDate: "2026-09-07",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-008",
    studentId: "HN-2026-008",
    studentName: "Omar Farooq",
    username: "omar.farooq",
    assignedRoom: "C-208",
    status: "Active",
    createdDate: "2026-09-08",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-009",
    studentId: "HN-2026-009",
    studentName: "Mariam Noor",
    username: "mariam.noor",
    assignedRoom: "A-101",
    status: "Active",
    createdDate: "2026-09-09",
    expiryDate: "2027-06-30",
  },
  {
    id: "WIFI-010",
    studentId: "HN-2026-010",
    studentName: "Daniyal Sheikh",
    username: "daniyal.sheikh",
    assignedRoom: "C-208",
    status: "Inactive",
    createdDate: "2026-09-10",
    expiryDate: "2027-06-30",
  },
];
