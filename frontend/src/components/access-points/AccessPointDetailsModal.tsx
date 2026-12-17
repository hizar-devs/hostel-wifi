"use client";

import { useEffect, useId, useRef } from "react";
import { AccessPointStatusBadge } from "@/components/access-points/AccessPointStatusBadge";
import { CloseIcon } from "@/components/icons";
import type { AccessPoint } from "@/types/accessPoint";

interface AccessPointDetailsModalProps {
  accessPoint: AccessPoint | null;
  onClose: () => void;
  onEdit: (accessPoint: AccessPoint) => void;
}

export function AccessPointDetailsModal({
  accessPoint,
  onClose,
  onEdit,
}: AccessPointDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (accessPoint) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [accessPoint]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
      className="modal-dialog"
    >
      {accessPoint ? (
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0b1528] p-6 text-slate-100 shadow-2xl shadow-black/70">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 id={headingId} className="text-lg font-semibold text-white">
                  {accessPoint.name}
                </h1>
                <AccessPointStatusBadge status={accessPoint.status} />
              </div>
              <p className="mt-1 font-mono text-xs text-blue-300">
                {accessPoint.id} • {accessPoint.model}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close access point details"
              autoFocus
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Device & Location Details */}
          <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Assigned Floor</dt>
              <dd className="mt-1 text-sm font-medium text-white">
                Floor {accessPoint.floor} ({accessPoint.location})
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">
                IP Address (Fictional Demo)
              </dt>
              <dd className="mt-1 font-mono text-sm font-medium text-white">
                {accessPoint.ipAddress}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">
                Connected Users (Demo)
              </dt>
              <dd className="mt-1 text-sm font-semibold text-white tabular-nums">
                {accessPoint.connectedUsers} clients
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Last Seen (Demo)</dt>
              <dd className="mt-1 text-sm font-medium text-white">
                {accessPoint.lastSeen}
              </dd>
            </div>
          </dl>

          {/* Demonstration Network Statistics */}
          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">
                Demonstration Network Statistics
              </h2>
              <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-300 ring-1 ring-blue-500/30">
                Simulated Telemetry
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-slate-400">Radio Band</dt>
                <dd className="mt-1 font-medium text-slate-100">
                  {accessPoint.band}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Channel</dt>
                <dd className="mt-1 font-medium text-slate-100">
                  {accessPoint.channel}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Throughput (Down/Up)</dt>
                <dd className="mt-1 font-medium text-slate-100 tabular-nums">
                  {accessPoint.downloadMbps} / {accessPoint.uploadMbps} Mbps
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Demo Uptime</dt>
                <dd className="mt-1 font-medium text-slate-100 tabular-nums">
                  {accessPoint.uptimePercent}
                </dd>
              </div>
            </dl>
          </div>

          <p className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 px-3.5 py-2.5 text-xs text-slate-400">
            Note: This device entry uses simulated demonstration data and is not
            connected to live Wi-Fi controller hardware.
          </p>

          <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-800 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                const target = accessPoint;
                onClose();
                onEdit(target);
              }}
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Edit Access Point
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
