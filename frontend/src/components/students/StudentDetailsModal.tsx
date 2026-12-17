"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/icons";
import { StudentStatusBadge } from "@/components/students/StudentStatusBadge";
import type { Student } from "@/types/student";

interface StudentDetailsModalProps {
  student: Student | null;
  onClose: () => void;
  onEdit: (student: Student) => void;
}

export function StudentDetailsModal({
  student,
  onClose,
  onEdit,
}: StudentDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (student) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [student]);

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
      {student ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b1528] p-6 text-slate-100 shadow-2xl shadow-black/70">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-300 ring-1 ring-blue-500/30">
                Demonstration Record
              </span>
              <h1
                id={headingId}
                className="mt-2 text-lg font-semibold text-white"
              >
                {student.fullName}
              </h1>
              <p className="text-xs font-mono text-slate-400">{student.id}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close student details"
              autoFocus
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Student ID</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-white">
                {student.id}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Assigned Room</dt>
              <dd className="mt-1 text-sm font-medium text-white">
                {student.roomNumber}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5 sm:col-span-2">
              <dt className="text-xs text-slate-400">Email Address</dt>
              <dd className="mt-1 break-all text-sm font-medium text-white">
                {student.email}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Phone Number</dt>
              <dd className="mt-1 text-sm font-medium text-white">
                {student.phone}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/70 p-3.5">
              <dt className="text-xs text-slate-400">Wi-Fi Status</dt>
              <dd className="mt-1.5">
                <StudentStatusBadge status={student.wifiStatus} />
              </dd>
            </div>
          </dl>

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
                const target = student;
                onClose();
                onEdit(target);
              }}
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Edit Student
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
