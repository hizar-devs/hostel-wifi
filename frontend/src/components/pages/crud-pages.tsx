"use client";

import { useState } from "react";
import { CrudPage } from "@/components/ui/CrudPage";
import { Badge, Button, ErrorBox, Field, formatDate, Modal } from "@/components/ui/kit";
import { api, ApiError } from "@/lib/api";

type Row = Record<string, unknown>;
const s = (v: unknown) => String(v ?? "");

function SetPasswordButton({ studentId, name, onDone }: { studentId: string; name: string; onDone: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const result = await api(`/students/${encodeURIComponent(studentId)}/password`, { method: "PUT", body: { password } });
      onDone(result.message ?? "Portal password set.");
      setOpen(false);
      setPassword("");
    } catch (err) {
      setError(err instanceof ApiError ? (err.fields.password ?? err.message) : "Could not set the password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>Portal login</Button>
      <Modal title={`Portal password for ${name}`} open={open} onClose={() => setOpen(false)}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          {error && <ErrorBox message={error} />}
          <p className="text-sm text-slate-400">The student signs in with their Student ID or email and this password. Give it to them privately, and ask them to change it after signing in.</p>
          <Field def={{ name: "password", label: "New password", type: "password", required: true, hint: "At least 10 characters." }} value={password} onChange={setPassword} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:bg-blue-900">{busy ? "Saving…" : "Set password"}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function StudentsPage() {
  return (
    <CrudPage<Row>
      config={{
        title: "Students",
        subtitle: "Register residents, assign rooms and manage Wi-Fi status.",
        singular: "Student",
        endpoint: "/students",
        idOf: (r) => s(r.id),
        searchHint: "Search by name, ID or email",
        statusOptions: ["Active", "Inactive"],
        columns: [
          { header: "Student ID", render: (r) => <span className="whitespace-nowrap font-mono text-xs">{s(r.id)}</span> },
          { header: "Name", render: (r) => <div><p className="font-medium text-white">{s(r.fullName)}</p><p className="text-xs text-slate-400">{s(r.email)}</p></div> },
          { header: "Room", render: (r) => <span className="whitespace-nowrap">{s(r.roomNumber) || "—"}</span> },
          { header: "Phone", render: (r) => <span className="whitespace-nowrap">{s(r.phone)}</span> },
          { header: "Wi-Fi", render: (r) => <Badge value={s(r.wifiStatus)} /> },
          { header: "Account", render: (r) => <Badge value={r.isActive === false ? "Inactive" : "Active"} /> },
          { header: "Portal", render: (r) => <Badge value={r.hasPortalLogin ? "Enabled" : "No login"} tone={r.hasPortalLogin ? "green" : "slate"} /> },
        ],
        fields: [
          { name: "id", label: "Student ID", required: true, placeholder: "HN-2026-001", hint: "Letters, numbers and hyphens." },
          { name: "fullName", label: "Full name", required: true },
          { name: "email", label: "Email address", type: "email", required: true },
          { name: "phone", label: "Phone number", required: true, placeholder: "+92 300 1234567" },
          { name: "roomNumber", label: "Room number", required: true, hint: "The room must already exist (see Rooms)." },
          { name: "wifiStatus", label: "Wi-Fi status", type: "select", options: ["Active", "Inactive"] },
          { name: "isActive", label: "Hostel account", type: "select", options: ["Active", "Inactive"], booleanLabels: ["Active", "Inactive"], hint: "Inactive students cannot sign in to the portal; their records are kept." },
        ],
        extraActions: (row, _reload, notify) => <SetPasswordButton studentId={s(row.id)} name={s(row.fullName)} onDone={notify} />,
      }}
    />
  );
}

export function RoomsPage() {
  return (
    <CrudPage<Row>
      config={{
        title: "Rooms",
        subtitle: "Manage rooms, bed capacity and occupancy.",
        singular: "Room",
        endpoint: "/rooms",
        idOf: (r) => s(r.roomNumber),
        searchHint: "Search by room number",
        statusOptions: ["Available", "Occupied", "Maintenance"],
        columns: [
          { header: "Room", render: (r) => <span className="font-medium text-white">{s(r.roomNumber)}</span> },
          { header: "Type", render: (r) => `${s(r.capacity)}-seater` },
          { header: "Floor", render: (r) => s(r.floor) },
          { header: "Beds used", render: (r) => `${s(r.assignedStudents)} of ${s(r.capacity)}` },
          { header: "Status", render: (r) => <Badge value={s(r.status)} /> },
        ],
        fields: [
          { name: "roomNumber", label: "Room number", required: true, placeholder: "A-101" },
          { name: "floor", label: "Floor", type: "number", required: true },
          { name: "capacity", label: "Room type (beds)", type: "select", options: ["1", "2", "3", "4", "5", "6", "8", "10", "12"], required: true, hint: "Number of beds: 3 = 3-seater room, 4 = 4-seater room." },
          { name: "status", label: "Status", type: "select", options: ["Available", "Occupied", "Maintenance"], required: true, hint: "Available/Occupied update automatically as students move." },
        ],
      }}
    />
  );
}

export function WifiAccountsPage() {
  return (
    <CrudPage<Row>
      config={{
        title: "Wi-Fi accounts",
        subtitle: "Create and control internet access for students. Passwords are stored hashed and never shown.",
        singular: "Wi-Fi account",
        endpoint: "/wifi-accounts",
        idOf: (r) => s(r.id),
        searchHint: "Search by student or username",
        statusOptions: ["Active", "Inactive", "Suspended"],
        columns: [
          { header: "Account", render: (r) => <span className="font-mono text-xs">{s(r.id)}</span> },
          { header: "Student", render: (r) => <div><p className="font-medium text-white">{s(r.studentName)}</p><p className="text-xs text-slate-400">{s(r.studentId)}</p></div> },
          { header: "Username", render: (r) => `@${s(r.username)}` },
          { header: "Room", render: (r) => s(r.assignedRoom) || "—" },
          { header: "Status", render: (r) => <Badge value={s(r.status)} /> },
          { header: "Expires", render: (r) => formatDate(s(r.expiryDate)) },
        ],
        fields: [
          { name: "studentId", label: "Student ID", required: true, createOnly: true },
          { name: "username", label: "Wi-Fi username", required: true, hint: "3–32 letters, numbers, . _ -" },
          { name: "password", label: "Wi-Fi password", type: "password", required: true, hint: "At least 8 characters." },
          { name: "status", label: "Status", type: "select", options: ["Active", "Inactive", "Suspended"], required: true },
          { name: "expiryDate", label: "Expiry date", type: "date", required: true },
        ],
      }}
    />
  );
}

export function AccessPointsPage() {
  return (
    <CrudPage<Row>
      config={{
        title: "Access points",
        subtitle: "Register Wi-Fi equipment. Live speed and user counts need a router integration, so they are not shown.",
        singular: "Access point",
        endpoint: "/access-points",
        idOf: (r) => s(r.id),
        searchHint: "Search by name, ID, location or IP",
        statusOptions: ["Online", "Offline", "Maintenance"],
        columns: [
          { header: "ID", render: (r) => <span className="font-mono text-xs">{s(r.id)}</span> },
          { header: "Name", render: (r) => <div><p className="font-medium text-white">{s(r.name)}</p><p className="text-xs text-slate-400">{s(r.model)}</p></div> },
          { header: "Floor / location", render: (r) => `Floor ${s(r.floor)} · ${s(r.location)}` },
          { header: "IP address", render: (r) => <span className="font-mono text-xs">{s(r.ipAddress)}</span> },
          { header: "Status", render: (r) => <Badge value={s(r.status)} /> },
        ],
        fields: [
          { name: "id", label: "Access point ID", required: true, placeholder: "AP-101" },
          { name: "name", label: "Name", required: true },
          { name: "floor", label: "Floor", type: "number", required: true },
          { name: "location", label: "Location", required: true, placeholder: "Corridor, near room A-101" },
          { name: "ipAddress", label: "IP address", required: true, placeholder: "192.168.1.10", hint: "Private network address." },
          { name: "model", label: "Device model", required: true },
          { name: "status", label: "Status", type: "select", options: ["Online", "Offline", "Maintenance"], required: true, hint: "Set by hand until monitoring is connected." },
          { name: "band", label: "Band" },
          { name: "channel", label: "Channel" },
        ],
      }}
    />
  );
}

export function AnnouncementsPage() {
  return (
    <CrudPage<Row>
      config={{
        title: "Announcements",
        subtitle: "Publish notices. Every student also gets a notification.",
        singular: "Announcement",
        endpoint: "/announcements",
        idOf: (r) => s(r.id),
        noSearch: true,
        columns: [
          { header: "Title", render: (r) => <div><p className="font-medium text-white">{s(r.title)}</p><p className="line-clamp-1 text-xs text-slate-400">{s(r.body)}</p></div> },
          { header: "Severity", render: (r) => <Badge value={s(r.severity)} /> },
          { header: "Published", render: (r) => formatDate(s(r.publishedAt)) },
          { header: "Visible", render: (r) => <Badge value={r.isPublished ? "Published" : "Hidden"} tone={r.isPublished ? "green" : "slate"} /> },
        ],
        fields: [
          { name: "title", label: "Title", required: true },
          { name: "body", label: "Message", type: "textarea", required: true },
          { name: "severity", label: "Severity", type: "select", options: ["info", "warning", "critical"], required: true },
        ],
        extraActions: (row, reload, notify) => (
          <Button
            variant="ghost"
            onClick={async () => {
              await api(`/announcements/${s(row.id)}`, { method: "PATCH", body: { isPublished: !row.isPublished } });
              notify(row.isPublished ? "Announcement hidden from students." : "Announcement published.");
              reload();
            }}
          >
            {row.isPublished ? "Hide" : "Show"}
          </Button>
        ),
      }}
    />
  );
}

export function WardensPage() {
  return (
    <CrudPage<Row>
      config={{
        title: "Wardens & admins",
        subtitle: "Create sign-in accounts for wardens (staff) and administrators. Accounts are deactivated, never deleted, so the audit trail stays intact.",
        singular: "Account",
        endpoint: "/admins",
        idOf: (r) => s(r.id),
        canDelete: false,
        noSearch: true,
        statusOptions: undefined,
        columns: [
          { header: "Username", render: (r) => <span className="font-mono text-xs">{s(r.id)}</span> },
          { header: "Name", render: (r) => <div><p className="font-medium text-white">{s(r.fullName)}</p><p className="text-xs text-slate-400">{s(r.email) || "No email"}</p></div> },
          { header: "Role", render: (r) => <Badge value={r.role === "admin" ? "Administrator" : "Warden"} tone={r.role === "admin" ? "blue" : "slate"} /> },
          { header: "Status", render: (r) => <Badge value={r.isActive ? "Active" : "Inactive"} /> },
          { header: "Last sign-in", render: (r) => (r.lastLoginAt ? new Date(s(r.lastLoginAt)).toLocaleString() : "Never") },
        ],
        fields: [
          { name: "id", label: "Username", required: true, createOnly: true, hint: "Lowercase letters, numbers, . _ -" },
          { name: "fullName", label: "Full name", required: true },
          { name: "email", label: "Email address", type: "email" },
          { name: "role", label: "Role", type: "select", options: ["staff", "admin"], required: true, hint: "staff = warden (no access to accounts, settings or audit log); admin = full access." },
          { name: "password", label: "Password", type: "password", required: true, hint: "At least 10 characters. Share it privately." },
        ],
        extraActions: (row, reload, notify) => (
          <Button
            variant="ghost"
            onClick={async () => {
              try {
                await api(`/admins/${encodeURIComponent(s(row.id))}`, { method: "PATCH", body: { isActive: !row.isActive } });
                notify(row.isActive ? `${s(row.id)} deactivated.` : `${s(row.id)} reactivated.`);
                reload();
              } catch (err) {
                notify(err instanceof ApiError ? err.message : "Could not update the account.");
              }
            }}
          >
            {row.isActive ? "Deactivate" : "Reactivate"}
          </Button>
        ),
      }}
    />
  );
}
