"""Запуск в Telegram: BOT_TOKEN=... python telegram_bot.py"""
import asyncio
import os
import sqlite3

from aiogram import Bot as Telegram
from aiogram import Dispatcher
from aiogram.types import CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, Message

from booking import Bot, Reply


def markup(reply: Reply) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text=text, callback_data=data) for text, data in row]
        for row in reply.buttons])


def dispatcher(bot: Bot) -> Dispatcher:
    dp = Dispatcher()

    @dp.message()
    async def on_message(message: Message):
        reply = bot.handle(message.chat.id, "start")
        await message.answer(reply.text, reply_markup=markup(reply))

    @dp.callback_query()
    async def on_button(query: CallbackQuery):
        await query.answer()
        reply = bot.handle(query.from_user.id, query.data or "")
        if isinstance(query.message, Message):
            await query.message.edit_text(reply.text, reply_markup=markup(reply))

    return dp


async def main():
    bot = Bot(sqlite3.connect("bookings.db"))
    await dispatcher(bot).start_polling(Telegram(os.environ["BOT_TOKEN"]))


if __name__ == "__main__":
    asyncio.run(main())
