"use client";

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

const BUTTON_STYLES = {
  primary: "bg-blue-600 text-white hover:bg-blue-500 disabled:bg-blue-900 disabled:text-blue-300",
  secondary: "border border-slate-700 bg-slate-800/60 text-slate-200 hover:bg-slate-700/70 disabled:opacity-50",
  danger: "bg-red-600 text-white hover:bg-red-500 disabled:bg-red-900 disabled:text-red-300",
  ghost: "text-slate-300 hover:bg-slate-800/70 disabled:opacity-50",
} as const;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON_STYLES }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed ${BUTTON_STYLES[variant]} ${className}`}
    />
  );
}

const TONES: Record<string, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  red: "border-red-500/30 bg-red-500/10 text-red-300",
  amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  slate: "border-slate-600/40 bg-slate-500/10 text-slate-300",
};

const STATUS_TONE: Record<string, string> = {
  Active: "green", Available: "green", Online: "green", Paid: "green", Resolved: "green", Closed: "slate",
  Inactive: "slate", Offline: "red", Suspended: "red", Overdue: "red", Urgent: "red", critical: "red",
  Occupied: "blue", "In Progress": "blue", Partial: "amber", Pending: "amber", Open: "amber", High: "amber",
  Maintenance: "amber", warning: "amber", Medium: "blue", Low: "slate", info: "blue",
};

export function Badge({ value, tone }: { value: string; tone?: keyof typeof TONES }) {
  const style = TONES[tone ?? STATUS_TONE[value] ?? "slate"];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {value}
    </span>
  );
}

export function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#0b1528]/90 p-5 shadow-lg shadow-slate-950/40">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold text-white">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-sm text-slate-400">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-600 border-t-blue-400" />
      {label}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-700 px-6 py-12 text-center">
      <p className="font-medium text-slate-200">{title}</p>
      {hint && <p className="mt-1 text-sm text-slate-400">{hint}</p>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      <span>{message}</span>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Notice({ message, tone = "green", onClose }: { message: string; tone?: "green" | "red"; onClose?: () => void }) {
  return (
    <div role="status" className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${TONES[tone]}`}>
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="text-current/70 hover:text-white">
          ×
        </button>
      )}
    </div>
  );
}

export function Modal({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,34rem)] rounded-2xl border border-slate-700 bg-[#0b1528] p-0 text-slate-100 shadow-2xl backdrop:bg-black/70"
    >
      {open && (
        <div className="max-h-[85vh] overflow-y-auto p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-lg font-semibold text-white">
              {title}
            </h2>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-md px-2 text-xl leading-none text-slate-400 hover:text-white">
              ×
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export interface FieldDef {
  name: string;
  label: string;
  type?: "text" | "number" | "select" | "date" | "password" | "email" | "textarea";
  options?: string[];
  required?: boolean;
  hint?: string;
  /** Show only when creating (e.g. a student ID that cannot change). */
  createOnly?: boolean;
  /** Hide when creating. */
  editOnly?: boolean;
  placeholder?: string;
  /** For a yes/no select: [label for true, label for false]. Sent to the API as a boolean. */
  booleanLabels?: [string, string];
}

const INPUT = "w-full rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

export function Field({ def, value, error, onChange }: { def: FieldDef; value: string; error?: string; onChange: (value: string) => void }) {
  const id = useId();
  const common = {
    id,
    name: def.name,
    value,
    required: def.required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-err` : undefined,
    className: `${INPUT} ${error ? "border-red-500" : ""}`,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-200">
        {def.label}
        {def.required && <span className="text-red-400"> *</span>}
      </label>
      {def.type === "select" ? (
        <select {...common} onChange={(e) => onChange(e.target.value)}>
          <option value="">Select…</option>
          {def.options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : def.type === "textarea" ? (
        <textarea {...common} rows={4} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          {...common}
          type={def.type ?? "text"}
          placeholder={def.placeholder}
          autoComplete={def.type === "password" ? "new-password" : "off"}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {def.hint && !error && <p className="mt-1 text-xs text-slate-500">{def.hint}</p>}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T>({ rows, columns, rowKey, actions }: { rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; actions?: (row: T) => ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="bg-slate-900/70 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            {columns.map((column) => (
              <th key={column.header} scope="col" className="px-4 py-3 font-medium">
                {column.header}
              </th>
            ))}
            {actions && (
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="hover:bg-slate-800/30">
              {columns.map((column) => (
                <td key={column.header} className={`px-4 py-3 text-slate-200 ${column.className ?? ""}`}>
                  {column.render(row)}
                </td>
              ))}
              {actions && <td className="px-4 py-3 text-right"><div className="flex justify-end gap-1.5">{actions(row)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function money(value: number): string {
  return new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 2 }).format(value);
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
