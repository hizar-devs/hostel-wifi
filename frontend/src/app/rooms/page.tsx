import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { RoomsPage } from "@/components/pages/crud-pages";

export const metadata: Metadata = { title: "Rooms | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Rooms">
      <RoomsPage />
    </Shell>
  );
}
