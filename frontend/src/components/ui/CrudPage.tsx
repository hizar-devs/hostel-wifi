"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Button, Card, DataTable, EmptyState, ErrorBox, Field, Loading, Modal, Notice, PageHeader,
  type Column, type FieldDef,
} from "@/components/ui/kit";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";

type Row = Record<string, unknown>;

export interface CrudConfig<T extends Row> {
  title: string;
  subtitle: string;
  singular: string;
  endpoint: string;
  idOf: (row: T) => string;
  columns: Column<T>[];
  fields: FieldDef[];
  /** Server-side filter options, e.g. status. */
  statusOptions?: string[];
  searchHint?: string;
  /** Hide the search box when the endpoint has no search. */
  noSearch?: boolean;
  canDelete?: boolean;
  /** Turns a row into form values when editing. */
  toForm?: (row: T) => Record<string, string>;
  /** Extra per-row buttons. */
  extraActions?: (row: T, reload: () => void, notify: (message: string) => void) => ReactNode;
  /** Convert form strings to the JSON the API expects. */
  toPayload?: (values: Record<string, string>, editing: boolean) => Record<string, unknown>;
}

function defaultPayload(fields: FieldDef[], values: Record<string, string>, editing: boolean) {
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    if (editing && field.createOnly) continue;
    if (!editing && field.editOnly) continue;
    const value = values[field.name] ?? "";
    if (value === "" && !field.required) {
      if (editing) body[field.name] = value; // lets users clear optional fields
      continue;
    }
    body[field.name] = field.booleanLabels ? value === field.booleanLabels[0] : field.type === "number" ? Number(value) : value;
  }
  return body;
}

export function CrudPage<T extends Row>({ config }: { config: CrudConfig<T> }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const query = new URLSearchParams();
  if (search.trim()) query.set("search", search.trim());
  if (status) query.set("status", status);
  const path = `${config.endpoint}${query.size ? `?${query}` : ""}`;
  const { data, loading, error, reload } = useApi<T[]>(path);

  const [editing, setEditing] = useState<T | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ message: string; tone: "green" | "red" } | null>(null);

  const formFields = useMemo(
    () => config.fields.filter((f) => (editing ? !f.createOnly || false : !f.editOnly)),
    [config.fields, editing]
  );
  // createOnly fields are still shown (read-only context) when editing? No: they are hidden.
  const isOpen = creating || editing !== null;

  function openCreate() {
    setValues(Object.fromEntries(config.fields.map((f) => [f.name, ""])));
    setFieldErrors({});
    setFormError(null);
    setEditing(null);
    setCreating(true);
  }

  function openEdit(row: T) {
    const base = Object.fromEntries(
      config.fields.map((f) => [
        f.name,
        f.booleanLabels ? (row[f.name] ? f.booleanLabels[0] : f.booleanLabels[1]) : String(row[f.name] ?? ""),
      ])
    );
    setValues({ ...base, ...(config.toForm ? config.toForm(row) : {}) });
    setFieldErrors({});
    setFormError(null);
    setCreating(false);
    setEditing(row);
  }

  function close() {
    setCreating(false);
    setEditing(null);
  }

  async function save() {
    setBusy(true);
    setFieldErrors({});
    setFormError(null);
    try {
      const isEdit = editing !== null;
      const body = config.toPayload ? config.toPayload(values, isEdit) : defaultPayload(config.fields, values, isEdit);
      const result = await api(isEdit ? `${config.endpoint}/${encodeURIComponent(config.idOf(editing))}` : config.endpoint, {
        method: isEdit ? "PATCH" : "POST",
        body,
      });
      setNotice({ message: result.message ?? `${config.singular} saved.`, tone: "green" });
      close();
      reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fields);
        setFormError(Object.keys(err.fields).length ? "Please correct the highlighted fields." : err.message);
      } else setFormError("Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const result = await api(`${config.endpoint}/${encodeURIComponent(config.idOf(deleting))}`, { method: "DELETE" });
      setNotice({ message: result.message ?? `${config.singular} removed.`, tone: "green" });
      reload();
    } catch (err) {
      setNotice({ message: err instanceof ApiError ? err.message : "Could not delete.", tone: "red" });
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  const rows = data ?? [];
  const filtered = search.trim() !== "" || status !== "";

  return (
    <div className="space-y-6">
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        actions={<Button onClick={openCreate}>Add {config.singular.toLowerCase()}</Button>}
      />
      {notice && <Notice message={notice.message} tone={notice.tone} onClose={() => setNotice(null)} />}

      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          {!config.noSearch && <label className="sr-only" htmlFor="crud-search">Search</label>}
          {!config.noSearch && <input
            id="crud-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={config.searchHint ?? "Search…"}
            className="w-full rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2 text-sm placeholder:text-slate-500 focus:border-blue-500 focus:outline-none sm:max-w-sm"
          />}
          {config.statusOptions && (
            <>
              <label className="sr-only" htmlFor="crud-status">Filter by status</label>
              <select id="crud-status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2 text-sm">
                <option value="">All statuses</option>
                {config.statusOptions.map((s) => <option key={s}>{s}</option>)}
              </select>
            </>
          )}
          {filtered && <Button variant="ghost" onClick={() => { setSearch(""); setStatus(""); }}>Clear filters</Button>}
        </div>

        {error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : loading && data === null ? (
          <Loading />
        ) : rows.length === 0 ? (
          <EmptyState
            title={filtered ? `No ${config.title.toLowerCase()} match your filters.` : `No ${config.title.toLowerCase()} yet.`}
            hint={filtered ? "Try a different search." : `Use “Add ${config.singular.toLowerCase()}” to create the first one.`}
          />
        ) : (
          <DataTable
            rows={rows}
            columns={config.columns}
            rowKey={config.idOf}
            actions={(row) => (
              <>
                {config.extraActions?.(row, reload, (message) => setNotice({ message, tone: "green" }))}
                <Button variant="secondary" onClick={() => openEdit(row)}>Edit</Button>
                {config.canDelete !== false && <Button variant="ghost" className="text-red-300" onClick={() => setDeleting(row)}>Delete</Button>}
              </>
            )}
          />
        )}
      </Card>

      <Modal title={editing ? `Edit ${config.singular.toLowerCase()}` : `Add ${config.singular.toLowerCase()}`} open={isOpen} onClose={close}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {formError && <ErrorBox message={formError} />}
          {formFields.map((field) => (
            <Field
              key={field.name}
              def={field.type === "password" && editing ? { ...field, required: false, hint: "Leave blank to keep the current password." } : field}
              value={values[field.name] ?? ""}
              error={fieldErrors[field.name]}
              onChange={(value) => setValues((v) => ({ ...v, [field.name]: value }))}
            />
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:bg-blue-900">
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal title={`Delete ${config.singular.toLowerCase()}?`} open={deleting !== null} onClose={() => setDeleting(null)}>
        <p className="text-sm text-slate-300">
          This will permanently remove <strong className="text-white">{deleting ? config.idOf(deleting) : ""}</strong>. This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="danger" disabled={busy} onClick={() => void confirmDelete()}>{busy ? "Deleting…" : "Delete"}</Button>
        </div>
      </Modal>
    </div>
  );
}
