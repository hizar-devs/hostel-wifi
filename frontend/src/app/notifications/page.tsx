import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { NotificationsList } from "@/components/pages/NotificationsList";

export const metadata: Metadata = { title: "Notifications | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Notifications">
      <NotificationsList base="/notifications" title="Notifications" />
    </Shell>
  );
}
