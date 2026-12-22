import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { AccessPointsPage } from "@/components/pages/crud-pages";

export const metadata: Metadata = { title: "Access points | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Access points">
      <AccessPointsPage />
    </Shell>
  );
}
