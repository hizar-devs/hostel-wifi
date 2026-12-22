import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { ComplaintsAdmin } from "@/components/pages/ComplaintsAdmin";

export const metadata: Metadata = { title: "Complaints | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Complaints">
      <ComplaintsAdmin />
    </Shell>
  );
}
