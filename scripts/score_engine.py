import json

from data_loader import load_elements_catalogue, load_elements_catalogue_for_document
from paths import FIXTURES
from scoring import element_value as _element_value
from scoring import goe_points as _goe_points
from scoring import index_catalogue

_DEFAULT_CAT = None
_DEFAULT_TABLES = None


def _default_tables():
    global _DEFAULT_CAT, _DEFAULT_TABLES
    if _DEFAULT_TABLES is None:
        _DEFAULT_CAT = load_elements_catalogue()
        _DEFAULT_TABLES = index_catalogue(_DEFAULT_CAT)
    return _DEFAULT_TABLES


def tables_for_document(doc: dict) -> tuple[dict, dict, dict]:
    return index_catalogue(load_elements_catalogue_for_document(doc))


def element_value(code: str, doc: dict | None = None) -> float:
    if doc is not None:
        jump, spin, seq = tables_for_document(doc)
    else:
        jump, spin, seq = _default_tables()
    return _element_value(code, jump=jump, spin=spin, seq=seq)


def goe_points(code: str, goe: float, base_value: float, doc: dict) -> float:
    jump, spin, seq = tables_for_document(doc)
    return _goe_points(code, goe, base_value, jump=jump, spin=spin, seq=seq)


if __name__ == "__main__":
    doc = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text())
    els = [e for e in doc["events"] if e["kind"] == "element"]
    print(f"{'CODE':<10}{'CACHED':>8}{'ENGINE':>8}   match")
    total_cached = total_engine = 0.0
    for e in els:
        code = e["element"]["code"]
        cached = e["element"].get("plannedBaseValue", 0.0)
        engine = element_value(code, doc)
        total_cached += cached
        total_engine += engine
        print(f"{code:<10}{cached:>8.2f}{engine:>8.2f}   {'OK' if abs(cached - engine) < 0.01 else 'DIFF'}")
    print(f"{'TOTAL':<10}{total_cached:>8.2f}{total_engine:>8.2f}")
    print()
    for demo in ["3Lz<", "3F<<", "3Lz+3T", "2A"]:
        print(f"  derived {demo:<9} = {element_value(demo, doc):.2f}")
