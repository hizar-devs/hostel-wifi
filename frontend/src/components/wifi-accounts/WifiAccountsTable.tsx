import { EditIcon, EyeIcon, SearchIcon } from "@/components/icons";
import { WifiAccountStatusBadge } from "@/components/wifi-accounts/WifiAccountStatusBadge";
import type { WifiAccount, WifiAccountStatus } from "@/types/wifiAccount";

interface WifiAccountsTableProps {
  accounts: WifiAccount[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onView: (account: WifiAccount) => void;
  onEdit: (account: WifiAccount) => void;
  onRequestStatusChange: (
    account: WifiAccount,
    nextStatus: WifiAccountStatus
  ) => void;
}

export function WifiAccountsTable({
  accounts,
  hasActiveFilters,
  onResetFilters,
  onView,
  onEdit,
  onRequestStatusChange,
}: WifiAccountsTableProps) {
  if (accounts.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 px-6 py-12 text-center shadow-lg shadow-slate-950/40">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
          <SearchIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-white">
          No matching Wi-Fi accounts found
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
          {hasActiveFilters
            ? "No Wi-Fi accounts match your current search or room/status filters."
            : "There are currently no demonstration Wi-Fi accounts saved."}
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
        aria-labelledby="wifi-accounts-table-caption"
        className="data-table-container overflow-x-auto p-3 sm:p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        <table className="data-table w-full border-collapse text-left text-sm">
          <caption id="wifi-accounts-table-caption" className="sr-only">
            HostelNet demonstration Wi-Fi accounts directory
          </caption>
          <thead className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Student Name
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Student ID
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Username
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Assigned Room
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Account Status
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Created Date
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
            {accounts.map((account) => (
              <tr
                key={account.id}
                className="transition-colors hover:bg-slate-900/60"
              >
                <th
                  scope="row"
                  data-label="Student Name"
                  className="px-5 py-4 font-medium text-white whitespace-nowrap"
                >
                  {account.studentName}
                </th>
                <td
                  data-label="Student ID"
                  className="px-5 py-4 font-mono text-xs font-semibold text-blue-300 whitespace-nowrap"
                >
                  {account.studentId}
                </td>
                <td
                  data-label="Username"
                  className="px-5 py-4 font-mono text-xs text-slate-200 whitespace-nowrap"
                >
                  {account.username}
                </td>
                <td
                  data-label="Assigned Room"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <span className="inline-flex rounded-lg bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-slate-700/70">
                    {account.assignedRoom}
                  </span>
                </td>
                <td
                  data-label="Account Status"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <WifiAccountStatusBadge status={account.status} />
                </td>
                <td
                  data-label="Created Date"
                  className="px-5 py-4 text-xs text-slate-400 whitespace-nowrap tabular-nums"
                >
                  {account.createdDate}
                </td>
                <td
                  data-label="Actions"
                  className="px-5 py-4 whitespace-nowrap"
                >
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView(account)}
                      aria-label={`View Wi-Fi account for ${account.studentName}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                    >
                      <EyeIcon className="h-3.5 w-3.5" />
                      <span>View</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEdit(account)}
                      aria-label={`Edit Wi-Fi account for ${account.studentName}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/50 hover:bg-blue-600/15 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    {account.status !== "Active" ? (
                      <button
                        type="button"
                        onClick={() => onRequestStatusChange(account, "Active")}
                        aria-label={`Activate ${account.username}`}
                        className="inline-flex items-center rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                      >
                        Activate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onRequestStatusChange(account, "Inactive")
                        }
                        aria-label={`Deactivate ${account.username}`}
                        className="inline-flex items-center rounded-lg border border-slate-600/80 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                      >
                        Deactivate
                      </button>
                    )}

                    {account.status !== "Suspended" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onRequestStatusChange(account, "Suspended")
                        }
                        aria-label={`Suspend ${account.username}`}
                        className="inline-flex items-center rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                      >
                        Suspend
                      </button>
                    ) : null}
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
