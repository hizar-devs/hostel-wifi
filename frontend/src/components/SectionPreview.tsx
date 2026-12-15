import Link from "next/link";
import { getNavIcon } from "@/components/icons";
import type { NavItem } from "@/types/dashboard";

interface SectionPreviewProps {
  item: NavItem;
}

export function SectionPreview({ item }: SectionPreviewProps) {
  return (
    <section
      aria-labelledby="section-preview-title"
      className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-6 shadow-lg shadow-slate-950/40 sm:p-8"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
            {getNavIcon(item.id, "h-6 w-6")}
          </div>
          <div>
            <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-medium text-blue-300 ring-1 ring-blue-500/30">
              Module Preview
            </span>
            <h2
              id="section-preview-title"
              className="mt-2 text-xl font-semibold text-white"
            >
              {item.label}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-slate-400">
              {item.description}
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex w-fit items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          Back to Dashboard
        </Link>
      </div>

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-300">
        This section is ready for connecting your hostel management workflows.
        Return to <span className="font-medium text-white">Dashboard</span> to
        view the summary statistics and simulated network overview, or open{" "}
        <Link
          href="/students"
          className="font-medium text-blue-400 underline underline-offset-4 hover:text-blue-300"
        >
          Students Management
        </Link>{" "}
        to manage demonstration student records.
      </div>
    </section>
  );
}
