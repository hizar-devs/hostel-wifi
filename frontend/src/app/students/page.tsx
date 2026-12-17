import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { StudentsManagement } from "@/components/students/StudentsManagement";

export const metadata: Metadata = {
  title: "Students Management | HostelNet",
  description:
    "Manage hostel student records, room assignments, and Wi-Fi account status.",
};

export default function StudentsPage() {
  return (
    <AppShell
      activeId="students"
      title="Students Management"
      subtitle="Manage hostel residents, room assignments, and Wi-Fi access."
    >
      <StudentsManagement />
    </AppShell>
  );
}
