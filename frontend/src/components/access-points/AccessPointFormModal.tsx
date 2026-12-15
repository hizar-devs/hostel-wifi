"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon } from "@/components/icons";
import type {
  AccessPoint,
  AccessPointFormErrors,
  AccessPointFormValues,
  AccessPointStatus,
} from "@/types/accessPoint";

interface AccessPointFormModalProps {
  isOpen: boolean;
  initialAccessPoint: AccessPoint | null;
  existingIds: string[];
  onClose: () => void;
  onSave: (accessPoint: AccessPoint, originalId: string | null) => void;
}

const EMPTY_FORM: AccessPointFormValues = {
  id: "",
  name: "",
  floor: "",
  location: "",
  ipAddress: "",
  model: "",
  status: "Online",
};

function isValidPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  const nums = parts.map((part) => {
    if (!/^\d+$/.test(part)) return -1;
    if (part.length > 1 && part.startsWith("0")) return -1;
    return Number(part);
  });

  if (nums.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function validateField(
  field: keyof AccessPointFormValues,
  values: AccessPointFormValues,
  existingIds: string[],
  originalId: string | null
): string | undefined {
  const value = values[field].trim();

  switch (field) {
    case "name": {
      if (!value) return "Access Point Name is required (e.g. AP-BlockA-F4).";
      if (value.length < 3 || value.length > 40) {
        return "Access Point Name must be between 3 and 40 characters.";
      }
      return undefined;
    }
    case "id": {
      if (!value) return "Access Point ID is required (e.g. AP-109).";
      if (!/^[A-Za-z0-9-]+$/.test(value)) {
        return "Access Point ID may only contain letters, numbers, and hyphens.";
      }
      const normalized = value.toLowerCase();
      const duplicate = existingIds.some(
        (existing) =>
          existing.toLowerCase() === normalized &&
          existing.toLowerCase() !== (originalId ?? "").toLowerCase()
      );
      if (duplicate) {
        return "This Access Point ID is already in use. Enter a unique ID.";
      }
      return undefined;
    }
    case "floor": {
      if (!value) return "Floor is required.";
      if (!/^\d+$/.test(value)) {
        return "Floor must be a whole number (e.g. 1, 2, 3).";
      }
      const floorNum = Number(value);
      if (floorNum < 1 || floorNum > 20) {
        return "Floor must be between 1 and 20.";
      }
      return undefined;
    }
    case "location": {
      if (!value) return "Location is required (e.g. Block A • East Wing).";
      if (value.length < 2 || value.length > 60) {
        return "Location must be between 2 and 60 characters.";
      }
      return undefined;
    }
    case "ipAddress": {
      if (!value) return "IP Address is required (e.g. 192.168.10.25).";
      if (!isValidPrivateIpv4(value)) {
        return "Enter a valid private IPv4 address (192.168.x.x, 10.x.x.x, or 172.16–31.x.x).";
      }
      return undefined;
    }
    case "model": {
      if (!value) return "Device Model is required (e.g. UniFi U6 Pro).";
      if (value.length < 2 || value.length > 50) {
        return "Device Model must be between 2 and 50 characters.";
      }
      return undefined;
    }
    case "status": {
      if (
        value !== "Online" &&
        value !== "Offline" &&
        value !== "Maintenance"
      ) {
        return "Select an access point status.";
      }
      return undefined;
    }
  }
}

interface AccessPointFormBodyProps {
  headingId: string;
  initialAccessPoint: AccessPoint | null;
  existingIds: string[];
  onClose: () => void;
  onSave: (accessPoint: AccessPoint, originalId: string | null) => void;
}

function AccessPointFormBody({
  headingId,
  initialAccessPoint,
  existingIds,
  onClose,
  onSave,
}: AccessPointFormBodyProps) {
  const nameRef = useRef<HTMLInputElement>(null);
  const idRef = useRef<HTMLInputElement>(null);
  const floorRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);
  const ipRef = useRef<HTMLInputElement>(null);
  const modelRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<AccessPointFormValues>(() =>
    initialAccessPoint
      ? {
          id: initialAccessPoint.id,
          name: initialAccessPoint.name,
          floor: String(initialAccessPoint.floor),
          location: initialAccessPoint.location,
          ipAddress: initialAccessPoint.ipAddress,
          model: initialAccessPoint.model,
          status: initialAccessPoint.status,
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState<AccessPointFormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof AccessPointFormValues, boolean>>
  >({});

  const isEditing = initialAccessPoint !== null;
  const originalId = initialAccessPoint?.id ?? null;

  function handleFieldChange(
    field: keyof AccessPointFormValues,
    nextValue: string
  ) {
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

  function handleFieldBlur(field: keyof AccessPointFormValues) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const error = validateField(field, values, existingIds, originalId);
    setErrors((prev) => ({ ...prev, [field]: error }));
  }

  function focusFirstInvalidField(nextErrors: AccessPointFormErrors) {
    const order: Array<{
      key: keyof AccessPointFormValues;
      ref: React.RefObject<HTMLInputElement | null>;
    }> = [
      { key: "name", ref: nameRef },
      { key: "id", ref: idRef },
      { key: "floor", ref: floorRef },
      { key: "location", ref: locationRef },
      { key: "ipAddress", ref: ipRef },
      { key: "model", ref: modelRef },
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

    const fields: (keyof AccessPointFormValues)[] = [
      "name",
      "id",
      "floor",
      "location",
      "ipAddress",
      "model",
      "status",
    ];
    const nextErrors: AccessPointFormErrors = {};
    const nextTouched: Partial<Record<keyof AccessPointFormValues, boolean>> =
      {};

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

    const isOnline = values.status === "Online";
    const defaultUsers =
      initialAccessPoint && initialAccessPoint.status === "Online"
        ? initialAccessPoint.connectedUsers
        : 8;

    const record: AccessPoint = {
      id: values.id.trim().toUpperCase(),
      name: values.name.trim(),
      floor: Number(values.floor.trim()),
      location: values.location.trim(),
      ipAddress: values.ipAddress.trim(),
      model: values.model.trim(),
      status: values.status,
      connectedUsers: isOnline ? defaultUsers : 0,
      lastSeen: isOnline ? "Just now" : "Simulated offline",
      band: initialAccessPoint?.band ?? "Dual-Band (5 / 2.4 GHz)",
      channel: initialAccessPoint?.channel ?? "Ch 36 (5 GHz)",
      downloadMbps: isOnline
        ? initialAccessPoint?.downloadMbps || 85
        : 0,
      uploadMbps: isOnline ? initialAccessPoint?.uploadMbps || 24 : 0,
      uptimePercent:
        initialAccessPoint?.uptimePercent ?? (isOnline ? "99.9%" : "95.0%"),
    };

    onSave(record, originalId);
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
            {isEditing ? "Edit Access Point" : "Add Access Point"}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Demonstration device record — saved locally in browser
            localStorage.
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
        {/* Access Point Name + ID */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ap-name"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Access Point Name <span className="text-rose-400">*</span>
            </label>
            <input
              ref={nameRef}
              id="ap-name"
              name="name"
              type="text"
              required
              autoFocus
              placeholder="e.g. AP-BlockA-F4"
              value={values.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              onBlur={() => handleFieldBlur("name")}
              aria-invalid={Boolean(touched.name && errors.name)}
              aria-describedby={
                touched.name && errors.name ? "ap-name-error" : undefined
              }
              className={fieldInputClass(Boolean(touched.name && errors.name))}
            />
            {touched.name && errors.name ? (
              <p
                id="ap-name-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="ap-id"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Access Point ID <span className="text-rose-400">*</span>
            </label>
            <input
              ref={idRef}
              id="ap-id"
              name="id"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. AP-109"
              value={values.id}
              onChange={(e) => handleFieldChange("id", e.target.value)}
              onBlur={() => handleFieldBlur("id")}
              aria-invalid={Boolean(touched.id && errors.id)}
              aria-describedby={
                touched.id && errors.id ? "ap-id-error" : undefined
              }
              className={fieldInputClass(Boolean(touched.id && errors.id))}
            />
            {touched.id && errors.id ? (
              <p
                id="ap-id-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.id}
              </p>
            ) : null}
          </div>
        </div>

        {/* Floor + Location */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="ap-floor"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Floor <span className="text-rose-400">*</span>
            </label>
            <input
              ref={floorRef}
              id="ap-floor"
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
                touched.floor && errors.floor ? "ap-floor-error" : undefined
              }
              className={fieldInputClass(
                Boolean(touched.floor && errors.floor)
              )}
            />
            {touched.floor && errors.floor ? (
              <p
                id="ap-floor-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.floor}
              </p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="ap-location"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Location <span className="text-rose-400">*</span>
            </label>
            <input
              ref={locationRef}
              id="ap-location"
              name="location"
              type="text"
              required
              placeholder="e.g. Block A • East Corridor"
              value={values.location}
              onChange={(e) => handleFieldChange("location", e.target.value)}
              onBlur={() => handleFieldBlur("location")}
              aria-invalid={Boolean(touched.location && errors.location)}
              aria-describedby={
                touched.location && errors.location
                  ? "ap-location-error"
                  : undefined
              }
              className={fieldInputClass(
                Boolean(touched.location && errors.location)
              )}
            />
            {touched.location && errors.location ? (
              <p
                id="ap-location-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.location}
              </p>
            ) : null}
          </div>
        </div>

        {/* IP Address + Device Model */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ap-ip"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              IP Address <span className="text-rose-400">*</span>
            </label>
            <input
              ref={ipRef}
              id="ap-ip"
              name="ipAddress"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="e.g. 192.168.10.25"
              value={values.ipAddress}
              onChange={(e) => handleFieldChange("ipAddress", e.target.value)}
              onBlur={() => handleFieldBlur("ipAddress")}
              aria-invalid={Boolean(touched.ipAddress && errors.ipAddress)}
              aria-describedby={
                touched.ipAddress && errors.ipAddress
                  ? "ap-ip-hint ap-ip-error"
                  : "ap-ip-hint"
              }
              className={fieldInputClass(
                Boolean(touched.ipAddress && errors.ipAddress)
              )}
            />
            <p id="ap-ip-hint" className="mt-1 text-[11px] text-slate-400">
              Use a fictional private IP (e.g. 192.168.x.x).
            </p>
            {touched.ipAddress && errors.ipAddress ? (
              <p
                id="ap-ip-error"
                className="mt-1 text-xs font-medium text-rose-400"
              >
                Error: {errors.ipAddress}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="ap-model"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Device Model <span className="text-rose-400">*</span>
            </label>
            <input
              ref={modelRef}
              id="ap-model"
              name="model"
              type="text"
              required
              placeholder="e.g. UniFi U6 Pro (Demo)"
              value={values.model}
              onChange={(e) => handleFieldChange("model", e.target.value)}
              onBlur={() => handleFieldBlur("model")}
              aria-invalid={Boolean(touched.model && errors.model)}
              aria-describedby={
                touched.model && errors.model ? "ap-model-error" : undefined
              }
              className={fieldInputClass(
                Boolean(touched.model && errors.model)
              )}
            />
            {touched.model && errors.model ? (
              <p
                id="ap-model-error"
                className="mt-1.5 text-xs font-medium text-rose-400"
              >
                Error: {errors.model}
              </p>
            ) : null}
          </div>
        </div>

        {/* Status */}
        <fieldset className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
          <legend className="px-1 text-sm font-medium text-slate-200">
            Status <span className="text-rose-400">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(["Online", "Offline", "Maintenance"] as AccessPointStatus[]).map(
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
            {isEditing ? "Save Changes" : "Add Access Point"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AccessPointFormModal({
  isOpen,
  initialAccessPoint,
  existingIds,
  onClose,
  onSave,
}: AccessPointFormModalProps) {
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
        <AccessPointFormBody
          key={initialAccessPoint ? `edit-${initialAccessPoint.id}` : "add-ap"}
          headingId={headingId}
          initialAccessPoint={initialAccessPoint}
          existingIds={existingIds}
          onClose={onClose}
          onSave={onSave}
        />
      ) : null}
    </dialog>
  );
}
