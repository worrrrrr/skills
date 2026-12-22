#!/usr/bin/env python3
"""Deterministic math calculator, symbolic algebra, and solver (local, no network).

Commands:
  eval       safe arithmetic expression evaluation (stdlib only)
  solve      solve equations / systems (x, y, z, ...)
  simplify   symbolic simplification
  expand     expand products and powers
  factor     factor a polynomial / integer expression
  diff       derivative (and optional value at a point)
  integrate  indefinite or definite integral
  limit      limit of an expression
  series     Taylor/Maclaurin series
  matrix     det, inv, transpose, rank, rref, trace, mul, add, eigen
  stats      descriptive statistics for a list of numbers
  regression least-squares line y = a*x + b
  convert    unit conversion (length, mass, temperature, data, ...)
  base       number base conversion (dec/bin/oct/hex/2..36)
  factorize  prime factorization and primality check

Exit codes: 0 success, 1 error (JSON error object printed to stdout).
"""
from __future__ import annotations

import argparse
import ast
import json
import math
import re
import statistics
import sys
from fractions import Fraction
from functools import lru_cache
from typing import Any

CONSTANTS = {"pi": math.pi, "e": math.e, "tau": math.tau}

FUNCTIONS: dict[str, Any] = {
    "sqrt": math.sqrt,
    "cbrt": lambda x: math.copysign(abs(x) ** (1.0 / 3.0), x),
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "asin": math.asin,
    "acos": math.acos,
    "atan": math.atan,
    "atan2": math.atan2,
    "sinh": math.sinh,
    "cosh": math.cosh,
    "tanh": math.tanh,
    "exp": math.exp,
    "log": lambda x, base=math.e: math.log(x, base),
    "ln": math.log,
    "log10": math.log10,
    "log2": math.log2,
    "abs": abs,
    "fabs": math.fabs,
    "floor": math.floor,
    "ceil": math.ceil,
    "round": round,
    "trunc": math.trunc,
    "min": min,
    "max": max,
    "pow": pow,
    "hypot": math.hypot,
    "gcd": math.gcd,
    "lcm": math.lcm,
    "isqrt": math.isqrt,
    "degrees": math.degrees,
    "radians": math.radians,
    "comb": math.comb,
    "perm": math.perm,
    "factorial": math.factorial,
}

MAX_EXPONENT = 10000
MAX_FACTORIAL = 2000


class CalcError(ValueError):
    pass


def _round_sig(value: float, digits: int) -> int | float:
    if isinstance(value, bool):
        raise CalcError("boolean is not a number")
    if isinstance(value, int) and abs(value) < 10**15:
        return value
    value = float(value)
    if not math.isfinite(value):
        raise CalcError("result is not finite")
    if value == 0:
        return 0
    rounded = float(f"{value:.{digits}g}")
    if rounded.is_integer() and abs(rounded) < 10**15:
        return int(rounded)
    return rounded


# ---------------------------------------------------------------------------
# Safe arithmetic evaluator (stdlib only)
# ---------------------------------------------------------------------------

def _safe_pow(a: Any, b: Any) -> Any:
    if isinstance(b, (int, float)) and abs(b) > MAX_EXPONENT:
        raise CalcError(f"exponent too large (limit {MAX_EXPONENT})")
    result = a**b
    if isinstance(result, complex):
        raise CalcError("result is complex (not a real number)")
    if isinstance(result, float) and not math.isfinite(result):
        raise CalcError("result is not finite")
    return result


def _safe_call(name: str, args: list[Any]) -> Any:
    if name not in FUNCTIONS:
        raise CalcError(f"unknown function: {name}")
    if name == "factorial":
        if len(args) != 1 or not isinstance(args[0], int) or args[0] < 0:
            raise CalcError("factorial expects one non-negative integer")
        if args[0] > MAX_FACTORIAL:
            raise CalcError(f"factorial too large (limit {MAX_FACTORIAL})")
    try:
        return FUNCTIONS[name](*args)
    except CalcError:
        raise
    except (TypeError, ValueError, ZeroDivisionError, OverflowError) as exc:
        raise CalcError(f"{name}(): {exc}") from exc


def _eval_node(node: ast.AST, exact: bool = False) -> Any:
    if isinstance(node, ast.Expression):
        return _eval_node(node.body, exact)
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool) or not isinstance(node.value, (int, float)):
            raise CalcError("only numeric literals are allowed")
        if exact and isinstance(node.value, int):
            return Fraction(node.value)
        return node.value
    if isinstance(node, ast.Name):
        if node.id not in CONSTANTS:
            raise CalcError(f"unknown name: {node.id}")
        if exact:
            raise CalcError("exact mode supports integers only")
        return CONSTANTS[node.id]
    if isinstance(node, ast.UnaryOp):
        operand = _eval_node(node.operand, exact)
        if isinstance(node.op, ast.UAdd):
            return +operand
        if isinstance(node.op, ast.USub):
            return -operand
        raise CalcError("unsupported unary operator")
    if isinstance(node, ast.BinOp):
        left = _eval_node(node.left, exact)
        right = _eval_node(node.right, exact)
        if isinstance(node.op, ast.Add):
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            return left * right
        if isinstance(node.op, ast.Div):
            if right == 0:
                raise CalcError("division by zero")
            return left / right
        if isinstance(node.op, ast.FloorDiv):
            if right == 0:
                raise CalcError("division by zero")
            return left // right
        if isinstance(node.op, ast.Mod):
            if right == 0:
                raise CalcError("modulo by zero")
            return left % right
        if isinstance(node.op, ast.Pow):
            return _safe_pow(left, right)
        raise CalcError("unsupported binary operator")
    if isinstance(node, ast.Call):
        if exact:
            raise CalcError("exact mode supports arithmetic only")
        if not isinstance(node.func, ast.Name):
            raise CalcError("only direct function calls are allowed")
        if node.keywords:
            raise CalcError("keyword arguments are not allowed")
        args = [_eval_node(arg, False) for arg in node.args]
        return _safe_call(node.func.id, args)
    raise CalcError(f"unsupported syntax: {type(node).__name__}")


def _parse_expr(expr: str) -> ast.Expression:
    if not expr.strip():
        raise CalcError("empty expression")
    if len(expr) > 2000:
        raise CalcError("expression too long")
    normalized = expr.replace("^", "**")
    try:
        tree = ast.parse(normalized, mode="eval")
    except SyntaxError as exc:
        raise CalcError(f"syntax error: {exc.msg}") from exc
    return tree


def cmd_eval(args: argparse.Namespace) -> dict:
    tree = _parse_expr(args.expression)
    value = _eval_node(tree, exact=False)
    if isinstance(value, complex) or not isinstance(value, (int, float)):
        raise CalcError("result is not a real number")
    if isinstance(value, float) and not math.isfinite(value):
        raise CalcError("result is not finite")
    result: dict[str, Any] = {
        "expression": args.expression,
        "result": _round_sig(value, args.digits),
    }
    try:
        exact_tree = _parse_expr(args.expression)
        exact_value = _eval_node(exact_tree, exact=True)
        if isinstance(exact_value, Fraction) and exact_value.denominator <= 10**12:
            result["exact"] = (
                str(exact_value.numerator)
                if exact_value.denominator == 1
                else f"{exact_value.numerator}/{exact_value.denominator}"
            )
    except CalcError:
        pass
    return result


# ---------------------------------------------------------------------------
# SymPy helpers
# ---------------------------------------------------------------------------

FORBIDDEN = re.compile(
    r"__|\b(import|eval|exec|open|compile|globals|locals|getattr|setattr|"
    r"delattr|input|breakpoint|lambda|class|def|with|yield|raise)\b"
)


@lru_cache(maxsize=1)
def _sympy_setup():
    try:
        import sympy as sp
        from sympy.parsing.sympy_parser import (
            convert_xor,
            implicit_multiplication_application,
            parse_expr,
            standard_transformations,
        )
    except ImportError as exc:
        raise CalcError(
            "sympy is required for this command (pip install -r requirements.txt)"
        ) from exc
    transformations = standard_transformations + (
        implicit_multiplication_application,
        convert_xor,
    )
    return sp, parse_expr, transformations


def _parse_sympy(text: str, local_dict: dict[str, Any] | None = None):
    _, parse_expr, transformations = _sympy_setup()
    text = str(text).strip()
    if not text:
        raise CalcError("empty expression")
    if len(text) > 2000:
        raise CalcError("expression too long")
    if FORBIDDEN.search(text):
        raise CalcError(f"disallowed token in expression: {text!r}")
    try:
        return parse_expr(
            text,
            local_dict=local_dict or {},
            transformations=transformations,
            evaluate=True,
        )
    except CalcError:
        raise
    except Exception as exc:
        raise CalcError(f"cannot parse expression {text!r}: {exc}") from exc


def _parse_symbol_names(var_arg: str | None) -> list[str]:
    if not var_arg:
        return []
    names = [v.strip() for v in var_arg.split(",") if v.strip()]
    for name in names:
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", name):
            raise CalcError(f"invalid variable name: {name}")
    if len(set(names)) != len(names):
        raise CalcError("duplicate variable names")
    return names


def _pick_var(sp, expr, var_arg: str | None):
    if var_arg:
        names = _parse_symbol_names(var_arg)
        if len(names) != 1:
            raise CalcError("--var must be a single variable name for this command")
        return sp.Symbol(names[0])
    symbols = sorted(expr.free_symbols, key=lambda s: s.name)
    if len(symbols) != 1:
        if not symbols:
            raise CalcError("expression has no variables; specify --var")
        raise CalcError(
            "expression has multiple variables; specify --var (one of: "
            + ", ".join(s.name for s in symbols)
            + ")"
        )
    return symbols[0]


def _numeric_value(sp, expr, digits: int) -> int | float | None:
    try:
        simp = sp.simplify(expr)
        if not simp.is_number or simp.is_real is False:
            return None
        val = complex(sp.N(simp, digits + 6))
        if abs(val.imag) > 1e-12 * max(1.0, abs(val.real)):
            return None
        return _round_sig(val.real, digits)
    except Exception:
        return None


def _expr_json(sp, expr, digits: int, key: str = "exact") -> dict[str, Any]:
    return {
        key: str(expr),
        "numeric": _numeric_value(sp, expr, digits),
        "latex": sp.latex(expr),
    }


# ---------------------------------------------------------------------------
# Solver
# ---------------------------------------------------------------------------

def _split_equations(text: str) -> list[str]:
    parts = re.split(r"[;\n]+", text)
    return [p.strip() for p in parts if p.strip()]


def cmd_solve(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    equations = _split_equations(args.equations)
    if not equations:
        raise CalcError("no equations provided")

    specified_vars = _parse_symbol_names(args.var) if args.var else None
    local_dict: dict[str, Any] = {}
    for v in specified_vars or []:
        local_dict[v] = sp.Symbol(v)

    exprs = []
    for eq in equations:
        if eq.count("=") > 1:
            raise CalcError(f"equation must contain at most one '=': {eq!r}")
        if "=" in eq:
            lhs, rhs = eq.split("=", 1)
            parsed = f"({lhs}) - ({rhs})"
        else:
            parsed = f"({eq})"
        exprs.append(_parse_sympy(parsed, local_dict))

    all_symbols: set[Any] = set()
    for e in exprs:
        all_symbols |= set(e.free_symbols)

    if specified_vars is not None:
        symbols = [sp.Symbol(v) for v in specified_vars]
        extra = all_symbols - set(symbols)
        if extra:
            raise CalcError(
                "equation contains variables not in --var: "
                + ", ".join(sorted(str(s) for s in extra))
            )
    else:
        symbols = sorted(all_symbols, key=lambda s: s.name)
        if not symbols:
            raise CalcError("no variables found in equations")

    try:
        raw_solutions = sp.solve(exprs, symbols, dict=True)
    except Exception as exc:
        raise CalcError(f"solver failed: {exc}") from exc

    solutions: list[dict[str, str]] = []
    numeric: list[dict[str, Any]] = []
    residuals: list[str] = []
    verified = True

    allowed_free = set(symbols)
    for sol in raw_solutions:
        sol_out: dict[str, str] = {}
        num_out: dict[str, Any] = {}
        for var in symbols:
            value = sp.simplify(sol.get(var, var))
            sol_out[var.name] = str(value)
            if value.free_symbols - allowed_free:
                num_out[var.name] = str(value)
                continue
            num = _numeric_value(sp, value, args.digits)
            num_out[var.name] = num if num is not None else str(value)
        solutions.append(sol_out)
        numeric.append(num_out)

        for e in exprs:
            residual = sp.simplify(e.subs(sol))
            residuals.append(str(residual))
            if residual != 0:
                verified = False

    return {
        "equations": equations,
        "variables": [s.name for s in symbols],
        "solution_count": len(solutions),
        "solutions": solutions,
        "numeric": numeric,
        "verified": verified and len(solutions) > 0,
        "residuals": residuals,
    }


# ---------------------------------------------------------------------------
# Symbolic algebra
# ---------------------------------------------------------------------------

def cmd_simplify(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    expr = _parse_sympy(args.expression)
    result = sp.simplify(expr)
    return {"input": args.expression, "simplified": str(result),
            "numeric": _numeric_value(sp, result, args.digits),
            "latex": sp.latex(result)}


def cmd_expand(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    expr = _parse_sympy(args.expression)
    result = sp.expand(expr, deep=True)
    return {"input": args.expression, "expanded": str(result),
            "numeric": _numeric_value(sp, result, args.digits),
            "latex": sp.latex(result)}


def cmd_factor(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    expr = _parse_sympy(args.expression)
    result = sp.factor(expr)
    return {"input": args.expression, "factored": str(result),
            "numeric": _numeric_value(sp, result, args.digits),
            "latex": sp.latex(result)}


def cmd_diff(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    expr = _parse_sympy(args.expression)
    sym = _pick_var(sp, expr, args.var)
    if args.order < 1:
        raise CalcError("--order must be >= 1")
    derivative = sp.simplify(sp.diff(expr, sym, args.order))
    out: dict[str, Any] = {
        "input": args.expression,
        "variable": sym.name,
        "order": args.order,
        "derivative": str(derivative),
        "numeric": _numeric_value(sp, derivative, args.digits),
        "latex": sp.latex(derivative),
    }
    if args.at is not None:
        point = _parse_sympy(args.at)
        value = sp.simplify(derivative.subs(sym, point))
        out["at"] = args.at
        out["value_at"] = str(value)
        out["numeric_at"] = _numeric_value(sp, value, args.digits)
    return out


def cmd_integrate(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    expr = _parse_sympy(args.expression)
    sym = _pick_var(sp, expr, args.var)
    has_low = args.lower is not None
    has_high = args.upper is not None
    if has_low != has_high:
        raise CalcError("definite integral needs both --from and --to")
    if has_low:
        lower = _parse_sympy(args.lower)
        upper = _parse_sympy(args.upper)
        result = sp.simplify(sp.integrate(expr, (sym, lower, upper)))
    else:
        result = sp.simplify(sp.integrate(expr, sym))
    out: dict[str, Any] = {
        "input": args.expression,
        "variable": sym.name,
        "definite": has_low,
        "integral": str(result),
        "numeric": _numeric_value(sp, result, args.digits),
        "latex": sp.latex(result),
    }
    if has_low:
        out["from"] = args.lower
        out["to"] = args.upper
    return out


def cmd_limit(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    expr = _parse_sympy(args.expression)
    sym = _pick_var(sp, expr, args.var)
    point = _parse_sympy(args.to)
    result = sp.limit(expr, sym, point, dir=args.direction)
    return {
        "input": args.expression,
        "variable": sym.name,
        "to": args.to,
        "direction": args.direction,
        "limit": str(result),
        "numeric": _numeric_value(sp, result, args.digits),
        "latex": sp.latex(result),
    }


def cmd_series(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    expr = _parse_sympy(args.expression)
    sym = _pick_var(sp, expr, args.var)
    point = _parse_sympy(args.at)
    if args.order < 1:
        raise CalcError("--order must be >= 1")
    ser = sp.series(expr, sym, point, args.order)
    poly = sp.expand(ser.removeO())
    return {
        "input": args.expression,
        "variable": sym.name,
        "at": args.at,
        "order": args.order,
        "series": str(ser),
        "polynomial": str(poly),
        "latex": sp.latex(ser),
    }


# ---------------------------------------------------------------------------
# Matrix operations
# ---------------------------------------------------------------------------

def _parse_matrix(sp, spec: str):
    spec = spec.strip()
    if not spec:
        raise CalcError("empty matrix")
    if spec.startswith("["):
        try:
            data = json.loads(spec)
        except json.JSONDecodeError as exc:
            raise CalcError(f"invalid matrix JSON: {exc}") from exc
        if not isinstance(data, list) or not data or not all(isinstance(r, list) for r in data):
            raise CalcError("matrix JSON must be a non-empty list of rows")
    else:
        row_specs = [r for r in re.split(r"[;\n]+", spec) if r.strip()]
        data = []
        for row in row_specs:
            if "," in row:
                cells = [c.strip() for c in row.split(",")]
            else:
                cells = row.split()
            data.append(cells)
    if not data or any(not row for row in data):
        raise CalcError("invalid matrix format (use '1,2;3,4' or '[[1,2],[3,4]]')")
    ncols = len(data[0])
    if any(len(row) != ncols for row in data):
        raise CalcError("matrix rows must have equal length")
    return sp.Matrix([[_parse_sympy(str(cell)) for cell in row] for row in data])


def _matrix_lists(sp, matrix, digits: int) -> dict[str, Any]:
    exact = [[str(matrix[i, j]) for j in range(matrix.cols)] for i in range(matrix.rows)]
    numeric = [
        [_numeric_value(sp, matrix[i, j], digits) for j in range(matrix.cols)]
        for i in range(matrix.rows)
    ]
    return {
        "rows": matrix.rows,
        "cols": matrix.cols,
        "exact": exact,
        "numeric": numeric,
        "latex": sp.latex(matrix),
    }


def cmd_matrix(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    op = args.op
    m1 = _parse_matrix(sp, args.matrix)
    base: dict[str, Any] = {
        "op": op,
        "input": {"matrix": [[str(m1[i, j]) for j in range(m1.cols)] for i in range(m1.rows)]},
    }

    if op in {"det", "inv", "transpose", "rank", "rref", "trace", "eigen"}:
        if args.matrix2 is not None:
            raise CalcError(f"'{op}' takes one matrix")
        if op == "det":
            if m1.rows != m1.cols:
                raise CalcError("determinant requires a square matrix")
            value = sp.simplify(m1.det())
            base.update(_expr_json(sp, value, args.digits, key="exact"))
            return base
        if op == "inv":
            if m1.rows != m1.cols:
                raise CalcError("inverse requires a square matrix")
            if sp.simplify(m1.det()) == 0:
                raise CalcError("matrix is singular (determinant is 0); no inverse")
            base.update(_matrix_lists(sp, sp.simplify(m1.inv()), args.digits))
            return base
        if op == "transpose":
            base.update(_matrix_lists(sp, m1.T, args.digits))
            return base
        if op == "rank":
            rank = m1.rank()
            return {**base, "rank": int(rank)}
        if op == "rref":
            rref_m, pivots = m1.rref()
            base.update(_matrix_lists(sp, rref_m, args.digits))
            base["pivots"] = [int(p) for p in pivots]
            return base
        if op == "trace":
            if m1.rows != m1.cols:
                raise CalcError("trace requires a square matrix")
            value = sp.simplify(m1.trace())
            base.update(_expr_json(sp, value, args.digits, key="exact"))
            return base
        # eigen
        if m1.rows != m1.cols:
            raise CalcError("eigen requires a square matrix")
        eigen = []
        for val, mult, vectors in m1.eigenvects():
            val_s = sp.simplify(val)
            eigen.append({
                "eigenvalue": str(val_s),
                "numeric": _numeric_value(sp, val_s, args.digits),
                "multiplicity": int(mult),
                "eigenvectors": [
                    [str(sp.simplify(v[i])) for i in range(v.rows)] for v in vectors
                ],
            })
        return {**base, "eigen": eigen}

    if op in {"mul", "add"}:
        if args.matrix2 is None:
            raise CalcError(f"'{op}' requires two matrices")
        m2 = _parse_matrix(sp, args.matrix2)
        try:
            result = m1 * m2 if op == "mul" else m1 + m2
        except Exception as exc:
            raise CalcError(f"matrix {op} failed: {exc}") from exc
        base.update(_matrix_lists(sp, sp.simplify(result), args.digits))
        return base

    raise CalcError(f"unsupported matrix operation: {op}")


# ---------------------------------------------------------------------------
# Statistics and regression
# ---------------------------------------------------------------------------

def _parse_number_list(text: str) -> list[float]:
    tokens = [t for t in re.split(r"[,;\s]+", text.strip()) if t]
    if not tokens:
        raise CalcError("no numbers provided")
    values: list[float] = []
    for token in tokens:
        try:
            value = float(token)
        except ValueError as exc:
            raise CalcError(f"invalid number: {token!r}") from exc
        if not math.isfinite(value):
            raise CalcError(f"non-finite number: {token!r}")
        values.append(value)
    return values


def cmd_stats(args: argparse.Namespace) -> dict:
    values = _parse_number_list(args.values)
    n = len(values)
    out: dict[str, Any] = {
        "count": n,
        "sum": _round_sig(sum(values), args.digits),
        "mean": _round_sig(statistics.fmean(values), args.digits),
        "median": _round_sig(statistics.median(values), args.digits),
        "min": _round_sig(min(values), args.digits),
        "max": _round_sig(max(values), args.digits),
        "range": _round_sig(max(values) - min(values), args.digits),
    }
    try:
        out["modes"] = [_round_sig(v, args.digits) for v in statistics.multimode(values)]
    except statistics.StatisticsError:
        out["modes"] = []
    out["variance_population"] = _round_sig(statistics.pvariance(values), args.digits)
    out["stdev_population"] = _round_sig(statistics.pstdev(values), args.digits)
    if n >= 2:
        out["variance_sample"] = _round_sig(statistics.variance(values), args.digits)
        out["stdev_sample"] = _round_sig(statistics.stdev(values), args.digits)
        q = statistics.quantiles(values, n=4, method="inclusive")
        out["q1"] = _round_sig(q[0], args.digits)
        out["q3"] = _round_sig(q[2], args.digits)
        out["iqr"] = _round_sig(q[2] - q[0], args.digits)
    else:
        out["variance_sample"] = None
        out["stdev_sample"] = None
    return out


def cmd_regression(args: argparse.Namespace) -> dict:
    rows = [r.strip() for r in re.split(r"[;\n]+", args.pairs) if r.strip()]
    xs: list[float] = []
    ys: list[float] = []
    for row in rows:
        cells = [c for c in re.split(r"[,\s]+", row.strip()) if c]
        if len(cells) != 2:
            raise CalcError(f"each pair must have exactly 2 numbers: {row!r}")
        try:
            x, y = float(cells[0]), float(cells[1])
        except ValueError as exc:
            raise CalcError(f"invalid number in pair: {row!r}") from exc
        if not (math.isfinite(x) and math.isfinite(y)):
            raise CalcError(f"non-finite number in pair: {row!r}")
        xs.append(x)
        ys.append(y)

    n = len(xs)
    if n < 2:
        raise CalcError("regression needs at least 2 points")
    mean_x = sum(xs) / n
    mean_y = sum(ys) / n
    sxx = sum((x - mean_x) ** 2 for x in xs)
    syy = sum((y - mean_y) ** 2 for y in ys)
    sxy = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
    if sxx == 0:
        raise CalcError("all x values are identical; slope is undefined")
    slope = sxy / sxx
    intercept = mean_y - slope * mean_x
    r = None
    r2 = None
    if syy > 0:
        r = sxy / math.sqrt(sxx * syy)
        r2 = r * r
    d = args.digits
    return {
        "count": n,
        "mean_x": _round_sig(mean_x, d),
        "mean_y": _round_sig(mean_y, d),
        "slope": _round_sig(slope, d),
        "intercept": _round_sig(intercept, d),
        "r": None if r is None else _round_sig(r, d),
        "r_squared": None if r2 is None else _round_sig(r2, d),
        "equation": f"y = {_round_sig(slope, d)}x + {_round_sig(intercept, d)}",
    }


# ---------------------------------------------------------------------------
# Unit conversion
# ---------------------------------------------------------------------------

LINEAR_UNITS: dict[str, dict[str, float]] = {
    "length": {
        "m": 1.0, "meter": 1.0, "meters": 1.0, "metre": 1.0, "metres": 1.0,
        "km": 1000.0, "kilometer": 1000.0, "kilometre": 1000.0,
        "cm": 0.01, "mm": 0.001, "um": 1e-6, "nm": 1e-9,
        "mi": 1609.344, "mile": 1609.344, "miles": 1609.344,
        "yd": 0.9144, "yard": 0.9144, "yards": 0.9144,
        "ft": 0.3048, "foot": 0.3048, "feet": 0.3048,
        "in": 0.0254, "inch": 0.0254, "inches": 0.0254,
        "nmi": 1852.0, "nauticalmile": 1852.0,
    },
    "mass": {
        "kg": 1.0, "kilogram": 1.0, "kilograms": 1.0,
        "g": 0.001, "gram": 0.001, "grams": 0.001,
        "mg": 1e-6, "ug": 1e-9,
        "t": 1000.0, "tonne": 1000.0, "tonnes": 1000.0, "ton": 1000.0,
        "lb": 0.45359237, "lbs": 0.45359237, "pound": 0.45359237, "pounds": 0.45359237,
        "oz": 0.028349523125, "ounce": 0.028349523125, "ounces": 0.028349523125,
        "st": 6.35029318, "stone": 6.35029318,
    },
    "time": {
        "s": 1.0, "sec": 1.0, "second": 1.0, "seconds": 1.0,
        "ms": 0.001, "us": 1e-6, "ns": 1e-9,
        "min": 60.0, "minute": 60.0, "minutes": 60.0,
        "h": 3600.0, "hr": 3600.0, "hour": 3600.0, "hours": 3600.0,
        "day": 86400.0, "days": 86400.0, "d": 86400.0,
        "week": 604800.0, "weeks": 604800.0, "wk": 604800.0,
        "year": 31557600.0, "years": 31557600.0, "yr": 31557600.0,
    },
    "data": {
        "byte": 1.0, "bytes": 1.0, "b": 1.0,
        "kb": 1e3, "mb": 1e6, "gb": 1e9, "tb": 1e12, "pb": 1e15,
        "kib": 1024.0, "mib": 1024.0**2, "gib": 1024.0**3,
        "tib": 1024.0**4, "pib": 1024.0**5,
        "bit": 0.125, "kbit": 125.0, "mbit": 125000.0, "gbit": 125e6,
    },
    "area": {
        "m2": 1.0, "km2": 1e6, "cm2": 1e-4, "mm2": 1e-6,
        "ha": 1e4, "hectare": 1e4, "hectares": 1e4,
        "acre": 4046.8564224, "acres": 4046.8564224,
        "ft2": 0.09290304, "yd2": 0.83612736, "mi2": 2589988.110336,
    },
    "volume": {
        "l": 1.0, "liter": 1.0, "liters": 1.0, "litre": 1.0, "litres": 1.0,
        "ml": 0.001, "m3": 1000.0, "cm3": 0.001,
        "gal": 3.785411784, "gallon": 3.785411784, "gallons": 3.785411784,
        "impgal": 4.54609, "qt": 0.946352946, "pt": 0.473176473,
        "cup": 0.2365882365, "cups": 0.2365882365,
        "floz": 0.0295735295625, "tbsp": 0.01478676478125, "tsp": 0.00492892159375,
    },
    "speed": {
        "m/s": 1.0, "mps": 1.0,
        "km/h": 1 / 3.6, "kph": 1 / 3.6, "kmh": 1 / 3.6,
        "mph": 0.44704, "knot": 0.5144444444444445, "kt": 0.5144444444444445,
        "ft/s": 0.3048, "fps": 0.3048,
    },
    "energy": {
        "j": 1.0, "joule": 1.0, "joules": 1.0,
        "kj": 1000.0, "mj": 1e6,
        "cal": 4.184, "kcal": 4184.0,
        "wh": 3600.0, "kwh": 3.6e6,
        "btu": 1055.05585262, "ev": 1.602176634e-19,
    },
    "pressure": {
        "pa": 1.0, "kpa": 1000.0, "mpa": 1e6,
        "bar": 1e5, "mbar": 100.0,
        "atm": 101325.0, "psi": 6894.757293168,
        "mmhg": 133.322387415, "torr": 133.322368421,
    },
    "angle": {
        "rad": 1.0, "radian": 1.0, "radians": 1.0,
        "deg": math.pi / 180.0, "degree": math.pi / 180.0, "degrees": math.pi / 180.0,
        "grad": math.pi / 200.0, "turn": 2 * math.pi, "turns": 2 * math.pi,
    },
}

TEMPERATURE_UNITS = {
    "c": "c", "celsius": "c", "degc": "c",
    "f": "f", "fahrenheit": "f", "degf": "f",
    "k": "k", "kelvin": "k",
}

UNIT_INDEX: dict[str, tuple[str, float | None]] = {}
for _category, _units in LINEAR_UNITS.items():
    for _unit, _factor in _units.items():
        UNIT_INDEX.setdefault(_unit, (_category, _factor))
for _unit, _kind in TEMPERATURE_UNITS.items():
    UNIT_INDEX[_unit] = ("temperature", None)


def _normalize_unit(unit: str) -> str:
    u = unit.strip().lower()
    u = u.replace("°", "").replace("µ", "u").replace("μ", "u")
    u = u.replace(" ", "")
    return u


def _to_celsius(value: float, kind: str) -> float:
    if kind == "c":
        return value
    if kind == "f":
        return (value - 32.0) * 5.0 / 9.0
    if kind == "k":
        return value - 273.15
    raise CalcError(f"unknown temperature unit: {kind}")


def _from_celsius(value: float, kind: str) -> float:
    if kind == "c":
        return value
    if kind == "f":
        return value * 9.0 / 5.0 + 32.0
    if kind == "k":
        return value + 273.15
    raise CalcError(f"unknown temperature unit: {kind}")


def cmd_convert(args: argparse.Namespace) -> dict:
    try:
        value = float(args.value)
    except ValueError as exc:
        raise CalcError(f"invalid number: {args.value!r}") from exc
    if not math.isfinite(value):
        raise CalcError("value must be finite")
    from_u = _normalize_unit(args.from_unit)
    to_u = _normalize_unit(args.to_unit)
    if from_u not in UNIT_INDEX:
        raise CalcError(f"unknown unit: {args.from_unit!r}")
    if to_u not in UNIT_INDEX:
        raise CalcError(f"unknown unit: {args.to_unit!r}")
    from_cat, from_factor = UNIT_INDEX[from_u]
    to_cat, to_factor = UNIT_INDEX[to_u]
    if from_cat != to_cat:
        raise CalcError(f"cannot convert {from_cat} ({args.from_unit}) to {to_cat} ({args.to_unit})")
    if from_cat == "temperature":
        result = _from_celsius(_to_celsius(value, TEMPERATURE_UNITS[from_u]), TEMPERATURE_UNITS[to_u])
    else:
        result = value * float(from_factor) / float(to_factor)
    return {
        "value": _round_sig(value, args.digits),
        "from": args.from_unit,
        "to": args.to_unit,
        "category": from_cat,
        "result": _round_sig(result, args.digits),
    }


# ---------------------------------------------------------------------------
# Base conversion and number theory
# ---------------------------------------------------------------------------

BASE_NAMES = {
    "bin": 2, "binary": 2, "2": 2,
    "oct": 8, "octal": 8, "8": 8,
    "dec": 10, "decimal": 10, "10": 10,
    "hex": 16, "hexadecimal": 16, "16": 16,
}


def _resolve_base(target: str | None) -> int | None:
    if target is None:
        return None
    key = target.strip().lower()
    if key in BASE_NAMES:
        return BASE_NAMES[key]
    try:
        base = int(key)
    except ValueError as exc:
        raise CalcError(f"invalid base: {target!r} (use 2..36 or bin/oct/dec/hex)") from exc
    if not 2 <= base <= 36:
        raise CalcError("base must be between 2 and 36")
    return base


def _parse_base_value(text: str, base_arg: str | None) -> tuple[int, int]:
    s = text.strip().replace("_", "")
    if not s:
        raise CalcError("empty number")
    sign = 1
    if s[0] in "+-":
        sign = -1 if s[0] == "-" else 1
        s = s[1:]
    if base_arg is not None:
        base = _resolve_base(base_arg)
        if base is None:
            raise CalcError("invalid base")
        digits = s
    else:
        low = s.lower()
        if low.startswith("0x"):
            base, digits = 16, s[2:]
        elif low.startswith("0b"):
            base, digits = 2, s[2:]
        elif low.startswith("0o"):
            base, digits = 8, s[2:]
        else:
            base, digits = 10, s
    digits = digits.replace(" ", "")
    if not digits:
        raise CalcError("no digits provided")
    try:
        value = int(digits, base)
    except ValueError as exc:
        raise CalcError(f"invalid digits {digits!r} for base {base}") from exc
    return sign * value, base


def _digits_in_base(value: int, base: int) -> str:
    if value == 0:
        return "0"
    chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    negative = value < 0
    n = abs(value)
    out = []
    while n:
        n, rem = divmod(n, base)
        out.append(chars[rem])
    text = "".join(reversed(out))
    return ("-" + text) if negative else text


def _format_base(value: int, base: int) -> str:
    digits = _digits_in_base(abs(value), base)
    if base == 16:
        digits = digits.lower()
    prefix = {2: "0b", 8: "0o", 16: "0x"}.get(base, "")
    return ("-" if value < 0 else "") + prefix + digits


def cmd_base(args: argparse.Namespace) -> dict:
    value, from_base = _parse_base_value(args.value, args.from_base)
    to_base = _resolve_base(args.to_base)
    if to_base is None:
        return {
            "input": args.value,
            "from_base": from_base,
            "decimal": str(value),
            "binary": _format_base(value, 2),
            "octal": _format_base(value, 8),
            "hex": _format_base(value, 16),
        }
    return {
        "input": args.value,
        "from_base": from_base,
        "to_base": to_base,
        "result": _format_base(value, to_base),
    }


def cmd_factorize(args: argparse.Namespace) -> dict:
    sp = _sympy_setup()[0]
    text = args.number.strip().replace("_", "")
    try:
        n = int(text)
    except ValueError as exc:
        raise CalcError(f"not an integer: {args.number!r}") from exc
    if n < 1:
        raise CalcError("number must be a positive integer")
    if n > 10**18:
        raise CalcError("number too large (limit 10^18)")
    factors = sp.factorint(n)
    parts = []
    for prime in sorted(factors):
        exp = int(factors[prime])
        parts.append(f"{prime}^{exp}" if exp > 1 else str(prime))
    return {
        "n": n,
        "is_prime": bool(sp.isprime(n)) if n >= 2 else False,
        "factors": {str(p): int(e) for p, e in sorted(factors.items())},
        "expression": " * ".join(parts) if parts else "1",
    }


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="calc", description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)

    p_eval = sub.add_parser("eval", help="evaluate a math expression")
    p_eval.add_argument("expression", help='e.g. "2 + 3 * (4 - 1)"')
    p_eval.add_argument("--digits", type=int, default=12)
    p_eval.set_defaults(func=cmd_eval)

    p_solve = sub.add_parser("solve", help="solve equations / systems")
    p_solve.add_argument(
        "equations",
        help='e.g. "2x + 3y - z = 5; x - y + z = 1; 3x + y + 2z = 4"',
    )
    p_solve.add_argument("--var", default=None, help="comma-separated variables, e.g. x,y,z")
    p_solve.add_argument("--digits", type=int, default=12)
    p_solve.set_defaults(func=cmd_solve)

    for name, func, help_text in [
        ("simplify", cmd_simplify, "symbolic simplification"),
        ("expand", cmd_expand, "expand products and powers"),
        ("factor", cmd_factor, "factor an expression"),
    ]:
        p = sub.add_parser(name, help=help_text)
        p.add_argument("expression")
        p.add_argument("--digits", type=int, default=12)
        p.set_defaults(func=func)

    p_diff = sub.add_parser("diff", help="derivative of an expression")
    p_diff.add_argument("expression")
    p_diff.add_argument("--var", default=None)
    p_diff.add_argument("--order", type=int, default=1)
    p_diff.add_argument("--at", default=None, help="evaluate derivative at this value, e.g. pi/2")
    p_diff.add_argument("--digits", type=int, default=12)
    p_diff.set_defaults(func=cmd_diff)

    p_int = sub.add_parser("integrate", help="indefinite or definite integral")
    p_int.add_argument("expression")
    p_int.add_argument("--var", default=None)
    p_int.add_argument("--from", dest="lower", default=None)
    p_int.add_argument("--to", dest="upper", default=None)
    p_int.add_argument("--digits", type=int, default=12)
    p_int.set_defaults(func=cmd_integrate)

    p_lim = sub.add_parser("limit", help="limit of an expression")
    p_lim.add_argument("expression")
    p_lim.add_argument("--var", default=None)
    p_lim.add_argument("--to", required=True, help="approach value, e.g. 0, oo, -oo")
    p_lim.add_argument("--dir", dest="direction", choices=["+", "-", "+-"], default="+-")
    p_lim.add_argument("--digits", type=int, default=12)
    p_lim.set_defaults(func=cmd_limit)

    p_ser = sub.add_parser("series", help="Taylor/Maclaurin series")
    p_ser.add_argument("expression")
    p_ser.add_argument("--var", default=None)
    p_ser.add_argument("--at", default="0")
    p_ser.add_argument("--order", type=int, default=6)
    p_ser.add_argument("--digits", type=int, default=12)
    p_ser.set_defaults(func=cmd_series)

    p_mat = sub.add_parser("matrix", help="matrix operations")
    p_mat.add_argument("op", choices=["det", "inv", "transpose", "rank", "rref", "trace", "mul", "add", "eigen"])
    p_mat.add_argument("matrix", help="rows as '1,2;3,4' or JSON '[[1,2],[3,4]]'")
    p_mat.add_argument("matrix2", nargs="?", default=None, help="second matrix for mul/add")
    p_mat.add_argument("--digits", type=int, default=12)
    p_mat.set_defaults(func=cmd_matrix)

    p_stats = sub.add_parser("stats", help="descriptive statistics")
    p_stats.add_argument("values", help='e.g. "1, 2, 3, 4"')
    p_stats.add_argument("--digits", type=int, default=12)
    p_stats.set_defaults(func=cmd_stats)

    p_reg = sub.add_parser("regression", help="linear regression y = a*x + b")
    p_reg.add_argument("pairs", help='e.g. "1,2; 2,4; 3,5"')
    p_reg.add_argument("--digits", type=int, default=12)
    p_reg.set_defaults(func=cmd_regression)

    p_conv = sub.add_parser("convert", help="unit conversion")
    p_conv.add_argument("value")
    p_conv.add_argument("from_unit", help="e.g. km, kg, celsius, mph, gib, kwh")
    p_conv.add_argument("to_unit", help="e.g. mi, lb, fahrenheit, m/s, mib, j")
    p_conv.add_argument("--digits", type=int, default=12)
    p_conv.set_defaults(func=cmd_convert)

    p_base = sub.add_parser("base", help="number base conversion")
    p_base.add_argument("value", help="e.g. 255, 0xff, 1010 with --from 2")
    p_base.add_argument("--from", dest="from_base", default=None, help="2..36 or bin/oct/dec/hex")
    p_base.add_argument("--to", dest="to_base", default=None, help="2..36 or bin/oct/dec/hex")
    p_base.set_defaults(func=cmd_base)

    p_fac = sub.add_parser("factorize", help="prime factorization")
    p_fac.add_argument("number")
    p_fac.set_defaults(func=cmd_factorize)

    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    if getattr(args, "digits", 12) < 1:
        print(json.dumps({"error": "--digits must be >= 1"}, ensure_ascii=False))
        sys.exit(1)
    try:
        result = args.func(args)
    except CalcError as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=False, indent=2))
        sys.exit(1)
    except (ArithmeticError, ValueError, OverflowError) as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=False, indent=2))
        sys.exit(1)
    print(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
