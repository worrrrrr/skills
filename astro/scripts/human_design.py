from __future__ import annotations

from collections import deque
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from common import parse_local, julian_day

import swisseph as swe

GATE_ORDER = [
    41, 19, 13, 49, 30, 55, 37, 63,
    22, 36, 25, 17, 21, 51, 42, 3,
    27, 24, 2, 23, 8, 20, 16, 35,
    45, 12, 15, 52, 39, 53, 62, 56,
    31, 33, 7, 4, 29, 59, 40, 64,
    47, 6, 46, 18, 48, 57, 32, 50,
    28, 44, 1, 43, 14, 34, 9, 5,
    26, 11, 10, 58, 38, 54, 61, 60,
]

GATE_START = 302.0
GATE_SIZE = 360.0 / 64.0
LINE_SIZE = GATE_SIZE / 6.0

ALL_CENTERS = [
    "Head",
    "Ajna",
    "Throat",
    "G",
    "Heart",
    "Spleen",
    "Solar Plexus",
    "Sacral",
    "Root",
]

MOTOR_CENTERS = {"Sacral", "Solar Plexus", "Heart", "Root"}

CHANNELS = [
    (64, 47, "Head", "Ajna", "Abstraction"),
    (61, 24, "Head", "Ajna", "Awareness"),
    (63, 4, "Head", "Ajna", "Logic"),
    (17, 62, "Ajna", "Throat", "Acceptance"),
    (43, 23, "Ajna", "Throat", "Structuring"),
    (11, 56, "Ajna", "Throat", "Curiosity"),
    (16, 48, "Throat", "Spleen", "The Wavelength"),
    (20, 57, "Throat", "Spleen", "The Brainwave"),
    (20, 34, "Throat", "Sacral", "Charisma"),
    (20, 10, "Throat", "G", "Awakening"),
    (31, 7, "Throat", "G", "The Alpha"),
    (8, 1, "Throat", "G", "Inspiration"),
    (33, 13, "Throat", "G", "The Prodigal"),
    (45, 21, "Throat", "Heart", "Money"),
    (35, 36, "Throat", "Solar Plexus", "Transitoriness"),
    (12, 22, "Throat", "Solar Plexus", "Openness"),
    (10, 57, "G", "Spleen", "Perfected Form"),
    (10, 34, "G", "Sacral", "Exploration"),
    (25, 51, "G", "Heart", "Initiation"),
    (15, 5, "G", "Sacral", "Rhythm"),
    (2, 14, "G", "Sacral", "The Beat"),
    (46, 29, "G", "Sacral", "Discovery"),
    (26, 44, "Heart", "Spleen", "Surrender"),
    (40, 37, "Heart", "Solar Plexus", "Community"),
    (57, 34, "Spleen", "Sacral", "Power"),
    (50, 27, "Spleen", "Sacral", "Preservation"),
    (32, 54, "Spleen", "Root", "Transformation"),
    (28, 38, "Spleen", "Root", "Struggle"),
    (18, 58, "Spleen", "Root", "Judgment"),
    (59, 6, "Sacral", "Solar Plexus", "Intimacy"),
    (42, 53, "Sacral", "Root", "Maturation"),
    (3, 60, "Sacral", "Root", "Mutation"),
    (9, 52, "Sacral", "Root", "Concentration"),
    (49, 19, "Solar Plexus", "Root", "Synthesis"),
    (55, 39, "Solar Plexus", "Root", "Emoting"),
    (30, 41, "Solar Plexus", "Root", "Recognition"),
]

PROFILE_NAMES = {
    "1/3": "Investigator / Martyr",
    "1/4": "Investigator / Opportunist",
    "2/4": "Hermit / Opportunist",
    "2/5": "Hermit / Heretic",
    "3/5": "Martyr / Heretic",
    "3/6": "Martyr / Role Model",
    "4/6": "Opportunist / Role Model",
    "4/1": "Opportunist / Investigator",
    "5/1": "Heretic / Investigator",
    "5/2": "Heretic / Hermit",
    "6/2": "Role Model / Hermit",
    "6/3": "Role Model / Martyr",
}


def gate_line(longitude: float) -> dict:
    lon = longitude % 360.0
    offset = (lon - GATE_START) % 360.0
    gate_idx = int(offset // GATE_SIZE) % 64
    within_gate = offset % GATE_SIZE
    line = int(within_gate // LINE_SIZE) + 1
    return {
        "gate": GATE_ORDER[gate_idx],
        "line": line,
        "gate_line": f"{GATE_ORDER[gate_idx]}.{line}",
    }


def _sun_lon(jd: float) -> float:
    xx, _ = swe.calc_ut(jd, swe.SUN, swe.FLG_SWIEPH)
    return xx[0] % 360.0


def _wrap_diff_deg(a: float, b: float) -> float:
    return (a - b + 180.0) % 360.0 - 180.0


def _find_design_jd(birth_jd: float, target_arc: float = 88.0) -> float:
    natal_sun_lon = _sun_lon(birth_jd)
    target_sun_lon = (natal_sun_lon - target_arc) % 360.0

    low_jd = birth_jd - 95.0
    high_jd = birth_jd - 82.0

    for _ in range(60):
        mid_jd = 0.5 * (low_jd + high_jd)
        diff = _wrap_diff_deg(_sun_lon(mid_jd), target_sun_lon)
        if abs(diff) < 1e-6:
            return mid_jd
        if diff < 0:
            low_jd = mid_jd
        else:
            high_jd = mid_jd

    return 0.5 * (low_jd + high_jd)


def _jd_to_local_iso(jd: float, tz: str) -> str:
    year, month, day, hour_float = swe.revjul(jd)
    hour = int(hour_float)
    minute_float = (hour_float - hour) * 60.0
    minute = int(minute_float)
    second_float = (minute_float - minute) * 60.0
    second = int(second_float)
    microsecond = int(round((second_float - second) * 1_000_000))
    if microsecond >= 1_000_000:
        microsecond -= 1_000_000
        second += 1
    dt_utc = datetime(
        year, month, day, hour, minute, min(second, 59), microsecond, tzinfo=timezone.utc
    )
    return dt_utc.astimezone(ZoneInfo(tz)).isoformat()


def _activation(jd: float, pid: int, offset: float = 0.0) -> dict:
    xx, _ = swe.calc_ut(jd, pid, swe.FLG_SWIEPH)
    lon = (xx[0] + offset) % 360.0
    return {"longitude": round(lon, 4), **gate_line(lon)}


def _is_motor_to_throat(defined_channels: list[dict]) -> bool:
    adj: dict[str, set[str]] = {c: set() for c in ALL_CENTERS}
    for ch in defined_channels:
        ca, cb = ch["centers"]
        adj[ca].add(cb)
        adj[cb].add(ca)

    for motor in MOTOR_CENTERS:
        visited = {motor}
        queue = deque([motor])
        while queue:
            curr = queue.popleft()
            if curr == "Throat":
                return True
            for nxt in adj[curr]:
                if nxt not in visited:
                    visited.add(nxt)
                    queue.append(nxt)
    return False


def _determine_type(defined_centers: set[str], motor_to_throat: bool) -> str:
    if not defined_centers:
        return "Reflector"
    sacral_defined = "Sacral" in defined_centers
    if sacral_defined and motor_to_throat:
        return "Manifesting Generator"
    if sacral_defined:
        return "Generator"
    if motor_to_throat:
        return "Manifestor"
    return "Projector"


def _determine_authority(defined_centers: set[str], hd_type: str) -> str:
    if hd_type == "Reflector":
        return "Lunar (No Inner Authority)"
    if "Solar Plexus" in defined_centers:
        return "Emotional (Solar Plexus)"
    if "Sacral" in defined_centers:
        return "Sacral"
    if "Spleen" in defined_centers:
        return "Splenic"
    if "Heart" in defined_centers:
        return "Ego (Heart)"
    if "G" in defined_centers:
        return "Self-Projected (G Center)"
    return "Mental / Environmental (No Inner Authority)"


def _determine_cross_angle(p_line: int, d_line: int) -> str:
    if (p_line, d_line) == (4, 1):
        return "Juxtaposition Cross"
    if p_line in (1, 2, 3, 4) and d_line in (3, 4, 5, 6):
        return "Right Angle Cross"
    return "Left Angle Cross"


def calculate(dt_str: str, tz: str, lat: float, lon: float) -> dict:
    dt = parse_local(dt_str, tz)
    birth_jd = julian_day(dt)

    design_jd = _find_design_jd(birth_jd, target_arc=88.0)
    design_dt_iso = _jd_to_local_iso(design_jd, tz)
    actual_arc = (_sun_lon(birth_jd) - _sun_lon(design_jd)) % 360.0

    bodies = {
        "Sun": (swe.SUN, 0.0),
        "Earth": (swe.SUN, 180.0),
        "Moon": (swe.MOON, 0.0),
        "North Node": (swe.TRUE_NODE, 0.0),
        "South Node": (swe.TRUE_NODE, 180.0),
        "Mercury": (swe.MERCURY, 0.0),
        "Venus": (swe.VENUS, 0.0),
        "Mars": (swe.MARS, 0.0),
        "Jupiter": (swe.JUPITER, 0.0),
        "Saturn": (swe.SATURN, 0.0),
        "Uranus": (swe.URANUS, 0.0),
        "Neptune": (swe.NEPTUNE, 0.0),
        "Pluto": (swe.PLUTO, 0.0),
    }

    personality = {}
    design = {}
    active_gates: set[int] = set()

    for name, (pid, offset) in bodies.items():
        p_act = _activation(birth_jd, pid, offset)
        d_act = _activation(design_jd, pid, offset)
        personality[name] = p_act
        design[name] = d_act
        active_gates.add(p_act["gate"])
        active_gates.add(d_act["gate"])

    defined_channels = []
    defined_centers: set[str] = set()
    for ga, gb, ca, cb, ch_name in CHANNELS:
        if ga in active_gates and gb in active_gates:
            defined_channels.append({
                "gates": f"{ga}-{gb}",
                "name": ch_name,
                "centers": [ca, cb],
            })
            defined_centers.add(ca)
            defined_centers.add(cb)

    motor_to_throat = _is_motor_to_throat(defined_channels)
    hd_type = _determine_type(defined_centers, motor_to_throat)
    authority = _determine_authority(defined_centers, hd_type)

    p_sun = personality["Sun"]
    p_earth = personality["Earth"]
    d_sun = design["Sun"]
    d_earth = design["Earth"]

    profile_code = f"{p_sun['line']}/{d_sun['line']}"
    cross_angle = _determine_cross_angle(p_sun["line"], d_sun["line"])

    return {
        "system": "human-design",
        "zodiac": "tropical",
        "datetime_local": dt.isoformat(),
        "timezone": tz,
        "design_datetime_local": design_dt_iso,
        "design_solar_arc_deg": round(actual_arc, 6),
        "method_note": "Design activation calculated via 88° solar arc (bisection).",
        "summary": {
            "type": hd_type,
            "authority": authority,
            "profile": profile_code,
            "profile_name": PROFILE_NAMES.get(profile_code, "Unknown"),
            "incarnation_cross": {
                "angle": cross_angle,
                "gates": f"{p_sun['gate']}/{p_earth['gate']} | {d_sun['gate']}/{d_earth['gate']}",
                "personality_sun": p_sun["gate_line"],
                "personality_earth": p_earth["gate_line"],
                "design_sun": d_sun["gate_line"],
                "design_earth": d_earth["gate_line"],
            },
        },
        "centers": {
            "defined": sorted(defined_centers),
            "undefined": sorted(set(ALL_CENTERS) - defined_centers),
        },
        "channels": defined_channels,
        "active_gates": sorted(active_gates),
        "personality": personality,
        "design": design,
    }