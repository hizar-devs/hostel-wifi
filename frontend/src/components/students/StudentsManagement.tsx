"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { PlusIcon, RotateCcwIcon, SearchIcon } from "@/components/icons";
import { DeleteStudentModal } from "@/components/students/DeleteStudentModal";
import { StudentDetailsModal } from "@/components/students/StudentDetailsModal";
import { StudentFormModal } from "@/components/students/StudentFormModal";
import { StudentsTable } from "@/components/students/StudentsTable";
import { DEMO_STUDENTS } from "@/data/mockStudents";
import {
  getServerStudentsSnapshot,
  getStudentsSnapshot,
  persistStudents,
  subscribeStudents,
} from "@/lib/studentStorage";
import type { Student, WifiStatus } from "@/types/student";

type StatusFilter = "All" | WifiStatus;

export function StudentsManagement() {
  const students = useSyncExternalStore(
    subscribeStudents,
    getStudentsSnapshot,
    getServerStudentsSnapshot
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [roomFilter, setRoomFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const roomOptions = useMemo(() => {
    const uniqueRooms = new Set(students.map((s) => s.roomNumber));
    return Array.from(uniqueRooms).sort((a, b) => a.localeCompare(b));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        query === "" ||
        student.fullName.toLowerCase().includes(query) ||
        student.id.toLowerCase().includes(query);

      const matchesRoom =
        roomFilter === "All" || student.roomNumber === roomFilter;

      const matchesStatus =
        statusFilter === "All" || student.wifiStatus === statusFilter;

      return matchesSearch && matchesRoom && matchesStatus;
    });
  }, [students, searchQuery, roomFilter, statusFilter]);

  const activeCount = useMemo(
    () => students.filter((s) => s.wifiStatus === "Active").length,
    [students]
  );
  const inactiveCount = students.length - activeCount;

  const hasActiveFilters =
    searchQuery.trim() !== "" || roomFilter !== "All" || statusFilter !== "All";

  function handleResetFilters() {
    setSearchQuery("");
    setRoomFilter("All");
    setStatusFilter("All");
  }

  function handleOpenAddModal() {
    setEditingStudent(null);
    setIsFormOpen(true);
  }

  function handleOpenEditModal(student: Student) {
    setEditingStudent(student);
    setIsFormOpen(true);
  }

  function handleSaveStudent(savedStudent: Student, originalId: string | null) {
    if (originalId === null) {
      persistStudents([savedStudent, ...students]);
      setFeedbackMessage(
        `Added ${savedStudent.fullName} (${savedStudent.id}) to local browser storage.`
      );
    } else {
      persistStudents(
        students.map((item) => (item.id === originalId ? savedStudent : item))
      );
      setFeedbackMessage(
        `Updated ${savedStudent.fullName} (${savedStudent.id}) in local browser storage.`
      );
    }

    setIsFormOpen(false);
    setEditingStudent(null);
  }

  function handleConfirmDelete(target: Student) {
    persistStudents(students.filter((item) => item.id !== target.id));
    setDeletingStudent(null);
    setFeedbackMessage(
      `Removed ${target.fullName} (${target.id}) from local browser storage.`
    );
  }

  function handleResetDemoData() {
    persistStudents(DEMO_STUDENTS);
    handleResetFilters();
    setFeedbackMessage(
      "Restored default demonstration student records in localStorage."
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header & primary actions */}
      <section
        aria-labelledby="students-page-heading"
        className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="students-page-heading"
              className="text-xl font-semibold tracking-tight text-white sm:text-2xl"
            >
              Students Management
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
            Manage hostel student records, room assignments, and Wi-Fi account
            access. Changes are stored locally in your browser for demonstration.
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
            <span>Add New Student</span>
          </button>
        </div>
      </section>

      {/* Quick summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 px-5 py-4">
          <p className="text-xs font-medium text-slate-400">
            Total Demo Students
          </p>
          <p className="mt-1 text-2xl font-bold text-white tabular-nums">
            {students.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 px-5 py-4">
          <p className="text-xs font-medium text-slate-400">
            Active Wi-Fi Accounts
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-300 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 px-5 py-4">
          <p className="text-xs font-medium text-slate-400">
            Inactive Wi-Fi Accounts
          </p>
          <p className="mt-1 text-2xl font-bold text-rose-300 tabular-nums">
            {inactiveCount}
          </p>
        </div>
      </div>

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

      {/* Search and filter toolbar */}
      <search className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-4 shadow-lg shadow-slate-950/40">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          {/* Search input */}
          <div className="md:col-span-6">
            <label
              htmlFor="student-search"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Search Students
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                <SearchIcon className="h-4 w-4" />
              </span>
              <input
                id="student-search"
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Search by full name or Student ID (e.g. HN-2026-001)..."
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500 transition-colors hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              />
            </div>
          </div>

          {/* Filter by room */}
          <div className="md:col-span-3">
            <label
              htmlFor="filter-room"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Room
            </label>
            <select
              id="filter-room"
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

          {/* Filter by Wi-Fi status */}
          <div className="md:col-span-3">
            <label
              htmlFor="filter-status"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Filter by Status
            </label>
            <select
              id="filter-status"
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
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            Showing{" "}
            <span className="font-semibold text-white tabular-nums">
              {filteredStudents.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-white tabular-nums">
              {students.length}
            </span>{" "}
            demonstration students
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

      {/* Students Table */}
      <StudentsTable
        students={filteredStudents}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        onView={setViewingStudent}
        onEdit={handleOpenEditModal}
        onDelete={setDeletingStudent}
      />

      {/* Add / Edit Student Modal */}
      <StudentFormModal
        isOpen={isFormOpen}
        initialStudent={editingStudent}
        existingIds={students.map((s) => s.id)}
        onClose={() => {
          setIsFormOpen(false);
          setEditingStudent(null);
        }}
        onSave={handleSaveStudent}
      />

      {/* View Student Details Modal */}
      <StudentDetailsModal
        student={viewingStudent}
        onClose={() => setViewingStudent(null)}
        onEdit={handleOpenEditModal}
      />

      {/* Delete Confirmation Modal */}
      <DeleteStudentModal
        student={deletingStudent}
        onCancel={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
