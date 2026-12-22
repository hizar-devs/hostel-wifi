"use client";

import { useState } from "react";
import { Badge, Button, Card, DataTable, EmptyState, ErrorBox, Field, formatDate, Loading, Modal, money, Notice, PageHeader, type FieldDef } from "@/components/ui/kit";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";

interface Payment {
  id: string; studentId: string; studentName: string; billingMonth: string; amountDue: number; amountPaid: number;
  balance: number; dueDate: string; status: string; method: string | null; reference: string | null;
}

const today = () => new Date().toISOString().slice(0, 10);

function FormModal({ title, fields, initial, onClose, onSubmit, submitLabel }: {
  title: string; fields: FieldDef[]; initial: Record<string, string>; onClose: () => void;
  onSubmit: (values: Record<string, string>) => Promise<string>; submitLabel: string;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} open onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setErrors({}); setFormError(null);
        try { await onSubmit(values); } catch (err) {
          if (err instanceof ApiError) { setErrors(err.fields); setFormError(Object.keys(err.fields).length ? "Please correct the highlighted fields." : err.message); }
          else setFormError("Something went wrong.");
        } finally { setBusy(false); }
      }}>
        {formError && <ErrorBox message={formError} />}
        {fields.map((f) => <Field key={f.name} def={f} value={values[f.name] ?? ""} error={errors[f.name]} onChange={(v) => setValues((x) => ({ ...x, [f.name]: v }))} />)}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:bg-blue-900">{busy ? "Saving…" : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

export function PaymentsAdmin() {
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState("");
  const [search, setSearch] = useState("");
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (month) params.set("month", month);
  if (search.trim()) params.set("search", search.trim());
  const { data, loading, error, reload } = useApi<Payment[]>(`/payments${params.size ? `?${params}` : ""}`);
  const [dialog, setDialog] = useState<null | "generate" | "add" | { record: Payment }>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "green" | "red" } | null>(null);
  const filtered = Boolean(status || month || search.trim());
  const input = "rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2 text-sm";

  async function remind() {
    try {
      const r = await api("/payments/remind", { method: "POST" });
      setNotice({ message: r.message ?? "Reminders sent.", tone: "green" });
    } catch (err) {
      setNotice({ message: err instanceof ApiError ? err.message : "Could not send reminders.", tone: "red" });
    }
  }

  const done = (message: string) => { setNotice({ message, tone: "green" }); setDialog(null); reload(); return message; };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees & payments"
        subtitle="Monthly hostel fees. Only the payment method and receipt number are recorded — never card details."
        actions={<>
          <Button variant="secondary" onClick={() => void remind()}>Send reminders</Button>
          <Button variant="secondary" onClick={() => setDialog("add")}>Add one fee</Button>
          <Button onClick={() => setDialog("generate")}>Generate monthly fees</Button>
        </>}
      />
      {notice && <Notice message={notice.message} tone={notice.tone} onClose={() => setNotice(null)} />}
      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="p-search">Search</label>
          <input id="p-search" className={`${input} sm:w-72`} placeholder="Search student or receipt" value={search} onChange={(e) => setSearch(e.target.value)} />
          <label className="sr-only" htmlFor="p-status">Status</label>
          <select id="p-status" className={input} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{["Pending", "Partial", "Paid", "Overdue"].map((v) => <option key={v}>{v}</option>)}</select>
          <label className="sr-only" htmlFor="p-month">Month</label>
          <input id="p-month" type="month" className={input} value={month} onChange={(e) => setMonth(e.target.value)} />
          {filtered && <Button variant="ghost" onClick={() => { setStatus(""); setMonth(""); setSearch(""); }}>Clear filters</Button>}
        </div>
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : !data?.length ? (
          <EmptyState title={filtered ? "No fee records match your filters." : "No fee records yet."} hint="Use “Generate monthly fees” to bill every student who has a room." />
        ) : (
          <DataTable
            rows={data}
            rowKey={(r) => r.id}
            columns={[
              { header: "Receipt", render: (r) => <span className="font-mono text-xs">{r.id}</span> },
              { header: "Student", render: (r) => <div><p className="font-medium text-white">{r.studentName}</p><p className="text-xs text-slate-400">{r.studentId}</p></div> },
              { header: "Month", render: (r) => new Date(r.billingMonth).toLocaleDateString(undefined, { month: "long", year: "numeric" }) },
              { header: "Due", render: (r) => money(r.amountDue) },
              { header: "Paid", render: (r) => money(r.amountPaid) },
              { header: "Balance", render: (r) => money(r.balance) },
              { header: "Due date", render: (r) => formatDate(r.dueDate) },
              { header: "Status", render: (r) => <Badge value={r.status} /> },
            ]}
            actions={(r) => r.balance > 0 ? <Button variant="secondary" onClick={() => setDialog({ record: r })}>Record payment</Button> : null}
          />
        )}
      </Card>

      {dialog === "generate" && (
        <FormModal title="Generate monthly fees" submitLabel="Generate" onClose={() => setDialog(null)}
          initial={{ billingMonth: today().slice(0, 8) + "01", amountDue: "", dueDate: "" }}
          fields={[
            { name: "billingMonth", label: "Billing month (first day)", type: "date", required: true },
            { name: "amountDue", label: "Amount per student (PKR)", type: "number", required: true },
            { name: "dueDate", label: "Due date", type: "date", required: true },
          ]}
          onSubmit={async (v) => done((await api("/payments/generate", { method: "POST", body: { ...v, amountDue: v.amountDue } })).message ?? "Done.")}
        />
      )}
      {dialog === "add" && (
        <FormModal title="Add a fee for one student" submitLabel="Add fee" onClose={() => setDialog(null)}
          initial={{ studentId: "", billingMonth: today().slice(0, 8) + "01", amountDue: "", dueDate: "" }}
          fields={[
            { name: "studentId", label: "Student ID", required: true },
            { name: "billingMonth", label: "Billing month (first day)", type: "date", required: true },
            { name: "amountDue", label: "Amount due (PKR)", type: "number", required: true },
            { name: "dueDate", label: "Due date", type: "date", required: true },
          ]}
          onSubmit={async (v) => done((await api("/payments", { method: "POST", body: v })).message ?? "Added.")}
        />
      )}
      {dialog && typeof dialog === "object" && (
        <FormModal title={`Record payment · ${dialog.record.id}`} submitLabel="Record" onClose={() => setDialog(null)}
          initial={{ amount: String(dialog.record.balance), method: "Cash", reference: "" }}
          fields={[
            { name: "amount", label: `Amount received (balance ${money(dialog.record.balance)})`, type: "number", required: true },
            { name: "method", label: "Payment method", type: "select", options: ["Cash", "Bank Transfer", "Online", "Other"], required: true },
            { name: "reference", label: "Receipt / transaction reference", hint: "Never enter card numbers." },
          ]}
          onSubmit={async (v) => done((await api(`/payments/${dialog.record.id}/record`, { method: "POST", body: v })).message ?? "Recorded.")}
        />
      )}
    </div>
  );
}
