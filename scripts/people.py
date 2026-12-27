#!/usr/bin/env python3
"""Counts who changed how many lines in each project and writes site/people.json: python3 scripts/people.py

Added and removed lines count alike. A commit that an AI wrote or helped with counts for the AI alone; several AIs or
several people share a commit. Merges, moved files, data and third-party code are left out. It clones every repository
(about two minutes), so the site build does not run it: run it now and then and commit the result.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKIPPED = ("*.json", "*.csv", "*.tsv", "*.svg", "*.lock", "*vendor*", "*third_party*", "src/lib/*", "*vorbis*", "*/ogg_*")
# what a name or an address says about the AI behind it
TOOLS = (("Claude", "claude|anthropic"), ("Codex", "codex|openai"), ("GLM", "glm-|zai-org"), ("Qwen", "qwen"),
         ("Mistral Vibe", "mistral"), ("Copilot", "copilot"))
# people whose address does not name their GitHub account
ACCOUNTS = {
    "Fabian Lippold": "Fabus1184", "Seán de Búrca": "leftmostcat", "Sean Burke": "leftmostcat", "Avery Townsend": "codeshaunted",
    "uiop": "wasdhjklxyz", "Harrison Fishco": "harrisonfishco", "zaop": "enteryournamehere",
    "Curly-Howard-Chungus Correspondence | Lamport-Cabot-Codd-Backus-Naur Form": "ichxorya",
}


# Commits that brought in an existing project: nobody here wrote those lines. Only who worked in our own repositories is
# listed on the site; whoever wrote code that was taken over is credited in the repository that uses it.
TAKEN_OVER = {"b85b42da"}


def who(name, address):
    """(is it an AI, its name); nothing for other bots."""
    for tool, words in TOOLS:
        if re.search(words, f"{name} {address}", re.I):
            return True, tool
    if "[bot]" in name:
        return None
    account = re.fullmatch(r"(?:\d+\+)?(.+)@users\.noreply\.github\.com", address)
    return False, account[1] if account else ACCOUNTS.get(name, name)


def count(log):
    """The lines per name in the output of `git log` as `measure` asks for it."""
    lines, names = Counter(), []
    for row in log.splitlines():
        if row.startswith("@"):
            commit, name, address, *helpers = row[1:].split("\t")
            found = [who(name, address)] + [who(*match) for helper in helpers for match in re.findall(r"^(.*?)\s*<(.*)>$", helper)]
            found = {entry for entry in found if entry}
            names = sorted(name for ai, name in found if ai) or sorted(name for _, name in found)
            lines.update({name: 0 for _, name in found})  # nobody is left out
            names = [] if commit[:8] in TAKEN_OVER else names
        elif row and names:
            added, removed, _ = row.split("\t", 2)
            if added != "-":  # a binary file
                for name in names:
                    lines[name] += (int(added) + int(removed)) / len(names)
    return lines


def measure(project):
    with tempfile.TemporaryDirectory() as directory:
        subprocess.run(["git", "clone", "--quiet", "--bare", "--single-branch", f"https://github.com/{project['repo']}", directory], check=True)
        log = subprocess.run(["git", "log", "--no-merges", "-M", "-l0", "--numstat",
                              "--format=@%H%x09%an%x09%ae%x09%(trailers:key=Co-authored-by,valueonly,separator=%x09)", "--", ".",
                              *(f":!{path}" for path in SKIPPED)], cwd=directory, check=True, capture_output=True, text=True, errors="replace").stdout
    return project["id"], {name: round(lines) for name, lines in count(log).most_common()}


def main():
    groups = json.loads((ROOT / "site/projects.json").read_text(encoding="utf-8"))
    projects = [project for group in groups for project in group["projects"] if "repo" in project]
    with ThreadPoolExecutor() as pool:
        people = dict(pool.map(measure, projects))
    (ROOT / "site/people.json").write_text(json.dumps(people, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
