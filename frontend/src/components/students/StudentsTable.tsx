import { EditIcon, EyeIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { StudentStatusBadge } from "@/components/students/StudentStatusBadge";
import type { Student } from "@/types/student";

interface StudentsTableProps {
  students: Student[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onView: (student: Student) => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

export function StudentsTable({
  students,
  hasActiveFilters,
  onResetFilters,
  onView,
  onEdit,
  onDelete,
}: StudentsTableProps) {
  if (students.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 px-6 py-12 text-center shadow-lg shadow-slate-950/40">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
          <SearchIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-white">
          No matching students found
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
          {hasActiveFilters
            ? "No student records match your current search query or room/status filters."
            : "There are currently no demonstration student records saved."}
        </p>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Clear Search &amp; Filters
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 shadow-lg shadow-slate-950/40 overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="students-table-caption"
        className="students-table-container overflow-x-auto p-3 sm:p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        <table className="students-table w-full border-collapse text-left text-sm">
          <caption id="students-table-caption" className="sr-only">
            HostelNet demonstration students directory
          </caption>
          <thead className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Student ID
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Full Name
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Email
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Room
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Phone
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Wi-Fi Status
              </th>
              <th
                scope="col"
                className="px-5 py-3.5 text-right whitespace-nowrap"
              >
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/80">
            {students.map((student) => (
              <tr
                key={student.id}
                className="transition-colors hover:bg-slate-900/60"
              >
                <th
                  scope="row"
                  data-label="Student ID"
                  className="px-5 py-4 font-mono text-xs font-semibold text-blue-300 whitespace-nowrap"
                >
                  {student.id}
                </th>
                <td
                  data-label="Full Name"
                  className="px-5 py-4 font-medium text-white whitespace-nowrap"
                >
                  {student.fullName}
                </td>
                <td
                  data-label="Email"
                  className="px-5 py-4 text-slate-300 whitespace-nowrap"
                >
                  {student.email}
                </td>
                <td
                  data-label="Room"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <span className="inline-flex rounded-lg bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-slate-700/70">
                    {student.roomNumber}
                  </span>
                </td>
                <td
                  data-label="Phone"
                  className="px-5 py-4 text-slate-300 whitespace-nowrap tabular-nums"
                >
                  {student.phone}
                </td>
                <td
                  data-label="Wi-Fi Status"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <StudentStatusBadge status={student.wifiStatus} />
                </td>
                <td
                  data-label="Actions"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView(student)}
                      aria-label={`View ${student.fullName}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                    >
                      <EyeIcon className="h-3.5 w-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(student)}
                      aria-label={`Edit ${student.fullName}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/50 hover:bg-blue-600/15 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(student)}
                      aria-label={`Delete ${student.fullName}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:border-rose-500/50 hover:bg-rose-600/15 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
