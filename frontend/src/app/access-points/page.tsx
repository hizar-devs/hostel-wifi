import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { AccessPointsManagement } from "@/components/access-points/AccessPointsManagement";

export const metadata: Metadata = {
  title: "Access Point Management | HostelNet",
  description:
    "Manage demonstration wireless access points, floor coverage, and simulated connected client counts.",
};

export default function AccessPointsPage() {
  return (
    <AppShell
      activeId="access-points"
      title="Access Point Management"
      subtitle="Inspect wireless access point inventory, floor placement, and simulated load."
    >
      <AccessPointsManagement />
    </AppShell>
  );
}
