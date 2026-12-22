"use client";

import { useState } from "react";
import { Card, ErrorBox, Field, Loading, Notice, PageHeader } from "@/components/ui/kit";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";

interface Settings { hostelName: string; supportContact: string; defaultWifiValidityDays: number }

function SettingsForm({ initial, onSaved }: { initial: Settings; onSaved: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({
    hostelName: initial.hostelName,
    supportContact: initial.supportContact,
    defaultWifiValidityDays: String(initial.defaultWifiValidityDays),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setFormError(null); setMessage(null);
    try {
      const r = await api("/settings", { method: "PATCH", body: { ...values, defaultWifiValidityDays: Number(values.defaultWifiValidityDays) } });
      setMessage(r.message ?? "Settings saved.");
      onSaved();
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fields); setFormError(Object.keys(err.fields).length ? "Please correct the highlighted fields." : err.message); }
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={save} className="max-w-lg space-y-4">
      {message && <Notice message={message} />}
      {formError && <ErrorBox message={formError} />}
      <Field def={{ name: "hostelName", label: "Hostel name", required: true }} value={values.hostelName ?? ""} error={errors.hostelName} onChange={(v) => setValues((x) => ({ ...x, hostelName: v }))} />
      <Field def={{ name: "supportContact", label: "Support contact", hint: "Phone or email shown to students." }} value={values.supportContact ?? ""} error={errors.supportContact} onChange={(v) => setValues((x) => ({ ...x, supportContact: v }))} />
      <Field def={{ name: "defaultWifiValidityDays", label: "Default Wi-Fi validity (days)", type: "number", required: true }} value={values.defaultWifiValidityDays ?? ""} error={errors.defaultWifiValidityDays} onChange={(v) => setValues((x) => ({ ...x, defaultWifiValidityDays: v }))} />
      <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:bg-blue-900">{busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

export function SettingsPage() {
  const { data, loading, error, reload } = useApi<Settings>("/settings");
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Hostel details and defaults. Administrators only." />
      <Card>
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : data && <SettingsForm initial={data} onSaved={reload} />}
      </Card>
    </div>
  );
}
