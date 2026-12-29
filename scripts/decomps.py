"""Turn a decompilation's committed progress into its progress page's data.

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
import sys
import tempfile
import time
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from pathlib import Path


SOURCE_FILES = {".c", ".cc", ".cpp", ".h", ".hpp", ".inl"}
# What a decompilation's progress is made of
REPORT = {"saga": ("matching.json",), "saga-pc": ("matching.json",), "lij1": ("matching.json", "src", "config"), "lsw2": ("matching.json",), "bionicle": ("matching.json",), "lij2": ("matching.json",)}
SHARED_TOOLS = "tools/decomp-tools"  # a submodule with what the tools of the games share
# Before lij1 had a matching.json, its own tools/progress.py worked the state out from the annotations in src/
LIJ1_REPORT = """
import json, sys
sys.path.insert(0, "tools")
import progress
functions, library, names, state = progress.load()
units = {int(a, 16): path for path, text in progress.sources() for _, a in progress.ANNOT.findall(text)}
print(json.dumps({"functions": [[a, size, "library" if a in library else state[a], names.get(a), units.get(a)]
                                for a, (size, _) in functions.items()], "scores": progress.fuzzy_scores()}))
"""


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
        symbol = f.get("symbol", "")  # early reports have only a name
        percent = 100 if f["exact_match"] else min(f.get("objdiff_percent") or 0, 99.99)
        state = _state(percent) if unit.startswith("src/") else "l"
        rows.append([int(f["address"], 16), f["target_size"], state, undecorate(symbol if "?" in symbol else f["name"]),
                     unit if state != "l" else None, percent])
    rows = _one_per_address(rows)
    totals = _totals(rows, total)
    progress = report.get("progress", {})
    if "game_functions" in progress:
        totals["functions"] = progress["game_functions"]
        totals["matched"] = progress["exact_game_functions"]
    return rows, totals


def read_template(report, total=None):
    """Windows games from decomp-template-msvc: every function, also those that nobody has started and that have no source file yet.

    Functions of the libraries have the library's object as their unit, or none for the jumps into a DLL.
    """
    rows = []
    for f in report["functions"]:
        unit = next(iter(f["units"]), None)
        percent = 100 if f["exact_match"] else min(f.get("objdiff_percent") or 0, 99.99)
        library = not unit.startswith("src/") if unit else f["exact_match"] or f.get("library", False)
        if library:
            state, unit = "l", None
        else:
            state = "m" if f["exact_match"] else "n" if f["status"] == "unwritten" else "s"
        rows.append([int(f["address"], 16), f["target_size"], state, undecorate(f["symbol"]) if "?" in f["symbol"] else f["name"],
                     unit, percent])
    rows = _one_per_address(rows)
    return rows, _totals(rows, total)


def read_lij1(report, total=None):
    """Like the template's, which was made from it; before that, what LIJ1_REPORT prints."""
    if "progress" in report:
        return read_template(report, total)
    states = {"matched": "m", "stub": "s", "library": "l"}
    rows = []
    for address, size, state, name, unit in sorted(report["functions"]):
        state = states.get(state, "n")
        percent = 100 if state == "m" else min(report["scores"].get(str(address), 0), 99.99) if state == "s" else 0
        rows.append([address, size, state, name or f"FUN_{address:08x}", unit, percent])
    return rows, _totals(rows, total)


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


READERS = {"saga": read_saga, "saga-pc": read_saga_pc, "lij1": read_lij1, "lsw2": read_template, "bionicle": read_template, "lij2": read_template}


def _git(source, *args):
    return subprocess.check_output(["git", *args], cwd=source, text=True)


def _unpack(source, sha, directory, *paths):
    """Write the files of a commit into a directory."""
    files = subprocess.run(["git", "archive", sha, *paths], cwd=source, check=True, capture_output=True).stdout
    subprocess.run(["tar", "-x", "-C", directory], input=files, check=True)


def _report(kind, source, sha="HEAD"):
    """The progress a commit holds, as its reader wants it."""
    if kind != "lij1" or _git(source, "ls-tree", "--name-only", sha, "matching.json"):
        return json.loads(_git(source, "show", f"{sha}:matching.json"))
    with tempfile.TemporaryDirectory() as tree:
        _unpack(source, sha, tree, "src", "config", "tools")
        shared = _git(source, "ls-tree", "--object-only", sha, SHARED_TOOLS).strip()
        if shared:  # its first commits had all of the tools themselves
            _unpack(source / SHARED_TOOLS, shared, Path(tree) / SHARED_TOOLS)
        return json.loads(subprocess.check_output([sys.executable, "-c", LIJ1_REPORT], cwd=tree, text=True))


def _point(kind, source, total, commit):
    stamp, sha = commit
    try:
        rows, totals = READERS[kind](_report(kind, source, sha), total)
    except (KeyError, TypeError, ValueError, subprocess.CalledProcessError):
        return None  # from before the report had its current form
    return (stamp, sha, totals["similar"], totals["exact"], totals["matched"], {row[0] for row in rows if row[2] == "m"})


def history(kind, source, total):
    """The last report of each day: [[time, sha, similar, exact, matched, {addresses}]]."""
    days = {}
    try:
        log = _git(source, "log", "--first-parent", "--format=%ct %H", "HEAD", "--", *REPORT[kind])
    except (subprocess.CalledProcessError, FileNotFoundError):
        return []
    for line in log.splitlines():
        stamp, sha = line.split()
        days.setdefault(time.strftime("%F", time.gmtime(int(stamp))), (int(stamp), sha))
    # Parsing some 60 reports of up to 11 MB takes a while; the newest are the biggest
    with ProcessPoolExecutor() as pool:
        points = pool.map(partial(_point, kind, source, total), sorted(days.values()))
        return [point for point in points if point]


def _source(tree, started, points, totals):
    """How long the work has taken, and how much source code there is."""
    files = [path for path in (tree / "src").rglob("*") if path.suffix in SOURCE_FILES]
    # A finished game's first day at 100%; points are [time, similar, exact, functions]
    complete = [point[0] for point in points if point[2] >= 100] if totals["matched"] == totals["functions"] else []
    return {"started": started, "finished": min(complete, default=None), "files": len(files),
            "lines": sum(path.read_bytes().count(b"\n") for path in files)}


def from_lb1(decomp, source):
    """lb1's own tool works its progress out from the annotations in src/, with the history."""
    with tempfile.TemporaryDirectory() as output:
        subprocess.run([sys.executable, "tools/progress.py", "--write", output], cwd=source, check=True, stdout=subprocess.DEVNULL)
        report = json.loads((Path(output) / "data.json").read_text(encoding="utf-8"))
    rows = []
    for address, size, state, *rest in report["functions"]:
        name, unit = (rest + [None, None])[:2]
        rows.append([address, size, {"u": "n"}.get(state, state), name or f"FUN_{address:08x}",
                     report["units"][unit] if isinstance(unit, int) else unit])
    exact, days = 100 * report["bytes"]["matched"] / report["total"], {}
    for stamp, _, functions, matched_bytes, *_ in report["history"]:
        share = 100 * matched_bytes / report["total"]
        days[time.strftime("%F", time.gmtime(stamp))] = [stamp, None, round(share, 3), functions]
    counts = report["counts"]
    totals = {
        "similar": exact, "exact": exact, "matched": counts["matched"], "functions": sum(counts.values()),
        "bytes": report["bytes"]["matched"], "total": report["total"],
    }
    points = sorted(days.values())
    recent = [[now[0], now[1], now[2] - before[2], now[3] - before[3], []]
              for before, now in zip(report["history"], report["history"][1:]) if now[2] > before[2]]
    # Its history starts with the first commit
    return _payload(decomp, report["sha"], rows, totals, _source(source, report["history"][0][0], points, totals), _regions(rows), points, recent[:-9:-1])


def _regions(rows, gap=65536):
    """The runs of addresses that hold functions, so the map has no empty stretches."""
    regions = []
    for address, size, *_ in rows:
        if regions and address - regions[-1][1] <= gap:
            regions[-1][1] = max(regions[-1][1], address + size)
        else:
            regions.append([address, address + size])
    return regions


def _payload(decomp, sha, rows, totals, source, text, points, recent):
    units = sorted({row[4] for row in rows if row[4]})
    index = {unit: number for number, unit in enumerate(units)}
    functions = []
    for address, size, state, name, unit, *percent in rows:
        row = [address, size, state, name, index.get(unit)]
        if state == "s":
            row.append(int(percent[0] * 100) / 100)
        while row[-1] is None:
            row.pop()
        functions.append(row)
    return {
        "generated": time.strftime("%F", time.gmtime()),
        "sha": sha,
        "repo": decomp["repo"],
        "headline": decomp["headline"],
        "totals": totals,
        "source": source,
        "text": text,
        "units": units,
        "functions": functions,
        "history": points,
        "recent": recent,
    }


def build_data(decomp, source: Path):
    if decomp["id"] == "lb1":
        return from_lb1(decomp, source)
    kind = decomp["id"]
    rows, totals = READERS[kind](_report(kind, source))
    sha = _git(source, "rev-parse", "HEAD").strip()
    points = history(kind, source, totals["total"])
    sizes = {row[0]: row[1] for row in rows}

    recent = []
    for before, after in zip([None, *points], points):
        new = [address for address in after[5] - (before[5] if before else set()) if address in sizes]
        if new:
            new.sort(key=lambda address: -sizes[address])
            recent.append([after[0], after[1], len(new), sum(sizes[a] for a in new), new[:4]])

    history_rows = [[p[0], round(p[2], 3), round(p[3], 3), p[4]] for p in points]
    started = int(_git(source, "log", "--reverse", "--format=%ct").split(maxsplit=1)[0])
    return _payload(decomp, sha, rows, totals, _source(source, started, history_rows, totals), _regions(rows), history_rows, recent[:-9:-1])
