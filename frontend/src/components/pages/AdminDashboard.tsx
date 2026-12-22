"use client";

import Link from "next/link";
import { Card, ErrorBox, Loading, money, PageHeader } from "@/components/ui/kit";
import { useApi } from "@/lib/useApi";

interface Summary {
  students: { total: number; withActiveWifi: number };
  rooms: { total: number; available: number; occupied: number; maintenance: number; totalBeds: number; occupiedBeds: number };
  wifiAccounts: { total: number; active: number; inactive: number; suspended: number; expiringWithin30Days: number };
  accessPoints: { total: number; online: number; offline: number; maintenance: number };
  complaints: { total: number; open: number; pending: number; resolved: number; closed: number } & Record<string, number>;
  fees: { month: string; due: number; collected: number; outstanding: number; records: Record<string, number>; overdueAllTime: number };
  network: { message: string };
}

interface Usage {
  hasData: boolean;
  message: string | null;
  sources: { source: string; downloadBytes: number; uploadBytes: number; simulated: boolean }[];
  topUsers: { username: string; name: string; totalBytes: number }[];
}

function gb(bytes: number) {
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function Stat({ label, value, hint, href }: { label: string; value: string | number; hint?: string; href?: string }) {
  const body = (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 transition-colors hover:border-slate-700">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} prefetch={false}>{body}</Link> : body;
}

function Bars({ items, label }: { items: { name: string; value: number; color: string }[]; label: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3" aria-label={label}>
      {items.map((item) => (
        <li key={item.name}>
          <div className="mb-1 flex justify-between text-xs text-slate-300"><span>{item.name}</span><span>{item.value}</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-800" role="presentation">
            <div className={`h-full rounded-full ${item.color}`} style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AdminDashboard() {
  const { data, loading, error, reload } = useApi<Summary>("/dashboard/summary");
  const usage = useApi<Usage>("/usage/summary?days=30");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading || !data) return <Loading label="Loading dashboard…" />;
  const monthName = new Date(data.fees.month).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const collectedPct = data.fees.due > 0 ? Math.round((data.fees.collected / data.fees.due) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Live figures from your hostel database." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total students" value={data.students.total} href="/students" />
        <Stat label="Total rooms" value={data.rooms.total} hint={`${data.rooms.occupiedBeds} of ${data.rooms.totalBeds} beds used`} href="/rooms" />
        <Stat label="Occupied rooms" value={data.rooms.occupied} href="/rooms" />
        <Stat label="Available rooms" value={data.rooms.available} hint={`${data.rooms.maintenance} under maintenance`} href="/rooms" />
        <Stat label="Active Wi-Fi accounts" value={data.wifiAccounts.active} hint={`${data.wifiAccounts.expiringWithin30Days} expiring within 30 days`} href="/wifi-accounts" />
        <Stat label="Pending complaints" value={data.complaints.pending} hint={`${data.complaints.total} in total`} href="/complaints" />
        <Stat label={`Fees collected · ${monthName}`} value={money(data.fees.collected)} hint={`${collectedPct}% of ${money(data.fees.due)}`} href="/payments" />
        <Stat label="Fees outstanding" value={money(data.fees.outstanding)} hint={`${data.fees.overdueAllTime} overdue record(s)`} href="/payments" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Rooms by status">
          <Bars label="Rooms by status" items={[
            { name: "Available", value: data.rooms.available, color: "bg-emerald-500" },
            { name: "Occupied", value: data.rooms.occupied, color: "bg-blue-500" },
            { name: "Maintenance", value: data.rooms.maintenance, color: "bg-amber-500" },
          ]} />
        </Card>
        <Card title="Complaints by status">
          <Bars label="Complaints by status" items={[
            { name: "Open", value: data.complaints.open, color: "bg-amber-500" },
            { name: "In progress", value: data.complaints["in progress"] ?? 0, color: "bg-blue-500" },
            { name: "Resolved", value: data.complaints.resolved, color: "bg-emerald-500" },
            { name: "Closed", value: data.complaints.closed, color: "bg-slate-500" },
          ]} />
        </Card>
        <Card title={`Fee records · ${monthName}`}>
          <Bars label="Fee records by status" items={[
            { name: "Paid", value: data.fees.records.paid ?? 0, color: "bg-emerald-500" },
            { name: "Partial", value: data.fees.records.partial ?? 0, color: "bg-amber-500" },
            { name: "Pending", value: data.fees.records.pending ?? 0, color: "bg-blue-500" },
            { name: "Overdue", value: data.fees.records.overdue ?? 0, color: "bg-red-500" },
          ]} />
          <p className="mt-3 text-xs text-slate-500">Counts include all months.</p>
        </Card>
      </div>

      <Card title="Internet usage · last 30 days">
        {usage.data?.hasData ? (
          <div className="space-y-3 text-sm text-slate-300">
            {usage.data.sources.map((src) => (
              <p key={src.source}>
                Download {gb(src.downloadBytes)} · Upload {gb(src.uploadBytes)}{" "}
                <span className="text-xs text-slate-500">(source: {src.simulated ? "simulated demo data" : src.source})</span>
              </p>
            ))}
            <ul className="text-xs text-slate-400">
              {usage.data.topUsers.map((u) => <li key={u.username}>{u.name} (@{u.username}) — {gb(u.totalBytes)}</li>)}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-slate-300">{usage.data?.message ?? data.network.message}</p>
        )}
        <p className="mt-2 text-xs text-slate-500">Access points registered: {data.accessPoints.total} ({data.accessPoints.online} marked online — set by hand, not measured).</p>
      </Card>
    </div>
  );
}
