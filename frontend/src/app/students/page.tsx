import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { StudentsPage } from "@/components/pages/crud-pages";

export const metadata: Metadata = { title: "Students | HostelNet" };

export default function Page() {
  return (
    <Shell role="staff-side" title="Students">
      <StudentsPage />
    </Shell>
  );
}
