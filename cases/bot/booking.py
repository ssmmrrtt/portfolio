"""Логика бота записи. Не знает про Telegram, поэтому работает и в тестах, и в браузере.

Весь путь записи хранится в данных кнопки ("time:cut:oleg:2026-12-24:0930"),
так что перезапуск бота не обрывает начатый диалог.
"""
import sqlite3
from contextlib import closing
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta

SERVICES = {  # название, минуты, цена
    "cut": ("Стрижка", 60, 6000),
    "beard": ("Борода", 30, 3500),
    "full": ("Стрижка и борода", 90, 8500),
}
MASTERS = {"oleg": "Олег", "timur": "Тимур"}
OPEN, CLOSE = time(10), time(20)
STEP = timedelta(minutes=30)
DAYS_AHEAD = 6
WEEKDAYS = ("пн", "вт", "ср", "чт", "пт", "сб", "вс")

SCHEMA = """create table if not exists booking (
    id integer primary key,
    user_id integer not null,
    service text not null,
    master text not null,
    starts text not null,
    ends text not null
)"""


@dataclass
class Reply:
    text: str
    buttons: list[list[tuple[str, str]]] = field(default_factory=list)


MENU = [[("Записаться", "book")], [("Мои записи", "my")]]


class Bot:
    def __init__(self, db: sqlite3.Connection, now=datetime.now):
        self.db, self.now = db, now
        db.isolation_level = None  # транзакциями управляем сами
        db.execute(SCHEMA)

    def handle(self, user_id: int, data: str) -> Reply:
        """data приходит от клиента, поэтому любой мусор ведёт в меню, а не в ошибку."""
        action, *args = data.split(":")
        try:
            match action, args:
                case "book", []:
                    return self._services()
                case "service", [service]:
                    return self._masters(service)
                case "master", [service, master]:
                    return self._days(service, master)
                case "day", [service, master, day]:
                    return self._times(service, master, date.fromisoformat(day))
                case "time", [service, master, day, clock]:
                    return self._confirm(service, master, self._start(day, clock))
                case "ok", [service, master, day, clock]:
                    return self._save(user_id, service, master, self._start(day, clock))
                case "my", []:
                    return self._mine(user_id)
                case "cancel", [booking_id]:
                    return self._cancel(user_id, int(booking_id))
        except (KeyError, ValueError):
            return Reply("Эта кнопка устарела. Начнём заново?", MENU)
        return Reply("Здравствуйте! Я записываю в барбершоп. Что сделать?", MENU)

    @staticmethod
    def _start(day: str, clock: str) -> datetime:
        return datetime.strptime(f"{day} {clock}", "%Y-%m-%d %H%M")

    def _free(self, service: str, master: str, day: date) -> list[datetime]:
        """Начала, при которых услуга целиком помещается в рабочий день и не задевает записи."""
        length = timedelta(minutes=SERVICES[service][1])
        MASTERS[master]
        today = self.now().date()
        if not today <= day < today + timedelta(days=DAYS_AHEAD):
            raise ValueError("день вне расписания")
        busy = [(datetime.fromisoformat(a), datetime.fromisoformat(b)) for a, b in self.db.execute(
            "select starts, ends from booking where master = ? and date(starts) = ?",
            (master, day.isoformat()))]
        slots, start = [], datetime.combine(day, OPEN)
        while start + length <= datetime.combine(day, CLOSE):
            if start > self.now() and all(start + length <= a or start >= b for a, b in busy):
                slots.append(start)
            start += STEP
        return slots

    def _services(self) -> Reply:
        return Reply("Выберите услугу", [
            [(f"{name}, {minutes} мин, {price} ₸", f"service:{key}")]
            for key, (name, minutes, price) in SERVICES.items()])

    def _masters(self, service: str) -> Reply:
        return Reply(f"{SERVICES[service][0]}. К кому записать?", [
            [(name, f"master:{service}:{key}") for key, name in MASTERS.items()],
            [("‹ Назад", "book")]])

    def _days(self, service: str, master: str) -> Reply:
        days = [self.now().date() + timedelta(days=i) for i in range(DAYS_AHEAD)]
        buttons = [(f"{WEEKDAYS[d.weekday()]} {d:%d.%m}", f"day:{service}:{master}:{d}")
                   for d in days if self._free(service, master, d)]
        return Reply(f"{MASTERS[master]}, {SERVICES[service][0].lower()}. Какой день?",
                     [*(buttons[i:i + 3] for i in range(0, len(buttons), 3)),
                      [("‹ Назад", f"service:{service}")]])

    def _times(self, service: str, master: str, day: date) -> Reply:
        buttons = [(f"{s:%H:%M}", f"time:{service}:{master}:{s:%Y-%m-%d:%H%M}")
                   for s in self._free(service, master, day)]
        text = f"{day:%d.%m}, свободное время:" if buttons else f"{day:%d.%m} всё занято."
        return Reply(text, [*(buttons[i:i + 4] for i in range(0, len(buttons), 4)),
                            [("‹ Назад", f"master:{service}:{master}")]])

    def _confirm(self, service: str, master: str, start: datetime) -> Reply:
        name, minutes, price = SERVICES[service]
        return Reply(f"{name}, {MASTERS[master]}\n{start:%d.%m в %H:%M}, {minutes} мин\n{price} ₸",
                     [[("Подтвердить", f"ok:{service}:{master}:{start:%Y-%m-%d:%H%M}")],
                      [("‹ Другое время", f"day:{service}:{master}:{start:%Y-%m-%d}")]])

    def _save(self, user_id: int, service: str, master: str, start: datetime) -> Reply:
        # Блокируем запись в базу до проверки: иначе двое займут одно время.
        self.db.execute("begin immediate")
        try:
            free = start in self._free(service, master, start.date())
            if free:
                end = start + timedelta(minutes=SERVICES[service][1])
                self.db.execute(
                    "insert into booking (user_id, service, master, starts, ends) values (?, ?, ?, ?, ?)",
                    (user_id, service, master, start.isoformat(), end.isoformat()))
            self.db.execute("commit")
        except BaseException:
            self.db.execute("rollback")
            raise
        if not free:
            reply = self._times(service, master, start.date())
            reply.text = "Это время уже заняли. " + reply.text
            return reply
        return Reply(f"Готово! Ждём вас {start:%d.%m в %H:%M}. Мастер: {MASTERS[master]}.", MENU)

    def _mine(self, user_id: int) -> Reply:
        rows = self.db.execute(
            "select id, service, master, starts from booking where user_id = ? and starts > ? order by starts",
            (user_id, self.now().isoformat())).fetchall()
        if not rows:
            return Reply("Записей пока нет.", MENU)
        items = [(i, SERVICES[s][0], MASTERS[m], datetime.fromisoformat(t)) for i, s, m, t in rows]
        return Reply("Ваши записи:\n" + "\n".join(f"{t:%d.%m %H:%M}, {s}, {m}" for _, s, m, t in items),
                     [*([(f"Отменить {t:%d.%m %H:%M}", f"cancel:{i}")] for i, _, _, t in items),
                      [("‹ Меню", "start")]])

    def _cancel(self, user_id: int, booking_id: int) -> Reply:
        with closing(self.db.execute("delete from booking where id = ? and user_id = ?",
                                     (booking_id, user_id))) as cur:
            found = cur.rowcount
        return Reply("Запись отменена." if found else "Такой записи уже нет.", MENU)
