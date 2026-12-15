# Hostel WiFi System

A Python and SQLite project for managing hostel rooms, students, and connected WiFi devices.

## Project Structure

```text
hostel-wifi/
├── app.py                  # Application entry script (currently a status placeholder)
├── database.py             # SQLite schema creation and migration script
├── hostel.db               # SQLite database file generated/updated by database.py
└── templates/              # Web UI template placeholders
    ├── - dashboard.html
    ├── login.html
    └── static/
        └── css/
```

## Requirements

- Python 3.x (uses only the Python standard library: `sqlite3`, `pathlib`)

## Database Setup

Run `database.py` to create or migrate `hostel.db`:

```bash
python database.py
```

Running `create_database()` performs the following steps with `PRAGMA foreign_keys = ON`:

1. Creates the `rooms` table (`id`, unique `room_number`).
2. Backfills `rooms` from any existing `room_number` values in `students` or `devices`.
3. Creates or rebuilds `students` (`id`, `name`, `room_number`, unique `username`) and `devices` (`id`, `device_name`, `room_number`, `status` defaulting to `'Offline'`) with foreign-key references to `rooms(room_number)` (`ON UPDATE CASCADE`, `ON DELETE RESTRICT`).
4. Creates indexes `idx_students_room_number` and `idx_devices_room_number` on `room_number`.

## Running the App

```bash
python app.py
```

> **Note:** `app.py` and the HTML files under `templates/` are currently placeholders while the web application is being built.
