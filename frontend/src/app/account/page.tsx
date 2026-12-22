import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { AccountPage } from "@/components/pages/AccountPage";

export const metadata: Metadata = { title: "My account | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="My account">
      <AccountPage />
    </Shell>
  );
}
