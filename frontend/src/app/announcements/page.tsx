import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { AnnouncementsPage } from "@/components/pages/crud-pages";

export const metadata: Metadata = { title: "Announcements | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Announcements">
      <AnnouncementsPage />
    </Shell>
  );
}
