import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { RoomsManagement } from "@/components/rooms/RoomsManagement";

export const metadata: Metadata = {
  title: "Rooms Management | HostelNet",
  description:
    "Manage hostel rooms, floor allocations, bed capacities, and assigned students.",
};

export default function RoomsPage() {
  return (
    <AppShell
      activeId="rooms"
      title="Rooms Management"
      subtitle="Manage hostel room capacities, availability, and student assignments."
    >
      <RoomsManagement />
    </AppShell>
  );
}
