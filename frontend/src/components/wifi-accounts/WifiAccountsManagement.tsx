"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  CheckCircleIcon,
  PauseCircleIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  ShieldAlertIcon,
  WifiAccountsIcon,
} from "@/components/icons";
import { WifiAccountDetailsModal } from "@/components/wifi-accounts/WifiAccountDetailsModal";
import { WifiAccountFormModal } from "@/components/wifi-accounts/WifiAccountFormModal";
import { WifiAccountsTable } from "@/components/wifi-accounts/WifiAccountsTable";
import {
  type PendingStatusChange,
  WifiStatusConfirmModal,
} from "@/components/wifi-accounts/WifiStatusConfirmModal";
import {
  DEMO_WIFI_ACCOUNTS,
  WIFI_ACCOUNT_STATS,
} from "@/data/mockWifiAccounts";
import {
  getServerStudentsSnapshot,
  getStudentsSnapshot,
  persistStudents,
  subscribeStudents,
} from "@/lib/studentStorage";
import {
  getServerWifiAccountsSnapshot,
  getWifiAccountsSnapshot,
  persistWifiAccounts,
  subscribeWifiAccounts,
} from "@/lib/wifiAccountStorage";
import type {
  WifiAccount,
  WifiAccountStatus,
  WifiStatCardData,
} from "@/types/wifiAccount";

type StatusFilter = "All" | WifiAccountStatus;

function getWifiStatIcon(id: WifiStatCardData["id"]) {
  switch (id) {
    case "total":
      return <WifiAccountsIcon className="h-5 w-5" />;
    case "active":
      return <CheckCircleIcon className="h-5 w-5" />;
    case "inactive":
      return <PauseCircleIcon className="h-5 w-5" />;
    case "suspended":
      return <ShieldAlertIcon className="h-5 w-5" />;
  }
}

export function WifiAccountsManagement() {
  const rawAccounts = useSyncExternalStore(
    subscribeWifiAccounts,
    getWifiAccountsSnapshot,
    getServerWifiAccountsSnapshot
  );
  const students = useSyncExternalStore(
    subscribeStudents,
    getStudentsSnapshot,
    getServerStudentsSnapshot
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [roomFilter, setRoomFilter] = useState("All");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<WifiAccount | null>(
    null
  );
  const [viewingAccount, setViewingAccount] = useState<WifiAccount | null>(
    null
  );
  const [pendingStatusChange, setPendingStatusChange] =
    useState<PendingStatusChange | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Sync student name & room from live Students module when studentId matches
  const resolvedAccounts = useMemo(() => {
    const studentById = new Map(students.map((s) => [s.id, s]));
    return rawAccounts.map((account) => {
      const linked = studentById.get(account.studentId);
      if (!linked) return account;
      return {
        ...account,
        studentName: linked.fullName,
        assignedRoom: linked.roomNumber,
      };
    });
  }, [rawAccounts, students]);

  const roomOptions = useMemo(() => {
    const uniqueRooms = new Set(resolvedAccounts.map((a) => a.assignedRoom));
    return Array.from(uniqueRooms).sort((a, b) => a.localeCompare(b));
  }, [resolvedAccounts]);

  const filteredAccounts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return resolvedAccounts.filter((account) => {
      const matchesSearch =
        query === "" ||
        account.studentName.toLowerCase().includes(query) ||
        account.username.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "All" || account.status === statusFilter;
      const matchesRoom =
        roomFilter === "All" || account.assignedRoom === roomFilter;

      return matchesSearch && matchesStatus && matchesRoom;
    });
  }, [resolvedAccounts, searchQuery, statusFilter, roomFilter]);

  const directoryCounts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let suspended = 0;
    for (const acc of resolvedAccounts) {
      if (acc.status === "Active") active += 1;
      else if (acc.status === "Inactive") inactive += 1;
      else suspended += 1;
    }
    return { active, inactive, suspended };
  }, [resolvedAccounts]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "All" ||
    roomFilter !== "All";

  function handleResetFilters() {
    setSearchQuery("");
    setStatusFilter("All");
    setRoomFilter("All");
  }

  function syncLinkedStudentStatus(
    studentId: string,
    wifiAccountStatus: WifiAccountStatus
  ) {
    const nextStudentWifiStatus =
      wifiAccountStatus === "Active" ? "Active" : "Inactive";
    const target = students.find((s) => s.id === studentId);
    if (!target || target.wifiStatus === nextStudentWifiStatus) return;

    persistStudents(
      students.map((s) =>
        s.id === studentId ? { ...s, wifiStatus: nextStudentWifiStatus } : s
      )
    );
  }

  function handleOpenCreateModal() {
    setEditingAccount(null);
    setIsFormOpen(true);
  }

  function handleOpenEditModal(account: WifiAccount) {
    setEditingAccount(account);
    setIsFormOpen(true);
  }

  function handleSaveAccount(account: WifiAccount, isEditing: boolean) {
    if (isEditing) {
      persistWifiAccounts(
        rawAccounts.map((item) => (item.id === account.id ? account : item))
      );
      setFeedbackMessage(
        `Updated simulated Wi-Fi account @${account.username} for ${account.studentName} in localStorage.`
      );
    } else {
      persistWifiAccounts([account, ...rawAccounts]);
      setFeedbackMessage(
        `Created simulated Wi-Fi account @${account.username} for ${account.studentName} in localStorage.`
      );
    }

    syncLinkedStudentStatus(account.studentId, account.status);
    setIsFormOpen(false);
    setEditingAccount(null);
  }

  function handleConfirmStatusChange(
    account: WifiAccount,
    nextStatus: WifiAccountStatus
  ) {
    persistWifiAccounts(
      rawAccounts.map((item) =>
        item.id === account.id ? { ...item, status: nextStatus } : item
      )
    );
    syncLinkedStudentStatus(account.studentId, nextStatus);
    setPendingStatusChange(null);
    setFeedbackMessage(
      `Simulated status for @${account.username} (${account.studentName}) changed to ${nextStatus}.`
    );
  }

  function handleResetDemoData() {
    persistWifiAccounts(DEMO_WIFI_ACCOUNTS);
    handleResetFilters();
    setFeedbackMessage(
      "Restored default demonstration Wi-Fi account records in localStorage."
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section
        aria-labelledby="wifi-accounts-page-heading"
        className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="wifi-accounts-page-heading"
              className="text-xl font-semibold tracking-tight text-white sm:text-2xl"
            >
              Wi-Fi Accounts
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-300">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-blue-400"
              />
              Frontend Simulation • Non-Sensitive localStorage
            </span>
          </div>
          <p className="text-sm text-slate-400">
            Manage demonstration student Wi-Fi accounts, statuses, and room
            links. This is a frontend simulation only — not actual router or
            RADIUS access control.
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
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-blue-950/50 transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Create Wi-Fi Account</span>
          </button>
        </div>
      </section>

      {/* Statistics Cards */}
      <section aria-labelledby="wifi-stats-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="wifi-stats-heading"
            className="text-base font-semibold text-white"
          >
            Wi-Fi Accounts Summary (Demonstration Data)
          </h3>
          <p className="text-xs text-slate-400">
            Directory below: {resolvedAccounts.length} accounts (
            {directoryCounts.active} active, {directoryCounts.inactive}{" "}
            inactive, {directoryCounts.suspended} suspended)
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {WIFI_ACCOUNT_STATS.map((stat) => (
            <article
              key={stat.id}
              className="group rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:bg-[#0e1b33]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30 transition-colors group-hover:bg-blue-500/20 group-hover:text-blue-300">
                  {getWifiStatIcon(stat.id)}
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

      {/* Status feedback banner */}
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
              htmlFor="wifi-account-search"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Search Accounts
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                <SearchIcon className="h-4 w-4" />
              </span>
              <input
                id="wifi-account-search"
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Search by student name or username (e.g. amina.khan)..."
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="wifi-filter-status"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Status
            </label>
            <select
              id="wifi-filter-status"
              name="status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StatusFilter)
              }
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="wifi-filter-room"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Room
            </label>
            <select
              id="wifi-filter-room"
              name="room"
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <option value="All">All Rooms</option>
              {roomOptions.map((room) => (
                <option key={room} value={room}>
                  {room}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            Showing{" "}
            <span className="font-semibold text-white tabular-nums">
              {filteredAccounts.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-white tabular-nums">
              {resolvedAccounts.length}
            </span>{" "}
            demonstration accounts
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

      {/* Accounts Table */}
      <WifiAccountsTable
        accounts={filteredAccounts}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        onView={setViewingAccount}
        onEdit={handleOpenEditModal}
        onRequestStatusChange={(account, nextStatus) =>
          setPendingStatusChange({ account, nextStatus })
        }
      />

      {/* Create / Edit Account Modal */}
      <WifiAccountFormModal
        isOpen={isFormOpen}
        initialAccount={editingAccount}
        students={students}
        existingAccounts={resolvedAccounts}
        onClose={() => {
          setIsFormOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveAccount}
      />

      {/* View Account Details Modal */}
      <WifiAccountDetailsModal
        account={viewingAccount}
        onClose={() => setViewingAccount(null)}
        onEdit={handleOpenEditModal}
        onRequestStatusChange={(account, nextStatus) =>
          setPendingStatusChange({ account, nextStatus })
        }
      />

      {/* Status Change Confirmation Modal */}
      <WifiStatusConfirmModal
        pendingChange={pendingStatusChange}
        onCancel={() => setPendingStatusChange(null)}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
}
