# Astro assets

## `cities.jsonl.gz`

Compact offline city database for `scripts/astro.py` worldwide lookup.

- **Source**: GeoNames dump files (`cities15000.zip`, `countryInfo.txt`,
  `admin1CodesASCII.txt`) from https://download.geonames.org/export/dump/
- **Coverage**: ~34,300 cities with population > 15,000 (GeoNames
  `cities15000`), including lat/lon, IANA timezone, country, admin1, population,
  and alternate names (Thai, local languages, common exonyms).
- **License**: GeoNames data is licensed under Creative Commons Attribution
  4.0 (https://creativecommons.org/licenses/by/4.0/). Attribution:
  "Geographical data from GeoNames (geonames.org), CC BY 4.0."
- **Format**: one JSON object per line, gzip-compressed. Fields:
  `id` (GeoNames id), `name`, `ascii`, `country` (ISO2), `country_name`,
  `admin1`, `lat`, `lon`, `tz`, `pop`, `alts` (alternate names).

Rebuild from fresh GeoNames dumps:

```bash
python scripts/build_cities.py
# or from a local directory containing the three dump files:
python scripts/build_cities.py --source-dir /path/to/geonames --out assets/cities.jsonl.gz
```

Places smaller than the database threshold (or missing timezones) are not
included; use `scripts/astro_cli.py` with explicit `--lat`, `--lon`, `--tz`.
