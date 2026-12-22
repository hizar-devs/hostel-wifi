import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { PortalOverview } from "@/components/pages/Portal";

export const metadata: Metadata = { title: "My overview | HostelNet" };

export default function Page() {
  return (
    <Shell role="student" title="My overview">
      <PortalOverview />
    </Shell>
  );
}
