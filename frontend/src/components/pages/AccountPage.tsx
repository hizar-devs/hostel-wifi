"use client";

import { useState } from "react";
import { Card, ErrorBox, Field, Notice, PageHeader } from "@/components/ui/kit";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export function AccountPage() {
  const { user } = useAuth();
  const [values, setValues] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (values.newPassword !== values.confirm) return setError("The new passwords do not match.");
    setBusy(true);
    try {
      await api("/auth/password", { method: "POST", body: { currentPassword: values.currentPassword, newPassword: values.newPassword } });
      setDone(true);
      setValues({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      setError(err instanceof ApiError ? (err.fields.newPassword ?? err.message) : "Could not change the password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My account" subtitle={user ? `${user.name} · ${user.role === "staff" ? "warden" : user.role}` : undefined} />
      <Card title="Change password">
        <form onSubmit={submit} className="max-w-md space-y-4">
          {done && <Notice message="Password updated." />}
          {error && <ErrorBox message={error} />}
          <Field def={{ name: "currentPassword", label: "Current password", type: "password", required: true }} value={values.currentPassword} onChange={(v) => setValues((x) => ({ ...x, currentPassword: v }))} />
          <Field def={{ name: "newPassword", label: "New password", type: "password", required: true, hint: "At least 10 characters." }} value={values.newPassword} onChange={(v) => setValues((x) => ({ ...x, newPassword: v }))} />
          <Field def={{ name: "confirm", label: "Repeat new password", type: "password", required: true }} value={values.confirm} onChange={(v) => setValues((x) => ({ ...x, confirm: v }))} />
          <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:bg-blue-900">{busy ? "Saving…" : "Update password"}</button>
        </form>
      </Card>
    </div>
  );
}
