"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  BedIcon,
  CheckCircleIcon,
  PlusIcon,
  RoomsIcon,
  RotateCcwIcon,
  SearchIcon,
  WrenchIcon,
} from "@/components/icons";
import { DeleteRoomModal } from "@/components/rooms/DeleteRoomModal";
import { RoomFormModal } from "@/components/rooms/RoomFormModal";
import { RoomsTable } from "@/components/rooms/RoomsTable";
import { RoomStudentsModal } from "@/components/rooms/RoomStudentsModal";
import { DEMO_ROOMS, ROOM_OVERVIEW_STATS } from "@/data/mockRooms";
import {
  getRoomsSnapshot,
  getServerRoomsSnapshot,
  persistRooms,
  subscribeRooms,
} from "@/lib/roomStorage";
import {
  getServerStudentsSnapshot,
  getStudentsSnapshot,
  persistStudents,
  subscribeStudents,
} from "@/lib/studentStorage";
import type { Room, RoomStatCardData, RoomStatus } from "@/types/room";
import type { Student } from "@/types/student";

type StatusFilter = "All" | RoomStatus;

function getRoomStatIcon(id: RoomStatCardData["id"]) {
  switch (id) {
    case "total":
      return <RoomsIcon className="h-5 w-5" />;
    case "available":
      return <CheckCircleIcon className="h-5 w-5" />;
    case "occupied":
      return <BedIcon className="h-5 w-5" />;
    case "maintenance":
      return <WrenchIcon className="h-5 w-5" />;
  }
}

export function RoomsManagement() {
  const rooms = useSyncExternalStore(
    subscribeRooms,
    getRoomsSnapshot,
    getServerRoomsSnapshot
  );
  const students = useSyncExternalStore(
    subscribeStudents,
    getStudentsSnapshot,
    getServerStudentsSnapshot
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [floorFilter, setFloorFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [viewingRoom, setViewingRoom] = useState<Room | null>(null);
  const [deletingRoom, setDeletingRoom] = useState<Room | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const studentsByRoom = useMemo(() => {
    const map = new Map<string, Student[]>();
    for (const student of students) {
      const key = student.roomNumber.trim().toUpperCase();
      const existing = map.get(key);
      if (existing) {
        existing.push(student);
      } else {
        map.set(key, [student]);
      }
    }
    return map;
  }, [students]);

  const floorOptions = useMemo(() => {
    const uniqueFloors = new Set(rooms.map((r) => r.floor));
    return Array.from(uniqueFloors).sort((a, b) => a - b);
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return rooms.filter((room) => {
      const matchesSearch =
        query === "" || room.roomNumber.toLowerCase().includes(query);
      const matchesFloor =
        floorFilter === "All" || String(room.floor) === floorFilter;
      const matchesStatus =
        statusFilter === "All" || room.status === statusFilter;

      return matchesSearch && matchesFloor && matchesStatus;
    });
  }, [rooms, searchQuery, floorFilter, statusFilter]);

  const tableSummary = useMemo(() => {
    let totalBeds = 0;
    let occupiedBeds = 0;
    for (const room of rooms) {
      totalBeds += room.capacity;
      occupiedBeds += (
        studentsByRoom.get(room.roomNumber.toUpperCase()) ?? []
      ).length;
    }
    return {
      totalBeds,
      occupiedBeds,
      availableBeds: Math.max(0, totalBeds - occupiedBeds),
    };
  }, [rooms, studentsByRoom]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || floorFilter !== "All" || statusFilter !== "All";

  function handleResetFilters() {
    setSearchQuery("");
    setFloorFilter("All");
    setStatusFilter("All");
  }

  function handleOpenAddModal() {
    setEditingRoom(null);
    setIsFormOpen(true);
  }

  function handleOpenEditModal(room: Room) {
    setEditingRoom(room);
    setIsFormOpen(true);
  }

  function handleSaveRoom(
    savedRoom: Room,
    originalRoomNumber: string | null
  ) {
    if (originalRoomNumber === null) {
      persistRooms([savedRoom, ...rooms]);
      setFeedbackMessage(
        `Added Room ${savedRoom.roomNumber} (Floor ${savedRoom.floor}, ${savedRoom.capacity} beds) to local browser storage.`
      );
    } else {
      persistRooms(
        rooms.map((item) =>
          item.roomNumber === originalRoomNumber ? savedRoom : item
        )
      );

      // Keep student room assignments consistent if a room number was renamed
      if (originalRoomNumber.toUpperCase() !== savedRoom.roomNumber.toUpperCase()) {
        const updatedStudents = students.map((student) =>
          student.roomNumber.toUpperCase() === originalRoomNumber.toUpperCase()
            ? { ...student, roomNumber: savedRoom.roomNumber }
            : student
        );
        persistStudents(updatedStudents);
      }

      setFeedbackMessage(
        `Updated Room ${savedRoom.roomNumber} in local browser storage.`
      );
    }

    setIsFormOpen(false);
    setEditingRoom(null);
  }

  function handleConfirmDelete(target: Room) {
    persistRooms(
      rooms.filter((item) => item.roomNumber !== target.roomNumber)
    );
    setDeletingRoom(null);
    setFeedbackMessage(
      `Removed Room ${target.roomNumber} from local browser storage.`
    );
  }

  function handleResetDemoData() {
    persistRooms(DEMO_ROOMS);
    handleResetFilters();
    setFeedbackMessage(
      "Restored default demonstration room records in localStorage."
    );
  }

  const editingAssignedCount = editingRoom
    ? (studentsByRoom.get(editingRoom.roomNumber.toUpperCase()) ?? []).length
    : 0;
  const viewingAssignedStudents = viewingRoom
    ? studentsByRoom.get(viewingRoom.roomNumber.toUpperCase()) ?? []
    : [];
  const deletingAssignedCount = deletingRoom
    ? (studentsByRoom.get(deletingRoom.roomNumber.toUpperCase()) ?? []).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Page header & primary actions */}
      <section
        aria-labelledby="rooms-page-heading"
        className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="rooms-page-heading"
              className="text-xl font-semibold tracking-tight text-white sm:text-2xl"
            >
              Rooms Management
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-300">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-blue-400"
              />
              Demonstration Data • Browser localStorage
            </span>
          </div>
          <p className="text-sm text-slate-400">
            Manage hostel rooms, bed capacities, and resident allocations synced
            with the Students module in browser localStorage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetDemoData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-blue-950/50 transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Add New Room</span>
          </button>
        </div>
      </section>

      {/* Room Statistics */}
      <section aria-labelledby="room-stats-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="room-stats-heading"
            className="text-base font-semibold text-white"
          >
            Hostel Room Summary (Demonstration Data)
          </h3>
          <p className="text-xs text-slate-400">
            Featured directory below: {rooms.length} rooms •{" "}
            {tableSummary.occupiedBeds} occupied / {tableSummary.availableBeds}{" "}
            available beds
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ROOM_OVERVIEW_STATS.map((stat) => (
            <article
              key={stat.id}
              className="group rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:bg-[#0e1b33]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30 transition-colors group-hover:bg-blue-500/20 group-hover:text-blue-300">
                  {getRoomStatIcon(stat.id)}
                </div>

                <span className="inline-flex items-center rounded-full bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-blue-300 ring-1 ring-slate-700/80">
                  {stat.badge}
                </span>
              </div>

              <div className="mt-5">
                <p className="text-sm font-medium text-slate-400">
                  {stat.label}
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-white tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-2 text-xs text-slate-400">{stat.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Feedback announcement banner */}
      {feedbackMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-200"
        >
          <span>{feedbackMessage}</span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-xs font-medium text-blue-300 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Search & Filter Toolbar */}
      <search className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-4 shadow-lg shadow-slate-950/40">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-6">
            <label
              htmlFor="room-search"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Search Rooms
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                <SearchIcon className="h-4 w-4" />
              </span>
              <input
                id="room-search"
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Search by room number (e.g. A-101, B-105)..."
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="filter-floor"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Floor
            </label>
            <select
              id="filter-floor"
              name="floor"
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <option value="All">All Floors</option>
              {floorOptions.map((floor) => (
                <option key={floor} value={String(floor)}>
                  Floor {floor}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="filter-room-status"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Status
            </label>
            <select
              id="filter-room-status"
              name="status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StatusFilter)
              }
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            Showing{" "}
            <span className="font-semibold text-white tabular-nums">
              {filteredRooms.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-white tabular-nums">
              {rooms.length}
            </span>{" "}
            demonstration rooms
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="font-medium text-blue-400 underline underline-offset-4 hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      </search>

      {/* Rooms Table */}
      <RoomsTable
        rooms={filteredRooms}
        studentsByRoom={studentsByRoom}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        onViewStudents={setViewingRoom}
        onEdit={handleOpenEditModal}
        onDelete={setDeletingRoom}
      />

      {/* Add / Edit Room Modal */}
      <RoomFormModal
        isOpen={isFormOpen}
        initialRoom={editingRoom}
        existingRoomNumbers={rooms.map((r) => r.roomNumber)}
        assignedStudentCount={editingAssignedCount}
        onClose={() => {
          setIsFormOpen(false);
          setEditingRoom(null);
        }}
        onSave={handleSaveRoom}
      />

      {/* View Assigned Students Modal */}
      <RoomStudentsModal
        room={viewingRoom}
        assignedStudents={viewingAssignedStudents}
        onClose={() => setViewingRoom(null)}
        onEdit={handleOpenEditModal}
      />

      {/* Delete Room Confirmation Modal */}
      <DeleteRoomModal
        room={deletingRoom}
        assignedStudentCount={deletingAssignedCount}
        onCancel={() => setDeletingRoom(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
