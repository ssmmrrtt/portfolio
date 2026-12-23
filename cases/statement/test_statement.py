from decimal import Decimal as D

import pytest

from statement import analyze, money, parse


def csv_of(*rows):
    return "Дата;Описание;Сумма\n" + "\n".join(rows)


def test_groups_sum_to_total():
    r = analyze(csv_of("01.10.2026;MAGNUM 12;-10 500,50", "02.10.2026;Такси;-1500", "03.10.2026;Зарплата;400000"))
    assert dict(r["groups"]) == {"Продукты": D("10500.50"), "Транспорт": D("1500")}
    assert r["total"] == D("12000.50") and r["count"] == 2


def test_subscription_found_with_price_rise():
    [s] = analyze(csv_of("05.08.2026;Netflix;-4000", "05.09.2026;NETFLIX;-4000", "05.10.2026;Netflix;-4500"))["subscriptions"]
    assert (s["amount"], s["year"], s["raised"]) == (D(4500), D(54000), D(500))


@pytest.mark.parametrize("rows", [
    ("05.08.2026;Кофе;-900", "09.08.2026;Кофе;-900", "20.08.2026;Кофе;-900"),        # не раз в месяц
    ("05.08.2026;Magnum;-9000", "05.09.2026;Magnum;-25000", "05.10.2026;Magnum;-4000"),  # разные суммы
    ("05.09.2026;Netflix;-4000", "05.10.2026;Netflix;-4000"),                          # всего два раза
])
def test_ordinary_purchases_are_not_subscriptions(rows):
    assert analyze(csv_of(*rows))["subscriptions"] == []


def test_duplicate_same_day_only():
    r = analyze(csv_of("01.10.2026;Wolt;-5000", "01.10.2026;wolt;-5000", "02.10.2026;Wolt;-5000"))
    assert [(d["day"], d["count"]) for d in r["duplicates"]] == [("01.10.2026", 2)]


def test_bad_lines_are_reported_not_lost():
    rows, errors = parse(csv_of("01.10.2026;A;-1", "31.02.2026;B;-1", "01.10.2026;C;сто", "мусор", "01.10.2026;D;NaN"))
    assert len(rows) == 1
    assert errors == ["Строка 3: нужны дата, описание и сумма", "Строка 4: непонятная сумма",
                      "Строка 5: нужны дата, описание и сумма", "Строка 6: непонятная сумма"]


def test_formats_and_empty():
    assert money("−1\u00a0234,50 ₸") == D("-1234.50")
    assert parse('\ufeff2026-10-01,"Кафе, центр",-10')[0][0].name == "Кафе, центр"
    assert analyze("")["total"] == 0
