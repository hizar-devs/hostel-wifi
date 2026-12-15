import type { Student } from "@/types/student";

export const HOSTELNET_STUDENTS_STORAGE_KEY = "hostelnet_students_demo_v1";

/**
 * Sample demonstration student records for HostelNet.
 * Changes made in the UI are persisted only in browser localStorage.
 */
export const DEMO_STUDENTS: Student[] = [
  {
    id: "HN-2026-001",
    fullName: "Amina Khan",
    email: "amina.khan@hostelnet.edu",
    roomNumber: "A-101",
    phone: "+92 300 4128901",
    wifiStatus: "Active",
  },
  {
    id: "HN-2026-002",
    fullName: "Bilal Ahmed",
    email: "bilal.ahmed@hostelnet.edu",
    roomNumber: "A-104",
    phone: "+92 321 5582340",
    wifiStatus: "Active",
  },
  {
    id: "HN-2026-003",
    fullName: "Zara Malik",
    email: "zara.malik@hostelnet.edu",
    roomNumber: "A-202",
    phone: "+92 333 9812045",
    wifiStatus: "Inactive",
  },
  {
    id: "HN-2026-004",
    fullName: "Hamza Tariq",
    email: "hamza.tariq@hostelnet.edu",
    roomNumber: "B-105",
    phone: "+92 301 7741129",
    wifiStatus: "Active",
  },
  {
    id: "HN-2026-005",
    fullName: "Sara Iqbal",
    email: "sara.iqbal@hostelnet.edu",
    roomNumber: "B-105",
    phone: "+92 345 6120934",
    wifiStatus: "Active",
  },
  {
    id: "HN-2026-006",
    fullName: "Usman Raza",
    email: "usman.raza@hostelnet.edu",
    roomNumber: "B-210",
    phone: "+92 312 8894012",
    wifiStatus: "Inactive",
  },
  {
    id: "HN-2026-007",
    fullName: "Hira Siddiqui",
    email: "hira.siddiqui@hostelnet.edu",
    roomNumber: "C-102",
    phone: "+92 302 6643218",
    wifiStatus: "Active",
  },
  {
    id: "HN-2026-008",
    fullName: "Omar Farooq",
    email: "omar.farooq@hostelnet.edu",
    roomNumber: "C-208",
    phone: "+92 334 5091823",
    wifiStatus: "Active",
  },
  {
    id: "HN-2026-009",
    fullName: "Mariam Noor",
    email: "mariam.noor@hostelnet.edu",
    roomNumber: "A-101",
    phone: "+92 308 7420911",
    wifiStatus: "Active",
  },
  {
    id: "HN-2026-010",
    fullName: "Daniyal Sheikh",
    email: "daniyal.sheikh@hostelnet.edu",
    roomNumber: "C-208",
    phone: "+92 315 2904417",
    wifiStatus: "Inactive",
  },
];
