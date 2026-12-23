"""Разбор банковской выписки: группы трат, подписки, двойные списания.

  python statement.py выписка.csv
"""
import csv
import io
import re
import sys
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

GROUPS = {
    "Продукты": ("magnum", "small", "galmart", "продукты"),
    "Кафе": ("coffee", "кофе", "кафе", "wolt", "glovo", "burger"),
    "Транспорт": ("yandex go", "такси", "азс", "helios", "onay"),
    "Подписки": ("netflix", "spotify", "youtube", "icloud", "chatgpt"),
    "Дом": ("квартплата", "аренда", "beeline", "алсеко"),
}
OTHER = "Остальное"


@dataclass(frozen=True)
class Row:
    line: int
    day: date
    name: str
    amount: Decimal  # расход больше нуля


def money(text: str) -> Decimal:
    """'-1 234,50 ₸' превращается в -1234.50."""
    value = Decimal(re.sub(r"[\s₸]", "", text).replace("−", "-").replace(",", "."))
    if not value.is_finite():
        raise InvalidOperation
    return value.quantize(Decimal("0.01"))


def day(text: str) -> date:
    for form in ("%d.%m.%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(text.strip(), form).date()
        except ValueError:
            pass
    raise ValueError("непонятная дата")


def parse(text: str) -> tuple[list[Row], list[str]]:
    """Возвращает расходы и список строк, которые не удалось прочитать. Молча ничего не теряет."""
    rows, errors = [], []
    text = text.lstrip("\ufeff")
    delimiter = ";" if ";" in text else ","
    for cells in (reader := csv.reader(io.StringIO(text), delimiter=delimiter)):
        n = reader.line_num
        if not any(c.strip() for c in cells) or cells[0].strip().lower() == "дата":
            continue
        try:
            when, name, amount = cells[:3]
            value = money(amount)
            if value < 0:
                rows.append(Row(n, day(when), " ".join(name.split()), -value))
            else:
                day(when)
        except InvalidOperation:
            errors.append(f"Строка {n}: непонятная сумма")
        except ValueError:
            errors.append(f"Строка {n}: нужны дата, описание и сумма")
    return rows, errors


def group(name: str) -> str:
    low = name.lower()
    return next((g for g, words in GROUPS.items() if any(w in low for w in words)), OTHER)


def subscriptions(rows: list[Row]) -> list[dict]:
    """Подписка: не меньше трёх списаний через 26–35 дней, суммы отличаются не больше чем на 15%."""
    by_name = defaultdict(list)
    for r in rows:
        by_name[r.name.lower()].append(r)
    found = []
    for items in by_name.values():
        items.sort(key=lambda r: r.day)
        gaps = [(b.day - a.day).days for a, b in zip(items, items[1:])]
        sums = [r.amount for r in items]
        if len(items) >= 3 and all(26 <= g <= 35 for g in gaps) and max(sums) <= min(sums) * Decimal("1.15"):
            found.append({"name": items[-1].name, "amount": sums[-1], "year": sums[-1] * 12,
                          "raised": sums[-1] - sums[0]})
    return sorted(found, key=lambda s: -s["year"])


def duplicates(rows: list[Row]) -> list[dict]:
    """Одинаковые получатель, сумма и день. Программа только показывает, решает человек."""
    seen = defaultdict(list)
    for r in rows:
        seen[r.day, r.name.lower(), r.amount].append(r)
    return [{"name": i[0].name, "day": f"{i[0].day:%d.%m.%Y}", "amount": i[0].amount, "count": len(i)}
            for i in seen.values() if len(i) > 1]


def analyze(text: str) -> dict:
    rows, errors = parse(text)
    groups = defaultdict(Decimal)
    for r in rows:
        groups[group(r.name)] += r.amount
    return {"count": len(rows), "total": sum(groups.values(), Decimal(0)),
            "groups": sorted(groups.items(), key=lambda g: -g[1]),
            "subscriptions": subscriptions(rows), "duplicates": duplicates(rows), "errors": errors}


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8-sig") as f:
        result = analyze(f.read())
    print(f"Расходов: {result['count']}, всего {result['total']} ₸")
    for name, amount in result["groups"]:
        print(f"  {name:<12}{amount:>14}")
    for s in result["subscriptions"]:
        print(f"Подписка {s['name']}: {s['year']} ₸ в год")
    for d in result["duplicates"]:
        print(f"Возможный повтор {d['day']} {d['name']}: {d['amount']} ₸, {d['count']} раза")
    print(*result["errors"], sep="\n")
