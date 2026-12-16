"""Development entry point: python run.py

Starts the Flask development server. Not for production use.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# Load backend/.env (git-ignored) before the app reads its configuration.
load_dotenv(Path(__file__).resolve().parent / ".env")

from app import create_app  # noqa: E402  (must run after load_dotenv)

app = create_app()


if __name__ == "__main__":
    app.run(
        host=os.environ.get("FLASK_HOST", "127.0.0.1"),
        port=int(os.environ.get("FLASK_PORT", "5000")),
        debug=app.config["DEBUG"],
    )
