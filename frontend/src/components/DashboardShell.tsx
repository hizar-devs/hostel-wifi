"use client";

import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { NetworkOverview } from "@/components/NetworkOverview";
import { SectionPreview } from "@/components/SectionPreview";
import { StatCard } from "@/components/StatCard";
import {
  ACCESS_POINTS,
  DASHBOARD_STATS,
  NAV_ITEMS,
  NETWORK_OVERVIEW,
  USAGE_BY_BLOCK,
} from "@/data/mockDashboardData";
import type { NavItemId } from "@/types/dashboard";

function isPreviewSection(value: string | null): value is NavItemId {
  return (
    value !== null &&
    value !== "dashboard" &&
    value !== "students" &&
    value !== "rooms" &&
    value !== "wifi-accounts" &&
    value !== "access-points" &&
    NAV_ITEMS.some((item) => item.id === value)
  );
}

export function DashboardShell() {
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get("section");
  const activeId: NavItemId = isPreviewSection(sectionParam)
    ? sectionParam
    : "dashboard";
  const activeItem =
    NAV_ITEMS.find((item) => item.id === activeId) ?? NAV_ITEMS[0];

  return (
    <AppShell activeId={activeId}>
      {activeId === "dashboard" ? (
        <>
          {/* Dashboard Statistics */}
          <section aria-labelledby="stats-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="stats-heading"
                className="text-lg font-semibold tracking-tight text-white sm:text-xl"
              >
                Hostel Overview
              </h2>
              <p className="text-xs text-slate-400">
                Sample resident, room, and Wi-Fi figures
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {DASHBOARD_STATS.map((stat) => (
                <StatCard key={stat.id} stat={stat} />
              ))}
            </div>
          </section>

          {/* Network Overview */}
          <NetworkOverview
            overview={NETWORK_OVERVIEW}
            accessPoints={ACCESS_POINTS}
            blockUsage={USAGE_BY_BLOCK}
          />
        </>
      ) : (
        <SectionPreview item={activeItem} />
      )}
    </AppShell>
  );
}
