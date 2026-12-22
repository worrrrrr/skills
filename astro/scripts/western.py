from __future__ import annotations

from common import parse_local, julian_day, format_deg, sign_name, deg_in_sign

import swisseph as swe

PLANETS = {
    "Sun": swe.SUN,
    "Moon": swe.MOON,
    "Mercury": swe.MERCURY,
    "Venus": swe.VENUS,
    "Mars": swe.MARS,
    "Jupiter": swe.JUPITER,
    "Saturn": swe.SATURN,
    "Uranus": swe.URANUS,
    "Neptune": swe.NEPTUNE,
    "Pluto": swe.PLUTO,
}


def calculate(dt_str: str, tz: str, lat: float, lon: float) -> dict:
    dt = parse_local(dt_str, tz)
    jd = julian_day(dt)

    flags = swe.FLG_SWIEPH | swe.FLG_SPEED
    bodies = {}

    for name, pid in PLANETS.items():
        xx, _ = swe.calc_ut(jd, pid, flags)
        longitude = xx[0] % 360
        bodies[name] = {
            "longitude": round(longitude, 4),
            "sign": sign_name(longitude),
            "degree_in_sign": round(deg_in_sign(longitude), 4),
            "formatted": format_deg(longitude),
            "speed": round(xx[3], 4),
        }

    cusps, ascmc = swe.houses(jd, lat, lon, b"P")
    asc = ascmc[0] % 360
    mc = ascmc[1] % 360

    return {
        "system": "western",
        "zodiac": "tropical",
        "house_system": "Placidus",
        "datetime_local": dt.isoformat(),
        "timezone": tz,
        "latitude": lat,
        "longitude": lon,
        "angles": {
            "Ascendant": {
                "longitude": round(asc, 4),
                "sign": sign_name(asc),
                "formatted": format_deg(asc),
            },
            "MC": {
                "longitude": round(mc, 4),
                "sign": sign_name(mc),
                "formatted": format_deg(mc),
            },
        },
        "cusps": [round(c % 360, 4) for c in cusps],
        "bodies": bodies,
    }