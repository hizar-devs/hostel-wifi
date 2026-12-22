"""Server-side input validation. Browser input is never trusted.

Usage:
    payload = Payload(get_json_object(), partial=(request.method == "PATCH"))
    name = payload.string("fullName", "Full name", min_len=2, max_len=120)
    payload.raise_if_errors()   # 422 with every field error at once

For PATCH (partial=True) a missing field returns MISSING and is not an error.
"""

import ipaddress
import re
from datetime import date
from decimal import Decimal, InvalidOperation

from flask import request

from app.errors import ApiError


class _Missing:
    def __bool__(self) -> bool:
        return False

    def __repr__(self) -> str:
        return "MISSING"


MISSING = _Missing()


def get_json_object() -> dict:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ApiError("Request body must be a JSON object.", 400)
    return data


def is_private_ipv4(value: str) -> bool:
    try:
        address = ipaddress.IPv4Address(value)
    except ValueError:
        return False
    return any(
        address in ipaddress.IPv4Network(network)
        for network in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
    )


class Payload:
    def __init__(self, data: dict, partial: bool = False):
        self.data = data
        self.partial = partial
        self.errors: dict[str, str] = {}

    def _raw(self, field: str, label: str, required: bool):
        if field not in self.data or self.data[field] is None:
            if self.partial:
                return MISSING
            if required:
                self.errors[field] = f"{label} is required."
            return MISSING
        return self.data[field]

    def string(self, field: str, label: str, *, required: bool = True, min_len: int = 1,
               max_len: int = 255, pattern: str | None = None, pattern_message: str | None = None):
        value = self._raw(field, label, required)
        if value is MISSING:
            return MISSING
        if not isinstance(value, str):
            self.errors[field] = f"{label} must be text."
            return MISSING
        value = value.strip()
        if not value:
            if required:
                self.errors[field] = f"{label} is required."
                return MISSING
            return ""
        if len(value) < min_len or len(value) > max_len:
            self.errors[field] = f"{label} must be between {min_len} and {max_len} characters."
            return MISSING
        if pattern and not re.fullmatch(pattern, value):
            self.errors[field] = pattern_message or f"{label} has an invalid format."
            return MISSING
        return value

    def integer(self, field: str, label: str, *, min_value: int, max_value: int, required: bool = True):
        value = self._raw(field, label, required)
        if value is MISSING:
            return MISSING
        # Accept 3 or "3" (HTML forms send text); reject 3.5, True, "abc".
        if isinstance(value, bool):
            value = None
        elif isinstance(value, str) and re.fullmatch(r"\d+", value.strip()):
            value = int(value.strip())
        if not isinstance(value, int):
            self.errors[field] = f"{label} must be a whole number."
            return MISSING
        if value < min_value or value > max_value:
            self.errors[field] = f"{label} must be between {min_value} and {max_value}."
            return MISSING
        return value

    def choice(self, field: str, label: str, choices: tuple[str, ...], *, required: bool = True):
        value = self._raw(field, label, required)
        if value is MISSING:
            return MISSING
        if value not in choices:
            self.errors[field] = f"{label} must be one of: {', '.join(choices)}."
            return MISSING
        return value

    def date(self, field: str, label: str, *, required: bool = True):
        value = self._raw(field, label, required)
        if value is MISSING:
            return MISSING
        if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value.strip()):
            self.errors[field] = f"{label} must be a date in YYYY-MM-DD format."
            return MISSING
        try:
            return date.fromisoformat(value.strip())
        except ValueError:
            self.errors[field] = f"{label} is not a real calendar date."
            return MISSING

    def money(self, field: str, label: str, *, required: bool = True, max_value: int = 1_000_000):
        """A positive amount with at most 2 decimals, returned as Decimal."""
        value = self._raw(field, label, required)
        if value is MISSING:
            return MISSING
        if isinstance(value, bool) or not isinstance(value, (int, float, str)):
            self.errors[field] = f"{label} must be a number."
            return MISSING
        try:
            amount = Decimal(str(value).strip())
        except InvalidOperation:
            self.errors[field] = f"{label} must be a number."
            return MISSING
        if not amount.is_finite() or amount != amount.quantize(Decimal("0.01")):
            self.errors[field] = f"{label} can have at most 2 decimal places."
            return MISSING
        if amount <= 0 or amount > max_value:
            self.errors[field] = f"{label} must be greater than 0 and at most {max_value}."
            return MISSING
        return amount

    def boolean(self, field: str, label: str, *, required: bool = True):
        value = self._raw(field, label, required)
        if value is MISSING:
            return MISSING
        if not isinstance(value, bool):
            self.errors[field] = f"{label} must be true or false."
            return MISSING
        return value

    def add_error(self, field: str, message: str) -> None:
        self.errors.setdefault(field, message)

    def raise_if_errors(self) -> None:
        if self.errors:
            raise ApiError("Please correct the highlighted fields.", 422, {"fields": self.errors})


# Shared field rules (mirroring the frontend forms).
CODE_PATTERN = r"[A-Za-z0-9-]+"
ROOM_NUMBER_PATTERN = r"[A-Za-z0-9-]{2,12}"
WIFI_USERNAME_PATTERN = r"[a-zA-Z0-9._-]{3,32}"
EMAIL_PATTERN = r"[^\s@]+@[^\s@]+\.[^\s@]{2,}"


def valid_phone(value: str) -> bool:
    digits = re.sub(r"\D", "", value)
    return 7 <= len(digits) <= 15 and re.fullmatch(r"[0-9+()\-\s]+", value) is not None
