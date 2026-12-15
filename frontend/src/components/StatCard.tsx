import { getStatIcon } from "@/components/icons";
import type { StatCardData } from "@/types/dashboard";

interface StatCardProps {
  stat: StatCardData;
}

export function StatCard({ stat }: StatCardProps) {
  return (
    <article className="group rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:bg-[#0e1b33]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30 transition-colors group-hover:bg-blue-500/20 group-hover:text-blue-300">
          {getStatIcon(stat.id, "h-5 w-5")}
        </div>

        <span className="inline-flex items-center rounded-full bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-blue-300 ring-1 ring-slate-700/80">
          {stat.badge}
        </span>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-slate-400">{stat.label}</p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-white tabular-nums">
          {stat.value}
        </p>
        <p className="mt-2 text-xs text-slate-400">{stat.detail}</p>
      </div>
    </article>
  );
}
