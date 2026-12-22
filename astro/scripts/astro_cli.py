from __future__ import annotations

import argparse
import json

import bazi
import vedic
import western
import human_design


def add_common_args(p: argparse.ArgumentParser) -> None:
    p.add_argument("--datetime", required=True, help="YYYY-MM-DD HH:MM")
    p.add_argument("--tz", required=True, help="IANA timezone, e.g. Asia/Bangkok")
    p.add_argument("--lat", required=True, type=float)
    p.add_argument("--lon", required=True, type=float)


def main() -> None:
    parser = argparse.ArgumentParser(prog="astro")
    sub = parser.add_subparsers(dest="command", required=True)

    for name in ["bazi", "vedic", "western", "human-design", "report"]:
        p = sub.add_parser(name)
        add_common_args(p)

    args = parser.parse_args()

    if args.command == "bazi":
        result = bazi.calculate(args.datetime, args.tz, args.lat, args.lon)

    elif args.command == "vedic":
        result = vedic.calculate(args.datetime, args.tz, args.lat, args.lon)

    elif args.command == "western":
        result = western.calculate(args.datetime, args.tz, args.lat, args.lon)

    elif args.command == "human-design":
        result = human_design.calculate(args.datetime, args.tz, args.lat, args.lon)

    elif args.command == "report":
        result = {"input": vars(args), "sections": {}}
        for key, fn in [
            ("bazi", bazi.calculate),
            ("vedic", vedic.calculate),
            ("western", western.calculate),
            ("human_design", human_design.calculate),
        ]:
            try:
                result["sections"][key] = fn(
                    args.datetime, args.tz, args.lat, args.lon
                )
            except Exception as exc:
                result["sections"][key] = {
                    "error": str(exc),
                    "hint": "Install pyswisseph and check birth data.",
                }

    else:
        raise SystemExit("Unknown command")

    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()