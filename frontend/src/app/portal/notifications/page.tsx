import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { NotificationsList } from "@/components/pages/NotificationsList";

export const metadata: Metadata = { title: "Notices | HostelNet" };

export default function Page() {
  return (
    <Shell role="student" title="Notices">
      <NotificationsList base="/me/notifications" title="Notices" />
    </Shell>
  );
}
