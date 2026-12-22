# HostelNet — setup, security and deployment notes

## Run it on your PC
Backend (Flask, port 5000):
```
cd backend
.venv\Scripts\python.exe run.py
```
Frontend (Next.js, port 3000) — in a second terminal:
```
cd frontend
npm run dev          # development
# or: npm run build && npm run start
```
Open http://localhost:3000 and sign in.

## First-time setup
1. PostgreSQL running; `backend/.env` has `DATABASE_URL` and `SECRET_KEY` (copy `backend/.env.example`).
2. `cd backend && .venv\Scripts\flask.exe db upgrade`
3. Create an administrator: `flask create-admin` (prompts for a password, min 10 characters).
4. `frontend/.env.local` has `BACKEND_URL=http://127.0.0.1:5000`.

## Who can do what
| Role | Access |
|---|---|
| admin (administrator) | everything, including wardens & admins, settings and the audit log |
| staff (warden) | students, rooms, Wi-Fi, complaints, fees, announcements; not accounts, settings or audit log |
| student | only `/portal` and their own data (`/api/v1/me/*`) |

Students sign in with their Student ID or email and a password the administrator sets
(Students page → "Portal login"). They can change it after signing in.

Administrators add wardens on the **Wardens & admins** page (deactivate instead of delete; the last
active administrator cannot be locked out). The first administrator is created with `flask create-admin`.

## Security measures implemented
- Passwords hashed (Werkzeug scrypt); never returned by the API or written to the audit log.
- Session cookie: HttpOnly, SameSite=Lax, Secure in production, 8-hour lifetime, rotated at login.
- CSRF token required on every POST/PUT/PATCH/DELETE.
- Every `/api/v1` route denies by default; public routes are only health, login and session status.
- Login lockout: 5 failed attempts per IP+username → 15 minutes. Same error for unknown user and wrong password.
- Server-side validation on every field; database CHECK/UNIQUE/FOREIGN KEY constraints as a second layer.
- Security headers (nosniff, frame deny, CSP, no-store) on API responses; 1 MB request limit; CORS limited to the frontend origin.
- Payments store only a method label and a receipt reference — never card data.
- Audit log records who did what (sign-ins, changes, payments).

## Known limits (be honest before going live)
- **Wi-Fi usage/bandwidth and router control are not connected.** The schema (`network_usage_records.source`)
  is ready for a MikroTik integration; until then the UI shows no live numbers.
- Login lockout is kept in memory: it resets when the server restarts and is per-process.
  With several server processes use a shared store (e.g. Redis).
- Run behind HTTPS in production (`APP_ENV=production` makes the cookie Secure and requires `SECRET_KEY`).
  Use a production WSGI server (e.g. waitress or gunicorn), not `python run.py`.
- No email/SMS delivery: notifications are in-app only.
- Back up the PostgreSQL database regularly (`pg_dump`).

## Tests
```
cd backend
.venv\Scripts\python.exe -m pytest -q
```
Tests use the `hostelnet_test` database (wiped on each run), never your real data.
