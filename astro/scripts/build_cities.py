#!/usr/bin/env python3
"""Build assets/cities.jsonl.gz from GeoNames dump files.

Default behavior downloads the current GeoNames dumps (cities15000,
countryInfo, admin1CodesASCII) and writes a compact JSONL gzip file used by
astro.py for worldwide city lookup.

Usage:
  python scripts/build_cities.py
  python scripts/build_cities.py --source-dir /path/to/geonames --out assets/cities.jsonl.gz
"""
from __future__ import annotations

import argparse
import gzip
import io
import json
import tempfile
import urllib.request
import zipfile
from pathlib import Path

BASE_URL = "https://download.geonames.org/export/dump/"
FILES = {
    "cities15000.txt": "cities15000.zip",
    "countryInfo.txt": "countryInfo.txt",
    "admin1CodesASCII.txt": "admin1CodesASCII.txt",
}
MAX_ALT_LEN = 80
MAX_ALTS: int | None = None


def _download(name: str, dest: Path) -> Path:
    url = BASE_URL + FILES[name]
    print(f"Downloading {url}")
    req = urllib.request.Request(url, headers={"User-Agent": "astro-skill-city-builder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = resp.read()
    if FILES[name].endswith(".zip"):
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            with zf.open(name) as src, open(dest, "wb") as out:
                out.write(src.read())
    else:
        dest.write_bytes(data)
    return dest


def _ensure_sources(source_dir: Path | None) -> Path:
    if source_dir is not None:
        return source_dir
    tmp = Path(tempfile.mkdtemp(prefix="geonames_"))
    for name in FILES:
        _download(name, tmp / name)
    return tmp


def _load_countries(path: Path) -> dict[str, dict[str, str]]:
    countries: dict[str, dict[str, str]] = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.startswith("#") or not line.strip():
                continue
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 5:
                continue
            iso2, iso3, name = cols[0].strip(), cols[1].strip(), cols[4].strip()
            if not iso2:
                continue
            countries[iso2] = {"iso3": iso3, "name": name}
    return countries


def _load_admin1(path: Path) -> dict[str, str]:
    admin1: dict[str, str] = {}
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            cols = line.rstrip("\n").split("\t")
            if len(cols) >= 2:
                admin1[cols[0].strip()] = cols[1].strip()
    return admin1


def _clean_alts(raw: str, name: str, ascii_name: str) -> list[str]:
    seen = {name.casefold(), ascii_name.casefold(), ""}
    alts: list[str] = []
    for alt in raw.split(","):
        alt = " ".join(alt.split())
        if not alt or len(alt) > MAX_ALT_LEN:
            continue
        key = alt.casefold()
        if key in seen:
            continue
        seen.add(key)
        alts.append(alt)
        if MAX_ALTS is not None and len(alts) >= MAX_ALTS:
            break
    return alts


def build(source_dir: Path, out_path: Path) -> int:
    countries = _load_countries(source_dir / "countryInfo.txt")
    admin1 = _load_admin1(source_dir / "admin1CodesASCII.txt")

    count = 0
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(source_dir / "cities15000.txt", encoding="utf-8") as src, gzip.open(
        out_path, "wt", encoding="utf-8", compresslevel=9, newline="\n"
    ) as out:
        for line in src:
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 18:
                continue
            geonameid = cols[0].strip()
            name = cols[1].strip()
            ascii_name = cols[2].strip() or name
            alts_raw = cols[3]
            try:
                lat = round(float(cols[4]), 6)
                lon = round(float(cols[5]), 6)
            except ValueError:
                continue
            country = cols[8].strip()
            admin1_code = cols[10].strip()
            try:
                pop = int(cols[14] or 0)
            except ValueError:
                pop = 0
            tz = cols[17].strip()
            if not tz:
                continue
            country_info = countries.get(country, {})
            record = {
                "id": geonameid,
                "name": name,
                "ascii": ascii_name,
                "country": country,
                "country_name": country_info.get("name", ""),
                "admin1": admin1.get(f"{country}.{admin1_code}", ""),
                "lat": lat,
                "lon": lon,
                "tz": tz,
                "pop": pop,
                "alts": _clean_alts(alts_raw, name, ascii_name),
            }
            out.write(json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n")
            count += 1
    return count


def main() -> None:
    default_out = (
        Path(__file__).resolve().parent.parent / "assets" / "cities.jsonl.gz"
    )
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source-dir",
        type=Path,
        default=None,
        help="Directory containing cities15000.txt, countryInfo.txt, admin1CodesASCII.txt",
    )
    parser.add_argument("--out", type=Path, default=default_out)
    args = parser.parse_args()

    source_dir = _ensure_sources(args.source_dir)
    count = build(source_dir, args.out)
    size_kb = args.out.stat().st_size / 1024
    print(f"Wrote {count} cities to {args.out} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
