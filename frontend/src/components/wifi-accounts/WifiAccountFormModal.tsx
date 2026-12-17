"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import type { Student } from "@/types/student";
import type {
  WifiAccount,
  WifiAccountFormErrors,
  WifiAccountFormValues,
  WifiAccountStatus,
} from "@/types/wifiAccount";

interface WifiAccountFormModalProps {
  isOpen: boolean;
  initialAccount: WifiAccount | null;
  students: Student[];
  existingAccounts: WifiAccount[];
  onClose: () => void;
  onSave: (account: WifiAccount, isEditing: boolean) => void;
}

function getDefaultExpiryDate(): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function suggestUsername(fullName: string): string {
  return fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join(".");
}

function validateField(
  field: keyof WifiAccountFormValues,
  values: WifiAccountFormValues,
  existingAccounts: WifiAccount[],
  editingAccountId: string | null,
  isEditing: boolean
): string | undefined {
  const value = values[field].trim();

  switch (field) {
    case "studentId": {
      if (!value) return "Please select a student.";
      return undefined;
    }
    case "username": {
      if (!value) return "Username is required (e.g. amina.khan).";
      if (!/^[a-zA-Z0-9._-]{3,32}$/.test(value)) {
        return "Username must be 3–32 characters (letters, numbers, ., _, or -).";
      }
      const normalized = value.toLowerCase();
      const duplicate = existingAccounts.some(
        (acc) =>
          acc.username.toLowerCase() === normalized &&
          acc.id !== editingAccountId
      );
      if (duplicate) {
        return "This username is already taken. Choose a unique username.";
      }
      return undefined;
    }
    case "password": {
      if (!isEditing && !value) {
        return "A fictional demonstration password is required (min 8 characters).";
      }
      if (value && value.length < 8) {
        return "Password must be at least 8 characters.";
      }
      return undefined;
    }
    case "assignedRoom": {
      if (!value) return "Assigned room is required (e.g. A-101).";
      if (!/^[A-Za-z0-9-]{2,12}$/.test(value)) {
        return "Enter a valid room number (e.g. A-101).";
      }
      return undefined;
    }
    case "status": {
      if (
        value !== "Active" &&
        value !== "Inactive" &&
        value !== "Suspended"
      ) {
        return "Select an account status.";
      }
      return undefined;
    }
    case "expiryDate": {
      if (!value) return "Expiry date is required.";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return "Enter a valid date in YYYY-MM-DD format.";
      }
      return undefined;
    }
  }
}

interface WifiAccountFormBodyProps {
  headingId: string;
  initialAccount: WifiAccount | null;
  students: Student[];
  existingAccounts: WifiAccount[];
  onClose: () => void;
  onSave: (account: WifiAccount, isEditing: boolean) => void;
}

function WifiAccountFormBody({
  headingId,
  initialAccount,
  students,
  existingAccounts,
  onClose,
  onSave,
}: WifiAccountFormBodyProps) {
  const studentSelectRef = useRef<HTMLSelectElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const roomRef = useRef<HTMLInputElement>(null);
  const expiryRef = useRef<HTMLInputElement>(null);

  const isEditing = initialAccount !== null;
  const editingAccountId = initialAccount?.id ?? null;

  const [values, setValues] = useState<WifiAccountFormValues>(() =>
    initialAccount
      ? {
          studentId: initialAccount.studentId,
          username: initialAccount.username,
          password: "",
          assignedRoom: initialAccount.assignedRoom,
          status: initialAccount.status,
          expiryDate: initialAccount.expiryDate,
        }
      : {
          studentId: "",
          username: "",
          password: "",
          assignedRoom: "",
          status: "Active",
          expiryDate: getDefaultExpiryDate(),
        }
  );
  const [usernameManuallyEdited, setUsernameManuallyEdited] = useState(
    isEditing
  );
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<WifiAccountFormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof WifiAccountFormValues, boolean>>
  >({});

  function handleStudentChange(studentId: string) {
    const selected = students.find((s) => s.id === studentId);
    const suggested =
      selected && !usernameManuallyEdited
        ? suggestUsername(selected.fullName)
        : values.username;

    const nextValues: WifiAccountFormValues = {
      ...values,
      studentId,
      assignedRoom: selected ? selected.roomNumber : values.assignedRoom,
      username: suggested,
    };
    setValues(nextValues);

    if (errors.studentId || errors.assignedRoom || errors.username) {
      setErrors((prev) => ({
        ...prev,
        studentId: validateField(
          "studentId",
          nextValues,
          existingAccounts,
          editingAccountId,
          isEditing
        ),
        assignedRoom: selected
          ? validateField(
              "assignedRoom",
              nextValues,
              existingAccounts,
              editingAccountId,
              isEditing
            )
          : prev.assignedRoom,
        username: !usernameManuallyEdited
          ? validateField(
              "username",
              nextValues,
              existingAccounts,
              editingAccountId,
              isEditing
            )
          : prev.username,
      }));
    }
  }

  function handleFieldChange(
    field: keyof WifiAccountFormValues,
    nextValue: string
  ) {
    if (field === "username") {
      setUsernameManuallyEdited(true);
    }

    const updatedValues = { ...values, [field]: nextValue };
    setValues(updatedValues);

    if (errors[field]) {
      const nextError = validateField(
        field,
        updatedValues,
        existingAccounts,
        editingAccountId,
        isEditing
      );
      setErrors((prev) => ({ ...prev, [field]: nextError }));
    }
  }

  function handleFieldBlur(field: keyof WifiAccountFormValues) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const error = validateField(
      field,
      values,
      existingAccounts,
      editingAccountId,
      isEditing
    );
    setErrors((prev) => ({ ...prev, [field]: error }));
  }

  function focusFirstInvalidField(nextErrors: WifiAccountFormErrors) {
    if (nextErrors.studentId) {
      studentSelectRef.current?.focus();
      return;
    }
    const order: Array<{
      key: keyof WifiAccountFormValues;
      ref: React.RefObject<HTMLInputElement | null>;
    }> = [
      { key: "username", ref: usernameRef },
      { key: "password", ref: passwordRef },
      { key: "assignedRoom", ref: roomRef },
      { key: "expiryDate", ref: expiryRef },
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

    const fields: (keyof WifiAccountFormValues)[] = [
      "studentId",
      "username",
      "password",
      "assignedRoom",
      "status",
      "expiryDate",
    ];
    const nextErrors: WifiAccountFormErrors = {};
    const nextTouched: Partial<Record<keyof WifiAccountFormValues, boolean>> =
      {};

    for (const field of fields) {
      nextTouched[field] = true;
      const err = validateField(
        field,
        values,
        existingAccounts,
        editingAccountId,
        isEditing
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

    const matchedStudent = students.find((s) => s.id === values.studentId);
    const studentName =
      matchedStudent?.fullName ?? initialAccount?.studentName ?? "Unknown Student";

    // Notice: password is intentionally NOT stored in the persisted WifiAccount object.
    const accountRecord: WifiAccount = {
      id: initialAccount?.id ?? `WIFI-${Date.now()}`,
      studentId: values.studentId,
      studentName,
      username: values.username.trim().toLowerCase(),
      assignedRoom: values.assignedRoom.trim().toUpperCase(),
      status: values.status,
      createdDate: initialAccount?.createdDate ?? getTodayDate(),
      expiryDate: values.expiryDate,
    };

    onSave(accountRecord, isEditing);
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
            {isEditing ? "Edit Wi-Fi Account" : "Create Wi-Fi Account"}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Frontend demonstration only — non-sensitive account details save to
            browser localStorage.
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
        {/* Select Student */}
        <div>
          <label
            htmlFor="wifi-student"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Select Student <span className="text-rose-400">*</span>
          </label>
          <select
            ref={studentSelectRef}
            id="wifi-student"
            name="studentId"
            required
            autoFocus
            value={values.studentId}
            onChange={(e) => handleStudentChange(e.target.value)}
            onBlur={() => handleFieldBlur("studentId")}
            aria-invalid={Boolean(touched.studentId && errors.studentId)}
            aria-describedby={
              touched.studentId && errors.studentId
                ? "wifi-student-error"
                : undefined
            }
            className={fieldInputClass(
              Boolean(touched.studentId && errors.studentId)
            )}
          >
            <option value="">Choose a student record...</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.fullName} ({student.id} • Room {student.roomNumber})
              </option>
            ))}
          </select>
          {touched.studentId && errors.studentId ? (
            <p
              id="wifi-student-error"
              className="mt-1.5 text-xs font-medium text-rose-400"
            >
              Error: {errors.studentId}
            </p>
          ) : null}
        </div>

        {/* Username + Assigned Room */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="wifi-username"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Username <span className="text-rose-400">*</span>
            </label>
            <input
              ref={usernameRef}
              id="wifi-username"
              name="username"
              type="text"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="e.g. amina.khan"
              value={values.username}
              onChange={(e) => handleFieldChange("username", e.target.value)}
              onBlur={() => handleFieldBlur("username")}
              aria-invalid={Boolean(touched.username && errors.username)}
              aria-describedby={
                touched.username && errors.username
                  ? "wifi-username-error"
                  : undefined
              }
              className={fieldInputClass(
                Boolean(touched.username && errors.username)
              )}
            />
            {touched.username && errors.username ? (
              <p
                id="wifi-username-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.username}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="wifi-room"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Assigned Room <span className="text-rose-400">*</span>
            </label>
            <input
              ref={roomRef}
              id="wifi-room"
              name="assignedRoom"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. A-101"
              value={values.assignedRoom}
              onChange={(e) =>
                handleFieldChange("assignedRoom", e.target.value)
              }
              onBlur={() => handleFieldBlur("assignedRoom")}
              aria-invalid={Boolean(touched.assignedRoom && errors.assignedRoom)}
              aria-describedby={
                touched.assignedRoom && errors.assignedRoom
                  ? "wifi-room-error"
                  : undefined
              }
              className={fieldInputClass(
                Boolean(touched.assignedRoom && errors.assignedRoom)
              )}
            />
            {touched.assignedRoom && errors.assignedRoom ? (
              <p
                id="wifi-room-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.assignedRoom}
              </p>
            ) : null}
          </div>
        </div>

        {/* Password (never persisted to localStorage) */}
        <div>
          <label
            htmlFor="wifi-password"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Password{" "}
            {isEditing ? (
              <span className="text-xs font-normal text-slate-400">
                (optional in edit mode)
              </span>
            ) : (
              <span className="text-rose-400">*</span>
            )}
          </label>
          <div className="relative">
            <input
              ref={passwordRef}
              id="wifi-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required={!isEditing}
              minLength={8}
              autoComplete="new-password"
              placeholder={
                isEditing
                  ? "Leave blank or enter demo passphrase..."
                  : "Enter fictional demo password (min 8 chars)"
              }
              value={values.password}
              onChange={(e) => handleFieldChange("password", e.target.value)}
              onBlur={() => handleFieldBlur("password")}
              aria-invalid={Boolean(touched.password && errors.password)}
              aria-describedby={
                touched.password && errors.password
                  ? "wifi-password-hint wifi-password-error"
                  : "wifi-password-hint"
              }
              className={[
                fieldInputClass(Boolean(touched.password && errors.password)),
                "pr-11",
              ].join(" ")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-1.5 my-auto inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              {showPassword ? (
                <EyeOffIcon className="h-4 w-4" />
              ) : (
                <EyeIcon className="h-4 w-4" />
              )}
            </button>
          </div>
          <p id="wifi-password-hint" className="mt-1 text-xs text-slate-400">
            Fictional demo credential only — passwords are never stored in
            localStorage or shown in the table.
          </p>
          {touched.password && errors.password ? (
            <p
              id="wifi-password-error"
              className="mt-1 text-xs font-medium text-rose-400"
            >
              Error: {errors.password}
            </p>
          ) : null}
        </div>

        {/* Expiry Date */}
        <div>
          <label
            htmlFor="wifi-expiry"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Expiry Date <span className="text-rose-400">*</span>
          </label>
          <input
            ref={expiryRef}
            id="wifi-expiry"
            name="expiryDate"
            type="date"
            required
            value={values.expiryDate}
            onChange={(e) => handleFieldChange("expiryDate", e.target.value)}
            onBlur={() => handleFieldBlur("expiryDate")}
            aria-invalid={Boolean(touched.expiryDate && errors.expiryDate)}
            aria-describedby={
              touched.expiryDate && errors.expiryDate
                ? "wifi-expiry-error"
                : undefined
            }
            className={fieldInputClass(
              Boolean(touched.expiryDate && errors.expiryDate)
            )}
          />
          {touched.expiryDate && errors.expiryDate ? (
            <p
              id="wifi-expiry-error"
              className="mt-1.5 text-xs font-medium text-rose-400"
            >
              Error: {errors.expiryDate}
            </p>
          ) : null}
        </div>

        {/* Account Status */}
        <fieldset className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
          <legend className="px-1 text-sm font-medium text-slate-200">
            Account Status <span className="text-rose-400">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(["Active", "Inactive", "Suspended"] as WifiAccountStatus[]).map(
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
            {isEditing ? "Save Changes" : "Create Account"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function WifiAccountFormModal({
  isOpen,
  initialAccount,
  students,
  existingAccounts,
  onClose,
  onSave,
}: WifiAccountFormModalProps) {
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
        <WifiAccountFormBody
          key={initialAccount ? `edit-${initialAccount.id}` : "create-wifi"}
          headingId={headingId}
          initialAccount={initialAccount}
          students={students}
          existingAccounts={existingAccounts}
          onClose={onClose}
          onSave={onSave}
        />
      ) : null}
    </dialog>
  );
}
