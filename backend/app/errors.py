"""Consistent JSON error responses for the whole API.

Error shape:
    {"status": "error", "error": {"code": 404, "message": "...", "details": {...}}}
"""

from flask import Flask, current_app, jsonify
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    """Raise from routes/services for expected errors (e.g. failed validation)."""

    def __init__(self, message: str, status_code: int = 400, details: dict | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.details = details


def error_response(status_code: int, message: str, details: dict | None = None):
    payload: dict = {"status": "error", "error": {"code": status_code, "message": message}}
    if details:
        payload["error"]["details"] = details
    return jsonify(payload), status_code


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError):
        return error_response(error.status_code, error.message, error.details)

    @app.errorhandler(HTTPException)
    def handle_http_exception(error: HTTPException):
        response = error_response(error.code or 500, error.description or error.name)
        # Keep headers such as "Allow" on 405 responses.
        json_response, status = response
        for key, value in error.get_headers():
            if key.lower() != "content-type":
                json_response.headers[key] = value
        return json_response, status

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception):
        # Log full details on the server; never send internals to the client.
        current_app.logger.exception("Unhandled error: %s", type(error).__name__)
        return error_response(500, "An unexpected error occurred.")
