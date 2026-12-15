import { Suspense } from "react";
import { DashboardShell } from "@/components/DashboardShell";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#060d1b] p-8 text-sm text-slate-400">
          Loading HostelNet dashboard...
        </div>
      }
    >
      <DashboardShell />
    </Suspense>
  );
}
