"""Consistent success responses: {"status": "success", "data": ..., "meta": ...}."""

from flask import jsonify


def ok(data=None, status_code: int = 200, meta: dict | None = None, message: str | None = None):
    payload: dict = {"status": "success", "data": data}
    if meta is not None:
        payload["meta"] = meta
    if message:
        payload["message"] = message
    return jsonify(payload), status_code
