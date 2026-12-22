"use client";

// Shown only in the browser-only demo build (NEXT_PUBLIC_DEMO=1); renders nothing otherwise.
export function DemoBanner() {
  if (process.env.NEXT_PUBLIC_DEMO !== "1") return null;

  async function reset() {
    const { resetDemo } = await import("@/lib/demo/server");
    resetDemo();
    window.location.assign(window.location.pathname.split("/").slice(0, 2).join("/") + "/login/");
  }

  return (
    <div role="note" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-amber-500/15 px-4 py-2 text-center text-xs text-amber-200">
      <span>
        <strong>Live demo.</strong> Sample data only — it lives in your browser and is never sent to a server. The real app runs on Flask + PostgreSQL.
      </span>
      <button type="button" onClick={() => void reset()} className="rounded border border-amber-400/40 px-2 py-0.5 font-medium hover:bg-amber-500/20">
        Reset demo data
      </button>
    </div>
  );
}
