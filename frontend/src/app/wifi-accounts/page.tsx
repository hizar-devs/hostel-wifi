import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { WifiAccountsManagement } from "@/components/wifi-accounts/WifiAccountsManagement";

export const metadata: Metadata = {
  title: "Wi-Fi Accounts | HostelNet",
  description:
    "Manage simulated hostel Wi-Fi accounts, statuses, and student room links.",
};

export default function WifiAccountsPage() {
  return (
    <AppShell
      activeId="wifi-accounts"
      title="Wi-Fi Accounts"
      subtitle="Manage simulated resident Wi-Fi credentials, account statuses, and expirations."
    >
      <WifiAccountsManagement />
    </AppShell>
  );
}
