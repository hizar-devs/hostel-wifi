import {
  DEMO_WIFI_ACCOUNTS,
  HOSTELNET_WIFI_ACCOUNTS_STORAGE_KEY,
} from "@/data/mockWifiAccounts";
import type { WifiAccount } from "@/types/wifiAccount";

const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedAccounts: WifiAccount[] = DEMO_WIFI_ACCOUNTS;

function isValidWifiAccountRecord(item: unknown): item is WifiAccount {
  if (typeof item !== "object" || item === null) return false;
  const candidate = item as Record<string, unknown>;
  // Never accept or store a password property in persisted account objects
  if ("password" in candidate) return false;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.studentId === "string" &&
    typeof candidate.studentName === "string" &&
    typeof candidate.username === "string" &&
    typeof candidate.assignedRoom === "string" &&
    typeof candidate.createdDate === "string" &&
    typeof candidate.expiryDate === "string" &&
    (candidate.status === "Active" ||
      candidate.status === "Inactive" ||
      candidate.status === "Suspended")
  );
}

export function subscribeWifiAccounts(listener: () => void): () => void {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === HOSTELNET_WIFI_ACCOUNTS_STORAGE_KEY) {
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

export function getWifiAccountsSnapshot(): WifiAccount[] {
  if (typeof window === "undefined") {
    return DEMO_WIFI_ACCOUNTS;
  }

  try {
    const raw = window.localStorage.getItem(
      HOSTELNET_WIFI_ACCOUNTS_STORAGE_KEY
    );
    if (!raw) {
      cachedRaw = null;
      cachedAccounts = DEMO_WIFI_ACCOUNTS;
      return DEMO_WIFI_ACCOUNTS;
    }

    if (raw === cachedRaw) {
      return cachedAccounts;
    }

    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isValidWifiAccountRecord)) {
      cachedRaw = raw;
      cachedAccounts = parsed;
      return cachedAccounts;
    }
  } catch {
    // Fall back to default demonstration data if storage is unavailable or invalid
  }

  return DEMO_WIFI_ACCOUNTS;
}

export function getServerWifiAccountsSnapshot(): WifiAccount[] {
  return DEMO_WIFI_ACCOUNTS;
}

export function persistWifiAccounts(nextAccounts: WifiAccount[]): void {
  // Strip any unexpected fields so only non-sensitive metadata is persisted
  const sanitized: WifiAccount[] = nextAccounts.map((acc) => ({
    id: acc.id,
    studentId: acc.studentId,
    studentName: acc.studentName,
    username: acc.username,
    assignedRoom: acc.assignedRoom,
    status: acc.status,
    createdDate: acc.createdDate,
    expiryDate: acc.expiryDate,
  }));

  const serialized = JSON.stringify(sanitized);
  cachedRaw = serialized;
  cachedAccounts = sanitized;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        HOSTELNET_WIFI_ACCOUNTS_STORAGE_KEY,
        serialized
      );
    } catch {
      // Ignore storage quota or private-browsing write errors
    }
  }

  listeners.forEach((listener) => listener());
}
