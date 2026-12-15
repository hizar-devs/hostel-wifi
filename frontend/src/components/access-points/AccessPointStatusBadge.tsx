import type { AccessPointStatus } from "@/types/accessPoint";

interface AccessPointStatusBadgeProps {
  status: AccessPointStatus;
}

export function AccessPointStatusBadge({
  status,
}: AccessPointStatusBadgeProps) {
  const styleMap: Record<AccessPointStatus, { pill: string; dot: string }> = {
    Online: {
      pill: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
      dot: "bg-emerald-400",
    },
    Offline: {
      pill: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
      dot: "bg-rose-400",
    },
    Maintenance: {
      pill: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
      dot: "bg-amber-400",
    },
  };

  const styles = styleMap[status];

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1",
        styles.pill,
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={["h-1.5 w-1.5 rounded-full", styles.dot].join(" ")}
      />
      {status}
    </span>
  );
}
