import type { RoomStatus } from "@/types/room";

interface RoomStatusBadgeProps {
  status: RoomStatus;
}

export function RoomStatusBadge({ status }: RoomStatusBadgeProps) {
  const styleMap: Record<RoomStatus, { pill: string; dot: string }> = {
    Available: {
      pill: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
      dot: "bg-emerald-400",
    },
    Occupied: {
      pill: "bg-blue-500/15 text-blue-300 ring-blue-500/30",
      dot: "bg-blue-400",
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
