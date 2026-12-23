import asyncio
import sqlite3
from datetime import datetime

import pytest

from booking import MASTERS, SERVICES, Bot

NOW = datetime(2026, 12, 23, 12, 10)


@pytest.fixture
def bot():
    return Bot(sqlite3.connect(":memory:"), now=lambda: NOW)


def labels(reply):
    return [text for row in reply.buttons for text, _ in row]


def test_full_path_by_buttons(bot):
    reply = bot.handle(1, "book")
    for label in ("Стрижка, 60", "Олег", "чт 24.12", "10:00", "Подтвердить"):
        data = next(d for row in reply.buttons for t, d in row if t.startswith(label))
        reply = bot.handle(1, data)
    assert "Готово" in reply.text
    assert "24.12 10:00, Стрижка, Олег" in bot.handle(1, "my").text


def test_booked_time_blocks_overlaps_only_for_that_master(bot):
    bot.handle(1, "ok:cut:oleg:2026-12-24:1200")
    assert {"11:30", "12:00", "12:30"}.isdisjoint(labels(bot.handle(2, "day:cut:oleg:2026-12-24")))
    assert {"11:00", "13:00"} <= set(labels(bot.handle(2, "day:cut:oleg:2026-12-24")))
    assert "12:00" in labels(bot.handle(2, "day:cut:timur:2026-12-24"))


def test_second_client_cannot_take_same_time(bot):
    bot.handle(1, "ok:cut:oleg:2026-12-24:1200")
    assert "уже заняли" in bot.handle(2, "ok:beard:oleg:2026-12-24:1230").text
    assert bot.db.execute("select count(*) from booking").fetchone() == (1,)


def test_past_and_closing_time(bot):
    today = labels(bot.handle(1, "day:full:oleg:2026-12-23"))
    assert today[0] == "12:30" and "18:30" in today and "19:00" not in today


@pytest.mark.parametrize("data", [
    "", "ok", "service:x", "day:cut:x:2026-12-24", "day:cut:oleg:завтра", "ok:cut:oleg:2025-01-01:1000",
    "ok:cut:oleg:2027-12-24:1000", "cancel:x", "time:cut:oleg:2026-12-24:9999"])
def test_garbage_never_crashes_or_saves(bot, data):
    assert bot.handle(1, data).buttons
    assert bot.db.execute("select count(*) from booking").fetchone() == (0,)


def test_only_owner_cancels(bot):
    bot.handle(1, "ok:cut:oleg:2026-12-24:1200")
    assert "уже нет" in bot.handle(2, "cancel:1").text
    assert "отменена" in bot.handle(1, "cancel:1").text


def test_callback_data_fits_telegram_limit():
    longest = f"master:{max(SERVICES, key=len)}:{max(MASTERS, key=len)}:2026-12-24:1000"
    assert len(longest.encode()) <= 64


def test_telegram_adapter(bot):
    from aiogram import Bot as Telegram
    from aiogram.types import CallbackQuery, Chat, Message, Update, User
    from telegram_bot import dispatcher

    calls = []

    class Fake(Telegram):
        async def __call__(self, method, request_timeout=None):
            calls.append(method)

    user = User(id=7, is_bot=False, first_name="Анна")
    message = Message(message_id=1, date=NOW, chat=Chat(id=7, type="private"), from_user=user, text="/start")
    query = CallbackQuery(id="1", from_user=user, chat_instance="1", message=message, data="book")

    async def run():
        dp, telegram = dispatcher(bot), Fake("1:test")
        await dp.feed_update(telegram, Update(update_id=1, message=message))
        await dp.feed_update(telegram, Update(update_id=2, callback_query=query))

    asyncio.run(run())
    assert [type(c).__name__ for c in calls] == ["SendMessage", "AnswerCallbackQuery", "EditMessageText"]
    assert calls[2].text == "Выберите услугу"
