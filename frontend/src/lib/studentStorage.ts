import {
  DEMO_STUDENTS,
  HOSTELNET_STUDENTS_STORAGE_KEY,
} from "@/data/mockStudents";
import type { Student } from "@/types/student";

const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedStudents: Student[] = DEMO_STUDENTS;

function isValidStudentRecord(item: unknown): item is Student {
  if (typeof item !== "object" || item === null) return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.fullName === "string" &&
    typeof candidate.email === "string" &&
    typeof candidate.roomNumber === "string" &&
    typeof candidate.phone === "string" &&
    (candidate.wifiStatus === "Active" || candidate.wifiStatus === "Inactive")
  );
}

export function subscribeStudents(listener: () => void): () => void {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === HOSTELNET_STUDENTS_STORAGE_KEY) {
      listener();
    }
  }

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function getStudentsSnapshot(): Student[] {
  if (typeof window === "undefined") {
    return DEMO_STUDENTS;
  }

  try {
    const raw = window.localStorage.getItem(HOSTELNET_STUDENTS_STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedStudents = DEMO_STUDENTS;
      return DEMO_STUDENTS;
    }

    if (raw === cachedRaw) {
      return cachedStudents;
    }

    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isValidStudentRecord)) {
      cachedRaw = raw;
      cachedStudents = parsed;
      return cachedStudents;
    }
  } catch {
    // Fall back to default demonstration data if storage is unavailable or invalid
  }

  return DEMO_STUDENTS;
}

export function getServerStudentsSnapshot(): Student[] {
  return DEMO_STUDENTS;
}

export function persistStudents(nextStudents: Student[]): void {
  const serialized = JSON.stringify(nextStudents);
  cachedRaw = serialized;
  cachedStudents = nextStudents;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HOSTELNET_STUDENTS_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota or private-browsing write errors
    }
  }

  listeners.forEach((listener) => listener());
}
