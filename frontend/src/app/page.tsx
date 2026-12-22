import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { AdminDashboard } from "@/components/pages/AdminDashboard";

export const metadata: Metadata = { title: "Dashboard | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Dashboard">
      <AdminDashboard />
    </Shell>
  );
}
