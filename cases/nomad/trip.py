"""Куда успеть съездить из Алматы, если есть только столько-то километров."""
from functools import lru_cache
from itertools import combinations, permutations
from math import asin, cos, radians, sin, sqrt

HOME = (43.238, 76.946)
PLACES = {  # широта, долгота
    "almaty": (43.051, 76.985),
    "charyn": (43.353, 79.069),
    "kolsai": (42.986, 78.326),
    "kaindy": (42.985, 78.466),
    "turkistan": (43.298, 68.271),
    "astana": (51.128, 71.430),
    "mangystau": (43.413, 54.069),
}


@lru_cache(maxsize=None)
def km(a, b) -> float:
    """Расстояние по прямой между точками на Земле."""
    (lat1, lon1), (lat2, lon2) = ([radians(v) for v in p] for p in sorted((a, b)))
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371 * asin(sqrt(h))


def length(order) -> float:
    points = [HOME, *(PLACES[p] for p in order), HOME]
    return sum(km(a, b) for a, b in zip(points, points[1:]))


@lru_cache(maxsize=None)
def tours() -> list[tuple[float, tuple[str, ...]]]:
    """Кратчайший круг для каждого набора мест. Мест семь, поэтому хватает полного перебора."""
    return [min((length(order), order) for order in permutations(places) if order[0] <= order[-1])
            for size in range(1, len(PLACES) + 1) for places in combinations(PLACES, size)]


def plan(limit: float) -> tuple[float, tuple[str, ...]]:
    """Больше всего мест в пределах limit километров, при равенстве самый короткий путь."""
    return min((t for t in tours() if t[0] <= limit), key=lambda t: (-len(t[1]), t[0]), default=(0, ()))
