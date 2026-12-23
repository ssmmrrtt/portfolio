import random
from itertools import permutations

from route import SERVICE, Stop, solve, visit

DEPOT = Stop(5, 5)


def test_visit_counts_time_length_and_lateness():
    late, length, arrivals = visit(Stop(0, 0), [Stop(2, 0, 5), Stop(2, 3)], pace=3)
    assert arrivals == [6, 6 + SERVICE + 9]
    assert (late, length) == (1, 2 + 3 + 5)


def test_empty_and_same_place():
    assert solve(DEPOT, []) == []
    assert len(solve(DEPOT, [Stop(1, 1), Stop(1, 1)])) == 2


def test_urgent_client_goes_first_even_if_path_is_longer():
    near, urgent = Stop(6, 5), Stop(0, 5, due=15)
    assert solve(DEPOT, [near, urgent])[0] == urgent


def test_every_stop_visited_and_close_to_best():
    """Сравнение с полным перебором на случайных картах из шести адресов."""
    rnd = random.Random(7)
    ours = best = 0
    for _ in range(25):
        stops = [Stop(rnd.randint(0, 12), rnd.randint(0, 8), rnd.choice([None, None, 40, 80])) for _ in range(6)]
        route = solve(DEPOT, stops)
        assert sorted(route, key=repr) == sorted(stops, key=repr)
        mine = visit(DEPOT, route, 3)[:2]
        ideal = min(visit(DEPOT, list(p), 3)[:2] for p in permutations(stops))
        assert mine >= ideal
        assert mine[0] <= ideal[0] + 3
        ours += mine[1]; best += ideal[1]
    assert ours <= best * 1.03
