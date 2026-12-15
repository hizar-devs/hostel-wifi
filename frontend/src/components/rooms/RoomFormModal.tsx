"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon } from "@/components/icons";
import type {
  Room,
  RoomFormErrors,
  RoomFormValues,
  RoomStatus,
} from "@/types/room";

interface RoomFormModalProps {
  isOpen: boolean;
  initialRoom: Room | null;
  existingRoomNumbers: string[];
  assignedStudentCount: number;
  onClose: () => void;
  onSave: (room: Room, originalRoomNumber: string | null) => void;
}

const EMPTY_FORM: RoomFormValues = {
  roomNumber: "",
  floor: "",
  capacity: "",
  status: "Available",
};

function validateField(
  field: keyof RoomFormValues,
  values: RoomFormValues,
  existingRoomNumbers: string[],
  originalRoomNumber: string | null,
  assignedStudentCount: number
): string | undefined {
  const value = values[field].trim();

  switch (field) {
    case "roomNumber": {
      if (!value) return "Room number is required (e.g. A-101).";
      if (!/^[A-Za-z0-9-]+$/.test(value)) {
        return "Room number may only contain letters, numbers, and hyphens.";
      }
      if (value.length < 2 || value.length > 12) {
        return "Room number must be between 2 and 12 characters.";
      }
      const normalized = value.toLowerCase();
      const duplicate = existingRoomNumbers.some(
        (existing) =>
          existing.toLowerCase() === normalized &&
          existing.toLowerCase() !== (originalRoomNumber ?? "").toLowerCase()
      );
      if (duplicate) {
        return "This room number already exists.";
      }
      return undefined;
    }
    case "floor": {
      if (!value) return "Floor number is required.";
      if (!/^\d+$/.test(value)) {
        return "Floor number must be a whole number (e.g. 1, 2, 3).";
      }
      const floorNum = Number(value);
      if (floorNum < 1 || floorNum > 20) {
        return "Floor number must be between 1 and 20.";
      }
      return undefined;
    }
    case "capacity": {
      if (!value) return "Total bed capacity is required.";
      if (!/^\d+$/.test(value)) {
        return "Total bed capacity must be a whole number.";
      }
      const capacityNum = Number(value);
      if (capacityNum < 1 || capacityNum > 12) {
        return "Total bed capacity must be between 1 and 12 beds.";
      }
      if (capacityNum < assignedStudentCount) {
        return `Capacity cannot be less than the ${assignedStudentCount} currently assigned student${
          assignedStudentCount === 1 ? "" : "s"
        }.`;
      }
      return undefined;
    }
    case "status": {
      if (
        value !== "Available" &&
        value !== "Occupied" &&
        value !== "Maintenance"
      ) {
        return "Select a valid room status.";
      }
      return undefined;
    }
  }
}

interface RoomFormBodyProps {
  headingId: string;
  initialRoom: Room | null;
  existingRoomNumbers: string[];
  assignedStudentCount: number;
  onClose: () => void;
  onSave: (room: Room, originalRoomNumber: string | null) => void;
}

function RoomFormBody({
  headingId,
  initialRoom,
  existingRoomNumbers,
  assignedStudentCount,
  onClose,
  onSave,
}: RoomFormBodyProps) {
  const roomNumberRef = useRef<HTMLInputElement>(null);
  const floorRef = useRef<HTMLInputElement>(null);
  const capacityRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<RoomFormValues>(() =>
    initialRoom
      ? {
          roomNumber: initialRoom.roomNumber,
          floor: String(initialRoom.floor),
          capacity: String(initialRoom.capacity),
          status: initialRoom.status,
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState<RoomFormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof RoomFormValues, boolean>>
  >({});

  const isEditing = initialRoom !== null;
  const originalRoomNumber = initialRoom?.roomNumber ?? null;

  function handleFieldChange(field: keyof RoomFormValues, nextValue: string) {
    const updatedValues = { ...values, [field]: nextValue };
    setValues(updatedValues);

    if (errors[field]) {
      const nextError = validateField(
        field,
        updatedValues,
        existingRoomNumbers,
        originalRoomNumber,
        assignedStudentCount
      );
      setErrors((prev) => ({ ...prev, [field]: nextError }));
    }
  }

  function handleFieldBlur(field: keyof RoomFormValues) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const error = validateField(
      field,
      values,
      existingRoomNumbers,
      originalRoomNumber,
      assignedStudentCount
    );
    setErrors((prev) => ({ ...prev, [field]: error }));
  }

  function focusFirstInvalidField(nextErrors: RoomFormErrors) {
    const order: Array<{
      key: keyof RoomFormValues;
      ref: React.RefObject<HTMLInputElement | null>;
    }> = [
      { key: "roomNumber", ref: roomNumberRef },
      { key: "floor", ref: floorRef },
      { key: "capacity", ref: capacityRef },
    ];

    for (const entry of order) {
      if (nextErrors[entry.key]) {
        entry.ref.current?.focus();
        return;
      }
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const fields: (keyof RoomFormValues)[] = [
      "roomNumber",
      "floor",
      "capacity",
      "status",
    ];
    const nextErrors: RoomFormErrors = {};
    const nextTouched: Partial<Record<keyof RoomFormValues, boolean>> = {};

    for (const field of fields) {
      nextTouched[field] = true;
      const err = validateField(
        field,
        values,
        existingRoomNumbers,
        originalRoomNumber,
        assignedStudentCount
      );
      if (err) {
        nextErrors[field] = err;
      }
    }

    setTouched(nextTouched);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors);
      return;
    }

    onSave(
      {
        roomNumber: values.roomNumber.trim().toUpperCase(),
        floor: Number(values.floor.trim()),
        capacity: Number(values.capacity.trim()),
        status: values.status,
      },
      originalRoomNumber
    );
  }

  function fieldInputClass(hasError: boolean) {
    return [
      "w-full rounded-xl border bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400",
      hasError
        ? "border-rose-500/80 bg-rose-950/20"
        : "border-slate-700/80 hover:border-slate-600",
    ].join(" ");
  }

  return (
    <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0b1528] p-6 text-slate-100 shadow-2xl shadow-black/70">
      <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 id={headingId} className="text-lg font-semibold text-white">
            {isEditing ? "Edit Room" : "Add New Room"}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {isEditing
              ? "Update room details and bed capacity (saved to browser localStorage)."
              : "Add a demonstration hostel room record to browser localStorage."}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {/* Room Number */}
        <div>
          <label
            htmlFor="room-number"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Room Number <span className="text-rose-400">*</span>
          </label>
          <input
            ref={roomNumberRef}
            id="room-number"
            name="roomNumber"
            type="text"
            required
            autoFocus
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. A-105"
            value={values.roomNumber}
            onChange={(e) => handleFieldChange("roomNumber", e.target.value)}
            onBlur={() => handleFieldBlur("roomNumber")}
            aria-invalid={Boolean(touched.roomNumber && errors.roomNumber)}
            aria-describedby={
              touched.roomNumber && errors.roomNumber
                ? "room-number-error"
                : undefined
            }
            className={fieldInputClass(
              Boolean(touched.roomNumber && errors.roomNumber)
            )}
          />
          {touched.roomNumber && errors.roomNumber ? (
            <p
              id="room-number-error"
              className="mt-1.5 text-xs font-medium text-rose-400"
            >
              Error: {errors.roomNumber}
            </p>
          ) : null}
        </div>

        {/* Floor Number + Total Bed Capacity */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="room-floor"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Floor Number <span className="text-rose-400">*</span>
            </label>
            <input
              ref={floorRef}
              id="room-floor"
              name="floor"
              type="text"
              inputMode="numeric"
              required
              placeholder="e.g. 1"
              value={values.floor}
              onChange={(e) => handleFieldChange("floor", e.target.value)}
              onBlur={() => handleFieldBlur("floor")}
              aria-invalid={Boolean(touched.floor && errors.floor)}
              aria-describedby={
                touched.floor && errors.floor ? "room-floor-error" : undefined
              }
              className={fieldInputClass(Boolean(touched.floor && errors.floor))}
            />
            {touched.floor && errors.floor ? (
              <p
                id="room-floor-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.floor}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="room-capacity"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Total Bed Capacity <span className="text-rose-400">*</span>
            </label>
            <input
              ref={capacityRef}
              id="room-capacity"
              name="capacity"
              type="text"
              inputMode="numeric"
              required
              placeholder="e.g. 2"
              value={values.capacity}
              onChange={(e) => handleFieldChange("capacity", e.target.value)}
              onBlur={() => handleFieldBlur("capacity")}
              aria-invalid={Boolean(touched.capacity && errors.capacity)}
              aria-describedby={
                touched.capacity && errors.capacity
                  ? "room-capacity-error"
                  : isEditing && assignedStudentCount > 0
                  ? "room-capacity-hint"
                  : undefined
              }
              className={fieldInputClass(
                Boolean(touched.capacity && errors.capacity)
              )}
            />
            {isEditing && assignedStudentCount > 0 ? (
              <p id="room-capacity-hint" className="mt-1 text-xs text-slate-400">
                Minimum required: {assignedStudentCount} (currently assigned
                students).
              </p>
            ) : null}
            {touched.capacity && errors.capacity ? (
              <p
                id="room-capacity-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.capacity}
              </p>
            ) : null}
          </div>
        </div>

        {/* Room Status */}
        <fieldset className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
          <legend className="px-1 text-sm font-medium text-slate-200">
            Room Status <span className="text-rose-400">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(["Available", "Occupied", "Maintenance"] as RoomStatus[]).map(
              (statusOption) => {
                const selected = values.status === statusOption;
                return (
                  <label
                    key={statusOption}
                    className={[
                      "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                      selected
                        ? "border-blue-500/60 bg-blue-600/15 text-white"
                        : "border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-600",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={statusOption}
                      checked={selected}
                      onChange={() => handleFieldChange("status", statusOption)}
                      className="h-4 w-4 accent-blue-500"
                    />
                    <span>{statusOption}</span>
                  </label>
                );
              }
            )}
          </div>
        </fieldset>

        {/* Footer actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-800 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            {isEditing ? "Save Changes" : "Add Room"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function RoomFormModal({
  isOpen,
  initialRoom,
  existingRoomNumbers,
  assignedStudentCount,
  onClose,
  onSave,
}: RoomFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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
      {isOpen ? (
        <RoomFormBody
          key={initialRoom ? `edit-${initialRoom.roomNumber}` : "add-room"}
          headingId={headingId}
          initialRoom={initialRoom}
          existingRoomNumbers={existingRoomNumbers}
          assignedStudentCount={assignedStudentCount}
          onClose={onClose}
          onSave={onSave}
        />
      ) : null}
    </dialog>
  );
}
