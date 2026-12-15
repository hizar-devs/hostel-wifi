"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/icons";
import type { WifiAccount, WifiAccountStatus } from "@/types/wifiAccount";

export interface PendingStatusChange {
  account: WifiAccount;
  nextStatus: WifiAccountStatus;
}

interface WifiStatusConfirmModalProps {
  pendingChange: PendingStatusChange | null;
  onCancel: () => void;
  onConfirm: (account: WifiAccount, nextStatus: WifiAccountStatus) => void;
}

function getActionVerb(status: WifiAccountStatus): string {
  switch (status) {
    case "Active":
      return "Activate";
    case "Inactive":
      return "Deactivate";
    case "Suspended":
      return "Suspend";
  }
}

export function WifiStatusConfirmModal({
  pendingChange,
  onCancel,
  onConfirm,
}: WifiStatusConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (pendingChange) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [pendingChange]);

  const verb = pendingChange ? getActionVerb(pendingChange.nextStatus) : "";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={onCancel}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onCancel();
        }
      }}
      className="modal-dialog"
    >
      {pendingChange ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b1528] p-6 text-slate-100 shadow-2xl shadow-black/70">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 id={headingId} className="text-lg font-semibold text-white">
                {verb} Wi-Fi Account?
              </h1>
              <p className="mt-2 text-sm text-slate-300">
                Confirm changing status for{" "}
                <span className="font-semibold text-white">
                  {pendingChange.account.studentName}
                </span>{" "}
                (
                <span className="font-mono text-blue-300">
                  {pendingChange.account.username}
                </span>
                ) from{" "}
                <span className="font-medium text-white">
                  {pendingChange.account.status}
                </span>{" "}
                to{" "}
                <span className="font-medium text-white">
                  {pendingChange.nextStatus}
                </span>
                .
              </p>
              <p className="mt-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs text-slate-400">
                Frontend simulation only: this updates local browser storage and
                does not control live router or RADIUS Wi-Fi access.
              </p>
            </div>

            <button
              type="button"
              onClick={onCancel}
              aria-label="Close confirmation dialog"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-800 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              onClick={onCancel}
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() =>
                onConfirm(pendingChange.account, pendingChange.nextStatus)
              }
              className={[
                "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
                pendingChange.nextStatus === "Suspended"
                  ? "bg-rose-600 hover:bg-rose-500 focus-visible:outline-rose-400"
                  : pendingChange.nextStatus === "Active"
                  ? "bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-emerald-400"
                  : "bg-blue-600 hover:bg-blue-500 focus-visible:outline-blue-400",
              ].join(" ")}
            >
              Confirm {verb}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
