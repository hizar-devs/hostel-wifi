
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "hostel.db"


def create_database():
    with sqlite3.connect(DB_PATH) as connection:
        connection.execute("PRAGMA foreign_keys = ON")

        connection.execute("""
        CREATE TABLE IF NOT EXISTS rooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            room_number TEXT NOT NULL UNIQUE
        )
        """)

        connection.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            room_number TEXT NOT NULL,
            username TEXT NOT NULL UNIQUE,
            FOREIGN KEY (room_number)
                REFERENCES rooms(room_number)
                ON UPDATE CASCADE
                ON DELETE RESTRICT
        )
        """)

        connection.execute("""
        CREATE TABLE IF NOT EXISTS devices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            device_name TEXT NOT NULL,
            room_number TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Offline',
            FOREIGN KEY (room_number)
                REFERENCES rooms(room_number)
                ON UPDATE CASCADE
                ON DELETE RESTRICT
        )
        """)

        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_students_room_number "
            "ON students(room_number)"
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_devices_room_number "
            "ON devices(room_number)"
        )

    print("Database created successfully!")


if __name__ == "__main__":
    create_database()
