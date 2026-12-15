import type { WifiAccountStatus } from "@/types/wifiAccount";

interface WifiAccountStatusBadgeProps {
  status: WifiAccountStatus;
}

export function WifiAccountStatusBadge({
  status,
}: WifiAccountStatusBadgeProps) {
  const styleMap: Record<WifiAccountStatus, { pill: string; dot: string }> = {
    Active: {
      pill: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
      dot: "bg-emerald-400",
    },
    Inactive: {
      pill: "bg-slate-500/20 text-slate-300 ring-slate-500/40",
      dot: "bg-slate-400",
    },
    Suspended: {
      pill: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
      dot: "bg-rose-400",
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
