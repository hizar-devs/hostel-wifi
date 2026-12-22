import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { WifiAccountsPage } from "@/components/pages/crud-pages";

export const metadata: Metadata = { title: "Wi-Fi accounts | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Wi-Fi accounts">
      <WifiAccountsPage />
    </Shell>
  );
}
