"""Маршрут курьера по городу с прямоугольной сеткой улиц и временем, к которому ждут клиенты."""
from dataclasses import dataclass
from itertools import combinations

SERVICE = 5  # минут у клиента


@dataclass(frozen=True)
class Stop:
    x: int
    y: int
    due: int | None = None  # минут от выезда, None означает «в любое время»


def distance(a: Stop, b: Stop) -> int:
    """По улицам, а не по прямой."""
    return abs(a.x - b.x) + abs(a.y - b.y)


def visit(depot: Stop, order: list[Stop], pace: int) -> tuple[int, int, list[int]]:
    """Сумма опозданий, длина с возвратом на склад и время прибытия к каждому клиенту."""
    here, clock, late, length, arrivals = depot, 0, 0, 0, []
    for stop in order:
        step = distance(here, stop)
        length += step
        clock += step * pace
        arrivals.append(clock)
        if stop.due is not None:
            late += max(0, clock - stop.due)
        clock += SERVICE
        here = stop
    return late, length + distance(here, depot), arrivals


def solve(depot: Stop, stops: list[Stop], pace: int = 3) -> list[Stop]:
    """Вставка по одному в лучшее место, затем улучшение перестановками.

    Сначала убираем опоздания, потом сокращаем путь.
    """
    def cost(order):
        return visit(depot, order, pace)[:2]

    route: list[Stop] = []
    for stop in sorted(stops, key=lambda s: (s.due is None, s.due or 0, -distance(depot, s))):
        route = min((route[:i] + [stop] + route[i:] for i in range(len(route) + 1)), key=cost)

    best = cost(route)
    while True:
        options = []
        for i, j in combinations(range(len(route) + 1), 2):
            options.append(route[:i] + route[i:j][::-1] + route[j:])  # развернуть участок
        for i in range(len(route)):
            rest = route[:i] + route[i + 1:]
            options += [rest[:j] + [route[i]] + rest[j:] for j in range(len(route))]  # перенести адрес
        candidate = min(options, key=cost, default=route)
        if cost(candidate) >= best:
            return route
        route, best = candidate, cost(candidate)
