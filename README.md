# HostelNet — Hostel Management & Wi-Fi Platform

A full-stack web application that lets a hostel office manage **students, rooms, Wi-Fi accounts,
complaints, monthly fees and announcements** from one dashboard — and gives each student a
private portal for their own room, fees and complaints.

**Live demo:** https://hizar-devs.github.io/hostel-wifi/ — runs entirely in your browser with sample data
(pick *Administrator*, *Warden* or *Student* on the login page). Nothing you enter is sent to a server; use
"Reset demo data" in the banner to start over. The real application runs on Flask + PostgreSQL, as described below.

> Personal project built to practise full-stack development, API security and testing.
> It is not deployed for a real hostel, and it does **not** control a real router (see
> [Limits](#limits-stated-honestly)).

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS · Flask · SQLAlchemy · Alembic · PostgreSQL · pytest

---

## Screenshots

Taken from a local run with **fake demo data** (`flask seed-demo`).

| | |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Students](docs/screenshots/students.png) |
| **Dashboard** — live figures from the database | **Students** — search, filter, portal login |
| ![Complaint](docs/screenshots/complaint-detail.png) | ![Fees](docs/screenshots/payments.png) |
| **Complaint** — status, priority, reply, full history | **Fees & payments** — record payments, overdue tracking |
| ![Student portal](docs/screenshots/portal.png) | ![Mobile](docs/screenshots/mobile-dashboard.png) |
| **Student portal** — own room, Wi-Fi, fees, notices | **Mobile layout** |

## What it does

| Area | Admin / staff | Student |
|---|---|---|
| Dashboard | Live totals from the database: students, rooms, beds, active Wi-Fi accounts, pending complaints, monthly fees collected vs outstanding | Own room, outstanding fees, open complaints |
| Students & rooms | Register students, activate/deactivate accounts, 1–12-seater rooms (capacity enforced), full room-allocation history | — |
| Wi-Fi | Create/suspend accounts with expiry, register access points, usage statistics (when a router reports them) | See own Wi-Fi account and expiry |
| Complaints | Priority, status, assignee, comments, complete history; the student is notified on every update | Submit complaints, follow the history, reply |
| Fees | Generate monthly fees, record payments (method + receipt number only — **no card data**), overdue detection, reminders | See own fees and balance |
| Announcements | Publish / hide notices; every student is notified | Read notices |
| Accounts | Administrators create and deactivate warden/admin accounts and reset passwords; everyone can change their own password | Change own password |
| Settings | Hostel name, support contact, default Wi-Fi validity (admins only) | — |
| Audit log | Who signed in, changed or paid what (admins only) | — |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| N[Next.js frontend]
  N -->|/api/* rewrite, same origin| F[Flask REST API /api/v1]
  F --> G{Security guard}
  G -->|session + role + CSRF| R[Routes]
  R --> S[Services: fees, allocations, notifications, audit]
  S --> P[(PostgreSQL)]
  F -.future.-> M[Router integration, e.g. MikroTik]
```

- The browser only ever talks to the Next.js origin; the session cookie is **HttpOnly**.
- Every API route is denied by default and checked by one guard (`backend/app/security.py`).
- The database enforces rules too (foreign keys, `CHECK`, `UNIQUE`, partial unique index
  "one active room per student"), so a bug in the API cannot silently corrupt data.
- 12 tables, all created by Alembic migrations.

## Security

Passwords hashed (scrypt) and never returned · HttpOnly + SameSite session cookie, rotated at login ·
CSRF token on every state-changing request · role-based access (`admin`, `staff`, `student`) ·
login lockout after 5 failures · identical error for unknown user and wrong password ·
server-side validation of every field · security headers · 1 MB request limit · audit trail without secrets ·
no card data stored anywhere. Details: [`docs/SETUP.md`](docs/SETUP.md).

## Run it locally

Requirements: Python 3.14, Node 22, PostgreSQL.

```bash
# 1. Backend
cd backend
python -m venv .venv && .venv\Scripts\activate        # Windows (use source .venv/bin/activate elsewhere)
pip install -r requirements.txt
copy .env.example .env                                  # then set DATABASE_URL and SECRET_KEY
flask db upgrade
flask create-admin                                      # prompts for a password (min 10 chars)
python run.py                                           # http://127.0.0.1:5000

# 2. Frontend (second terminal)
cd frontend
copy .env.example .env.local
npm install
npm run dev                                             # http://localhost:3000
```

Want to look around with sample data? On an **empty** development database run
`flask seed-demo --yes` (fake data; refuses to run in production or on a database that already has
students). Then sign in as `demo-admin` or student `HN-2026-001`, password `demo-password-2026`.

## About the live demo

GitHub Pages can only host static files, so the demo build (`NEXT_PUBLIC_DEMO=1`) swaps the HTTP client for a small
in-browser backend (`frontend/src/lib/demo/server.ts`) that answers the same `/api/v1` calls with sample data kept in
`localStorage`. The real app does not include or use that code path.

## Tests

```bash
cd backend && python -m pytest -q      # 116 tests: auth, roles, CSRF, lockout, workflows, DB constraints
cd frontend && npx tsc --noEmit && npm run build
```

Tests cover authentication, authorization (anonymous / student / staff / admin on every endpoint),
CSRF, login lockout, complaint and fee workflows, validation errors, and database-level constraints.
CI runs them on every push.

## Project layout

```
backend/app/
  models/      SQLAlchemy models (hostel, network, operations, system, users)
  routes/      REST endpoints (auth, students, rooms, wifi, complaints, payments, portal, ...)
  services/    business rules (fees, room allocation history, notifications, audit)
  security.py  sessions, role guard, CSRF, login throttling, security headers
backend/migrations/   Alembic migrations
backend/tests/        pytest suite
frontend/src/app/            pages (admin area + /portal for students + /login)
frontend/src/components/     shared UI kit, generic CRUD page, feature pages
docs/SETUP.md                setup, security notes, deployment checklist
```

## Limits (stated honestly)

- **No live network control.** Bandwidth monitoring and router/Wi-Fi enforcement need a real
  integration (e.g. MikroTik). The schema is ready (`network_usage_records.source`), but until a
  router is connected the UI shows no usage numbers rather than fake ones.
- Notifications are in-app only (no email/SMS).
- Login lockout is stored in memory (one process); use a shared store when scaling out.
- Before real use: serve over HTTPS, use a production WSGI server, and back up the database.

## Roadmap

MikroTik integration · email/SMS reminders · PDF fee receipts · password reset flow · Docker Compose setup.
