from __future__ import annotations

from common import parse_local, julian_day, format_deg, sign_name, deg_in_sign

import swisseph as swe

NAKSHATRAS = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
    "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
    "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha",
    "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha",
    "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
    "Uttara Bhadrapada", "Revati",
]

PLANETS = {
    "Sun": swe.SUN,
    "Moon": swe.MOON,
    "Mercury": swe.MERCURY,
    "Venus": swe.VENUS,
    "Mars": swe.MARS,
    "Jupiter": swe.JUPITER,
    "Saturn": swe.SATURN,
    "Rahu": swe.TRUE_NODE,
}


def nakshatra_info(lon: float) -> dict:
    lon = lon % 360
    size = 360.0 / 27.0
    idx = int(lon // size) % 27
    within = lon % size
    pada = int(within // (size / 4.0)) + 1
    return {
        "nakshatra": NAKSHATRAS[idx],
        "nakshatra_index": idx,
        "pada": pada,
    }


def calculate(dt_str: str, tz: str, lat: float, lon: float) -> dict:
    dt = parse_local(dt_str, tz)
    jd = julian_day(dt)

    swe.set_sid_mode(swe.SIDM_LAHIRI)
    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED

    bodies = {}
    for name, pid in PLANETS.items():
        xx, _ = swe.calc_ut(jd, pid, flags)
        longitude = xx[0] % 360
        info = nakshatra_info(longitude)
        bodies[name] = {
            "longitude": round(longitude, 4),
            "sign": sign_name(longitude),
            "degree_in_sign": round(deg_in_sign(longitude), 4),
            "formatted": format_deg(longitude),
            **info,
        }

    # Ketu
    rahu_lon = bodies["Rahu"]["longitude"]
    ketu_lon = (rahu_lon + 180.0) % 360
    bodies["Ketu"] = {
        "longitude": round(ketu_lon, 4),
        "sign": sign_name(ketu_lon),
        "degree_in_sign": round(deg_in_sign(ketu_lon), 4),
        "formatted": format_deg(ketu_lon),
        **nakshatra_info(ketu_lon),
    }

    asc = None
    try:
        _, ascmc = swe.houses_ex(jd, lat, lon, b"W", swe.FLG_SIDEREAL)
        asc = ascmc[0] % 360
    except Exception:
        asc = None

    result = {
        "system": "vedic",
        "zodiac": "sidereal",
        "ayanamsa": "Lahiri",
        "datetime_local": dt.isoformat(),
        "timezone": tz,
        "latitude": lat,
        "longitude": lon,
        "bodies": bodies,
    }

    if asc is not None:
        result["Ascendant"] = {
            "longitude": round(asc, 4),
            "sign": sign_name(asc),
            "formatted": format_deg(asc),
            **nakshatra_info(asc),
        }

    return result