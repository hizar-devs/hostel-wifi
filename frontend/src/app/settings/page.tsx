import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { SettingsPage } from "@/components/pages/SettingsPage";

export const metadata: Metadata = { title: "Settings | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Settings">
      <SettingsPage />
    </Shell>
  );
}
