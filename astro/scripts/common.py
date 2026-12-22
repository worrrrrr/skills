from __future__ import annotations

from datetime import datetime, timezone
from zoneinfo import ZoneInfo

SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio",
    "Sagittarius", "Capricorn", "Aquarius", "Pisces",
]


def parse_local(dt_str: str, tz: str) -> datetime:
    """Parse datetime string and attach/convert to timezone."""
    dt = datetime.fromisoformat(dt_str)
    zone = ZoneInfo(tz)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=zone)
    return dt.astimezone(zone)


def julian_day(dt: datetime) -> float:
    """Julian Day from aware datetime. Converts to UTC internally."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt = dt.astimezone(timezone.utc)

    y = dt.year
    m = dt.month
    if m <= 2:
        y -= 1
        m += 12

    a = y // 100
    b = 2 - a + a // 4
    day_fraction = (
        dt.day
        + (dt.hour + dt.minute / 60.0 + dt.second / 3600.0) / 24.0
    )

    return (
        int(365.25 * (y + 4716))
        + int(30.6001 * (m + 1))
        + day_fraction
        + b
        - 1524.5
    )


def sign_name(lon: float) -> str:
    return SIGNS[int((lon % 360) // 30)]


def deg_in_sign(lon: float) -> float:
    return lon % 30


def format_deg(lon: float) -> str:
    lon = lon % 360
    return f"{sign_name(lon)} {deg_in_sign(lon):.2f}°"