import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { AuditLog } from "@/components/pages/AuditLog";

export const metadata: Metadata = { title: "Audit log | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Audit log">
      <AuditLog />
    </Shell>
  );
}
