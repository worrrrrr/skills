from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone

from common import parse_local, julian_day

try:
    import swisseph as swe
except Exception:
    swe = None

STEMS = "甲乙丙丁戊己庚辛壬癸"
BRANCHES = "子丑寅卯辰巳午未申酉戌亥"
BRANCH_NAMES = [
    "Zi (Rat)", "Chou (Ox)", "Yin (Tiger)", "Mao (Rabbit)",
    "Chen (Dragon)", "Si (Snake)", "Wu (Horse)", "Wei (Goat)",
    "Shen (Monkey)", "You (Rooster)", "Xu (Dog)", "Hai (Pig)",
]


def _jdn_local_date(dt: datetime) -> int:
    d = datetime(dt.year, dt.month, dt.day, 12, tzinfo=timezone.utc)
    return int(julian_day(d) + 0.5)


def _equation_of_time_minutes(dt: datetime) -> float:
    """Approximate Equation of Time in minutes."""
    n = dt.timetuple().tm_yday
    b = math.radians((360.0 / 365.0) * (n - 81))
    return 9.87 * math.sin(2 * b) - 7.53 * math.cos(b) - 1.5 * math.sin(b)


def _true_solar_time(dt: datetime, lon: float) -> tuple[datetime, float, float]:
    """Return (true_solar_dt, lmt_offset_min, eot_min)."""
    tz_offset_hours = dt.utcoffset().total_seconds() / 3600.0 if dt.utcoffset() else 0.0
    standard_meridian = tz_offset_hours * 15.0
    lmt_offset_min = (lon - standard_meridian) * 4.0
    eot_min = _equation_of_time_minutes(dt)
    total_offset_min = lmt_offset_min + eot_min
    tst_dt = dt + timedelta(minutes=total_offset_min)
    return tst_dt, lmt_offset_min, eot_min


def _sun_lon(jd: float) -> float:
    return swe.calc_ut(jd, swe.SUN, swe.FLG_SWIEPH)[0][0] % 360.0


def _approx_month_branch(dt: datetime) -> int:
    md = (dt.month, dt.day)
    if (2, 4) <= md < (3, 6):
        return 2
    if (3, 6) <= md < (4, 5):
        return 3
    if (4, 5) <= md < (5, 6):
        return 4
    if (5, 6) <= md < (6, 6):
        return 5
    if (6, 6) <= md < (7, 7):
        return 6
    if (7, 7) <= md < (8, 8):
        return 7
    if (8, 8) <= md < (9, 8):
        return 8
    if (9, 8) <= md < (10, 8):
        return 9
    if (10, 8) <= md < (11, 7):
        return 10
    if (11, 7) <= md < (12, 7):
        return 11
    if (12, 7) <= md or md < (1, 6):
        return 0
    return 1


def calculate(dt_str: str, tz: str, lat: float, lon: float) -> dict:
    dt = parse_local(dt_str, tz)
    jd = julian_day(dt)
    tst_dt, lmt_min, eot_min = _true_solar_time(dt, lon)

    # Year & Month pillar using exact Solar Longitude (Li Chun = 315°)
    year = dt.year
    year_boundary_method = "approximate Li Chun Feb 4"
    month_method = "approximate"
    month_branch = None
    sun_lon = None

    if swe is not None:
        sun_lon = _sun_lon(jd)
        # Before Li Chun (315°), if we're in Jan/Feb (sun_lon < 315 and sun_lon >= 270)
        if 270.0 <= sun_lon < 315.0:
            year -= 1
        year_boundary_method = "exact solar longitude (Li Chun = 315°)"
        offset = (sun_lon - 315.0) % 360.0
        month_branch = (2 + int(offset // 30.0)) % 12
        month_method = "exact solar longitude (Jie Qi)"
    else:
        if (dt.month, dt.day) < (2, 4):
            year -= 1
        month_branch = _approx_month_branch(dt)

    year_stem = (year - 4) % 10
    year_branch = (year - 4) % 12
    month_stem = (year_stem * 2 + month_branch) % 10

    # Day pillar (based on True Solar Time date)
    jdn = _jdn_local_date(tst_dt)
    day_index = (jdn + 49) % 60
    day_stem = day_index % 10
    day_branch = day_index % 12

    # Hour pillar (based on True Solar Time)
    hour_branch = ((tst_dt.hour + 1) // 2) % 12
    hour_stem = (day_stem * 2 + hour_branch) % 10

    return {
        "system": "bazi",
        "datetime_local": dt.isoformat(),
        "true_solar_time": tst_dt.isoformat(),
        "timezone": tz,
        "solar_time_correction": {
            "lmt_offset_min": round(lmt_min, 2),
            "eot_min": round(eot_min, 2),
            "total_offset_min": round(lmt_min + eot_min, 2),
        },
        "sun_longitude": round(sun_lon, 4) if sun_lon is not None else None,
        "method": {
            "year_boundary": year_boundary_method,
            "month": month_method,
            "day_boundary": "civil midnight (True Solar Time)",
            "hour": "True Solar Time",
        },
        "pillars": {
            "year": STEMS[year_stem] + BRANCHES[year_branch],
            "month": STEMS[month_stem] + BRANCHES[month_branch],
            "day": STEMS[day_stem] + BRANCHES[day_branch],
            "hour": STEMS[hour_stem] + BRANCHES[hour_branch],
        },
        "pillars_detail": {
            "year": {"stem": STEMS[year_stem], "branch": BRANCHES[year_branch], "animal": BRANCH_NAMES[year_branch]},
            "month": {"stem": STEMS[month_stem], "branch": BRANCHES[month_branch], "animal": BRANCH_NAMES[month_branch]},
            "day": {"stem": STEMS[day_stem], "branch": BRANCHES[day_branch], "animal": BRANCH_NAMES[day_branch]},
            "hour": {"stem": STEMS[hour_stem], "branch": BRANCHES[hour_branch], "animal": BRANCH_NAMES[hour_branch]},
        },
    }