"""ChSq compile assessment tests."""

from choreo_sequence import CHSQ_CODE, assess_chsq_from_moves


def test_two_distinct_moves():
    moves = [
        {"expressionId": "choreo.lunge", "label": "Lunge"},
        {"expressionId": "choreo.fan_kick", "label": "Fan kick"},
    ]
    a = assess_chsq_from_moves(moves)
    assert a.valid
    assert a.code == CHSQ_CODE
    assert a.distinct_movements == 2


def test_duplicate_moves_warn():
    moves = [
        {"expressionId": "choreo.lunge", "label": "Lunge"},
        {"expressionId": "choreo.lunge", "label": "Lunge"},
    ]
    a = assess_chsq_from_moves(moves)
    assert not a.valid
    assert a.warnings


def main() -> int:
    test_two_distinct_moves()
    test_duplicate_moves_warn()
    print("[OK]: choreo sequence tests passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
