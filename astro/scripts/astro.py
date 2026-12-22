from __future__ import annotations

import difflib
import functools
import gzip
import json
import re
import sys
import unicodedata
from pathlib import Path

# Ensure sibling modules can be imported regardless of cwd
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bazi
import vedic
import western
import human_design

SKILL_DIR = Path(__file__).resolve().parent.parent
CITIES_DB = SKILL_DIR / "assets" / "cities.jsonl.gz"

# Built-in city lookup (Thai & English) — always checked first for backward
# compatibility and Thai aliases (e.g. "กทม" which is not in GeoNames).
CITIES: dict[str, tuple[float, float, str]] = {
    # Southern Thailand
    "ยะลา": (6.5411, 101.2813, "Asia/Bangkok"),
    "yala": (6.5411, 101.2813, "Asia/Bangkok"),
    "ปัตตานี": (6.8695, 101.2501, "Asia/Bangkok"),
    "pattani": (6.8695, 101.2501, "Asia/Bangkok"),
    "นราธิวาส": (6.4255, 101.8253, "Asia/Bangkok"),
    "narathiwat": (6.4255, 101.8253, "Asia/Bangkok"),
    "สงขลา": (7.1898, 100.5954, "Asia/Bangkok"),
    "songkhla": (7.1898, 100.5954, "Asia/Bangkok"),
    "หาดใหญ่": (7.0084, 100.4767, "Asia/Bangkok"),
    "hat yai": (7.0084, 100.4767, "Asia/Bangkok"),
    "hatyai": (7.0084, 100.4767, "Asia/Bangkok"),
    "ภูเก็ต": (7.8804, 98.3923, "Asia/Bangkok"),
    "phuket": (7.8804, 98.3923, "Asia/Bangkok"),
    "สุราษฎร์ธานี": (9.1382, 99.3217, "Asia/Bangkok"),
    "surat thani": (9.1382, 99.3217, "Asia/Bangkok"),
    "นครศรีธรรมราช": (8.4304, 99.9631, "Asia/Bangkok"),
    "nakhon si thammarat": (8.4304, 99.9631, "Asia/Bangkok"),
    # Central & North & Isan
    "กรุงเทพ": (13.7563, 100.5018, "Asia/Bangkok"),
    "กรุงเทพมหานคร": (13.7563, 100.5018, "Asia/Bangkok"),
    "กทม": (13.7563, 100.5018, "Asia/Bangkok"),
    "bangkok": (13.7563, 100.5018, "Asia/Bangkok"),
    "เชียงใหม่": (18.7883, 98.9853, "Asia/Bangkok"),
    "chiang mai": (18.7883, 98.9853, "Asia/Bangkok"),
    "เชียงราย": (19.9105, 99.8406, "Asia/Bangkok"),
    "chiang rai": (19.9105, 99.8406, "Asia/Bangkok"),
    "ขอนแก่น": (16.4322, 102.8236, "Asia/Bangkok"),
    "khon kaen": (16.4322, 102.8236, "Asia/Bangkok"),
    "โคราช": (14.9799, 102.0978, "Asia/Bangkok"),
    "นครราชสีมา": (14.9799, 102.0978, "Asia/Bangkok"),
    "korat": (14.9799, 102.0978, "Asia/Bangkok"),
    "ชลบุรี": (13.3611, 100.9847, "Asia/Bangkok"),
    "พัทยา": (12.9236, 100.8825, "Asia/Bangkok"),
    "pattaya": (12.9236, 100.8825, "Asia/Bangkok"),
}

# Common country nicknames/aliases (lowercase) -> ISO2 code.
COUNTRY_ALIASES: dict[str, str] = {
    "uk": "GB",
    "u.k.": "GB",
    "britain": "GB",
    "great britain": "GB",
    "england": "GB",
    "scotland": "GB",
    "wales": "GB",
    "northern ireland": "GB",
    "usa": "US",
    "u.s.": "US",
    "u.s.a.": "US",
    "united states": "US",
    "united states of america": "US",
    "america": "US",
    "uae": "AE",
    "united arab emirates": "AE",
    "south korea": "KR",
    "korea": "KR",
    "north korea": "KP",
    "russia": "RU",
    "czechia": "CZ",
    "czech republic": "CZ",
    "thailand": "TH",
    "ประเทศไทย": "TH",
    "ไทย": "TH",
    "ญี่ปุ่น": "JP",
    "อเมริกา": "US",
    "อังกฤษ": "GB",
    "ฝรั่งเศส": "FR",
    "เยอรมนี": "DE",
    "จีน": "CN",
    "เกาหลีใต้": "KR",
    "อินเดีย": "IN",
    "ออสเตรเลีย": "AU",
    "มาเลเซีย": "MY",
    "สิงคโปร์": "SG",
    "ลาว": "LA",
    "เวียดนาม": "VN",
    "พม่า": "MM",
    "กัมพูชา": "KH",
    "อินโดนีเซีย": "ID",
    "ฟิลิปปินส์": "PH",
}


def _norm(text: str) -> str:
    return " ".join(unicodedata.normalize("NFC", text).strip().lower().split())


def _fold(text: str) -> str:
    """Casefold + strip Latin diacritics, without breaking Thai combining marks."""
    if any("\u0e00" <= ch <= "\u0e7f" for ch in text):
        return _norm(text)
    decomposed = unicodedata.normalize("NFKD", text)
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return _norm(stripped)


def _variants(text: str) -> set[str]:
    return {v for v in (_norm(text), _fold(text)) if v}


@functools.lru_cache(maxsize=1)
def _load_city_db() -> tuple[list[dict], dict[str, list[dict]], list[str]]:
    records: list[dict] = []
    index: dict[str, list[dict]] = {}
    if not CITIES_DB.exists():
        return records, index, []
    with gzip.open(CITIES_DB, "rt", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            record = json.loads(line)
            records.append(record)
            local_keys: set[str] = set()
            for name in [record.get("name", ""), record.get("ascii", ""), *record.get("alts", [])]:
                local_keys |= _variants(name)
            for key in local_keys:
                index.setdefault(key, []).append(record)
    search_keys = sorted(index.keys())
    return records, index, search_keys


def _matches_qualifier(record: dict, qualifier: str) -> bool:
    q_variants = _variants(qualifier)
    country_code = (record.get("country") or "").casefold()
    if country_code and country_code in q_variants:
        return True
    iso_alias = COUNTRY_ALIASES.get(_norm(qualifier))
    if iso_alias and iso_alias == country_code.upper():
        return True
    country_names = _variants(record.get("country_name") or "")
    if q_variants & country_names:
        return True
    admin1_names = _variants(record.get("admin1") or "")
    if q_variants & admin1_names:
        return True
    return False


def _format_place(record: dict) -> str:
    parts = [record.get("name") or record.get("ascii") or "?"]
    if record.get("admin1"):
        parts.append(record["admin1"])
    if record.get("country_name"):
        parts.append(record["country_name"])
    return ", ".join(parts)


def _dedupe(records: list[dict]) -> list[dict]:
    seen: set[str] = set()
    out: list[dict] = []
    for r in records:
        rid = str(r.get("id", id(r)))
        if rid in seen:
            continue
        seen.add(rid)
        out.append(r)
    return out


def find_city(query: str) -> dict:
    """Resolve 'City' or 'City, State/Country' to a GeoNames city record."""
    parts = [p.strip() for p in query.split(",") if p.strip()]
    if not parts:
        raise ValueError("empty city name")
    city_part, qualifiers = parts[0], parts[1:]
    records, index, search_keys = _load_city_db()
    if not records:
        raise ValueError(
            "city database not found (assets/cities.jsonl.gz); "
            "run scripts/build_cities.py or use scripts/astro_cli.py with coordinates"
        )

    # Allow direct GeoNames id lookup.
    if query.strip().isdigit():
        for r in records:
            if str(r.get("id")) == query.strip():
                return r

    candidates: list[dict] = []
    for key in _variants(city_part):
        candidates.extend(index.get(key, []))
    candidates = _dedupe(candidates)

    if not candidates:
        prefix_source = _fold(city_part)
        if len(prefix_source) >= 3:
            matched: list[dict] = []
            for key in search_keys:
                if key.startswith(prefix_source):
                    matched.extend(index[key])
            candidates = _dedupe(matched)
        candidates = sorted(candidates, key=lambda r: r.get("pop", 0), reverse=True)

    if candidates and qualifiers:
        filtered = [
            r
            for r in candidates
            if all(_matches_qualifier(r, q) for q in qualifiers)
        ]
        if not filtered:
            sample = sorted(candidates, key=lambda r: r.get("pop", 0), reverse=True)[:5]
            names = "; ".join(_format_place(r) for r in sample)
            raise ValueError(
                f"No match for '{query}'. Matching cities found: {names}. "
                "Use 'City, State, Country' qualifiers or exact coordinates via astro_cli.py."
            )
        candidates = filtered

    if candidates:
        candidates.sort(key=lambda r: r.get("pop", 0), reverse=True)
        return candidates[0]

    # Not found: offer close-name suggestions.
    suggestions: list[str] = []
    for query_variant in (_fold(city_part), _norm(city_part)):
        close = difflib.get_close_matches(query_variant, search_keys, n=4, cutoff=0.72)
        for key in close:
            for r in sorted(index.get(key, []), key=lambda x: x.get("pop", 0), reverse=True)[:1]:
                label = _format_place(r)
                if label not in suggestions:
                    suggestions.append(label)
        if suggestions:
            break
    hint = f" Did you mean: {'; '.join(suggestions[:4])}?" if suggestions else ""
    raise ValueError(
        f"Unknown place '{query}'.{hint} "
        "Try 'City, State, Country', a larger nearby city, or use scripts/astro_cli.py "
        "with explicit --lat/--lon/--tz."
    )


def parse_date(s: str) -> str:
    """Accept YYYY-MM-DD, DD/MM/YYYY, D/M/YYYY."""
    s = s.strip()
    if re.fullmatch(r"\d{4}-\d{1,2}-\d{1,2}", s):
        y, m, d = map(int, s.split("-"))
        return f"{y:04d}-{m:02d}-{d:02d}"
    if re.fullmatch(r"\d{1,2}/\d{1,2}/\d{4}", s):
        d, m, y = map(int, s.split("/"))
        return f"{y:04d}-{m:02d}-{d:02d}"
    if re.fullmatch(r"\d{1,2}-\d{1,2}-\d{4}", s):
        d, m, y = map(int, s.split("-"))
        return f"{y:04d}-{m:02d}-{d:02d}"
    raise ValueError(f"Unsupported date format: {s!r} (use 8/8/1992 or 1992-08-08)")


def parse_time_and_city(rest: list[str]) -> tuple[str, str]:
    """Parse flexible time args like ['16', '49', 'ยะลา'] or ['16:49', 'Tokyo, Japan']."""
    if not rest:
        raise ValueError("Missing time and city")

    # Case 1: HH:MM or HH.MM as single token
    if re.fullmatch(r"\d{1,2}[:.]\d{2}", rest[0]):
        h, m = map(int, re.split(r"[:.]", rest[0]))
        city = " ".join(rest[1:]).strip()
        return f"{h:02d}:{m:02d}", city

    # Case 2: HH MM as two tokens
    if len(rest) >= 2 and re.fullmatch(r"\d{1,2}", rest[0]) and re.fullmatch(r"\d{1,2}", rest[1]):
        h, m = int(rest[0]), int(rest[1])
        city = " ".join(rest[2:]).strip()
        return f"{h:02d}:{m:02d}", city

    raise ValueError(f"Unsupported time format: {' '.join(rest)!r} (use '16 49' or '16:49')")


def main() -> None:
    if len(sys.argv) < 4:
        print("Usage:")
        print("  python scripts/astro.py 1992-08-08 16:49 yala")
        print("  python scripts/astro.py 8/8/1992 16 49 ยะลา")
        print("  python scripts/astro.py 1990-01-01 12:00 'Tokyo, Japan'")
        print("  python scripts/astro.py 1990-01-01 12:00 'London, UK'")
        print("  python scripts/astro.py 1990-01-01 12:00 'Springfield, Illinois'")
        sys.exit(1)

    date_iso = parse_date(sys.argv[1])
    time_hm, city_raw = parse_time_and_city(sys.argv[2:])
    if not city_raw:
        print("Error: Missing city/place")
        sys.exit(1)

    city_key = _norm(city_raw)
    place: dict | None = None
    if city_key in CITIES:
        lat, lon, tz = CITIES[city_key]
        place = {"name": city_raw, "source": "builtin"}
    else:
        try:
            record = find_city(city_raw)
        except ValueError as exc:
            print(f"Error: {exc}")
            sys.exit(1)
        lat, lon, tz = record["lat"], record["lon"], record["tz"]
        place = {
            "name": record["name"],
            "admin1": record.get("admin1", ""),
            "country": record.get("country_name", ""),
            "country_code": record.get("country", ""),
            "lat": lat,
            "lon": lon,
            "timezone": tz,
            "population": record.get("pop", 0),
            "source": "geonames",
        }

    dt_str = f"{date_iso} {time_hm}"

    result = {
        "input": {
            "datetime": dt_str,
            "city": city_raw,
            "place": place,
            "lat": lat,
            "lon": lon,
            "tz": tz,
        },
        "sections": {},
    }

    for key, fn in [
        ("bazi", bazi.calculate),
        ("vedic", vedic.calculate),
        ("western", western.calculate),
        ("human_design", human_design.calculate),
    ]:
        try:
            result["sections"][key] = fn(dt_str, tz, lat, lon)
        except Exception as exc:
            result["sections"][key] = {
                "error": str(exc),
                "hint": "Check if pyswisseph and tzdata are installed (pip install -r requirements.txt).",
            }

    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
