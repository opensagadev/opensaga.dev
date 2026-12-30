"""Verify how each repository's matching.json becomes progress data."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.decomps import _finished, build_data, read_lij1, read_saga, read_windows, undecorate


class DecompsTest(unittest.TestCase):
    PROGRESS = {"fuzzy_coverage_percent": 61.5, "exact_match_percent": 40.25, "exact_functions": 1, "functions": 3}

    def test_saga_keeps_the_official_measures_and_one_row_per_address(self):
        def function(name, address, percent):
            return {"demangled_name": name, "address": address, "size": 10, "match_percent": percent}

        rows, totals = read_saga({
            "units": [{"source": "src/a.cpp", "functions": [function("C::C()", 64, 100.0), function("half()", 96, 50.0)]}],
            "ambiguous_functions": [function("C::C() alias", 64, 100.0)],
            "unassigned_functions": [function("missing()", 128, 0.0)],
            "measures": {"fuzzy_match_percent": 85.6, "matched_code_percent": 15.2, "matched_functions": 7,
                         "total_functions": 13, "matched_code": "20", "total_code": "40"},
        })
        self.assertEqual([row[:5] for row in rows], [
            [64, 10, "m", "C::C()", "src/a.cpp"], [96, 10, "s", "half()", "src/a.cpp"], [128, 10, "n", "missing()", None]])
        self.assertEqual((totals["fuzzy"], totals["exact"], totals["functions"]), (85.6, 15.2, 13))

    def test_saga_can_have_the_report_of_the_other_games(self):
        rows, totals = read_saga({"format_version": 4, "progress": self.PROGRESS, "functions": [
            {"name": "Draw(int)", "symbol": "_Z4Drawi", "address": "0x000d9470", "units": ["src/a.cpp"], "target_size": 10,
             "exact_match": False, "status": "different", "objdiff_percent": 89.8},
            {"name": "mdct_init", "symbol": "mdct_init", "address": "0x000d9480", "units": ["libvorbis.a:mdct.o"], "target_size": 20,
             "exact_match": True, "status": "exact", "objdiff_percent": 100}]})
        self.assertEqual([row[2:] for row in rows], [["s", "Draw(int)", "src/a.cpp", 89.8], ["m", "mdct_init", None, 100]])
        self.assertEqual((totals["fuzzy"], totals["exact"]), (61.5, 40.25))

    def test_early_reports_give_only_the_functions(self):
        def function(name, address, unit, size, exact, percent):
            return {"name": name, "address": address, "units": [unit], "target_size": size,
                    "exact_match": exact, "objdiff_percent": percent}

        report = {"functions": [
            function("Exact", "0x00401000", "src/a.cpp", 30, True, 100.0),
            function("Rounded", "0x00401020", "src/a.cpp", 10, False, 100.0),
            function("_memcpy", "0x00401040", "lib/libcmt", 50, True, 100.0),
            function("Unsized", "0x00401080", "src/a.cpp", None, False, None),
        ]}
        rows, totals = read_windows(report)
        self.assertEqual([row[2] for row in rows], ["m", "s", "m"])
        self.assertEqual(totals, {"matched": 2, "functions": 3})

    def test_lij1_counts_what_its_own_tool_found(self):
        rows, totals = read_lij1({
            "functions": [[4128, 10, "library", None, None], [4096, 30, "matched", "f()", "src/a.cpp"], [4160, 50, "stub", "g()", "src/a.cpp"],
                          [4224, 20, "named", "h()", None], [4256, 20, "unknown", None, None]],
            "scores": {"4160": 40.0},
        })
        self.assertEqual([row[2:4] for row in rows], [["m", "f()"], ["l", "FUN_00001020"], ["s", "g()"], ["n", "h()"], ["n", "FUN_000010a0"]])
        self.assertEqual(totals, {"matched": 1, "functions": 4})

    def test_lij1_lists_what_nobody_has_started_in_its_report(self):
        def function(name, address, units, size, status, percent):
            return {"name": name, "symbol": f"?{name}@C@@QAEXXZ" if units else "", "address": address, "units": units, "target_size": size,
                    "exact_match": status == "exact", "status": status, "objdiff_percent": percent}

        rows, totals = read_lij1({"format_version": 4, "progress": self.PROGRESS, "functions": [
            function("f", "0x00001000", ["src/a.cpp"], 30, "exact", 100.0), function("g", "0x00001040", ["src/a.cpp"], 50, "different", 40.0),
            function("fun_00001080", "0x00001080", [], 20, "unwritten", 0.0)]})
        self.assertEqual([row[2:5] for row in rows], [["m", "C::f", "src/a.cpp"], ["s", "C::g", "src/a.cpp"], ["n", "fun_00001080", None]])
        self.assertEqual(totals, {"fuzzy": 61.5, "exact": 40.25, "executable": None, "matched": 1, "functions": 3})

    def test_lb1_comes_from_its_own_tool(self):
        report = {
            "sha": "abc", "exe": {"file": [45, 100]}, "units": ["src/a.cpp"],
            "functions": [[4096, 30, "m", "f()", 0], [4128, 10, "u"]],
            "history": [[86400, "a", 0, 0, 0], [90000, "b", 1, 10, 0], [200000, "c", 1, 30, 0]],
        }
        measures = {"fuzzy_match_percent": 80, "matched_code_percent": 75, "matched_functions": 1, "total_functions": 2}

        def write(command, **_):
            (Path(command[-1]) / "data.json").write_text(json.dumps(report))
            (Path(command[-1]) / "report.json").write_text(json.dumps({"measures": measures}))

        with patch("subprocess.run", side_effect=write), tempfile.TemporaryDirectory() as tree:
            (Path(tree) / "src/game").mkdir(parents=True)
            (Path(tree) / "src/game/a.cpp").write_text("int a;\nint b;\n")
            (Path(tree) / "src/notes.md").write_text("no code\n")
            decomp = {"id": "lb1", "repo": "wasdhjklxyz/lb1", "headline": "exact"}
            data = build_data(decomp, Path(tree))
            (Path(tree) / "matching.json").write_text(json.dumps({"format_version": 4, "progress": self.PROGRESS, "functions": [
                {"name": "g", "symbol": "g", "address": "0x00001000", "units": ["src/game/a.cpp"], "target_size": 30, "exact_match": True}]}))
            newer = build_data(decomp, Path(tree))
        self.assertEqual(data["functions"], [[4096, 30, "m", "f()", 0], [4128, 10, "n", "FUN_00001020"]])
        self.assertEqual((data["totals"], data["sha"]), ({"fuzzy": 80, "exact": 75, "executable": 45, "matched": 1, "functions": 2}, "abc"))
        self.assertEqual(data["history"], [[90000, 1], [200000, 1]])  # the last of each day
        self.assertEqual(data["source"], {"started": 86400, "finished": None, "files": 1, "lines": 2})
        self.assertEqual(data["recent"], [[90000, "b", 1, 10, []]])
        self.assertEqual((newer["totals"]["exact"], newer["functions"]), (40.25, [[4096, 30, "m", "g", 0]]))
        self.assertEqual((newer["history"], newer["source"]), (data["history"], data["source"]))

    def test_a_finished_game_ends_on_its_first_complete_day(self):
        points = [(1, 1, 2), (2, 2, 2), (3, 2, 2)]
        self.assertEqual(_finished(points, {"matched": 2, "functions": 2}), 2)
        self.assertIsNone(_finished(points, {"matched": 2, "functions": 3}))

    def test_undecorate(self):
        for symbol, name in (
            ("PcbatmanNuError", "PcbatmanNuError"),
            ("legogame/pcbatman.cpp:?VuVecSet@@YAXPAUVuVec@@MMMM@Z", "VuVecSet"),
            ("?Update@NetworkObject@@UAEXXZ", "NetworkObject::Update"),
            ("??0Fade@@QAE@XZ", "Fade::Fade"),
            ("??1Fade@@QAE@XZ", "Fade::~Fade"),
            ("??_GFade@@UAEPAXI@Z", "Fade::`deleting destructor'"),
            ("??3ThingManager@@SAXPAX@Z", "ThingManager::operator delete"),
            ("?AddReference@CSlot@?$TPool@U?$TData@$0ELA@@@$0CAA@@@QAEXXZ", "TPool::CSlot::AddReference"),
        ):
            with self.subTest(symbol=symbol):
                self.assertEqual(undecorate(symbol), name)


if __name__ == "__main__":
    unittest.main()
