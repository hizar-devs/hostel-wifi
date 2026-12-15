import {
  DEMO_ACCESS_POINTS,
  HOSTELNET_ACCESS_POINTS_STORAGE_KEY,
} from "@/data/mockAccessPoints";
import type { AccessPoint } from "@/types/accessPoint";

const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedAccessPoints: AccessPoint[] = DEMO_ACCESS_POINTS;

function isValidAccessPointRecord(item: unknown): item is AccessPoint {
  if (typeof item !== "object" || item === null) return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.floor === "number" &&
    Number.isInteger(candidate.floor) &&
    candidate.floor >= 1 &&
    typeof candidate.location === "string" &&
    typeof candidate.ipAddress === "string" &&
    typeof candidate.model === "string" &&
    typeof candidate.connectedUsers === "number" &&
    typeof candidate.lastSeen === "string" &&
    typeof candidate.band === "string" &&
    typeof candidate.channel === "string" &&
    typeof candidate.downloadMbps === "number" &&
    typeof candidate.uploadMbps === "number" &&
    typeof candidate.uptimePercent === "string" &&
    (candidate.status === "Online" ||
      candidate.status === "Offline" ||
      candidate.status === "Maintenance")
  );
}

export function subscribeAccessPoints(listener: () => void): () => void {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === HOSTELNET_ACCESS_POINTS_STORAGE_KEY) {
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

export function getAccessPointsSnapshot(): AccessPoint[] {
  if (typeof window === "undefined") {
    return DEMO_ACCESS_POINTS;
  }

  try {
    const raw = window.localStorage.getItem(
      HOSTELNET_ACCESS_POINTS_STORAGE_KEY
    );
    if (!raw) {
      cachedRaw = null;
      cachedAccessPoints = DEMO_ACCESS_POINTS;
      return DEMO_ACCESS_POINTS;
    }

    if (raw === cachedRaw) {
      return cachedAccessPoints;
    }

    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isValidAccessPointRecord)) {
      cachedRaw = raw;
      cachedAccessPoints = parsed;
      return cachedAccessPoints;
    }
  } catch {
    // Fall back to default demonstration data if storage is unavailable or invalid
  }

  return DEMO_ACCESS_POINTS;
}

export function getServerAccessPointsSnapshot(): AccessPoint[] {
  return DEMO_ACCESS_POINTS;
}

export function persistAccessPoints(nextAccessPoints: AccessPoint[]): void {
  const serialized = JSON.stringify(nextAccessPoints);
  cachedRaw = serialized;
  cachedAccessPoints = nextAccessPoints;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        HOSTELNET_ACCESS_POINTS_STORAGE_KEY,
        serialized
      );
    } catch {
      // Ignore storage quota or private-browsing write errors
    }
  }

  listeners.forEach((listener) => listener());
}
