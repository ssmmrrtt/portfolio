# Портфолио

Сайт: https://ssmmrrtt.github.io/portfolio/

| Проект | Что показывает | Стек |
|---|---|---|
| [Кофейня «Полдень»](cases/cafe) | кофе закручивается в спираль и раскрывается в меню, заказ | WebGL, JavaScript |
| [Ресторан «Угли»](cases/grill) | огонь раскрывается из букв при прокрутке, искры, бронь | CSS, Canvas |
| [Домики «Высоко»](cases/peak) | 3D-домик собирается на скале при прокрутке, расчёт стоимости с тестами | Three.js, JavaScript |
| [Цветы «Охапка»](cases/flowers) | веер букетов, открытка с предпросмотром | CSS, JavaScript |
| [Барбершоп «Бритва»](cases/barber) | проход в барбершоп по кадрам, запись без пересечений, на сайте и в [Telegram-боте](cases/bot) один код | Python, SQLite, Canvas |
| [Кочевник](cases/nomad) | небо рвётся и открывает семь мест, маршрут под заданные километры | Python, Canvas |
| [Оттенок](cases/tint) | палитра снимка методом k-средних раскладывается веером красок | Python, Canvas |
| [Гараж](cases/garage) | конфигуратор: машина, свет, салон, время и свой номер, цена с тестами | JavaScript, CSS |
| [Глубина](cases/depth) | погружение, привязанное к прокрутке | JavaScript, CSS |
| [Кадр](cases/frame) | планета из фотографий, внутрь которой можно влететь | Three.js |
| [Сезон](cases/season) | график цен, вырезанный из фотографии | JavaScript, CSS |
| [Квадрат](cases/homes) | город отъезжает в окно квартиры, фильтры собирают SQL с оконной функцией | SQL, SQLite, JavaScript |
| [Сколько печь](cases/bake) | утро пекаря при прокрутке, прибыль против списаний, сверка с формулой | JavaScript |

Ранние проекты: [выписка](cases/statement), [маршрут](cases/route), [лампа](cases/lamp), [столики](cases/tables), [биты](cases/beat), [хранилище](cases/dwh), [продажи](cases/sales), [запасы](cases/stock).

Проекты на Python работают прямо в браузере через Pyodide.

Ссылка под вакансию: `?role=sites`, `?role=python`, `?role=web` или `?role=data`. У каждой вкладки свой набор проектов.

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

Все данные и заведения вымышлены. Фотографии с [Unsplash](https://unsplash.com/license), видео барбершопа из бесплатного шаблона. Проекты сделаны с помощью Claude Code.
Лицензии шрифтов, Three.js и sql.js лежат рядом с файлами в `assets`.
