"""Turn a decompilation's committed matching.json into its progress page's data.

Each report format has one reader. A reader returns the game's functions as
rows of [address, size, state, name, unit, percent]:

    state    m = identical, s = written but not identical, n = not started,
             l = library code, which is drawn but not counted
    unit     path of the source file, or None when it is not known
    percent  how similar the compiled function is, 0 to 100
"""

from __future__ import annotations

import json
import re
import subprocess
import time
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from pathlib import Path


def _state(percent):
    return "m" if percent >= 100 else "s" if percent > 0 else "n"


def read_saga(report, total=None):
    """Android: objdiff scores grouped by Bazel translation unit."""
    groups = [(unit["source"], unit["functions"]) for unit in report["units"]]
    groups.append((None, report.get("ambiguous_functions", [])))
    groups.append((None, report.get("unassigned_functions", [])))
    rows = [
        [f["address"], f["size"], _state(f["match_percent"]), f["demangled_name"], source, f["match_percent"]]
        for source, functions in groups
        for f in functions
    ]
    measures = report["measures"]
    return _one_per_address(rows), {
        "similar": measures["fuzzy_match_percent"],
        "exact": measures["matched_code_percent"],
        "matched": measures["matched_functions"],
        "functions": measures["total_functions"],
        "bytes": int(measures["matched_code"]),
        "total": int(measures["total_code"]),
    }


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


def read_saga_pc(report, total=None):
    """Windows: one row per symbol, library code included.

    Early reports know only part of the game, so `total` gives the bytes to
    measure them against.
    """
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
    totals = _totals(rows, total)
    progress = report.get("progress", {})
    if "game_functions" in progress:
        totals["functions"] = progress["game_functions"]
        totals["matched"] = progress["exact_game_functions"]
    return rows, totals


def _one_per_address(rows):
    """Aliases share an address: keep the best one, with a source file if any has it."""
    best = {}
    for row in rows:
        kept = best.get(row[0])
        if kept is None or (row[5], row[4] is not None) > (kept[5], kept[4] is not None):
            best[row[0]] = row
    return [best[address] for address in sorted(best)]


def _totals(rows, total=None):
    game = [row for row in rows if row[2] != "l"]
    matched = [row for row in game if row[2] == "m"]
    total = total or sum(row[1] for row in game)
    exact_bytes = sum(row[1] for row in matched)
    return {
        "similar": 100 * sum(row[1] * row[5] / 100 for row in game) / total,
        "exact": 100 * exact_bytes / total,
        "matched": len(matched),
        "functions": len(game),
        "bytes": exact_bytes,
        "total": total,
    }


READERS = {"saga": read_saga, "saga-pc": read_saga_pc}


def _git(source, *args):
    return subprocess.check_output(["git", *args], cwd=source, text=True)


def _point(kind, source, total, commit):
    stamp, sha = commit
    try:
        rows, totals = READERS[kind](json.loads(_git(source, "show", f"{sha}:matching.json")), total)
    except (KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return None  # from before the report had its current form
    return (stamp, sha, totals["similar"], totals["exact"], totals["matched"], {row[0] for row in rows if row[2] == "m"})


def history(kind, source, total):
    """The last report of each day: [[time, sha, similar, exact, matched, {addresses}]]."""
    days = {}
    try:
        log = _git(source, "log", "--first-parent", "--format=%ct %H", "HEAD", "--", "matching.json")
    except (subprocess.CalledProcessError, FileNotFoundError):
        return []
    for line in log.splitlines():
        stamp, sha = line.split()
        days.setdefault(time.strftime("%F", time.gmtime(int(stamp))), (int(stamp), sha))
    # Parsing some 60 reports of up to 11 MB takes a while; the newest are the biggest
    with ProcessPoolExecutor() as pool:
        points = pool.map(partial(_point, kind, source, total), sorted(days.values()))
        return [point for point in points if point]


def _regions(rows, gap=65536):
    """The runs of addresses that hold functions, so the map has no empty stretches."""
    regions = []
    for address, size, *_ in rows:
        if regions and address - regions[-1][1] <= gap:
            regions[-1][1] = max(regions[-1][1], address + size)
        else:
            regions.append([address, address + size])
    return regions


def build_data(decomp, source: Path):
    kind = decomp["id"]
    rows, totals = READERS[kind](json.loads((source / "matching.json").read_text(encoding="utf-8")))
    sha = _git(source, "rev-parse", "HEAD").strip()
    points = history(kind, source, totals["total"])
    sizes = {row[0]: row[1] for row in rows}

    recent = []
    for before, after in zip(points, points[1:]):
        new = [address for address in after[5] - before[5] if address in sizes]
        if new:
            new.sort(key=lambda address: -sizes[address])
            recent.append([after[0], after[1], len(new), sum(sizes[a] for a in new), new[:4]])

    # Written, nearly identical and big enough to be worth a look
    near = sorted((row for row in rows if row[2] == "s" and row[4] and row[1] >= 64), key=lambda row: -row[5])

    units = sorted({row[4] for row in rows if row[4]})
    index = {unit: number for number, unit in enumerate(units)}
    functions = []
    for address, size, state, name, unit, percent in rows:
        row = [address, size, state, name, index.get(unit)]
        if state == "s":
            row.append(int(percent * 100) / 100)
        while row[-1] is None:
            row.pop()
        functions.append(row)
    return {
        "generated": time.strftime("%F", time.gmtime()),
        "sha": sha,
        "repo": decomp["repo"],
        "headline": decomp["headline"],
        "totals": totals,
        "text": _regions(rows),
        "units": units,
        "functions": functions,
        "history": [[p[0], round(p[2], 3), round(p[3], 3), p[4]] for p in points],
        "recent": recent[:-9:-1],
        "near": [row[0] for row in near[:8]],
    }
