import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { WardensPage } from "@/components/pages/crud-pages";

export const metadata: Metadata = { title: "Wardens and admins | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Wardens and admins">
      <WardensPage />
    </Shell>
  );
}
