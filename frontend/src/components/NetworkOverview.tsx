import {
  AccessPointsIcon,
  MonitoringIcon,
  WifiAccountsIcon,
} from "@/components/icons";
import type {
  AccessPointInfo,
  BlockUsage,
  NetworkOverviewData,
} from "@/types/dashboard";

interface NetworkOverviewProps {
  overview: NetworkOverviewData;
  accessPoints: AccessPointInfo[];
  blockUsage: BlockUsage[];
}

export function NetworkOverview({
  overview,
  accessPoints,
  blockUsage,
}: NetworkOverviewProps) {
  const userCapacityPercent = Math.round(
    (overview.connectedUsers / overview.maxUserCapacity) * 100
  );
  const band5GhzPercent = Math.round(
    (overview.band5GhzUsers / overview.connectedUsers) * 100
  );
  const band24GhzPercent = 100 - band5GhzPercent;
  const totalThroughputMbps = overview.downloadMbps + overview.uploadMbps;
  const throughputPercent = Math.min(
    100,
    Math.round(
      (totalThroughputMbps / overview.totalThroughputCapacityMbps) * 100
    )
  );

  return (
    <section
      aria-labelledby="network-overview-heading"
      className="space-y-5"
    >
      {/* Section header with explicit demonstration-data notice */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="network-overview-heading"
            className="text-lg font-semibold tracking-tight text-white sm:text-xl"
          >
            Network Overview
          </h2>
          <p className="text-sm text-slate-400">
            Summary of hostel connectivity, access point load, and bandwidth
            allocation.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-blue-400"
          />
          Demonstration Data • Simulated Metrics
        </span>
      </div>

      {/* Top row: Network Status, Connected Users, and Network Usage Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 1. Network Status */}
        <article className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 transition-colors hover:border-blue-500/30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
                <MonitoringIcon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Network Status
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-emerald-400"
              />
              Healthy
            </span>
          </div>

          <p className="mt-4 text-lg font-semibold text-white">
            {overview.statusLabel}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Simulated gateway check — not connected to live hardware.
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-4">
            <div className="rounded-xl bg-slate-900/70 p-3">
              <dt className="text-xs text-slate-400">Gateway</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-100">
                {overview.gatewayName}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <dt className="text-xs text-slate-400">Uptime (Demo)</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-100 tabular-nums">
                {overview.uptimePercent}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <dt className="text-xs text-slate-400">Avg Latency</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-100 tabular-nums">
                {overview.averageLatencyMs} ms
              </dd>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <dt className="text-xs text-slate-400">Active APs</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-100 tabular-nums">
                {overview.activeAccessPoints} / {overview.totalAccessPoints}
              </dd>
            </div>
          </dl>
        </article>

        {/* 2. Connected Users */}
        <article className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 transition-colors hover:border-blue-500/30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
                <WifiAccountsIcon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Connected Users
              </h3>
            </div>
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {userCapacityPercent}% capacity
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <p className="text-3xl font-bold text-white tabular-nums">
              {overview.connectedUsers}
            </p>
            <p className="text-sm text-slate-400 tabular-nums">
              / {overview.maxUserCapacity} max sessions (demo)
            </p>
          </div>

          <div className="mt-3">
            <div
              role="progressbar"
              aria-label="Simulated connected user capacity"
              aria-valuenow={userCapacityPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all duration-300"
                style={{ width: `${userCapacityPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">5 GHz Band (High Speed)</span>
              <span className="font-medium text-blue-300 tabular-nums">
                {overview.band5GhzUsers} users ({band5GhzPercent}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-500"
                style={{ width: `${band5GhzPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-300">2.4 GHz Band (Extended Range)</span>
              <span className="font-medium text-slate-300 tabular-nums">
                {overview.band24GhzUsers} users ({band24GhzPercent}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-slate-500"
                style={{ width: `${band24GhzPercent}%` }}
              />
            </div>
          </div>
        </article>

        {/* 3. Network Usage Overview */}
        <article className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 transition-colors hover:border-blue-500/30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
                <MonitoringIcon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Network Usage Overview
              </h3>
            </div>
            <span className="text-xs font-medium text-blue-300 tabular-nums">
              {overview.dailyTrafficTb} TB / day
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Download (Demo)</p>
              <p className="mt-1 text-xl font-bold text-white tabular-nums">
                {overview.downloadMbps}{" "}
                <span className="text-xs font-normal text-slate-400">Mbps</span>
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Upload (Demo)</p>
              <p className="mt-1 text-xl font-bold text-white tabular-nums">
                {overview.uploadMbps}{" "}
                <span className="text-xs font-normal text-slate-400">Mbps</span>
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Simulated Backhaul Load</span>
              <span className="font-medium text-slate-200 tabular-nums">
                {totalThroughputMbps} / {overview.totalThroughputCapacityMbps} Mbps (
                {throughputPercent}%)
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-400"
                style={{ width: `${throughputPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-2.5 border-t border-slate-800/80 pt-4">
            <p className="text-xs font-medium text-slate-300">
              Bandwidth by Hostel Block (Demo)
            </p>
            {blockUsage.map((item) => (
              <div key={item.block} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate text-slate-400">{item.block}</span>
                  <span className="shrink-0 font-medium text-slate-200 tabular-nums">
                    {item.bandwidthUsedGbps} / {item.bandwidthLimitGbps} GB/h
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-500/90"
                    style={{ width: `${item.utilizationPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* Bottom row: Active Access Points */}
      <article className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40">
        <div className="flex flex-col gap-2 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
              <AccessPointsIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Active Access Points
              </h3>
              <p className="text-xs text-slate-400">
                Showing {accessPoints.length} featured units out of{" "}
                {overview.totalAccessPoints} active access points (simulated
                data)
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit items-center rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
            {overview.activeAccessPoints} / {overview.totalAccessPoints} Online
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {accessPoints.map((ap) => {
            const isHighLoad = ap.status === "High Load";
            return (
              <div
                key={ap.id}
                className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-4 transition-colors hover:border-blue-500/35 hover:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {ap.name}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {ap.location}
                    </p>
                  </div>

                  <span
                    className={[
                      "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1",
                      isHighLoad
                        ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
                        : "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
                    ].join(" ")}
                  >
                    {ap.status}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Connected users</span>
                  <span className="font-semibold text-slate-100 tabular-nums">
                    {ap.connectedUsers}
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={[
                      "h-full rounded-full",
                      isHighLoad ? "bg-amber-400" : "bg-blue-500",
                    ].join(" ")}
                    style={{ width: `${ap.utilizationPercent}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate">{ap.band}</span>
                  <span className="shrink-0 tabular-nums">
                    {ap.utilizationPercent}% load
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
