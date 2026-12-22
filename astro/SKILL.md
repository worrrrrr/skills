---
name: astro
description: Astrology chart calculator and report assistant for Bazi (Four Pillars), Vedic (Jyotish), Western natal charts, and Human Design. Use for birth-chart calculation, structured reports, and data-grounded interpretation from birth date, time, and place.
---

# Astro Skill

Local, deterministic astrology calculator backed by the Swiss Ephemeris
(`pyswisseph`). It computes chart data as JSON and leaves interpretation to the
assistant, clearly separated from the raw calculations.

## When to use

- Bazi / Four Pillars of Destiny (year, month, day, hour pillars)
- Vedic / Jyotish basics (sidereal planets, nakshatra + pada, Ascendant)
- Western natal chart basics (tropical planets, Placidus houses, angles)
- Human Design bodygraph activations (type, authority, profile, channels)
- Combined multi-system report for one birth moment

## Setup

Run commands from this skill directory (`astro/`). Python 3.10+.

```bash
pip install -r requirements.txt   # pyswisseph>=2.10.3, tzdata>=2024.1
```

- `pyswisseph` is required by both CLIs (Vedic, Western, and Human Design import
  it at module load).
- `tzdata` is required on Windows and in minimal containers for IANA timezone
  lookup (for example `Asia/Bangkok`).

## Required inputs

- **Birth date and time**: `YYYY-MM-DD HH:MM` (24-hour local time)
- **Timezone**: IANA name, e.g. `Asia/Bangkok`
- **Latitude and longitude**: decimal degrees, north/east positive
- **Optional**: system preference, question focus

Input rules:

- If time is unknown, say so and warn that Ascendant/MC, houses, the Bazi hour
  pillar, and Human Design details may be unreliable. Never invent a birth time.
- `scripts/astro.py` accepts flexible dates (`1992-08-08`, `8/8/1992`,
  `8-8-1992`), flexible times (`16:49`, `16 49`), and **worldwide** place names:
  - Built-in Thai/English aliases are checked first (for example `ยะลา`,
    `yala`, `กทม`, `กรุงเทพ`, `bangkok`, `เชียงใหม่`, `chiang mai`, `ภูเก็ต`,
    `phuket`, `หาดใหญ่`, `hat yai`, `ขอนแก่น`, `khon kaen`, `โคราช`, `korat`,
    `พัทยา`).
  - Any other place is resolved from the bundled GeoNames city database
    (`assets/cities.jsonl.gz`, ~34,000 cities worldwide with population
    > 15,000): English/local/Thai alternate names, IANA timezone, country,
    and admin1 are matched automatically. Examples: `Tokyo, Japan`,
    `London, UK`, `London, Canada`, `New York`, `Springfield, Illinois`,
    `โตเกียว`, `ซิดนีย์`.
  - Format: `City` or `City, State/Country` to disambiguate. Qualifiers match
    country ISO code/name/common alias (`UK`, `USA`, `England`, `ไทย`, etc.) or
    admin1 name (`Ontario`, `Illinois`). Without qualifiers, the match with the
    highest population is chosen and the resolved place is reported in
    `input.place`; verify it is the right one.
  - A GeoNames numeric id (e.g. `1609350`) also works as a query.
- For settlements missing from the database (small villages below 15,000
  people) or when the resolved city is wrong, use `scripts/astro_cli.py` with
  explicit coordinates and IANA timezone; confirm uncertain locations with the
  user rather than guessing.

## Commands

### Explicit coordinates — `scripts/astro_cli.py`

Subcommands: `western`, `bazi`, `vedic`, `human-design`, `report`.
All take the same flags: `--datetime`, `--tz`, `--lat`, `--lon`.

```bash
python scripts/astro_cli.py western      --datetime "1990-01-01 12:00" --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
python scripts/astro_cli.py bazi         --datetime "1990-01-01 12:00" --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
python scripts/astro_cli.py vedic        --datetime "1990-01-01 12:00" --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
python scripts/astro_cli.py human-design --datetime "1990-01-01 12:00" --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
python scripts/astro_cli.py report       --datetime "1990-01-01 12:00" --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
```

`report` returns `{"input": {...}, "sections": {"bazi", "vedic", "western",
"human_design"}}`; a failing section contains `{"error": ..., "hint": ...}`
instead of aborting the whole report.

### City shortcut — `scripts/astro.py`

Runs all four systems at once and resolves the birthplace automatically
(built-in Thai aliases + worldwide GeoNames city database):

```bash
python scripts/astro.py 8/8/1992 16 49 ยะลา
python scripts/astro.py 1992-08-08 16:49 yala
python scripts/astro.py 1990-01-01 12:00 "Tokyo, Japan"
python scripts/astro.py 1990-01-01 12:00 "London, UK"
python scripts/astro.py 1990-01-01 12:00 "Springfield, Illinois"
```

`input.place` reports the matched place (name, admin1, country, country_code,
lat, lon, timezone, population, source). If a lookup fails, the error lists
close matches or matching cities to qualify; then fall back to
`scripts/astro_cli.py`.

## What each system returns

| System | Method | Key fields |
| --- | --- | --- |
| `western` | Tropical zodiac, Placidus houses, Swiss Ephemeris | `bodies` (Sun-Pluto: longitude, sign, degree_in_sign, formatted, speed), `angles` (Ascendant, MC), `cusps` (12 house cusps) |
| `vedic` | Sidereal zodiac, Lahiri ayanamsa | `bodies` (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Rahu, Ketu: longitude, sign, degree_in_sign, nakshatra, nakshatra_index, pada), `Ascendant` |
| `bazi` | Four Pillars, True Solar Time correction (LMT + Equation of Time) | `pillars` (year/month/day/hour as stem+branch), `pillars_detail` (stem, branch, animal), `true_solar_time`, `solar_time_correction`, `sun_longitude`, `method` |
| `human-design` | Tropical bodies at birth (personality) and at 88° solar arc before birth (design, found by bisection) | `summary` (type, authority, profile, profile_name, incarnation_cross), `centers` (defined/undefined), `channels`, `active_gates`, `personality`, `design`, `design_datetime_local` |

Bazi details: year boundary at Li Chun (Sun longitude 315°) and month pillars
from solar longitude when Swiss Ephemeris is available (otherwise approximate
calendar dates); day and hour pillars use True Solar Time with civil-midnight
day boundary.

## Output format

Return a readable report (or JSON when asked) with three clearly separated
parts:

1. **Calculated chart data** — placements, pillars, type/profile, etc. Keep
   numbers and labels exactly as produced by the script.
2. **Interpretation** — explain placements grounded only in that data. Use an
   educational, reflective tone; present tendencies rather than certainties;
   do not invent placements, aspects, or dashas that the script did not output.
3. **Caveats / assumptions** — birth time accuracy, unknown time, timezone,
   coordinates, missing features.

## Accuracy notes

- Western, Vedic, and Human Design use the Swiss Ephemeris (`pyswisseph`).
- Vedic is Lahiri sidereal only; no divisional charts, dashas, or house cusps.
- Western uses Placidus; high-latitude charts may have distorted houses.
- Bazi Earthly Branch animal labels use the year/month/day/hour branch mapping;
  Bazi's approximate fallback (no `pyswisseph`) applies only when
  `bazi.calculate` is called directly without `swisseph`.
- Human Design design activation is computed from the exact 88° solar arc by
  bisection; type/authority/channels are derived from defined gates/channels.
- Latitude/longitude errors affect Ascendant, MC, house cusps, and the Bazi hour
  pillar; timezone/DST errors can shift every placement.
- City lookup uses the bundled GeoNames-derived database (population > 15,000);
  coordinates are city-center approximations. Small/birth-village locations
  should use exact coordinates via `scripts/astro_cli.py`. GeoNames data is
  CC BY 4.0 — see `assets/README.md`.
- Outputs are for educational and reflective purposes, not medical, legal, or
  financial advice.

## Troubleshooting

- `No time zone found with key ...` -> install `tzdata`
  (`pip install -r requirements.txt`).
- `No module named 'swisseph'` -> install `pyswisseph` (`pip install -r
  requirements.txt`).
- `Unsupported date/time format` from `astro.py` -> use the formats above.
- `Unknown place ...` or `No match for ...` from `astro.py` -> qualify with
  `City, State, Country`, try a nearby larger city, or switch to
  `astro_cli.py` with explicit `--lat`, `--lon`, `--tz`.
- Per-section `error` in `report` -> show the hint and continue with the
  remaining sections; do not fabricate the failed system's data.

## Files

- `scripts/astro_cli.py` — CLI with explicit coordinates and subcommands.
- `scripts/astro.py` — city shortcut CLI (Thai aliases + worldwide city
  lookup, all systems).
- `scripts/build_cities.py` — rebuilds `assets/cities.jsonl.gz` from GeoNames.
- `assets/cities.jsonl.gz` — bundled offline GeoNames city database
  (~34,300 cities; see `assets/README.md` for source/license).
- `scripts/common.py` — date/time parsing, Julian day, sign helpers.
- `scripts/bazi.py`, `scripts/vedic.py`, `scripts/western.py`,
  `scripts/human_design.py` — calculation modules.
- `requirements.txt` — `pyswisseph>=2.10.3`, `tzdata>=2024.1`.
