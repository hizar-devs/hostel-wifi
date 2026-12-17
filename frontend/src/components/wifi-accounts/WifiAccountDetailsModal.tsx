"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/icons";
import { WifiAccountStatusBadge } from "@/components/wifi-accounts/WifiAccountStatusBadge";
import type { WifiAccount, WifiAccountStatus } from "@/types/wifiAccount";

interface WifiAccountDetailsModalProps {
  account: WifiAccount | null;
  onClose: () => void;
  onEdit: (account: WifiAccount) => void;
  onRequestStatusChange: (
    account: WifiAccount,
    nextStatus: WifiAccountStatus
  ) => void;
}

export function WifiAccountDetailsModal({
  account,
  onClose,
  onEdit,
  onRequestStatusChange,
}: WifiAccountDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (account) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [account]);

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
      {account ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b1528] p-6 text-slate-100 shadow-2xl shadow-black/70">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 id={headingId} className="text-lg font-semibold text-white">
                  {account.studentName}
                </h1>
                <WifiAccountStatusBadge status={account.status} />
              </div>
              <p className="mt-1 font-mono text-xs text-blue-300">
                @{account.username} • {account.studentId}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close account details"
              autoFocus
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Username</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-white">
                {account.username}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Assigned Room</dt>
              <dd className="mt-1 text-sm font-medium text-white">
                {account.assignedRoom}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Created Date</dt>
              <dd className="mt-1 text-sm font-medium text-white tabular-nums">
                {account.createdDate}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Expiry Date</dt>
              <dd className="mt-1 text-sm font-medium text-white tabular-nums">
                {account.expiryDate}
              </dd>
            </div>
          </dl>

          <p className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 px-3.5 py-2.5 text-xs text-slate-400">
            Simulation notice: Credentials are hidden and not stored in
            localStorage. Status changes here only update demonstration state.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 pt-4">
            <div className="flex flex-wrap gap-2">
              {account.status !== "Active" ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = account;
                    onClose();
                    onRequestStatusChange(target, "Active");
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                >
                  Activate
                </button>
              ) : null}
              {account.status !== "Inactive" ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = account;
                    onClose();
                    onRequestStatusChange(target, "Inactive");
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-600 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  Deactivate
                </button>
              ) : null}
              {account.status !== "Suspended" ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = account;
                    onClose();
                    onRequestStatusChange(target, "Suspended");
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                >
                  Suspend
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = account;
                  onClose();
                  onEdit(target);
                }}
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                Edit Account
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
