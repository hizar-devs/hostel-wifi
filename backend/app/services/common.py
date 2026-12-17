"""Shared database helpers used by the API routes."""

import re

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.errors import ApiError
from app.extensions import db
from app.models import Floor


def commit_or_conflict(message: str = "This change conflicts with existing data.") -> None:
    """Commit the transaction; turn database rule violations into HTTP 409."""
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise ApiError(message, 409) from None


def get_or_create_floor(number: int) -> Floor:
    floor = db.session.scalar(select(Floor).where(Floor.number == number))
    if floor is None:
        floor = Floor(number=number)
        db.session.add(floor)
        db.session.flush()
    return floor


def next_code(model, column, prefix: str, width: int = 3) -> str:
    """Next public ID such as WIFI-011, based on the highest existing number."""
    highest = 0
    for code in db.session.scalars(select(column).where(column.like(f"{prefix}-%"))):
        match = re.fullmatch(rf"{re.escape(prefix)}-(\d+)", code)
        if match:
            highest = max(highest, int(match.group(1)))
    return f"{prefix}-{highest + 1:0{width}d}"


def not_found(entity: str, identifier: str) -> ApiError:
    return ApiError(f"{entity} '{identifier}' was not found.", 404)


def count_where(model, *conditions) -> int:
    return db.session.scalar(select(func.count()).select_from(model).where(*conditions)) or 0
