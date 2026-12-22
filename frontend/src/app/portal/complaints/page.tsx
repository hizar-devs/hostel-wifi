import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { PortalComplaints } from "@/components/pages/Portal";

export const metadata: Metadata = { title: "My complaints | HostelNet" };

export default function Page() {
  return (
    <Shell role="student" title="My complaints">
      <PortalComplaints />
    </Shell>
  );
}
