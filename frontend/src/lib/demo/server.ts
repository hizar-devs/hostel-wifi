// Browser-only demo backend. Used ONLY when the site is built with NEXT_PUBLIC_DEMO=1
// (the GitHub Pages demo). It answers the same /api/v1 calls as the real Flask backend, with
// sample data kept in this browser's localStorage. Nothing is ever sent to a server.
// The real application (Flask + PostgreSQL) is unaffected by this file.

import { ApiError } from "@/lib/apiError";

type Dict = Record<string, unknown>;
interface Result {
  data: unknown;
  meta?: { total: number };
  message?: string;
}

const STORE_KEY = "hostelnet-demo-v3";
const SESSION_KEY = "hostelnet-demo-session";
export const DEMO_PASSWORD = "demo-password-2026";

interface Student { uid: number; code: string; fullName: string; email: string; phone: string; room: string; wifiStatus: string; isActive: boolean; password: string | null }
interface Room { number: string; floor: number; capacity: number; status: string }
interface Wifi { code: string; studentUid: number; username: string; status: string; created: string; expiry: string }
interface AP { code: string; name: string; floor: number; location: string; ip: string; model: string; status: string; band: string; channel: string }
interface Ev { id: number; type: string; actor: string; from: string | null; to: string | null; comment: string | null; createdAt: string }
interface Complaint { code: string; studentUid: number; title: string; description: string; category: string; priority: string; status: string; assignedTo: string | null; createdAt: string; updatedAt: string; resolvedAt: string | null; events: Ev[] }
interface Payment { code: string; studentUid: number; month: string; due: number; paid: number; dueDate: string; status: string; method: string | null; reference: string | null; paidAt: string | null }
interface Announcement { id: number; title: string; body: string; severity: string; isPublished: boolean; publishedAt: string; expiresAt: string | null }
interface Note { id: number; studentUid: number | null; title: string; message: string; severity: string; category: string | null; isRead: boolean; createdAt: string }
interface Admin { username: string; fullName: string; email: string; role: string; isActive: boolean; lastLoginAt: string | null; password: string }
interface Audit { id: number; actorType: string; actorId: number | null; action: string; entityType: string; entityId: string | null; createdAt: string }
interface Usage { account: string; down: number; up: number; at: string; source: string }
interface State {
  seq: number;
  students: Student[]; rooms: Room[]; wifi: Wifi[]; aps: AP[]; complaints: Complaint[]; payments: Payment[];
  announcements: Announcement[]; notes: Note[]; admins: Admin[]; audit: Audit[]; usage: Usage[];
  settings: { hostelName: string; supportContact: string; defaultWifiValidityDays: number };
}

const GB = 1024 ** 3;
const day = 86_400_000;
const iso = (offsetDays = 0) => new Date(Date.now() + offsetDays * day).toISOString();
const ymd = (offsetDays = 0) => iso(offsetDays).slice(0, 10);
const firstOfMonth = (d = new Date()) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1)).toISOString().slice(0, 10);
const prevMonth = () => { const d = new Date(); return firstOfMonth(new Date(d.getFullYear(), d.getMonth() - 1, 1)); };

function seed(): State {
  const names = ["Ayesha Malik", "Bilal Raza", "Hira Shah", "Usman Tariq", "Sana Iqbal", "Zain Abbas", "Mariam Khan", "Hamza Ali", "Noor Fatima", "Saad Ahmed", "Laiba Noor", "Daniyal Shah"];
  const roomPlan: [string, number, number][] = [["A-101", 1, 3], ["A-102", 1, 4], ["A-103", 1, 2], ["B-201", 2, 3], ["B-202", 2, 4], ["B-203", 2, 3], ["C-301", 3, 4], ["C-302", 3, 2]];
  const roomOf = [0, 0, 1, 1, 1, 3, 3, 4, 4, 4, 6, 6];
  const students: Student[] = names.map((fullName, i) => ({
    uid: i + 1, code: `HN-2026-${String(i + 1).padStart(3, "0")}`, fullName, email: `student${i + 1}@example.edu`,
    phone: `+92 300 00000${String(i + 10)}`, room: roomPlan[roomOf[i]][0], wifiStatus: i < 9 ? "Active" : "Inactive", isActive: i !== 11, password: DEMO_PASSWORD,
  }));
  const rooms: Room[] = roomPlan.map(([number, floor, capacity]) => ({ number, floor, capacity, status: number === "C-302" ? "Maintenance" : "Available" }));
  const wifi: Wifi[] = students.slice(0, 9).map((s, i) => ({ code: `WIFI-${String(i + 1).padStart(3, "0")}`, studentUid: s.uid, username: `user${i + 1}`, status: i === 8 ? "Suspended" : "Active", created: ymd(-60), expiry: ymd(i === 3 ? 12 : 150) }));
  const aps: AP[] = [
    { code: "AP-101", name: "Floor 1 Corridor", floor: 1, location: "Corridor near A-101", ip: "192.168.1.11", model: "MikroTik hAP ac2", status: "Online", band: "2.4 / 5 GHz", channel: "6 / 36" },
    { code: "AP-201", name: "Floor 2 Corridor", floor: 2, location: "Corridor near B-201", ip: "192.168.1.12", model: "MikroTik hAP ac2", status: "Online", band: "2.4 / 5 GHz", channel: "11 / 40" },
    { code: "AP-301", name: "Floor 3 Corridor", floor: 3, location: "Corridor near C-301", ip: "192.168.1.13", model: "TP-Link EAP225", status: "Maintenance", band: "2.4 / 5 GHz", channel: "1 / 44" },
  ];
  const ev = (id: number, type: string, actor: string, from: string | null, to: string | null, comment: string | null, offset: number): Ev => ({ id, type, actor, from, to, comment, createdAt: iso(offset) });
  const complaints: Complaint[] = [
    { code: "CMP-0001", studentUid: 1, title: "Ceiling fan not working", description: "The fan in my room stopped working two days ago.", category: "Electrical", priority: "High", status: "In Progress", assignedTo: "demo-warden", createdAt: iso(-3), updatedAt: iso(-1), resolvedAt: null,
      events: [ev(1, "created", "student", null, null, null, -3), ev(2, "priority_changed", "admin", "Medium", "High", null, -2), ev(3, "status_changed", "admin", "Open", "In Progress", null, -2), ev(4, "comment", "admin", null, null, "An electrician will visit tomorrow.", -1)] },
    { code: "CMP-0002", studentUid: 3, title: "Wi-Fi is slow in the evening", description: "Internet becomes very slow after 8 pm on the second floor.", category: "Internet", priority: "Medium", status: "Open", assignedTo: null, createdAt: iso(-1), updatedAt: iso(-1), resolvedAt: null, events: [ev(5, "created", "student", null, null, null, -1)] },
    { code: "CMP-0003", studentUid: 5, title: "Leaking tap in bathroom", description: "The tap in the shared bathroom leaks all night.", category: "Plumbing", priority: "Low", status: "Resolved", assignedTo: "demo-warden", createdAt: iso(-8), updatedAt: iso(-5), resolvedAt: iso(-5),
      events: [ev(6, "created", "student", null, null, null, -8), ev(7, "status_changed", "admin", "Open", "Resolved", null, -5)] },
    { code: "CMP-0004", studentUid: 8, title: "Room door lock is stiff", description: "The key is hard to turn and sometimes gets stuck.", category: "Security", priority: "Urgent", status: "Open", assignedTo: null, createdAt: iso(0), updatedAt: iso(0), resolvedAt: null, events: [ev(8, "created", "student", null, null, null, 0)] },
  ];
  const payments: Payment[] = [];
  let pn = 0;
  for (const month of [prevMonth(), firstOfMonth()]) {
    students.filter((s) => s.room).forEach((s, i) => {
      pn += 1;
      const isPrev = month === prevMonth();
      const due = 15000;
      const paid = isPrev ? due : i % 4 === 0 ? due : i % 4 === 1 ? 6000 : 0;
      const dueDate = month.slice(0, 8) + "10";
      const status = paid >= due ? "Paid" : dueDate < ymd() ? "Overdue" : paid > 0 ? "Partial" : "Pending";
      payments.push({ code: `PAY-${String(pn).padStart(4, "0")}`, studentUid: s.uid, month, due, paid, dueDate, status, method: paid ? (i % 2 ? "Cash" : "Bank Transfer") : null, reference: paid ? `R-${1000 + pn}` : null, paidAt: paid ? iso(isPrev ? -20 : -4) : null });
    });
  }
  const announcements: Announcement[] = [
    { id: 1, title: "Water supply maintenance", body: "Water will be off on Sunday from 9 to 11 am. Please store water in advance.", severity: "warning", isPublished: true, publishedAt: iso(-2), expiresAt: null },
    { id: 2, title: "Welcome to the new semester", body: "Fee vouchers for this month are available in the portal under My fees.", severity: "info", isPublished: true, publishedAt: iso(-6), expiresAt: null },
  ];
  const notes: Note[] = [
    { id: 1, studentUid: null, title: "New complaint", message: "Saad Ahmed: Room door lock is stiff", severity: "info", category: "complaint", isRead: false, createdAt: iso(0) },
    { id: 2, studentUid: null, title: "Fees reminder run", message: "Payment reminders were sent to students with outstanding fees.", severity: "info", category: "payment", isRead: true, createdAt: iso(-3) },
    { id: 3, studentUid: 1, title: "Complaint update", message: "Your complaint CMP-0001 is now In Progress.", severity: "info", category: "complaint", isRead: false, createdAt: iso(-2) },
    { id: 4, studentUid: 1, title: "Water supply maintenance", message: "Water will be off on Sunday from 9 to 11 am.", severity: "warning", category: "announcement", isRead: false, createdAt: iso(-2) },
  ];
  const admins: Admin[] = [
    { username: "demo-admin", fullName: "Demo Administrator", email: "admin@example.edu", role: "admin", isActive: true, lastLoginAt: null, password: DEMO_PASSWORD },
    { username: "demo-warden", fullName: "Demo Warden", email: "warden@example.edu", role: "staff", isActive: true, lastLoginAt: null, password: DEMO_PASSWORD },
  ];
  const usage: Usage[] = wifi.slice(0, 5).flatMap((w, i) => [0, 1, 2].map((d) => ({ account: w.code, down: (3 + i * 1.7 + d) * GB, up: (0.6 + i * 0.3) * GB, at: iso(-d * 3 - 1), source: "simulated" })));
  return { seq: 100, students, rooms, wifi, aps, complaints, payments, announcements, notes, admins, audit: [], usage, settings: { hostelName: "HostelNet Demo Hostel", supportContact: "+92 300 0000000", defaultWifiValidityDays: 180 } };
}

let cache: State | null = null;
function load(): State {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) { cache = JSON.parse(raw) as State; return cache; }
  } catch { /* fall through to a fresh seed */ }
  cache = seed();
  save();
  return cache;
}
function save() {
  try { window.localStorage.setItem(STORE_KEY, JSON.stringify(cache)); } catch { /* storage full or blocked: demo still works in memory */ }
}

/** Restore the original sample data (used by the "Reset demo" button). */
export function resetDemo() {
  cache = seed();
  save();
  try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}

interface Session { role: "admin" | "staff" | "student"; id: string }
const getSession = (): Session | null => { try { return JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null"); } catch { return null; } };
const setSession = (s: Session | null) => {
  try {
    if (s) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
};

const fail = (message: string, status = 400, fields: Record<string, string> = {}) => new ApiError(message, status, fields);
const ok = (data: unknown, message?: string, meta?: { total: number }): Result => ({ data, message, meta });
const list = (rows: unknown[]): Result => ({ data: rows, meta: { total: rows.length } });
const str = (v: unknown) => (typeof v === "string" ? v.trim() : v === undefined || v === null ? "" : String(v).trim());

function checkFields(errors: Record<string, string>) {
  if (Object.keys(errors).length) throw fail("Please correct the highlighted fields.", 422, errors);
}
const nextCode = (prefix: string, codes: string[], width: number) => {
  const max = codes.reduce((m, c) => Math.max(m, Number(c.split("-").pop()) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(width, "0")}`;
};
function audit(action: string, entityType: string, entityId: string | null) {
  const st = load();
  const sess = getSession();
  st.audit.unshift({ id: st.seq++, actorType: sess?.role === "student" ? "student" : sess ? "admin" : "system", actorId: null, action, entityType, entityId, createdAt: iso() });
  st.audit = st.audit.slice(0, 300);
}
function notify(studentUid: number | null, title: string, message: string, severity = "info", category: string | null = null) {
  const st = load();
  st.notes.unshift({ id: st.seq++, studentUid, title, message, severity, category, isRead: false, createdAt: iso() });
}

// ---------- serializers (same shapes as the real API) ----------
const studentByUid = (uid: number) => load().students.find((s) => s.uid === uid)!;
const assigned = (room: Room) => load().students.filter((s) => s.room === room.number).length;
const roomStatus = (room: Room) => (room.status === "Maintenance" ? "Maintenance" : assigned(room) > 0 ? "Occupied" : "Available");
const studentJson = (s: Student) => ({ id: s.code, fullName: s.fullName, email: s.email, roomNumber: s.room, phone: s.phone, wifiStatus: s.wifiStatus, hasWifiAccount: load().wifi.some((w) => w.studentUid === s.uid), hasPortalLogin: s.password !== null, isActive: s.isActive });
const roomJson = (r: Room) => ({ roomNumber: r.number, floor: r.floor, capacity: r.capacity, status: roomStatus(r), assignedStudents: assigned(r) });
const wifiJson = (w: Wifi) => { const s = studentByUid(w.studentUid); return { id: w.code, studentId: s.code, studentName: s.fullName, username: w.username, assignedRoom: s.room, status: w.status, createdDate: w.created, expiryDate: w.expiry }; };
const apJson = (a: AP) => ({ id: a.code, name: a.name, floor: a.floor, location: a.location, ipAddress: a.ip, model: a.model, status: a.status, band: a.band, channel: a.channel, lastSeen: "Not monitored", connectedUsers: 0, downloadMbps: 0, uploadMbps: 0, uptimePercent: "N/A" });
const complaintJson = (c: Complaint, withEvents = false) => {
  const s = studentByUid(c.studentUid);
  const base = { id: c.code, studentId: s.code, studentName: s.fullName, roomNumber: s.room, title: c.title, description: c.description, category: c.category, priority: c.priority, status: c.status, assignedTo: c.assignedTo, createdAt: c.createdAt, updatedAt: c.updatedAt, resolvedAt: c.resolvedAt };
  return withEvents ? { ...base, history: c.events.map((e) => ({ id: e.id, type: e.type, actor: e.actor, from: e.from, to: e.to, comment: e.comment, createdAt: e.createdAt })) } : base;
};
const paymentJson = (p: Payment) => { const s = studentByUid(p.studentUid); return { id: p.code, studentId: s.code, studentName: s.fullName, billingMonth: p.month, amountDue: p.due, amountPaid: p.paid, balance: p.due - p.paid, dueDate: p.dueDate, status: p.status, method: p.method, reference: p.reference, paidAt: p.paidAt }; };
const noteJson = (n: Note) => ({ id: n.id, title: n.title, message: n.message, severity: n.severity, category: n.category, isRead: n.isRead, createdAt: n.createdAt, readAt: null });
const adminJson = (a: Admin) => ({ id: a.username, fullName: a.fullName, email: a.email, role: a.role, isActive: a.isActive, lastLoginAt: a.lastLoginAt });

function refreshPayments() {
  for (const p of load().payments) {
    if (p.status !== "Paid" && p.dueDate < ymd() && p.status !== "Overdue") p.status = "Overdue";
  }
}
const payStatus = (due: number, paid: number, dueDate: string) => (paid >= due ? "Paid" : dueDate < ymd() ? "Overdue" : paid > 0 ? "Partial" : "Pending");

function counts<T>(rows: T[], key: (r: T) => string, allowed: string[]) {
  return Object.fromEntries(allowed.map((a) => [a.toLowerCase(), rows.filter((r) => key(r) === a).length]));
}
const matches = (q: string | null, ...fields: string[]) => !q || fields.some((f) => f.toLowerCase().includes(q.toLowerCase()));

// ---------- routes ----------
type Handler = (ctx: { p: string[]; q: URLSearchParams; body: Dict; sess: Session | null }) => Result;
const routes: [string, RegExp, "public" | "any" | "staff" | "admin" | "student", Handler][] = [];
const route = (m: string, path: string, access: "public" | "any" | "staff" | "admin" | "student", h: Handler) =>
  routes.push([m, new RegExp(`^${path.replace(/:\w+/g, "([^/]+)")}$`), access, h]);

// auth
route("GET", "/auth/session", "public", ({ sess }) => {
  if (!sess) return ok({ user: null });
  const st = load();
  if (sess.role === "student") { const s = st.students.find((x) => x.code === sess.id); if (!s || !s.isActive) { setSession(null); return ok({ user: null }); } return ok({ user: { role: "student", id: s.code, name: s.fullName, email: s.email }, csrfToken: "demo" }); }
  const a = st.admins.find((x) => x.username === sess.id);
  if (!a || !a.isActive) { setSession(null); return ok({ user: null }); }
  return ok({ user: { role: a.role, id: a.username, name: a.fullName, email: a.email }, csrfToken: "demo" });
});
route("POST", "/auth/login", "public", ({ body }) => {
  const st = load();
  const username = str(body.username), password = str(body.password);
  const admin = st.admins.find((a) => a.username === username.toLowerCase());
  const student = st.students.find((s) => s.code === username.toUpperCase() || s.email === username.toLowerCase());
  if (admin && admin.isActive && admin.password === password) {
    admin.lastLoginAt = iso(); setSession({ role: admin.role as Session["role"], id: admin.username }); save();
    return ok({ user: { role: admin.role, id: admin.username, name: admin.fullName, email: admin.email }, csrfToken: "demo" });
  }
  if (!admin && student && student.isActive && student.password === password) {
    setSession({ role: "student", id: student.code });
    return ok({ user: { role: "student", id: student.code, name: student.fullName, email: student.email }, csrfToken: "demo" });
  }
  throw fail("Incorrect username or password.", 401);
});
route("POST", "/auth/logout", "any", () => { setSession(null); return ok(null, "Signed out."); });
route("POST", "/auth/password", "any", ({ body, sess }) => {
  const st = load();
  const holder: { password: string | null } | undefined = sess!.role === "student" ? st.students.find((s) => s.code === sess!.id) : st.admins.find((a) => a.username === sess!.id);
  if (!holder || holder.password !== str(body.currentPassword)) throw fail("Current password is incorrect.", 403);
  if (str(body.newPassword).length < 10) throw fail("Please correct the highlighted fields.", 422, { newPassword: "New password must be at least 10 characters." });
  holder.password = str(body.newPassword); save();
  return ok(null, "Password updated.");
});

// dashboard + usage
route("GET", "/dashboard/summary", "staff", () => {
  refreshPayments();
  const st = load();
  const thisMonth = firstOfMonth();
  const monthly = st.payments.filter((p) => p.month === thisMonth);
  const due = monthly.reduce((a, p) => a + p.due, 0), paid = monthly.reduce((a, p) => a + p.paid, 0);
  const rooms = st.rooms;
  const soon = ymd(30);
  return ok({
    students: { total: st.students.length, withActiveWifi: st.students.filter((s) => s.wifiStatus === "Active").length },
    rooms: { total: rooms.length, ...counts(rooms, roomStatus, ["Available", "Occupied", "Maintenance"]), totalBeds: rooms.reduce((a, r) => a + r.capacity, 0), occupiedBeds: st.students.filter((s) => s.room).length },
    wifiAccounts: { total: st.wifi.length, ...counts(st.wifi, (w) => w.status, ["Active", "Inactive", "Suspended"]), expiringWithin30Days: st.wifi.filter((w) => w.status === "Active" && w.expiry <= soon).length },
    accessPoints: { total: st.aps.length, ...counts(st.aps, (a) => a.status, ["Online", "Offline", "Maintenance"]) },
    complaints: { total: st.complaints.length, ...counts(st.complaints, (c) => c.status, ["Open", "In Progress", "Resolved", "Closed"]), pending: st.complaints.filter((c) => c.status === "Open" || c.status === "In Progress").length },
    fees: { month: thisMonth, due, collected: paid, outstanding: due - paid, records: counts(st.payments, (p) => p.status, ["Pending", "Partial", "Paid", "Overdue"]), overdueAllTime: st.payments.filter((p) => p.status === "Overdue").length },
    announcements: { published: st.announcements.filter((a) => a.isPublished).length },
    network: { source: "none", simulated: false, message: "Live metrics are not available until network monitoring is connected." },
  });
});
route("GET", "/usage/summary", "staff", () => {
  const st = load();
  const down = st.usage.reduce((a, u) => a + u.down, 0), up = st.usage.reduce((a, u) => a + u.up, 0);
  const totals = new Map<string, number>();
  for (const u of st.usage) totals.set(u.account, (totals.get(u.account) ?? 0) + u.down + u.up);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([code, total]) => { const w = st.wifi.find((x) => x.code === code)!; return { username: w.username, name: studentByUid(w.studentUid).fullName, totalBytes: Math.round(total) }; });
  return ok({ days: 30, hasData: true, message: null, sources: [{ source: "simulated", records: st.usage.length, downloadBytes: Math.round(down), uploadBytes: Math.round(up), simulated: true }], topUsers: top });
});

// students
const studentFields = (body: Dict, partial: boolean, current: Student | null) => {
  const st = load();
  const e: Record<string, string> = {};
  const code = str(body.id).toUpperCase(), email = str(body.email).toLowerCase(), roomNumber = str(body.roomNumber).toUpperCase();
  if (!partial || "id" in body) { if (!/^[A-Z0-9-]+$/.test(code)) e.id = "Student ID may only contain letters, numbers, and hyphens."; else if (st.students.some((s) => s.code === code && s !== current)) e.id = "This Student ID is already assigned to another student."; }
  if (!partial || "fullName" in body) if (str(body.fullName).length < 2) e.fullName = "Full name must be between 2 and 120 characters.";
  if (!partial || "email" in body) { if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = "Enter a valid email address."; else if (st.students.some((s) => s.email === email && s !== current)) e.email = "This email address is already used by another student."; }
  if (!partial || "phone" in body) if (str(body.phone).replace(/\D/g, "").length < 7) e.phone = "Enter a valid phone number (7 to 15 digits).";
  if (!partial || "roomNumber" in body) { const room = st.rooms.find((r) => r.number === roomNumber); if (!room) e.roomNumber = `Room ${roomNumber || ""} does not exist. Create it on the Rooms page first.`; else if (room.status === "Maintenance") e.roomNumber = `Room ${room.number} is under maintenance and cannot take students.`; else if (assigned(room) - (current?.room === room.number ? 1 : 0) >= room.capacity) e.roomNumber = `Room ${room.number} is full (${assigned(room)} of ${room.capacity} beds used).`; }
  checkFields(e);
  return { code, email, roomNumber };
};
route("GET", "/students", "staff", ({ q }) => {
  const st = load(); const search = q.get("search"), status = q.get("status") ?? q.get("wifiStatus");
  return list(st.students.filter((s) => matches(search, s.fullName, s.email, s.code) && (!status || s.wifiStatus === status)).map(studentJson));
});
route("POST", "/students", "staff", ({ body }) => {
  const st = load(); const f = studentFields(body, false, null);
  const s: Student = { uid: st.seq++, code: f.code, fullName: str(body.fullName), email: f.email, phone: str(body.phone), room: f.roomNumber, wifiStatus: str(body.wifiStatus) || "Inactive", isActive: body.isActive !== false, password: null };
  st.students.push(s); audit("create", "student", s.code); save();
  return { ...ok(studentJson(s), `Added ${s.fullName} (${s.code}).`), meta: undefined };
});
route("PATCH", "/students/:id", "staff", ({ p, body }) => {
  const st = load(); const s = st.students.find((x) => x.code === p[0].toUpperCase());
  if (!s) throw fail(`Student '${p[0]}' was not found.`, 404);
  const f = studentFields(body, true, s);
  if ("id" in body) s.code = f.code; if ("fullName" in body) s.fullName = str(body.fullName); if ("email" in body) s.email = f.email; if ("phone" in body) s.phone = str(body.phone);
  if ("roomNumber" in body) s.room = f.roomNumber; if (body.wifiStatus) s.wifiStatus = str(body.wifiStatus); if (typeof body.isActive === "boolean") s.isActive = body.isActive;
  audit("update", "student", s.code); save();
  return ok(studentJson(s), `Updated ${s.fullName} (${s.code}).`);
});
route("PUT", "/students/:id/password", "staff", ({ p, body }) => {
  const s = load().students.find((x) => x.code === p[0].toUpperCase());
  if (!s) throw fail("Student not found.", 404);
  if (str(body.password).length < 10) throw fail("Please correct the highlighted fields.", 422, { password: "Password must be between 10 and 128 characters." });
  s.password = str(body.password); audit("set_password", "student", s.code); save();
  return ok({ id: s.code }, `Portal password set for ${s.fullName}.`);
});
route("DELETE", "/students/:id", "staff", ({ p }) => {
  const st = load(); const s = st.students.find((x) => x.code === p[0].toUpperCase());
  if (!s) throw fail("Student not found.", 404);
  if (st.payments.some((x) => x.studentUid === s.uid)) throw fail("This student has fee records and cannot be deleted. Mark the account inactive instead.", 409);
  st.students = st.students.filter((x) => x !== s); st.wifi = st.wifi.filter((w) => w.studentUid !== s.uid); st.complaints = st.complaints.filter((c) => c.studentUid !== s.uid);
  audit("delete", "student", s.code); save();
  return ok({ id: s.code }, `Removed ${s.fullName} (${s.code}).`);
});

// rooms
const roomFields = (body: Dict, partial: boolean, current: Room | null) => {
  const st = load(); const e: Record<string, string> = {};
  const number = str(body.roomNumber).toUpperCase(), floor = Number(body.floor), capacity = Number(body.capacity);
  if (!partial || "roomNumber" in body) { if (!/^[A-Z0-9-]{2,12}$/.test(number)) e.roomNumber = "Room number may only contain letters, numbers, and hyphens (2-12 characters)."; else if (st.rooms.some((r) => r.number === number && r !== current)) e.roomNumber = "This room number already exists."; }
  if (!partial || "floor" in body) if (!Number.isInteger(floor) || floor < 1 || floor > 20) e.floor = "Floor number must be between 1 and 20.";
  if (!partial || "capacity" in body) { if (!Number.isInteger(capacity) || capacity < 1 || capacity > 12) e.capacity = "Total bed capacity must be between 1 and 12."; else if (current && capacity < assigned(current)) e.capacity = `${assigned(current)} students already live here.`; }
  if (!partial || "status" in body) if (!["Available", "Occupied", "Maintenance"].includes(str(body.status))) e.status = "Room status must be one of: Available, Occupied, Maintenance.";
  checkFields(e);
  return { number, floor, capacity };
};
route("GET", "/rooms", "staff", ({ q }) => { const st = load(); return list(st.rooms.filter((r) => matches(q.get("search"), r.number) && (!q.get("status") || roomStatus(r) === q.get("status"))).map(roomJson)); });
route("POST", "/rooms", "staff", ({ body }) => { const st = load(); const f = roomFields(body, false, null); const r: Room = { number: f.number, floor: f.floor, capacity: f.capacity, status: str(body.status) }; st.rooms.push(r); audit("create", "room", r.number); save(); return ok(roomJson(r), `Added room ${r.number}.`); });
route("PATCH", "/rooms/:id", "staff", ({ p, body }) => {
  const st = load(); const r = st.rooms.find((x) => x.number === p[0].toUpperCase()); if (!r) throw fail("Room not found.", 404);
  const f = roomFields(body, true, r); const old = r.number;
  if ("roomNumber" in body) { r.number = f.number; st.students.forEach((s) => { if (s.room === old) s.room = r.number; }); }
  if ("floor" in body) r.floor = f.floor; if ("capacity" in body) r.capacity = f.capacity; if ("status" in body) r.status = str(body.status);
  audit("update", "room", r.number); save(); return ok(roomJson(r), `Updated room ${r.number}.`);
});
route("DELETE", "/rooms/:id", "staff", ({ p }) => {
  const st = load(); const r = st.rooms.find((x) => x.number === p[0].toUpperCase()); if (!r) throw fail("Room not found.", 404);
  if (assigned(r)) throw fail(`Room ${r.number} still has ${assigned(r)} student(s). Move them first.`, 409);
  st.rooms = st.rooms.filter((x) => x !== r); audit("delete", "room", r.number); save(); return ok({ id: r.number }, `Removed room ${r.number}.`);
});

// wifi accounts
route("GET", "/wifi-accounts", "staff", ({ q }) => { const st = load(); return list(st.wifi.filter((w) => { const s = studentByUid(w.studentUid); return matches(q.get("search"), s.fullName, w.username) && (!q.get("status") || w.status === q.get("status")); }).map(wifiJson)); });
const wifiCheck = (body: Dict, creating: boolean, current: Wifi | null) => {
  const st = load(); const e: Record<string, string> = {};
  const username = str(body.username).toLowerCase();
  if (creating || "username" in body) { if (!/^[a-z0-9._-]{3,32}$/.test(username)) e.username = "Username must be 3–32 characters (letters, numbers, ., _, or -)."; else if (st.wifi.some((w) => w.username === username && w !== current)) e.username = "This username is already taken. Choose a unique username."; }
  if (creating && str(body.password).length < 8) e.password = "Password must be between 8 and 128 characters.";
  if (!creating && body.password && str(body.password).length < 8) e.password = "Password must be between 8 and 128 characters.";
  if ((creating || "expiryDate" in body) && !/^\d{4}-\d{2}-\d{2}$/.test(str(body.expiryDate))) e.expiryDate = "Expiry date must be a date in YYYY-MM-DD format.";
  let student: Student | undefined;
  if (creating) { student = st.students.find((s) => s.code === str(body.studentId).toUpperCase()); if (!student) e.studentId = "No student has that ID."; else if (st.wifi.some((w) => w.studentUid === student!.uid)) e.studentId = "This student already has a Wi-Fi account."; }
  checkFields(e);
  return { username, student };
};
route("POST", "/wifi-accounts", "staff", ({ body }) => {
  const st = load(); const f = wifiCheck(body, true, null);
  const w: Wifi = { code: nextCode("WIFI", st.wifi.map((x) => x.code), 3), studentUid: f.student!.uid, username: f.username, status: str(body.status) || "Inactive", created: ymd(), expiry: str(body.expiryDate) };
  st.wifi.push(w); f.student!.wifiStatus = w.status === "Active" ? "Active" : "Inactive"; audit("create", "wifi_account", w.code); save();
  return ok(wifiJson(w), `Created Wi-Fi account @${w.username}.`);
});
route("PATCH", "/wifi-accounts/:id", "staff", ({ p, body }) => {
  const st = load(); const w = st.wifi.find((x) => x.code === p[0].toUpperCase()); if (!w) throw fail("Wi-Fi account not found.", 404);
  const f = wifiCheck(body, false, w);
  if ("username" in body) w.username = f.username; if (body.status) { w.status = str(body.status); studentByUid(w.studentUid).wifiStatus = w.status === "Active" ? "Active" : "Inactive"; } if ("expiryDate" in body) w.expiry = str(body.expiryDate);
  audit("update", "wifi_account", w.code); save(); return ok(wifiJson(w), `Updated Wi-Fi account @${w.username}.`);
});
route("DELETE", "/wifi-accounts/:id", "staff", ({ p }) => { const st = load(); const w = st.wifi.find((x) => x.code === p[0].toUpperCase()); if (!w) throw fail("Wi-Fi account not found.", 404); st.wifi = st.wifi.filter((x) => x !== w); studentByUid(w.studentUid).wifiStatus = "Inactive"; audit("delete", "wifi_account", w.code); save(); return ok({ id: w.code }, "Wi-Fi account removed."); });

// access points
const apCheck = (body: Dict, partial: boolean, current: AP | null) => {
  const st = load(); const e: Record<string, string> = {};
  const code = str(body.id).toUpperCase(), ip = str(body.ipAddress);
  if (!partial || "id" in body) { if (!/^[A-Z0-9-]+$/.test(code)) e.id = "Access Point ID may only contain letters, numbers, and hyphens."; else if (st.aps.some((a) => a.code === code && a !== current)) e.id = "This Access Point ID is already in use."; }
  if (!partial || "name" in body) { if (str(body.name).length < 3) e.name = "Access Point Name must be between 3 and 40 characters."; else if (st.aps.some((a) => a.name === str(body.name) && a !== current)) e.name = "Another access point already uses this name."; }
  if (!partial || "floor" in body) if (!(Number(body.floor) >= 1 && Number(body.floor) <= 20)) e.floor = "Floor must be between 1 and 20.";
  if (!partial || "location" in body) if (str(body.location).length < 2) e.location = "Location is required.";
  if (!partial || "ipAddress" in body) { if (!/^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(ip)) e.ipAddress = "Enter a valid private IPv4 address (192.168.x.x, 10.x.x.x, or 172.16–31.x.x)."; else if (st.aps.some((a) => a.ip === ip && a !== current)) e.ipAddress = "Another access point already uses this IP address."; }
  if (!partial || "model" in body) if (str(body.model).length < 2) e.model = "Device Model is required.";
  if (!partial || "status" in body) if (!["Online", "Offline", "Maintenance"].includes(str(body.status))) e.status = "Access point status must be one of: Online, Offline, Maintenance.";
  checkFields(e); return { code };
};
route("GET", "/access-points", "staff", ({ q }) => list(load().aps.filter((a) => matches(q.get("search"), a.name, a.code, a.location, a.ip) && (!q.get("status") || a.status === q.get("status"))).map(apJson)));
route("POST", "/access-points", "staff", ({ body }) => { const st = load(); const f = apCheck(body, false, null); const a: AP = { code: f.code, name: str(body.name), floor: Number(body.floor), location: str(body.location), ip: str(body.ipAddress), model: str(body.model), status: str(body.status), band: str(body.band), channel: str(body.channel) }; st.aps.push(a); audit("create", "access_point", a.code); save(); return ok(apJson(a), `Added access point ${a.name}.`); });
route("PATCH", "/access-points/:id", "staff", ({ p, body }) => { const a = load().aps.find((x) => x.code === p[0].toUpperCase()); if (!a) throw fail("Access point not found.", 404); const f = apCheck(body, true, a); if ("id" in body) a.code = f.code; if ("name" in body) a.name = str(body.name); if ("floor" in body) a.floor = Number(body.floor); if ("location" in body) a.location = str(body.location); if ("ipAddress" in body) a.ip = str(body.ipAddress); if ("model" in body) a.model = str(body.model); if ("status" in body) a.status = str(body.status); if ("band" in body) a.band = str(body.band); if ("channel" in body) a.channel = str(body.channel); audit("update", "access_point", a.code); save(); return ok(apJson(a), `Updated access point ${a.name}.`); });
route("DELETE", "/access-points/:id", "staff", ({ p }) => { const st = load(); const a = st.aps.find((x) => x.code === p[0].toUpperCase()); if (!a) throw fail("Access point not found.", 404); st.aps = st.aps.filter((x) => x !== a); audit("delete", "access_point", a.code); save(); return ok({ id: a.code }, `Removed access point ${a.name}.`); });

// complaints (staff)
const COMPLAINT_STATUSES = ["Open", "In Progress", "Resolved", "Closed"], PRIORITIES = ["Low", "Medium", "High", "Urgent"];
const addEvent = (c: Complaint, type: string, actor: string, from: string | null, to: string | null, comment: string | null) => { c.events.push({ id: load().seq++, type, actor, from, to, comment, createdAt: iso() }); c.updatedAt = iso(); };
route("GET", "/complaints", "staff", ({ q }) => list(load().complaints.filter((c) => matches(q.get("search"), c.title, c.code, studentByUid(c.studentUid).fullName) && (!q.get("status") || c.status === q.get("status")) && (!q.get("priority") || c.priority === q.get("priority"))).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((c) => complaintJson(c))));
route("GET", "/complaints/:id", "staff", ({ p }) => { const c = load().complaints.find((x) => x.code === p[0].toUpperCase()); if (!c) throw fail("Complaint not found.", 404); return ok(complaintJson(c, true)); });
route("PATCH", "/complaints/:id", "staff", ({ p, body }) => {
  const st = load(); const c = st.complaints.find((x) => x.code === p[0].toUpperCase()); if (!c) throw fail("Complaint not found.", 404);
  const e: Record<string, string> = {};
  if (body.status && !COMPLAINT_STATUSES.includes(str(body.status))) e.status = "Invalid status."; if (body.priority && !PRIORITIES.includes(str(body.priority))) e.priority = "Invalid priority.";
  const assignee = "assignedTo" in body ? str(body.assignedTo).toLowerCase() : undefined;
  if (assignee && !st.admins.some((a) => a.username === assignee && a.isActive)) e.assignedTo = "No active staff member has that username.";
  checkFields(e);
  let msg: string | null = null;
  if (body.status && str(body.status) !== c.status) { addEvent(c, "status_changed", "admin", c.status, str(body.status), null); c.status = str(body.status); c.resolvedAt = c.status === "Resolved" || c.status === "Closed" ? iso() : null; msg = `Your complaint ${c.code} is now ${c.status}.`; }
  if (body.priority && str(body.priority) !== c.priority) { addEvent(c, "priority_changed", "admin", c.priority, str(body.priority), null); c.priority = str(body.priority); }
  if (assignee !== undefined && (assignee || null) !== c.assignedTo) { addEvent(c, "assigned", "admin", c.assignedTo, assignee || null, null); c.assignedTo = assignee || null; }
  if (str(body.comment)) { addEvent(c, "comment", "admin", null, null, str(body.comment)); msg = msg ?? `Staff replied on your complaint ${c.code}.`; }
  if (msg) notify(c.studentUid, "Complaint update", msg, "info", "complaint");
  audit("update", "complaint", c.code); save();
  return ok(complaintJson(c, true), `Updated ${c.code}.`);
});

// payments
route("GET", "/payments", "staff", ({ q }) => { refreshPayments(); const month = q.get("month"); return list(load().payments.filter((p) => { const s = studentByUid(p.studentUid); return (!q.get("status") || p.status === q.get("status")) && (!month || p.month.startsWith(month)) && matches(q.get("search"), s.fullName, s.code, p.code); }).sort((a, b) => b.month.localeCompare(a.month) || a.code.localeCompare(b.code)).map(paymentJson)); });
const moneyField = (v: unknown, e: Record<string, string>, field: string, label: string) => { const n = Number(v); if (!Number.isFinite(n) || n <= 0 || n > 1_000_000 || Math.round(n * 100) !== n * 100) e[field] = `${label} must be greater than 0, at most 1000000, with up to 2 decimals.`; return n; };
route("POST", "/payments", "staff", ({ body }) => {
  const st = load(); const e: Record<string, string> = {};
  const s = st.students.find((x) => x.code === str(body.studentId).toUpperCase()); if (!s) e.studentId = "No student has that ID.";
  const month = str(body.billingMonth).slice(0, 7) + "-01"; if (!/^\d{4}-\d{2}-01$/.test(month)) e.billingMonth = "Billing month must be a date in YYYY-MM-DD format.";
  const due = moneyField(body.amountDue, e, "amountDue", "Amount due"); if (!/^\d{4}-\d{2}-\d{2}$/.test(str(body.dueDate))) e.dueDate = "Due date must be a date in YYYY-MM-DD format.";
  checkFields(e);
  if (st.payments.some((p) => p.studentUid === s!.uid && p.month === month)) throw fail("This student already has a fee record for that month.", 409);
  const p: Payment = { code: nextCode("PAY", st.payments.map((x) => x.code), 4), studentUid: s!.uid, month, due, paid: 0, dueDate: str(body.dueDate), status: str(body.dueDate) < ymd() ? "Overdue" : "Pending", method: null, reference: null, paidAt: null };
  st.payments.push(p); audit("create", "payment", p.code); save(); return ok(paymentJson(p), `Created ${p.code}.`);
});
route("POST", "/payments/generate", "staff", ({ body }) => {
  const st = load(); const e: Record<string, string> = {};
  const month = str(body.billingMonth).slice(0, 7) + "-01"; if (!/^\d{4}-\d{2}-01$/.test(month)) e.billingMonth = "Billing month must be a date in YYYY-MM-DD format.";
  const due = moneyField(body.amountDue, e, "amountDue", "Amount due"); if (!/^\d{4}-\d{2}-\d{2}$/.test(str(body.dueDate))) e.dueDate = "Due date must be a date in YYYY-MM-DD format.";
  checkFields(e);
  let created = 0, skipped = 0;
  for (const s of st.students.filter((x) => x.room)) {
    if (st.payments.some((p) => p.studentUid === s.uid && p.month === month)) { skipped++; continue; }
    st.payments.push({ code: nextCode("PAY", st.payments.map((x) => x.code), 4), studentUid: s.uid, month, due, paid: 0, dueDate: str(body.dueDate), status: "Pending", method: null, reference: null, paidAt: null }); created++;
  }
  audit("generate", "payment", month); save();
  return ok({ created, skipped }, `Created ${created} fee record(s) for ${new Date(month).toLocaleDateString(undefined, { month: "long", year: "numeric" })}.`);
});
route("POST", "/payments/remind", "staff", () => {
  refreshPayments(); const st = load(); const unpaid = st.payments.filter((p) => p.status !== "Paid");
  unpaid.forEach((p) => notify(p.studentUid, p.status === "Overdue" ? "Payment overdue" : "Payment reminder", `${p.due - p.paid} is outstanding for ${new Date(p.month).toLocaleDateString(undefined, { month: "long", year: "numeric" })} (due ${p.dueDate}).`, p.status === "Overdue" ? "critical" : "warning", "payment"));
  audit("remind", "payment", null); save(); return ok({ sent: unpaid.length }, `Sent ${unpaid.length} reminder(s).`);
});
route("POST", "/payments/:id/record", "staff", ({ p, body }) => {
  const st = load(); const pay = st.payments.find((x) => x.code === p[0].toUpperCase()); if (!pay) throw fail("Payment not found.", 404);
  const e: Record<string, string> = {}; const amount = moneyField(body.amount, e, "amount", "Amount");
  if (!["Cash", "Bank Transfer", "Online", "Other"].includes(str(body.method))) e.method = "Payment method must be one of: Cash, Bank Transfer, Online, Other.";
  checkFields(e);
  const balance = pay.due - pay.paid; if (balance <= 0) throw fail("This fee is already fully paid.", 409);
  if (amount > balance) throw fail(`Amount is more than the outstanding balance (${balance}).`, 422, { amount: `Cannot exceed the outstanding balance of ${balance}.` });
  pay.paid += amount; pay.method = str(body.method); pay.reference = str(body.reference) || null; pay.paidAt = iso(); pay.status = payStatus(pay.due, pay.paid, pay.dueDate);
  notify(pay.studentUid, "Payment received", `We received ${amount} for ${new Date(pay.month).toLocaleDateString(undefined, { month: "long", year: "numeric" })}. Status: ${pay.status}.`, "info", "payment");
  audit("record_payment", "payment", pay.code); save(); return ok(paymentJson(pay), `Recorded ${amount} for ${pay.code}.`);
});

// announcements
route("GET", "/announcements", "staff", () => list([...load().announcements].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))));
route("POST", "/announcements", "staff", ({ body }) => {
  const st = load(); const e: Record<string, string> = {};
  if (str(body.title).length < 2) e.title = "Title must be between 2 and 120 characters."; if (str(body.body).length < 2) e.body = "Message must be between 2 and 4000 characters."; if (!["info", "warning", "critical"].includes(str(body.severity))) e.severity = "Severity must be one of: info, warning, critical.";
  checkFields(e);
  const a: Announcement = { id: st.seq++, title: str(body.title), body: str(body.body), severity: str(body.severity), isPublished: true, publishedAt: iso(), expiresAt: null };
  st.announcements.push(a); st.students.forEach((s) => notify(s.uid, a.title, a.body.slice(0, 300), a.severity, "announcement")); audit("create", "announcement", String(a.id)); save();
  return ok(a, "Announcement published.");
});
route("PATCH", "/announcements/:id", "staff", ({ p, body }) => { const a = load().announcements.find((x) => x.id === Number(p[0])); if (!a) throw fail("Announcement not found.", 404); if (body.title) a.title = str(body.title); if (body.body) a.body = str(body.body); if (body.severity) a.severity = str(body.severity); if (typeof body.isPublished === "boolean") a.isPublished = body.isPublished; audit("update", "announcement", String(a.id)); save(); return ok(a); });
route("DELETE", "/announcements/:id", "staff", ({ p }) => { const st = load(); st.announcements = st.announcements.filter((x) => x.id !== Number(p[0])); audit("delete", "announcement", p[0]); save(); return ok({ id: Number(p[0]) }); });

// notifications (staff)
route("GET", "/notifications", "staff", ({ q }) => list(load().notes.filter((n) => n.studentUid === null && (q.get("unread") !== "1" || !n.isRead)).map(noteJson)));
route("PATCH", "/notifications/:id", "staff", ({ p, body }) => { const n = load().notes.find((x) => x.id === Number(p[0]) && x.studentUid === null); if (!n) throw fail("Notification not found.", 404); if (typeof body.isRead === "boolean") n.isRead = body.isRead; save(); return ok(noteJson(n)); });

// accounts, settings, audit (admin only)
route("GET", "/admins", "admin", () => list(load().admins.map(adminJson)));
route("POST", "/admins", "admin", ({ body }) => {
  const st = load(); const e: Record<string, string> = {}; const username = str(body.id).toLowerCase();
  if (!/^[a-z0-9._-]{3,64}$/.test(username)) e.id = "Username: 3–64 lowercase letters, numbers, . _ -"; else if (st.admins.some((a) => a.username === username)) e.id = "This username is already taken.";
  if (str(body.fullName).length < 2) e.fullName = "Full name must be between 2 and 120 characters."; if (!["admin", "staff"].includes(str(body.role))) e.role = "Role must be one of: admin, staff."; if (str(body.password).length < 10) e.password = "Password must be between 10 and 128 characters.";
  checkFields(e);
  const a: Admin = { username, fullName: str(body.fullName), email: str(body.email), role: str(body.role), isActive: true, lastLoginAt: null, password: str(body.password) };
  st.admins.push(a); audit("create", "admin_user", username); save(); return ok(adminJson(a), `Created ${a.role} account '${username}'.`);
});
route("PATCH", "/admins/:id", "admin", ({ p, body, sess }) => {
  const st = load(); const a = st.admins.find((x) => x.username === p[0].toLowerCase()); if (!a) throw fail("Account not found.", 404);
  const losing = a.role === "admin" && a.isActive && ((body.role && body.role !== "admin") || body.isActive === false);
  if (losing) { if (a.username === sess!.id) throw fail("You cannot remove your own administrator access.", 409); if (st.admins.filter((x) => x.role === "admin" && x.isActive).length <= 1) throw fail("At least one active administrator is required.", 409); }
  if (body.fullName) a.fullName = str(body.fullName); if ("email" in body) a.email = str(body.email); if (body.role) a.role = str(body.role); if (typeof body.isActive === "boolean") a.isActive = body.isActive; if (str(body.password).length >= 10) a.password = str(body.password);
  audit("update", "admin_user", a.username); save(); return ok(adminJson(a), `Updated '${a.username}'.`);
});
route("GET", "/settings", "admin", () => ok(load().settings));
route("PATCH", "/settings", "admin", ({ body }) => {
  const st = load(); const e: Record<string, string> = {};
  if ("hostelName" in body && (str(body.hostelName).length < 2 || str(body.hostelName).length > 80)) e.hostelName = "Hostel name must be between 2 and 80 characters.";
  const days = Number(body.defaultWifiValidityDays); if ("defaultWifiValidityDays" in body && (!Number.isInteger(days) || days < 1 || days > 730)) e.defaultWifiValidityDays = "Default Wi-Fi validity (days) must be between 1 and 730.";
  checkFields(e);
  if ("hostelName" in body) st.settings.hostelName = str(body.hostelName); if ("supportContact" in body) st.settings.supportContact = str(body.supportContact); if ("defaultWifiValidityDays" in body) st.settings.defaultWifiValidityDays = days;
  audit("update", "settings", null); save(); return ok(st.settings, "Settings saved.");
});
route("GET", "/audit-logs", "admin", () => list(load().audit.slice(0, 200).map((a) => ({ ...a, details: null }))));

// student portal
const me = (sess: Session | null) => load().students.find((s) => s.code === sess!.id)!;
route("GET", "/me", "student", ({ sess }) => { const s = me(sess); const w = load().wifi.find((x) => x.studentUid === s.uid); return ok({ ...studentJson(s), wifiAccount: w ? wifiJson(w) : null }); });
route("GET", "/me/complaints", "student", ({ sess }) => list(load().complaints.filter((c) => c.studentUid === me(sess).uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((c) => complaintJson(c, true))));
route("POST", "/me/complaints", "student", ({ body, sess }) => {
  const st = load(); const s = me(sess); const e: Record<string, string> = {};
  if (str(body.title).length < 3) e.title = "Title must be between 3 and 120 characters."; if (str(body.description).length < 10) e.description = "Description must be between 10 and 2000 characters."; if (!["Maintenance", "Electrical", "Plumbing", "Internet", "Cleanliness", "Security", "Other"].includes(str(body.category))) e.category = "Category must be one of the listed options.";
  checkFields(e);
  const c: Complaint = { code: nextCode("CMP", st.complaints.map((x) => x.code), 4), studentUid: s.uid, title: str(body.title), description: str(body.description), category: str(body.category), priority: "Medium", status: "Open", assignedTo: null, createdAt: iso(), updatedAt: iso(), resolvedAt: null, events: [] };
  st.complaints.push(c); addEvent(c, "created", "student", null, null, null); notify(null, "New complaint", `${s.fullName}: ${c.title}`, "info", "complaint"); audit("create", "complaint", c.code); save();
  return ok(complaintJson(c, true), "Complaint submitted.");
});
route("POST", "/me/complaints/:id/comments", "student", ({ p, body, sess }) => {
  const c = load().complaints.find((x) => x.code === p[0].toUpperCase() && x.studentUid === me(sess).uid); if (!c) throw fail("Complaint not found.", 404);
  if (str(body.comment).length < 2) throw fail("Please correct the highlighted fields.", 422, { comment: "Comment must be between 2 and 2000 characters." });
  addEvent(c, "comment", "student", null, null, str(body.comment)); save(); return ok(complaintJson(c, true));
});
route("GET", "/me/payments", "student", ({ sess }) => { refreshPayments(); return list(load().payments.filter((p) => p.studentUid === me(sess).uid).sort((a, b) => b.month.localeCompare(a.month)).map(paymentJson)); });
route("GET", "/me/notifications", "student", ({ sess }) => list(load().notes.filter((n) => n.studentUid === me(sess).uid).map(noteJson)));
route("PATCH", "/me/notifications/:id", "student", ({ p, sess }) => { const n = load().notes.find((x) => x.id === Number(p[0]) && x.studentUid === me(sess).uid); if (!n) throw fail("Notification not found.", 404); n.isRead = true; save(); return ok(noteJson(n)); });
route("GET", "/me/announcements", "student", () => list(load().announcements.filter((a) => a.isPublished).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))));

/** Entry point used by lib/api.ts in the demo build. */
export async function demoRequest(method: string, rawPath: string, body: unknown) {
  await new Promise((r) => setTimeout(r, 120)); // feels like a network call
  const [path, query = ""] = rawPath.split("?");
  const sess = getSession();
  for (const [m, re, access, handler] of routes) {
    if (m !== method) continue;
    const match = re.exec(path);
    if (!match) continue;
    if (access !== "public") {
      if (!sess) throw fail("Please sign in to continue.", 401);
      const staff = sess.role === "admin" || sess.role === "staff";
      if ((access === "student" && sess.role !== "student") || (access === "staff" && !staff) || (access === "admin" && sess.role !== "admin")) throw fail("You do not have permission to do that.", 403);
    }
    return handler({ p: match.slice(1).map(decodeURIComponent), q: new URLSearchParams(query), body: (body ?? {}) as Dict, sess });
  }
  throw fail("Not found.", 404);
}
