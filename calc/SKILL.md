---
name: calc
description: Deterministic math toolkit for arithmetic, symbolic algebra, calculus, matrices, statistics, unit/base conversion, number theory, and equation solving (x, y, z). Use when asked to calculate expressions, simplify/expand/factor, differentiate, integrate, take limits/series, do matrix math, solve equations or systems, compute statistics/regression, convert units or number bases, or factorize numbers.
---

# Calc Skill

Local, deterministic math calculator and solver. It combines a safe stdlib
arithmetic evaluator with SymPy-backed symbolic algebra, calculus, matrices,
statistics, and a solver that returns exact values, numeric approximations,
and a substitution check.

## When to use

- Arithmetic / scientific expressions (`eval`)
- Equations and simultaneous systems for `x, y, z` (`solve`)
- Symbolic algebra: simplify, expand, factor (`simplify`, `expand`, `factor`)
- Calculus: derivative, integral, limit, Taylor series (`diff`, `integrate`,
  `limit`, `series`)
- Linear algebra: determinant, inverse, transpose, rank, RREF, trace, multiply,
  add, eigenvalues/eigenvectors (`matrix`)
- Descriptive statistics and linear regression (`stats`, `regression`)
- Unit conversion and number base conversion (`convert`, `base`)
- Prime factorization / primality (`factorize`)

## Setup

Run commands from this skill directory (`calc/`). Python 3.10+.

- `eval` works with the Python standard library only.
- All SymPy-backed commands need SymPy:

```bash
pip install -r requirements.txt   # sympy>=1.12
```

## Rules

1. Use the script for non-trivial arithmetic and for every equation, calculus,
   matrix, statistics, or conversion task — do not compute in your head.
2. Copy the input exactly; do not silently change signs or coefficients.
3. Build the final answer from the script's JSON (`result`, `solutions`,
   `numeric`, `verified`, `exact`). Respect `verified` and `solution_count`.
4. Show short readable steps (setup, rule used, substitution), then confirm
   with the tool result.
5. Report precision honestly: use exact/fractional output when present;
   otherwise state the decimal is rounded (`--digits`, default 12 significant
   digits). Angles for trig are radians.
6. If the tool reports an error or no solution, say so — never invent a result.

## Commands

### Arithmetic — `eval`

```bash
python scripts/calc.py eval "2 + 3 * (4 - 1)"
python scripts/calc.py eval "sqrt(2) * sin(pi/2)"
python scripts/calc.py eval "1/3 + 1/6"
python scripts/calc.py eval "2^10"
```

- Operators: `+ - * / // % **` (and `^` as exponent), unary `+/-`, parentheses.
- Constants: `pi`, `e`, `tau`.
- Functions: `sqrt`, `cbrt`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`,
  `atan2`, `sinh`, `cosh`, `tanh`, `exp`, `log`, `ln`, `log10`, `log2`, `abs`,
  `fabs`, `floor`, `ceil`, `round`, `trunc`, `min`, `max`, `pow`, `hypot`,
  `gcd`, `lcm`, `isqrt`, `degrees`, `radians`, `comb`, `perm`, `factorial`.
- Returns `result` and `exact` (fraction) when the expression is rational.

### Equations and systems — `solve`

Separate equations with `;` or newlines. Implicit multiplication (`2x`) and
`^` powers are supported. Use `--var x,y,z` to fix variables (optional).

```bash
python scripts/calc.py solve "2x + 3y - z = 5; x - y + z = 1; 3x + y + 2z = 4"
python scripts/calc.py solve "2x + 3y = 12; x - y = 1" --var x,y
python scripts/calc.py solve "x^2 - 5x + 6 = 0"
python scripts/calc.py solve "x^2 + y^2 = 25; y = x + 1" --var x,y
```

Returns `solution_count`, exact `solutions`, rounded `numeric`, `verified`,
and `residuals`. `solution_count: 0` means no solution found.

### Symbolic algebra

```bash
python scripts/calc.py simplify "sin(x)^2 + cos(x)^2"
python scripts/calc.py expand "(x+1)^3"
python scripts/calc.py factor "x^2 - 5x + 6"
```

### Calculus

```bash
python scripts/calc.py diff "x^3 + sin(x)"
python scripts/calc.py diff "x^3" --at 2
python scripts/calc.py integrate "x^2"
python scripts/calc.py integrate "x^2" --from 0 --to 3
python scripts/calc.py limit "sin(x)/x" --to 0
python scripts/calc.py limit "1/x" --to 0 --dir +
python scripts/calc.py series "exp(x)" --order 5
```

- `diff`: `--var` (auto if one variable), `--order`, `--at` to evaluate.
- `integrate`: `--var`; use both `--from` and `--to` for a definite integral.
- `limit`: `--to` accepts values or `oo`/`-oo`; `--dir` is `+`, `-`, or `+-`.
- `series`: `--at` (default `0`), `--order` (default `6`).

### Matrices — `matrix OP MATRIX [MATRIX2]`

Matrix input: rows as `"1,2;3,4"` or JSON `"[[1,2],[3,4]]"`. Entries may be
fractions or symbolic.

```bash
python scripts/calc.py matrix det "1,2;3,4"
python scripts/calc.py matrix inv "1,2;3,4"
python scripts/calc.py matrix transpose "1,2,3;4,5,6"
python scripts/calc.py matrix rank "1,2;2,4"
python scripts/calc.py matrix rref "1,2;2,4"
python scripts/calc.py matrix trace "1,2;3,4"
python scripts/calc.py matrix mul "1,2;3,4" "5,6;7,8"
python scripts/calc.py matrix add "1,2;3,4" "5,6;7,8"
python scripts/calc.py matrix eigen "2,0;0,3"
```

### Statistics and regression

```bash
python scripts/calc.py stats "1, 2, 3, 4, 5"
python scripts/calc.py regression "1,2; 2,4; 3,5"
```

- `stats`: count, sum, mean, median, modes, min, max, range, population/sample
  variance and stdev, q1/q3/iqr (n >= 2).
- `regression`: least-squares line `y = slope*x + intercept`, `r`, `r_squared`.

### Unit conversion — `convert VALUE FROM TO`

```bash
python scripts/calc.py convert 100 celsius fahrenheit
python scripts/calc.py convert 1 km m
python scripts/calc.py convert 1 gib mib
python scripts/calc.py convert 60 mph "km/h"
python scripts/calc.py convert 1 acre m2
```

Supported categories and sample units:

| Category | Units |
| --- | --- |
| length | `m, km, cm, mm, um, nm, mi, yd, ft, in, nmi` |
| mass | `kg, g, mg, ug, t, ton, lb, oz, st` |
| temperature | `c/celsius, f/fahrenheit, k/kelvin` |
| time | `ms, us, ns, s, min, h, day, week, year` |
| data | `bit, byte/b, kb, mb, gb, tb, kib, mib, gib, tib` |
| area | `m2, km2, cm2, mm2, ha, acre, ft2, yd2, mi2` |
| volume | `ml, l, m3, cm3, gal, qt, pt, cup, floz, tbsp, tsp, impgal` |
| speed | `m/s, km/h, kph, mph, knot, ft/s` |
| energy | `j, kj, mj, cal, kcal, wh, kwh, btu, ev` |
| pressure | `pa, kpa, mpa, bar, mbar, atm, psi, mmhg, torr` |
| angle | `rad, deg, grad, turn` |

Notes: `gal`/`qt`/`pt`/`cup`/`floz` are US measures; `kb`=1000 bytes while
`kib`=1024 bytes; `ton` is the metric tonne (1000 kg).

### Number bases — `base VALUE [--from BASE] [--to BASE]`

```bash
python scripts/calc.py base 255 --to hex
python scripts/calc.py base 0xff
python scripts/calc.py base 1010 --from 2 --to 10
```

- Accepts `0x`, `0b`, `0o` prefixes, bases `2..36`, or names `bin/oct/dec/hex`.
- Without `--to`, returns decimal, binary, octal, and hex; with `--to`,
  returns one result (`0x`/`0b`/`0o` prefixed for 16/2/8).

### Number theory — `factorize N`

```bash
python scripts/calc.py factorize 360
```

Returns `is_prime`, prime `factors` map, and a readable `expression`
(`"2^3 * 3^2 * 5"`). Positive integers up to `10^18`.

## Answer format

1. **Answer** — final value/solution, clearly labeled.
2. **How** — brief steps or rule used.
3. **Check** — substitution/residual result, `verified`, or cross-check.
4. **Note** — rounding, units, radians/degrees, domain assumptions, or
   "no solution".

## Error handling

| Error message | Meaning / action |
| --- | --- |
| `sympy is required for ...` | Run `pip install -r requirements.txt` |
| `unknown name: ...` | In `eval`, use `pi`/`e`/`tau` or numeric literals only |
| `unknown function: ...` | Use one of the listed eval functions |
| `cannot parse expression ...` | Check syntax, parentheses, `=` count, `;` separators |
| `specify --var ...` | Expression has multiple variables; pass `--var x` |
| `matrix is singular` | No inverse (determinant 0) |
| `cannot convert ...` | Units belong to different categories |
| `solution_count: 0` | No solution found; state that instead of guessing |

## Accuracy notes

- `eval` refuses attribute access, imports, and non-numeric literals; exponent
  and factorial sizes are capped.
- Numeric output is rounded to `--digits` significant digits (default 12);
  floating-point inputs are binary approximations.
- `solve` uses SymPy; `verified` confirms exact substitution into the input
  equations. Complex or symbolic solutions stay as strings in `numeric`.
- `stats` uses population/sample formulas from Python's `statistics`; sample
  values are `null` for a single data point.
- Everything runs locally and deterministically for the same input and version.

## Files

- `scripts/calc.py` — CLI with all subcommands.
- `requirements.txt` — `sympy>=1.12` (needed for all commands except `eval`).
