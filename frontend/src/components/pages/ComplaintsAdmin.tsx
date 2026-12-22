"use client";

import { useState } from "react";
import { Badge, Button, Card, DataTable, EmptyState, ErrorBox, Field, formatDateTime, Loading, Modal, PageHeader } from "@/components/ui/kit";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";

interface HistoryEvent { id: number; type: string; actor: string; from: string | null; to: string | null; comment: string | null; createdAt: string }
interface Complaint {
  id: string; studentId: string; studentName: string; roomNumber: string; title: string; description: string;
  category: string; priority: string; status: string; assignedTo: string | null; createdAt: string; history?: HistoryEvent[];
}

const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

export function describeEvent(e: HistoryEvent): string {
  switch (e.type) {
    case "created": return "Complaint submitted";
    case "status_changed": return `Status changed from ${e.from} to ${e.to}`;
    case "priority_changed": return `Priority changed from ${e.from} to ${e.to}`;
    case "assigned": return e.to ? `Assigned to ${e.to}` : "Unassigned";
    default: return e.comment ?? "Comment";
  }
}

export function HistoryList({ history }: { history: HistoryEvent[] }) {
  return (
    <ol className="space-y-2 border-l border-slate-700 pl-4">
      {history.map((e) => (
        <li key={e.id} className="text-sm">
          <p className="text-slate-200">
            {describeEvent(e)} {e.type === "comment" && <span className="text-xs text-slate-500">({e.actor})</span>}
          </p>
          <p className="text-xs text-slate-500">{formatDateTime(e.createdAt)}</p>
        </li>
      ))}
    </ol>
  );
}

function ComplaintDetail({ code, onClose, onChanged }: { code: string; onClose: () => void; onChanged: () => void }) {
  const { data, loading, error, reload } = useApi<Complaint>(`/complaints/${code}`);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!data) return;
    const body: Record<string, unknown> = {};
    if (status && status !== data.status) body.status = status;
    if (priority && priority !== data.priority) body.priority = priority;
    if (assignee !== null && assignee !== (data.assignedTo ?? "")) body.assignedTo = assignee;
    if (comment.trim()) body.comment = comment.trim();
    if (Object.keys(body).length === 0) return setFormError("Nothing to save yet.");
    setBusy(true);
    setFormError(null);
    try {
      await api(`/complaints/${code}`, { method: "PATCH", body });
      setStatus(""); setPriority(""); setAssignee(null); setComment("");
      reload();
      onChanged();
    } catch (err) {
      setFormError(err instanceof ApiError ? (Object.values(err.fields)[0] ?? err.message) : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const select = "w-full rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2 text-sm";
  return (
    <Modal title={`Complaint ${code}`} open onClose={onClose}>
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : data && (
        <div className="space-y-5">
          <div>
            <p className="font-medium text-white">{data.title}</p>
            <p className="text-xs text-slate-400">{data.studentName} ({data.studentId}) · Room {data.roomNumber || "—"} · {data.category}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{data.description}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs text-slate-400">Status
              <select className={select} value={status || data.status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((v) => <option key={v}>{v}</option>)}</select>
            </label>
            <label className="text-xs text-slate-400">Priority
              <select className={select} value={priority || data.priority} onChange={(e) => setPriority(e.target.value)}>{PRIORITIES.map((v) => <option key={v}>{v}</option>)}</select>
            </label>
            <label className="text-xs text-slate-400">Assigned to (username)
              <input className={select} value={assignee ?? data.assignedTo ?? ""} onChange={(e) => setAssignee(e.target.value)} placeholder="e.g. admin" />
            </label>
          </div>
          <Field def={{ name: "comment", label: "Reply to student (optional)", type: "textarea" }} value={comment} onChange={setComment} />
          {formError && <ErrorBox message={formError} />}
          <div className="flex justify-end"><Button disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save changes"}</Button></div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-white">History</h3>
            {data.history && <HistoryList history={data.history} />}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function ComplaintsAdmin() {
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [search, setSearch] = useState("");
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (priority) params.set("priority", priority);
  if (search.trim()) params.set("search", search.trim());
  const { data, loading, error, reload } = useApi<Complaint[]>(`/complaints${params.size ? `?${params}` : ""}`);
  const [open, setOpen] = useState<string | null>(null);
  const filtered = Boolean(status || priority || search.trim());
  const select = "rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2 text-sm";

  return (
    <div className="space-y-6">
      <PageHeader title="Complaints" subtitle="Review student complaints, set priority, assign staff and update status." />
      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="c-search">Search</label>
          <input id="c-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, ID or student" className={`${select} sm:w-72`} />
          <label className="sr-only" htmlFor="c-status">Status</label>
          <select id="c-status" className={select} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((v) => <option key={v}>{v}</option>)}</select>
          <label className="sr-only" htmlFor="c-priority">Priority</label>
          <select id="c-priority" className={select} value={priority} onChange={(e) => setPriority(e.target.value)}><option value="">All priorities</option>{PRIORITIES.map((v) => <option key={v}>{v}</option>)}</select>
          {filtered && <Button variant="ghost" onClick={() => { setStatus(""); setPriority(""); setSearch(""); }}>Clear filters</Button>}
        </div>
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : !data?.length ? (
          <EmptyState title={filtered ? "No complaints match your filters." : "No complaints yet."} hint="Complaints submitted by students will appear here." />
        ) : (
          <DataTable
            rows={data}
            rowKey={(r) => r.id}
            columns={[
              { header: "ID", render: (r) => <span className="font-mono text-xs">{r.id}</span> },
              { header: "Complaint", render: (r) => <div><p className="font-medium text-white">{r.title}</p><p className="text-xs text-slate-400">{r.studentName} · Room {r.roomNumber || "—"} · {r.category}</p></div> },
              { header: "Priority", render: (r) => <Badge value={r.priority} /> },
              { header: "Status", render: (r) => <Badge value={r.status} /> },
              { header: "Assigned", render: (r) => r.assignedTo ?? "—" },
              { header: "Submitted", render: (r) => formatDateTime(r.createdAt) },
            ]}
            actions={(r) => <Button variant="secondary" onClick={() => setOpen(r.id)}>Open</Button>}
          />
        )}
      </Card>
      {open && <ComplaintDetail code={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}
