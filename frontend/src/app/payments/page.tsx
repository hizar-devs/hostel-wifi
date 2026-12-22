import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { PaymentsAdmin } from "@/components/pages/PaymentsAdmin";

export const metadata: Metadata = { title: "Fees and payments | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Fees and payments">
      <PaymentsAdmin />
    </Shell>
  );
}
