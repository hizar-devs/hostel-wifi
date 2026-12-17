import { DEMO_ROOMS, HOSTELNET_ROOMS_STORAGE_KEY } from "@/data/mockRooms";
import type { Room } from "@/types/room";

const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedRooms: Room[] = DEMO_ROOMS;

function isValidRoomRecord(item: unknown): item is Room {
  if (typeof item !== "object" || item === null) return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.roomNumber === "string" &&
    typeof candidate.floor === "number" &&
    Number.isInteger(candidate.floor) &&
    candidate.floor >= 1 &&
    typeof candidate.capacity === "number" &&
    Number.isInteger(candidate.capacity) &&
    candidate.capacity >= 1 &&
    (candidate.status === "Available" ||
      candidate.status === "Occupied" ||
      candidate.status === "Maintenance")
  );
}

export function subscribeRooms(listener: () => void): () => void {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === HOSTELNET_ROOMS_STORAGE_KEY) {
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

export function getRoomsSnapshot(): Room[] {
  if (typeof window === "undefined") {
    return DEMO_ROOMS;
  }

  try {
    const raw = window.localStorage.getItem(HOSTELNET_ROOMS_STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedRooms = DEMO_ROOMS;
      return DEMO_ROOMS;
    }

    if (raw === cachedRaw) {
      return cachedRooms;
    }

    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isValidRoomRecord)) {
      cachedRaw = raw;
      cachedRooms = parsed;
      return cachedRooms;
    }
  } catch {
    // Fall back to default demonstration data if storage is unavailable or invalid
  }

  return DEMO_ROOMS;
}

export function getServerRoomsSnapshot(): Room[] {
  return DEMO_ROOMS;
}

export function persistRooms(nextRooms: Room[]): void {
  const serialized = JSON.stringify(nextRooms);
  cachedRaw = serialized;
  cachedRooms = nextRooms;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HOSTELNET_ROOMS_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota or private-browsing write errors
    }
  }

  listeners.forEach((listener) => listener());
}
