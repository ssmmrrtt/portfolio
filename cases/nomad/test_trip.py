from itertools import permutations

from trip import PLACES, km, length, plan


def test_distance_is_symmetric_and_real():
    a, b = PLACES["astana"], PLACES["mangystau"]
    assert km(a, b) == km(b, a)
    assert 960 < km((43.238, 76.946), PLACES["astana"]) < 980  # Алматы — Астана по прямой


def test_plan_respects_limit():
    seen = 0
    for limit in range(0, 6000, 250):
        total, order = plan(limit)
        assert total <= limit
        assert len(order) >= seen  # больше километров, не меньше мест
        seen = len(order)
    assert seen == len(PLACES)


def test_full_tour_is_shortest():
    total, order = plan(10_000)
    assert abs(total - min(length(p) for p in permutations(PLACES))) < 1e-6
    assert abs(total - length(order)) < 1e-6


def test_nothing_fits():
    assert plan(5) == (0, ())
