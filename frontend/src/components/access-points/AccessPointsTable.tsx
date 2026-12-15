import { AccessPointStatusBadge } from "@/components/access-points/AccessPointStatusBadge";
import { EditIcon, EyeIcon, SearchIcon, TrashIcon } from "@/components/icons";
import type { AccessPoint } from "@/types/accessPoint";

interface AccessPointsTableProps {
  accessPoints: AccessPoint[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onView: (accessPoint: AccessPoint) => void;
  onEdit: (accessPoint: AccessPoint) => void;
  onDelete: (accessPoint: AccessPoint) => void;
}

export function AccessPointsTable({
  accessPoints,
  hasActiveFilters,
  onResetFilters,
  onView,
  onEdit,
  onDelete,
}: AccessPointsTableProps) {
  if (accessPoints.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 px-6 py-12 text-center shadow-lg shadow-slate-950/40">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
          <SearchIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-white">
          No matching access points found
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
          {hasActiveFilters
            ? "No access points match your current search or floor/status filters."
            : "There are currently no demonstration access point records saved."}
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
        aria-labelledby="access-points-table-caption"
        className="data-table-container overflow-x-auto p-3 sm:p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        <table className="data-table w-full border-collapse text-left text-sm">
          <caption id="access-points-table-caption" className="sr-only">
            HostelNet demonstration access points inventory
          </caption>
          <thead className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Access Point ID
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Device Name
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Location / Floor
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                IP Address
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Connected Users
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Status
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Last Seen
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
            {accessPoints.map((ap) => (
              <tr
                key={ap.id}
                className="transition-colors hover:bg-slate-900/60"
              >
                <th
                  scope="row"
                  data-label="Access Point ID"
                  className="px-5 py-4 font-mono text-xs font-semibold text-blue-300 whitespace-nowrap"
                >
                  {ap.id}
                </th>
                <td
                  data-label="Device Name"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => onView(ap)}
                    className="text-left font-medium text-white underline decoration-slate-700 underline-offset-4 transition-colors hover:text-blue-300 hover:decoration-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                  >
                    {ap.name}
                  </button>
                </td>
                <td
                  data-label="Location / Floor"
                  className="px-5 py-4 text-slate-300 whitespace-nowrap"
                >
                  <span>{ap.location}</span>
                  <span className="ml-1.5 text-xs text-slate-400">
                    (Floor {ap.floor})
                  </span>
                </td>
                <td
                  data-label="IP Address"
                  className="px-5 py-4 font-mono text-xs text-slate-200 whitespace-nowrap"
                >
                  {ap.ipAddress}
                </td>
                <td
                  data-label="Connected Users"
                  className="px-5 py-4 text-slate-200 whitespace-nowrap tabular-nums"
                >
                  {ap.connectedUsers} users
                </td>
                <td
                  data-label="Status"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <AccessPointStatusBadge status={ap.status} />
                </td>
                <td
                  data-label="Last Seen"
                  className="px-5 py-4 text-xs text-slate-400 whitespace-nowrap"
                >
                  {ap.lastSeen}
                </td>
                <td
                  data-label="Actions"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView(ap)}
                      aria-label={`View details for ${ap.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                    >
                      <EyeIcon className="h-3.5 w-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(ap)}
                      aria-label={`Edit ${ap.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/50 hover:bg-blue-600/15 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(ap)}
                      aria-label={`Delete ${ap.name}`}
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
