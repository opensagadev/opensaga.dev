"""Read each game's committed progress for the progress pages.

A reader returns the game's functions as rows of [address, size, name, unit, percent] and the totals:

    unit        path of the source file, or None when it has none
    percent     how similar the compiled function is, 0 to 100, or None when it is not compared
    fuzzy, exact, executable    the three percentages of the repository's README, never worked out here;
                executable is None as long as nobody compares the linked program
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path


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


def read_windows(report):
    """Every function, also those that nobody has started. Those of the libraries have no source file."""
    rows = []
    for f in report["functions"]:
        unit = next(iter(f["units"]), "")
        rows.append([int(f["address"], 16), f["target_size"], undecorate(f["symbol"]) if "?" in f["symbol"] else f["name"],
                     unit if unit.startswith("src/") else None, 100 if f["exact_match"] else min(f["objdiff_percent"], 99.99)])
    progress = report["progress"]
    return rows, {
        "fuzzy": progress["fuzzy_coverage_percent"],
        "exact": progress["exact_match_percent"],
        "executable": progress.get("executable_match_percent"),
        "matched": progress["exact_functions"],
        "functions": progress["functions"],
    }


def read_lb1(source):
    """Until lb1 has a matching.json, its own tool writes the same numbers in another form, without the data."""
    with tempfile.TemporaryDirectory() as output:
        subprocess.run([sys.executable, "tools/progress.py", "--write", output], cwd=source, check=True, stdout=subprocess.DEVNULL)
        data = json.loads((Path(output) / "data.json").read_text(encoding="utf-8"))
        measures = json.loads((Path(output) / "report.json").read_text(encoding="utf-8"))["measures"]
    rows = []
    for address, size, state, *rest in data["functions"]:
        name, unit = (rest + [None, None])[:2]
        rows.append([address, size, name or f"FUN_{address:08x}", data["units"][unit] if isinstance(unit, int) else unit,
                     {"m": 100, "l": None}.get(state, 0)])
    done, size = data["exe"]["file"]
    return rows, {
        "fuzzy": measures["fuzzy_match_percent"],
        "exact": measures["matched_code_percent"],
        "executable": 100 * done / size,
        "matched": measures["matched_functions"],
        "functions": measures["total_functions"],
        "code_only": True,
    }


def read(decomp, source):
    """The functions of a game and the numbers that its repository gives, from a checkout of it."""
    if decomp["id"] == "lb1" and not (source / "matching.json").is_file():
        return read_lb1(source)
    return read_windows(json.loads((source / "matching.json").read_text(encoding="utf-8")))
