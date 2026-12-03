
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "hostel.db"


STUDENTS_SCHEMA = """
CREATE TABLE students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    room_number TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    FOREIGN KEY (room_number)
        REFERENCES rooms(room_number)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
)
"""

DEVICES_SCHEMA = """
CREATE TABLE devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_name TEXT NOT NULL,
    room_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Offline',
    FOREIGN KEY (room_number)
        REFERENCES rooms(room_number)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
)
"""


def table_exists(connection, table_name):
    return connection.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
        (table_name,),
    ).fetchone() is not None


def needs_foreign_key(connection, table_name):
    if not table_exists(connection, table_name):
        return True

    schema = connection.execute(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?",
        (table_name,),
    ).fetchone()[0]
    return "FOREIGN KEY" not in schema.upper()


def rebuild_students(connection):
    connection.execute("ALTER TABLE students RENAME TO students_old")
    connection.execute(STUDENTS_SCHEMA)
    connection.execute("""
    INSERT INTO students (id, name, room_number, username)
    SELECT id, name, room_number, username FROM students_old
    """)
    connection.execute("DROP TABLE students_old")


def rebuild_devices(connection):
    connection.execute("ALTER TABLE devices RENAME TO devices_old")
    connection.execute(DEVICES_SCHEMA)
    connection.execute("""
    INSERT INTO devices (id, device_name, room_number, status)
    SELECT id, device_name, room_number, COALESCE(status, 'Offline')
    FROM devices_old
    """)
    connection.execute("DROP TABLE devices_old")


def create_database():
    with sqlite3.connect(DB_PATH) as connection:
        connection.execute("PRAGMA foreign_keys = ON")

        connection.execute("""
        CREATE TABLE IF NOT EXISTS rooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            room_number TEXT NOT NULL UNIQUE
        )
        """)

        for table_name in ("students", "devices"):
            if table_exists(connection, table_name):
                connection.execute(
                    f"INSERT OR IGNORE INTO rooms (room_number) "
                    f"SELECT DISTINCT room_number FROM {table_name} "
                    f"WHERE room_number IS NOT NULL"
                )

        if needs_foreign_key(connection, "students"):
            if table_exists(connection, "students"):
                rebuild_students(connection)
            else:
                connection.execute(STUDENTS_SCHEMA)

        if needs_foreign_key(connection, "devices"):
            if table_exists(connection, "devices"):
                rebuild_devices(connection)
            else:
                connection.execute(DEVICES_SCHEMA)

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
