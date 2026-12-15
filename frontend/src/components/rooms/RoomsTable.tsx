import { EditIcon, EyeIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { RoomStatusBadge } from "@/components/rooms/RoomStatusBadge";
import type { Room } from "@/types/room";
import type { Student } from "@/types/student";

interface RoomsTableProps {
  rooms: Room[];
  studentsByRoom: Map<string, Student[]>;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onViewStudents: (room: Room) => void;
  onEdit: (room: Room) => void;
  onDelete: (room: Room) => void;
}

export function RoomsTable({
  rooms,
  studentsByRoom,
  hasActiveFilters,
  onResetFilters,
  onViewStudents,
  onEdit,
  onDelete,
}: RoomsTableProps) {
  if (rooms.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 px-6 py-12 text-center shadow-lg shadow-slate-950/40">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
          <SearchIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-white">
          No matching rooms found
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
          {hasActiveFilters
            ? "No hostel rooms match your current search or floor/status filters."
            : "There are currently no demonstration room records saved."}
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
        aria-labelledby="rooms-table-caption"
        className="data-table-container overflow-x-auto p-3 sm:p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        <table className="data-table w-full border-collapse text-left text-sm">
          <caption id="rooms-table-caption" className="sr-only">
            HostelNet demonstration rooms directory
          </caption>
          <thead className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Room Number
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Floor
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Room Capacity
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Occupied Beds
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Assigned Students
              </th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                Room Status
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
            {rooms.map((room) => {
              const assigned =
                studentsByRoom.get(room.roomNumber.toUpperCase()) ?? [];
              const occupiedBeds = assigned.length;
              const availableBeds = Math.max(0, room.capacity - occupiedBeds);
              const occupancyPercent = Math.min(
                100,
                Math.round((occupiedBeds / room.capacity) * 100)
              );

              return (
                <tr
                  key={room.roomNumber}
                  className="transition-colors hover:bg-slate-900/60"
                >
                  <th
                    scope="row"
                    data-label="Room Number"
                    className="px-5 py-4 font-mono text-xs font-semibold text-blue-300 whitespace-nowrap"
                  >
                    {room.roomNumber}
                  </th>
                  <td
                    data-label="Floor"
                    className="px-5 py-4 text-slate-300 whitespace-nowrap"
                  >
                    Floor {room.floor}
                  </td>
                  <td
                    data-label="Room Capacity"
                    className="px-5 py-4 text-slate-200 whitespace-nowrap tabular-nums"
                  >
                    {room.capacity} {room.capacity === 1 ? "bed" : "beds"}
                  </td>
                  <td
                    data-label="Occupied Beds"
                    className="px-5 py-4 whitespace-nowrap"
                  >
                    <div className="flex flex-col items-end gap-1 sm:items-start">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-white tabular-nums">
                          {occupiedBeds} / {room.capacity}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          ({availableBeds} available)
                        </span>
                      </div>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${occupancyPercent}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td
                    data-label="Assigned Students"
                    className="px-5 py-4 text-slate-300"
                  >
                    {assigned.length === 0 ? (
                      <span className="text-xs text-slate-500">Unassigned</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onViewStudents(room)}
                        className="text-left text-xs font-medium text-blue-300 underline decoration-blue-500/40 underline-offset-4 transition-colors hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                      >
                        {assigned.map((s) => s.fullName).join(", ")}
                      </button>
                    )}
                  </td>
                  <td
                    data-label="Room Status"
                    className="px-5 py-4 whitespace-nowrap"
                  >
                    <RoomStatusBadge status={room.status} />
                  </td>
                  <td
                    data-label="Actions"
                    className="px-5 py-4 whitespace-nowrap"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewStudents(room)}
                        aria-label={`View students in Room ${room.roomNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                      >
                        <EyeIcon className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(room)}
                        aria-label={`Edit Room ${room.roomNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/50 hover:bg-blue-600/15 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                      >
                        <EditIcon className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(room)}
                        aria-label={`Delete Room ${room.roomNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:border-rose-500/50 hover:bg-rose-600/15 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
