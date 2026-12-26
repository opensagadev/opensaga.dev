"""Verify how each repository's matching.json becomes progress data."""
import unittest

from scripts.decomps import read_saga, read_saga_pc, undecorate


class DecompsTest(unittest.TestCase):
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
        self.assertEqual((totals["similar"], totals["exact"], totals["functions"], totals["total"]), (85.6, 15.2, 13, 40))

    def test_saga_pc_draws_library_code_without_counting_it(self):
        def function(name, address, unit, size, exact, percent):
            return {"name": name, "address": address, "units": [unit], "target_size": size,
                    "exact_match": exact, "objdiff_percent": percent}

        report = {"functions": [
            function("Exact", "0x00401000", "src/a.cpp", 30, True, 100.0),
            function("Rounded", "0x00401020", "src/a.cpp", 10, False, 100.0),
            function("_memcpy", "0x00401040", "lib/libcmt", 50, True, 100.0),
            function("Unsized", "0x00401080", "src/a.cpp", None, False, None),
        ]}
        rows, totals = read_saga_pc(report)
        self.assertEqual([row[2] for row in rows], ["m", "s", "l"])
        self.assertEqual((totals["matched"], totals["functions"], totals["total"], totals["exact"]), (1, 2, 40, 75))
        self.assertEqual(read_saga_pc(report, total=60)[1]["exact"], 50)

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
