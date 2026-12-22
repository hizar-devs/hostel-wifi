"use client";

import { useState } from "react";
import { Badge, Button, Card, DataTable, EmptyState, ErrorBox, Field, formatDate, Loading, money, Notice, PageHeader } from "@/components/ui/kit";
import { HistoryList } from "@/components/pages/ComplaintsAdmin";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";

interface Profile {
  id: string; fullName: string; email: string; roomNumber: string; phone: string; wifiStatus: string;
  wifiAccount: { username: string; status: string; expiryDate: string } | null;
}
interface Payment { id: string; billingMonth: string; amountDue: number; amountPaid: number; balance: number; dueDate: string; status: string; method: string | null }
interface Announcement { id: number; title: string; body: string; severity: string; publishedAt: string }
interface Complaint { id: string; title: string; description: string; category: string; priority: string; status: string; createdAt: string; history: { id: number; type: string; actor: string; from: string | null; to: string | null; comment: string | null; createdAt: string }[] }

export function PortalOverview() {
  const profile = useApi<Profile>("/me");
  const payments = useApi<Payment[]>("/me/payments");
  const notices = useApi<Announcement[]>("/me/announcements");
  const complaints = useApi<Complaint[]>("/me/complaints");
  if (profile.error) return <ErrorBox message={profile.error} onRetry={profile.reload} />;
  if (!profile.data) return <Loading />;
  const p = profile.data;
  const owed = (payments.data ?? []).reduce((sum, x) => sum + x.balance, 0);
  const openComplaints = (complaints.data ?? []).filter((c) => c.status === "Open" || c.status === "In Progress").length;

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome, ${p.fullName}`} subtitle={`Student ID ${p.id}`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card title="My room"><p className="text-3xl font-semibold text-white">{p.roomNumber || "Not assigned"}</p></Card>
        <Card title="Fees outstanding"><p className="text-3xl font-semibold text-white">{money(owed)}</p><p className="mt-1 text-xs text-slate-500">Across all months</p></Card>
        <Card title="Open complaints"><p className="text-3xl font-semibold text-white">{openComplaints}</p></Card>
      </div>
      <Card title="My Wi-Fi">
        {p.wifiAccount ? (
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
            <span>Username: <strong className="text-white">@{p.wifiAccount.username}</strong></span>
            <Badge value={p.wifiAccount.status} />
            <span>Expires {formatDate(p.wifiAccount.expiryDate)}</span>
          </div>
        ) : <p className="text-sm text-slate-400">You do not have a Wi-Fi account yet. Please ask the hostel office.</p>}
      </Card>
      <Card title="Hostel announcements">
        {!notices.data?.length ? <EmptyState title="No announcements right now." /> : (
          <ul className="divide-y divide-slate-800">
            {notices.data.map((a) => (
              <li key={a.id} className="space-y-1 py-3">
                <div className="flex items-center gap-2"><p className="font-medium text-white">{a.title}</p><Badge value={a.severity} /></div>
                <p className="whitespace-pre-wrap text-sm text-slate-300">{a.body}</p>
                <p className="text-xs text-slate-500">{formatDate(a.publishedAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export function PortalPayments() {
  const { data, loading, error, reload } = useApi<Payment[]>("/me/payments");
  return (
    <div className="space-y-6">
      <PageHeader title="My fees" subtitle="Your monthly hostel fees and payment history. Payments are recorded by the hostel office." />
      <Card>
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : !data?.length ? (
          <EmptyState title="No fee records yet." hint="Your monthly fees will appear here." />
        ) : (
          <DataTable rows={data} rowKey={(r) => r.id} columns={[
            { header: "Receipt", render: (r) => <span className="font-mono text-xs">{r.id}</span> },
            { header: "Month", render: (r) => new Date(r.billingMonth).toLocaleDateString(undefined, { month: "long", year: "numeric" }) },
            { header: "Due", render: (r) => money(r.amountDue) },
            { header: "Paid", render: (r) => money(r.amountPaid) },
            { header: "Balance", render: (r) => money(r.balance) },
            { header: "Due date", render: (r) => formatDate(r.dueDate) },
            { header: "Status", render: (r) => <Badge value={r.status} /> },
          ]} />
        )}
      </Card>
    </div>
  );
}

const CATEGORIES = ["Maintenance", "Electrical", "Plumbing", "Internet", "Cleanliness", "Security", "Other"];

export function PortalComplaints() {
  const { data, loading, error, reload } = useApi<Complaint[]>("/me/complaints");
  const [values, setValues] = useState({ title: "", description: "", category: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [replies, setReplies] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setFormError(null);
    try {
      const r = await api("/me/complaints", { method: "POST", body: values });
      setNotice(r.message ?? "Complaint submitted.");
      setValues({ title: "", description: "", category: "" });
      reload();
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fields); setFormError(Object.keys(err.fields).length ? "Please correct the highlighted fields." : err.message); }
    } finally { setBusy(false); }
  }

  async function reply(code: string) {
    const comment = (replies[code] ?? "").trim();
    if (!comment) return;
    try {
      await api(`/me/complaints/${code}/comments`, { method: "POST", body: { comment } });
      setReplies((r) => ({ ...r, [code]: "" }));
      reload();
    } catch (err) { setFormError(err instanceof ApiError ? err.message : "Could not send your message."); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My complaints" subtitle="Report a problem and follow what the hostel office is doing about it." />
      {notice && <Notice message={notice} onClose={() => setNotice(null)} />}
      <Card title="New complaint">
        <form onSubmit={submit} className="space-y-4">
          {formError && <ErrorBox message={formError} />}
          <Field def={{ name: "title", label: "Title", required: true }} value={values.title} error={errors.title} onChange={(v) => setValues((x) => ({ ...x, title: v }))} />
          <Field def={{ name: "category", label: "Category", type: "select", options: CATEGORIES, required: true }} value={values.category} error={errors.category} onChange={(v) => setValues((x) => ({ ...x, category: v }))} />
          <Field def={{ name: "description", label: "What is the problem?", type: "textarea", required: true, hint: "At least 10 characters." }} value={values.description} error={errors.description} onChange={(v) => setValues((x) => ({ ...x, description: v }))} />
          <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:bg-blue-900">{busy ? "Submitting…" : "Submit complaint"}</button>
        </form>
      </Card>
      <Card title="Previous complaints">
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : !data?.length ? (
          <EmptyState title="You have not submitted any complaints." />
        ) : (
          <ul className="space-y-5">
            {data.map((c) => (
              <li key={c.id} className="rounded-xl border border-slate-800 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-slate-400">{c.id}</span>
                  <p className="font-medium text-white">{c.title}</p>
                  <Badge value={c.status} /><Badge value={c.priority} />
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{c.description}</p>
                <div className="mt-3"><HistoryList history={c.history} /></div>
                {c.status !== "Closed" && (
                  <div className="mt-3 flex gap-2">
                    <label className="sr-only" htmlFor={`reply-${c.id}`}>Add a message</label>
                    <input id={`reply-${c.id}`} value={replies[c.id] ?? ""} onChange={(e) => setReplies((r) => ({ ...r, [c.id]: e.target.value }))} placeholder="Add a message…" className="w-full rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2 text-sm" />
                    <Button variant="secondary" onClick={() => void reply(c.id)}>Send</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
