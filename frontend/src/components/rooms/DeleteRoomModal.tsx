"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/icons";
import type { Room } from "@/types/room";

interface DeleteRoomModalProps {
  room: Room | null;
  assignedStudentCount: number;
  onCancel: () => void;
  onConfirm: (room: Room) => void;
}

export function DeleteRoomModal({
  room,
  assignedStudentCount,
  onCancel,
  onConfirm,
}: DeleteRoomModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (room) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [room]);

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
      {room ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b1528] p-6 text-slate-100 shadow-2xl shadow-black/70">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 id={headingId} className="text-lg font-semibold text-white">
                Delete Room {room.roomNumber}?
              </h1>
              <p className="mt-2 text-sm text-slate-300">
                Are you sure you want to remove{" "}
                <span className="font-semibold text-white">
                  Room {room.roomNumber}
                </span>{" "}
                (Floor {room.floor}, {room.capacity} beds) from the demonstration
                directory?
              </p>

              {assignedStudentCount > 0 ? (
                <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  Note: {assignedStudentCount} demonstration student
                  {assignedStudentCount === 1 ? " is" : "s are"} currently
                  assigned to this room in the Students module.
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-400">
                  This updates your browser&apos;s local demonstration data
                  (localStorage).
                </p>
              )}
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
              onClick={() => onConfirm(room)}
              className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
            >
              Delete Room
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
