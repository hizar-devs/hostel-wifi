import sqlite3

from flask import Flask, redirect, render_template, request, session, url_for

from database import DB_PATH, create_database

app = Flask(__name__)
app.secret_key = "hostel_wifi_secret_key"

# Admin login details
ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "12345"


def query(sql):
    with sqlite3.connect(DB_PATH) as connection:
        connection.row_factory = sqlite3.Row
        return connection.execute(sql).fetchall()


@app.route("/")
def home():
    return redirect(url_for("login"))


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username", "")
        password = request.form.get("password", "")

        if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
            session["admin"] = username
            return redirect(url_for("dashboard"))

        return render_template("login.html", error="Invalid username or password")

    return render_template("login.html")


@app.route("/dashboard")
def dashboard():
    if "admin" not in session:
        return redirect(url_for("login"))

    return render_template(
        "dashboard.html",
        rooms=query("SELECT room_number FROM rooms ORDER BY room_number"),
        students=query("SELECT name, room_number, username FROM students ORDER BY room_number, name"),
        devices=query("SELECT device_name, room_number, status FROM devices ORDER BY room_number, device_name"),
    )


@app.route("/logout")
def logout():
    session.pop("admin", None)
    return redirect(url_for("login"))


if __name__ == "__main__":
    create_database()
    app.run(debug=True)
