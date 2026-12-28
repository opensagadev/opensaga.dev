"""Read each game's committed progress for the progress pages.

A reader returns the game's functions as rows of [address, size, state, name, unit, percent] and the totals:

    state    m = identical, s = written but not identical, n = not started,
             l = library code, which is drawn but not counted
    unit     path of the source file, or None when it is not known
    percent  how similar the compiled function is, 0 to 100
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path


def _state(percent):
    return "m" if percent >= 100 else "s" if percent > 0 else "n"


def undecorate(symbol):
    """The readable part of an MSVC symbol; anything unusual stays as it is."""
    name = symbol.rsplit(":", 1)[-1] if ":?" in symbol else symbol
    match = re.match(r"\?(\?_G|\?_E|\?0|\?1|\?2|\?3|\?\$)?((?:(?:\?\$)?\w+@)*)", name)
    scopes = [part.removeprefix("?$") for part in match[2].split("@") if part] if match else []
    kind = match[1] if match else None
    if kind == "?$" and scopes:
        return scopes[0]
    if kind in ("?2", "?3"):
        return "::".join(scopes[::-1] + ["operator " + ("new" if kind == "?2" else "delete")])
    if not scopes:
        return name
    special = {"?0": scopes[0], "?1": "~" + scopes[0], "?_G": "`deleting destructor'", "?_E": "`deleting destructor'"}
    return "::".join(scopes[::-1] + ([special[kind]] if kind else []))


def read_saga_pc(report):
    """Windows: one row per symbol, library code included."""
    rows = []
    for f in report["functions"]:
        if not f["target_size"]:
            continue
        unit = next(iter(f["units"]), "")
        percent = 100 if f["exact_match"] else min(f.get("objdiff_percent") or 0, 99.99)
        state = _state(percent) if unit.startswith("src/") else "l"
        rows.append([int(f["address"], 16), f["target_size"], state, undecorate(f["name"]),
                     unit if state != "l" else None, percent])
    rows = _one_per_address(rows)
    totals = _totals(rows)
    progress = report.get("progress", {})
    if "game_functions" in progress:
        totals["functions"] = progress["game_functions"]
        totals["matched"] = progress["exact_game_functions"]
    return rows, totals


def read_template(report):
    """Windows games from decomp-template-msvc: every function, also those that nobody has started and that have no source file yet."""
    rows = []
    for f in report["functions"]:
        percent = 100 if f["exact_match"] else min(f.get("objdiff_percent") or 0, 99.99)
        state = "m" if f["exact_match"] else "n" if f["status"] == "unwritten" else "s"
        rows.append([int(f["address"], 16), f["target_size"], state, undecorate(f["symbol"]) if "?" in f["symbol"] else f["name"],
                     next(iter(f["units"]), None), percent])
    rows = _one_per_address(rows)
    return rows, _totals(rows)


def read_lb1(source):
    """lb1's own tool works its progress out from the annotations in src/."""
    with tempfile.TemporaryDirectory() as output:
        subprocess.run([sys.executable, "tools/progress.py", "--write", output], cwd=source, check=True, stdout=subprocess.DEVNULL)
        report = json.loads((Path(output) / "data.json").read_text(encoding="utf-8"))
    rows = []
    for address, size, state, *rest in report["functions"]:
        name, unit = (rest + [None, None])[:2]
        rows.append([address, size, "m" if state == "m" else "n", name or f"FUN_{address:08x}",
                     report["units"][unit] if isinstance(unit, int) else unit, 100 if state == "m" else 0])
    return rows, _totals(rows)


def _one_per_address(rows):
    """Aliases share an address: keep the best one, with a source file if any has it."""
    best = {}
    for row in rows:
        kept = best.get(row[0])
        if kept is None or (row[5], row[4] is not None) > (kept[5], kept[4] is not None):
            best[row[0]] = row
    return [best[address] for address in sorted(best)]


def _totals(rows):
    game = [row for row in rows if row[2] != "l"]
    matched = [row for row in game if row[2] == "m"]
    total = sum(row[1] for row in game)
    return {
        "similar": sum(row[1] * row[5] for row in game) / total,
        "exact": 100 * sum(row[1] for row in matched) / total,
        "matched": len(matched),
        "functions": len(game),
    }


def read(decomp, source):
    """The rows and totals of a game from a checkout of its repository."""
    if decomp["id"] == "lb1":
        return read_lb1(source)
    report = json.loads((source / "matching.json").read_text(encoding="utf-8"))
    return (read_saga_pc if decomp["id"] == "saga-pc" else read_template)(report)
