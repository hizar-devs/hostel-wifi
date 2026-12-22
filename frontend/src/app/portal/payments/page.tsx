import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { PortalPayments } from "@/components/pages/Portal";

export const metadata: Metadata = { title: "My fees | HostelNet" };

export default function Page() {
  return (
    <Shell role="student" title="My fees">
      <PortalPayments />
    </Shell>
  );
}
