# Портфолио

Сайт: https://ssmmrrtt.github.io/portfolio/

| Проект | Что показывает | Стек |
|---|---|---|
| [Бот записи](cases/bot) | свободное время, защита от двойной записи | Python, aiogram, SQLite |
| [Разбор выписки](cases/statement) | группы трат, подписки, двойные списания | Python, csv, Decimal |
| [Маршрут курьера](cases/route) | короткий путь с учётом сроков, сверка с полным перебором | Python |
| [Конфигуратор светильников](cases/lamp) | 3D из параметров, расчёт цены, ссылка на сборку | JavaScript, Three.js |
| [Бронь столика](cases/tables) | план зала, пересечения по времени | JavaScript, SVG |
| [Бит-машина](cases/beat) | точный ритм и синтез звука | JavaScript, Web Audio |
| [1С, CRM и Excel в PostgreSQL](cases/dwh) | разбор спорных названий на данных проекта [dwh-demo](https://github.com/ssmmrrtt/dwh-demo) | Python, PostgreSQL |
| [Отчёт о продажах](cases/sales) | фильтры и открытый SQL за каждым графиком | SQL, SQLite |
| [Когда заказывать товар](cases/stock) | точка заказа, страховой запас, прогон на 60 дней | JavaScript |

Проекты на Python работают прямо в браузере через Pyodide.

Ссылка под вакансию: `?role=python`, `?role=web` или `?role=data`. У каждой вкладки свой набор проектов.

## Запуск

Сборка не нужна.

```
python -m http.server 8123
```

Тесты:

```
node --test
uv run --no-project --with aiogram --with pytest pytest
```

Все данные вымышлены. Проекты сделаны с помощью Claude Code.
Лицензии шрифтов, Three.js и sql.js лежат рядом с файлами в `assets`.
