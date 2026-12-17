"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon } from "@/components/icons";
import type {
  Student,
  StudentFormErrors,
  StudentFormValues,
  WifiStatus,
} from "@/types/student";

interface StudentFormModalProps {
  isOpen: boolean;
  initialStudent: Student | null;
  existingIds: string[];
  onClose: () => void;
  onSave: (student: Student, originalId: string | null) => void;
}

const EMPTY_FORM: StudentFormValues = {
  id: "",
  fullName: "",
  email: "",
  phone: "",
  roomNumber: "",
  wifiStatus: "Active",
};

function validateField(
  field: keyof StudentFormValues,
  values: StudentFormValues,
  existingIds: string[],
  originalId: string | null
): string | undefined {
  const value = values[field].trim();

  switch (field) {
    case "fullName": {
      if (!value) return "Full name is required.";
      if (value.length < 2) {
        return "Full name must be at least 2 characters.";
      }
      return undefined;
    }
    case "id": {
      if (!value) return "Student ID is required (e.g. HN-2026-011).";
      if (!/^[A-Za-z0-9-]+$/.test(value)) {
        return "Student ID may only contain letters, numbers, and hyphens.";
      }
      const normalized = value.toLowerCase();
      const duplicate = existingIds.some(
        (existing) =>
          existing.toLowerCase() === normalized &&
          existing.toLowerCase() !== (originalId ?? "").toLowerCase()
      );
      if (duplicate) {
        return "This Student ID is already assigned to another student.";
      }
      return undefined;
    }
    case "email": {
      if (!value) return "Email address is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        return "Enter a valid email address (e.g. student@hostelnet.edu).";
      }
      return undefined;
    }
    case "phone": {
      if (!value) return "Phone number is required.";
      const digitsOnly = value.replace(/\D/g, "");
      if (digitsOnly.length < 7 || digitsOnly.length > 15) {
        return "Enter a valid phone number (7 to 15 digits).";
      }
      return undefined;
    }
    case "roomNumber": {
      if (!value) return "Room number is required (e.g. A-101).";
      if (value.length < 2 || value.length > 12) {
        return "Room number must be between 2 and 12 characters.";
      }
      return undefined;
    }
    case "wifiStatus": {
      if (value !== "Active" && value !== "Inactive") {
        return "Select a Wi-Fi account status.";
      }
      return undefined;
    }
  }
}

interface StudentFormBodyProps {
  headingId: string;
  initialStudent: Student | null;
  existingIds: string[];
  onClose: () => void;
  onSave: (student: Student, originalId: string | null) => void;
}

function StudentFormBody({
  headingId,
  initialStudent,
  existingIds,
  onClose,
  onSave,
}: StudentFormBodyProps) {
  const fullNameRef = useRef<HTMLInputElement>(null);
  const studentIdRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const roomRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<StudentFormValues>(() =>
    initialStudent
      ? {
          id: initialStudent.id,
          fullName: initialStudent.fullName,
          email: initialStudent.email,
          phone: initialStudent.phone,
          roomNumber: initialStudent.roomNumber,
          wifiStatus: initialStudent.wifiStatus,
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState<StudentFormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof StudentFormValues, boolean>>
  >({});

  const isEditing = initialStudent !== null;
  const originalId = initialStudent?.id ?? null;

  function handleFieldChange(field: keyof StudentFormValues, nextValue: string) {
    const updatedValues = { ...values, [field]: nextValue };
    setValues(updatedValues);

    if (errors[field]) {
      const nextError = validateField(
        field,
        updatedValues,
        existingIds,
        originalId
      );
      setErrors((prev) => ({ ...prev, [field]: nextError }));
    }
  }

  function handleFieldBlur(field: keyof StudentFormValues) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const error = validateField(field, values, existingIds, originalId);
    setErrors((prev) => ({ ...prev, [field]: error }));
  }

  function focusFirstInvalidField(nextErrors: StudentFormErrors) {
    const order: Array<{
      key: keyof StudentFormValues;
      ref: React.RefObject<HTMLInputElement | null>;
    }> = [
      { key: "fullName", ref: fullNameRef },
      { key: "id", ref: studentIdRef },
      { key: "email", ref: emailRef },
      { key: "phone", ref: phoneRef },
      { key: "roomNumber", ref: roomRef },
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

    const fields: (keyof StudentFormValues)[] = [
      "fullName",
      "id",
      "email",
      "phone",
      "roomNumber",
      "wifiStatus",
    ];
    const nextErrors: StudentFormErrors = {};
    const nextTouched: Partial<Record<keyof StudentFormValues, boolean>> = {};

    for (const field of fields) {
      nextTouched[field] = true;
      const err = validateField(field, values, existingIds, originalId);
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
        id: values.id.trim(),
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        roomNumber: values.roomNumber.trim().toUpperCase(),
        wifiStatus: values.wifiStatus,
      },
      originalId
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
            {isEditing ? "Edit Student Record" : "Add New Student"}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {isEditing
              ? "Update resident details and Wi-Fi account status (saved to browser localStorage)."
              : "Register a demonstration student record in browser localStorage."}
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
        {/* Full Name */}
        <div>
          <label
            htmlFor="student-full-name"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Full Name <span className="text-rose-400">*</span>
          </label>
          <input
            ref={fullNameRef}
            id="student-full-name"
            name="fullName"
            type="text"
            required
            autoFocus
            autoComplete="name"
            placeholder="e.g. Amina Khan"
            value={values.fullName}
            onChange={(e) => handleFieldChange("fullName", e.target.value)}
            onBlur={() => handleFieldBlur("fullName")}
            aria-invalid={Boolean(touched.fullName && errors.fullName)}
            aria-describedby={
              touched.fullName && errors.fullName
                ? "student-full-name-error"
                : undefined
            }
            className={fieldInputClass(
              Boolean(touched.fullName && errors.fullName)
            )}
          />
          {touched.fullName && errors.fullName ? (
            <p
              id="student-full-name-error"
              className="mt-1.5 text-xs font-medium text-rose-400"
            >
              Error: {errors.fullName}
            </p>
          ) : null}
        </div>

        {/* Student ID + Room Number */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="student-id"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Student ID <span className="text-rose-400">*</span>
            </label>
            <input
              ref={studentIdRef}
              id="student-id"
              name="id"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. HN-2026-011"
              value={values.id}
              onChange={(e) => handleFieldChange("id", e.target.value)}
              onBlur={() => handleFieldBlur("id")}
              aria-invalid={Boolean(touched.id && errors.id)}
              aria-describedby={
                touched.id && errors.id ? "student-id-error" : undefined
              }
              className={fieldInputClass(Boolean(touched.id && errors.id))}
            />
            {touched.id && errors.id ? (
              <p
                id="student-id-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.id}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="student-room"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Room Number <span className="text-rose-400">*</span>
            </label>
            <input
              ref={roomRef}
              id="student-room"
              name="roomNumber"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. A-101"
              value={values.roomNumber}
              onChange={(e) => handleFieldChange("roomNumber", e.target.value)}
              onBlur={() => handleFieldBlur("roomNumber")}
              aria-invalid={Boolean(touched.roomNumber && errors.roomNumber)}
              aria-describedby={
                touched.roomNumber && errors.roomNumber
                  ? "student-room-error"
                  : undefined
              }
              className={fieldInputClass(
                Boolean(touched.roomNumber && errors.roomNumber)
              )}
            />
            {touched.roomNumber && errors.roomNumber ? (
              <p
                id="student-room-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.roomNumber}
              </p>
            ) : null}
          </div>
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="student-email"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Email <span className="text-rose-400">*</span>
          </label>
          <input
            ref={emailRef}
            id="student-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. student@hostelnet.edu"
            value={values.email}
            onChange={(e) => handleFieldChange("email", e.target.value)}
            onBlur={() => handleFieldBlur("email")}
            aria-invalid={Boolean(touched.email && errors.email)}
            aria-describedby={
              touched.email && errors.email ? "student-email-error" : undefined
            }
            className={fieldInputClass(Boolean(touched.email && errors.email))}
          />
          {touched.email && errors.email ? (
            <p
              id="student-email-error"
              className="mt-1.5 text-xs font-medium text-rose-400"
            >
              Error: {errors.email}
            </p>
          ) : null}
        </div>

        {/* Phone Number */}
        <div>
          <label
            htmlFor="student-phone"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Phone Number <span className="text-rose-400">*</span>
          </label>
          <input
            ref={phoneRef}
            id="student-phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="e.g. +92 300 1234567"
            value={values.phone}
            onChange={(e) => handleFieldChange("phone", e.target.value)}
            onBlur={() => handleFieldBlur("phone")}
            aria-invalid={Boolean(touched.phone && errors.phone)}
            aria-describedby={
              touched.phone && errors.phone ? "student-phone-error" : undefined
            }
            className={fieldInputClass(Boolean(touched.phone && errors.phone))}
          />
          {touched.phone && errors.phone ? (
            <p
              id="student-phone-error"
              className="mt-1.5 text-xs font-medium text-rose-400"
            >
              Error: {errors.phone}
            </p>
          ) : null}
        </div>

        {/* Wi-Fi Account Status */}
        <fieldset className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
          <legend className="px-1 text-sm font-medium text-slate-200">
            Wi-Fi Account Status <span className="text-rose-400">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {(["Active", "Inactive"] as WifiStatus[]).map((statusOption) => {
              const selected = values.wifiStatus === statusOption;
              return (
                <label
                  key={statusOption}
                  className={[
                    "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors",
                    selected
                      ? "border-blue-500/60 bg-blue-600/15 text-white"
                      : "border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-600",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="wifiStatus"
                    value={statusOption}
                    checked={selected}
                    onChange={() =>
                      handleFieldChange("wifiStatus", statusOption)
                    }
                    className="h-4 w-4 accent-blue-500"
                  />
                  <span>{statusOption}</span>
                </label>
              );
            })}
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
            {isEditing ? "Save Changes" : "Add Student"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function StudentFormModal({
  isOpen,
  initialStudent,
  existingIds,
  onClose,
  onSave,
}: StudentFormModalProps) {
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
        <StudentFormBody
          key={initialStudent ? `edit-${initialStudent.id}` : "add-new"}
          headingId={headingId}
          initialStudent={initialStudent}
          existingIds={existingIds}
          onClose={onClose}
          onSave={onSave}
        />
      ) : null}
    </dialog>
  );
}
