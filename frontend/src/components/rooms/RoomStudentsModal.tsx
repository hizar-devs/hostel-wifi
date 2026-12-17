"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/icons";
import { RoomStatusBadge } from "@/components/rooms/RoomStatusBadge";
import { StudentStatusBadge } from "@/components/students/StudentStatusBadge";
import type { Room } from "@/types/room";
import type { Student } from "@/types/student";

interface RoomStudentsModalProps {
  room: Room | null;
  assignedStudents: Student[];
  onClose: () => void;
  onEdit: (room: Room) => void;
}

export function RoomStudentsModal({
  room,
  assignedStudents,
  onClose,
  onEdit,
}: RoomStudentsModalProps) {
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

  const occupiedBeds = assignedStudents.length;
  const availableBeds = room ? Math.max(0, room.capacity - occupiedBeds) : 0;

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
      {room ? (
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0b1528] p-6 text-slate-100 shadow-2xl shadow-black/70">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 id={headingId} className="text-lg font-semibold text-white">
                  Room {room.roomNumber}
                </h1>
                <RoomStatusBadge status={room.status} />
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Floor {room.floor} • Demonstration occupancy synced with Students
                module
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close room details"
              autoFocus
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Capacity breakdown */}
          <dl className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3 text-center">
              <dt className="text-[11px] text-slate-400">Total Capacity</dt>
              <dd className="mt-1 text-lg font-bold text-white tabular-nums">
                {room.capacity}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3 text-center">
              <dt className="text-[11px] text-slate-400">Occupied Beds</dt>
              <dd className="mt-1 text-lg font-bold text-blue-300 tabular-nums">
                {occupiedBeds}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3 text-center">
              <dt className="text-[11px] text-slate-400">Available Beds</dt>
              <dd className="mt-1 text-lg font-bold text-emerald-300 tabular-nums">
                {availableBeds}
              </dd>
            </div>
          </dl>

          {/* Assigned students list */}
          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">
                Assigned Students ({assignedStudents.length})
              </h2>
              <Link
                href="/students"
                onClick={onClose}
                className="text-xs font-medium text-blue-400 underline underline-offset-4 hover:text-blue-300"
              >
                Manage in Students
              </Link>
            </div>

            {assignedStudents.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-slate-800 bg-slate-900/50 p-4 text-center text-sm text-slate-400">
                No students are currently assigned to Room {room.roomNumber}.
              </div>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {assignedStudents.map((student) => (
                  <li
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-900/70 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">
                        {student.fullName}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        <span className="font-mono text-blue-300">
                          {student.id}
                        </span>{" "}
                        • {student.email}
                      </p>
                    </div>
                    <StudentStatusBadge status={student.wifiStatus} />
                  </li>
                ))}
              </ul>
            )}
          </div>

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
                const target = room;
                onClose();
                onEdit(target);
              }}
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Edit Room
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
