"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { AccessPointDetailsModal } from "@/components/access-points/AccessPointDetailsModal";
import { AccessPointFormModal } from "@/components/access-points/AccessPointFormModal";
import { AccessPointsTable } from "@/components/access-points/AccessPointsTable";
import { DeleteAccessPointModal } from "@/components/access-points/DeleteAccessPointModal";
import {
  AccessPointsIcon,
  CheckCircleIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  ShieldAlertIcon,
  WrenchIcon,
} from "@/components/icons";
import {
  ACCESS_POINT_STATS,
  DEMO_ACCESS_POINTS,
} from "@/data/mockAccessPoints";
import {
  getAccessPointsSnapshot,
  getServerAccessPointsSnapshot,
  persistAccessPoints,
  subscribeAccessPoints,
} from "@/lib/accessPointStorage";
import type {
  AccessPoint,
  AccessPointStatCardData,
  AccessPointStatus,
} from "@/types/accessPoint";

type StatusFilter = "All" | AccessPointStatus;

function getAccessPointStatIcon(id: AccessPointStatCardData["id"]) {
  switch (id) {
    case "total":
      return <AccessPointsIcon className="h-5 w-5" />;
    case "online":
      return <CheckCircleIcon className="h-5 w-5" />;
    case "offline":
      return <ShieldAlertIcon className="h-5 w-5" />;
    case "maintenance":
      return <WrenchIcon className="h-5 w-5" />;
  }
}

export function AccessPointsManagement() {
  const accessPoints = useSyncExternalStore(
    subscribeAccessPoints,
    getAccessPointsSnapshot,
    getServerAccessPointsSnapshot
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [floorFilter, setFloorFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccessPoint, setEditingAccessPoint] =
    useState<AccessPoint | null>(null);
  const [viewingAccessPoint, setViewingAccessPoint] =
    useState<AccessPoint | null>(null);
  const [deletingAccessPoint, setDeletingAccessPoint] =
    useState<AccessPoint | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const floorOptions = useMemo(() => {
    const uniqueFloors = new Set(accessPoints.map((ap) => ap.floor));
    return Array.from(uniqueFloors).sort((a, b) => a - b);
  }, [accessPoints]);

  const filteredAccessPoints = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return accessPoints.filter((ap) => {
      const matchesSearch =
        query === "" ||
        ap.name.toLowerCase().includes(query) ||
        ap.id.toLowerCase().includes(query);
      const matchesFloor =
        floorFilter === "All" || String(ap.floor) === floorFilter;
      const matchesStatus =
        statusFilter === "All" || ap.status === statusFilter;

      return matchesSearch && matchesFloor && matchesStatus;
    });
  }, [accessPoints, searchQuery, floorFilter, statusFilter]);

  const summaryCounts = useMemo(() => {
    let online = 0;
    let offline = 0;
    let maintenance = 0;
    let connectedUsers = 0;
    for (const ap of accessPoints) {
      if (ap.status === "Online") online += 1;
      else if (ap.status === "Offline") offline += 1;
      else maintenance += 1;
      connectedUsers += ap.connectedUsers;
    }
    return { online, offline, maintenance, connectedUsers };
  }, [accessPoints]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    floorFilter !== "All" ||
    statusFilter !== "All";

  function handleResetFilters() {
    setSearchQuery("");
    setFloorFilter("All");
    setStatusFilter("All");
  }

  function handleOpenAddModal() {
    setEditingAccessPoint(null);
    setIsFormOpen(true);
  }

  function handleOpenEditModal(ap: AccessPoint) {
    setEditingAccessPoint(ap);
    setIsFormOpen(true);
  }

  function handleSaveAccessPoint(
    saved: AccessPoint,
    originalId: string | null
  ) {
    if (originalId === null) {
      persistAccessPoints([saved, ...accessPoints]);
      setFeedbackMessage(
        `Added demonstration access point ${saved.name} (${saved.id}) to localStorage.`
      );
    } else {
      persistAccessPoints(
        accessPoints.map((item) => (item.id === originalId ? saved : item))
      );
      setFeedbackMessage(
        `Updated demonstration access point ${saved.name} (${saved.id}) in localStorage.`
      );
    }

    setIsFormOpen(false);
    setEditingAccessPoint(null);
  }

  function handleConfirmDelete(target: AccessPoint) {
    persistAccessPoints(
      accessPoints.filter((item) => item.id !== target.id)
    );
    setDeletingAccessPoint(null);
    setFeedbackMessage(
      `Removed demonstration access point ${target.name} (${target.id}) from localStorage.`
    );
  }

  function handleResetDemoData() {
    persistAccessPoints(DEMO_ACCESS_POINTS);
    handleResetFilters();
    setFeedbackMessage(
      "Restored default demonstration access point records in localStorage."
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section
        aria-labelledby="access-points-page-heading"
        className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="access-points-page-heading"
              className="text-xl font-semibold tracking-tight text-white sm:text-2xl"
            >
              Access Point Management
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
            Manage hostel wireless access point inventory, floor coverage, and
            simulated client counts. Entries use fictional private IPs and are
            not connected to live hardware.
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
            <span>Add Access Point</span>
          </button>
        </div>
      </section>

      {/* Statistics Cards */}
      <section aria-labelledby="ap-stats-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="ap-stats-heading"
            className="text-base font-semibold text-white"
          >
            Access Point Overview (Demonstration Statistics)
          </h3>
          <p className="text-xs text-slate-400">
            Inventory below: {accessPoints.length} APs ({summaryCounts.online}{" "}
            online, {summaryCounts.offline} offline, {summaryCounts.maintenance}{" "}
            maintenance • {summaryCounts.connectedUsers} demo users)
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ACCESS_POINT_STATS.map((stat) => (
            <article
              key={stat.id}
              className="group rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:bg-[#0e1b33]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30 transition-colors group-hover:bg-blue-500/20 group-hover:text-blue-300">
                  {getAccessPointStatIcon(stat.id)}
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

      {/* Feedback Banner */}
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
              htmlFor="ap-search"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Search Access Points
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                <SearchIcon className="h-4 w-4" />
              </span>
              <input
                id="ap-search"
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Search by access point name or ID (e.g. AP-101, BlockA)..."
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="ap-filter-floor"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Floor
            </label>
            <select
              id="ap-filter-floor"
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
              htmlFor="ap-filter-status"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Status
            </label>
            <select
              id="ap-filter-status"
              name="status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StatusFilter)
              }
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <option value="All">All Statuses</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            Showing{" "}
            <span className="font-semibold text-white tabular-nums">
              {filteredAccessPoints.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-white tabular-nums">
              {accessPoints.length}
            </span>{" "}
            demonstration access points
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

      {/* Access Points Table */}
      <AccessPointsTable
        accessPoints={filteredAccessPoints}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        onView={setViewingAccessPoint}
        onEdit={handleOpenEditModal}
        onDelete={setDeletingAccessPoint}
      />

      {/* Add / Edit Access Point Modal */}
      <AccessPointFormModal
        isOpen={isFormOpen}
        initialAccessPoint={editingAccessPoint}
        existingIds={accessPoints.map((ap) => ap.id)}
        onClose={() => {
          setIsFormOpen(false);
          setEditingAccessPoint(null);
        }}
        onSave={handleSaveAccessPoint}
      />

      {/* View Access Point Details Modal */}
      <AccessPointDetailsModal
        accessPoint={viewingAccessPoint}
        onClose={() => setViewingAccessPoint(null)}
        onEdit={handleOpenEditModal}
      />

      {/* Delete Access Point Confirmation Modal */}
      <DeleteAccessPointModal
        accessPoint={deletingAccessPoint}
        onCancel={() => setDeletingAccessPoint(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
