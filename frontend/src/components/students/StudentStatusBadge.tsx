import type { WifiStatus } from "@/types/student";

interface StudentStatusBadgeProps {
  status: WifiStatus;
}

export function StudentStatusBadge({ status }: StudentStatusBadgeProps) {
  const isActive = status === "Active";

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1",
        isActive
          ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
          : "bg-rose-500/15 text-rose-300 ring-rose-500/30",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "h-1.5 w-1.5 rounded-full",
          isActive ? "bg-emerald-400" : "bg-rose-400",
        ].join(" ")}
      />
      {status}
    </span>
  );
}
