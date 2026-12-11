# Backend

Стек: Python, FastAPI, SQLModel, PostgreSQL, JWT (`fastapi_jwt`), `python-pptx`, email-нотификатор.

## Запуск

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cd src && uvicorn main:app --reload
```

Точка входа — `main:app` из `backend/src` (не `app.main:app`). Swagger: http://localhost:8000/docs.

Переменные окружения — в `backend/.env` (не коммитится), шаблон — `backend/.env.example`: `db_connection_string`, `jwt_secret`, `jwt_algorithm`, `smtp_*`, `admin_*`, `environment`. Значения `environment`: `DEV` (OTP печатается в консоль через `MockNotifier`) и `RELEASE` (отправка почты).

## Проверки

Отдельного backend-CI сейчас нет: `ci.yml` проверяет только frontend, а `deploy-backend.yml` деплоит стек по push в `dev`/`rc`. Линтер и тесты запускаются вручную:

| Команда                 | Что делает                                           |
| ----------------------- | ---------------------------------------------------- |
| `ruff check .`          | линтер (вручную, в CI не входит)                     |
| `ruff format --check .` | проверка форматирования (`ruff format .` исправляет) |
| `pytest`                | тесты (пока их нет, команда завершится кодом 5)      |

## Доступ к карточкам

`POST /cards/get_cards` сначала ограничивает выборку по роли, затем применяет фильтры запроса:

| Роль | Видимые карточки |
| --- | --- |
| гость без токена и роль `guest` | `public` + `published` |
| `auth_guest` | `public`/`protected` + `published` |
| `author` | свои карточки в любом статусе + чужие `published` с доступными видимостями |
| `admin` | все карточки |

Поле `visibilities` в `CardGetData` дополнительно сужает выборку по доступу. Оно не расширяет права: например, автор с `visibilities: ["private"]` получит только свои приватные карточки, а гость — пустой список.

## Импорт и экспорт карточек

- `POST /cards/export` — один слайд по `id`.
- `POST /cards/export_preview` — данные карточек для окна предпросмотра. Принимает `ids` либо те же фильтры, что `get_cards`, плюс `excluded_ids`.
- `POST /cards/export_multiple` — один PPTX со всеми карточками из `export_preview`. Правила доступа те же, что у списка.
- `POST /cards/import_preview` — разбирает несколько PPTX и возвращает найденные слайды без записи в БД.
- `POST /cards/import_multiple` — создаёт по карточке на каждый выбранный слайд, возвращает `count`, `ids` и ошибки по файлам. Поле `selection` в multipart принимает JSON-массив `{ file_index, slide_index, category_id, visibility }`; категория и видимость задаются для каждого слайда отдельно. Без `selection` можно передать общие `category_id`/`visibility` в query.
- `POST /cards/import` оставлен для одиночного импорта.

Парсер ищет в презентации слайды с маркером `Примеры вскрытия резервов производительности`. Поэтому файл, полученный через массовый экспорт, можно снова импортировать: каждый слайд станет отдельной карточкой.

## Известные ограничения

Список добавлен в документацию, чтобы не потерять при следующем заходе.

- `AuthCode.create_code_for_user` вызывает `session.delete_all(...)`, которого нет у SQLModel `Session`; также сохраняет `new_data=None` вместо нового кода.
- `POST /cards/create` индексирует три результата без проверки длины; в `POST /cards/get` третий результат скопирован со второго.
- Роль `author` назначается администратором через `POST /admin/update_user` (страница `/users`); регистрация по-прежнему создаёт `guest`.
- Нет `logout`: refresh-cookie остаётся на устройстве после выхода из интерфейса.
- `AuthMiddleware` использует приватные поля `fastapi_jwt`; refresh-cookie выставляется без `HttpOnly`/`Secure`/`SameSite`.
- CORS разрешает `*` вместе с `allow_credentials=True`.
- `smtp_port=465` в `.env.example`, а нотификатор использует STARTTLS — для 465 нужен implicit TLS.
- Предпросмотр слайдов на фронте строится по распознанным данным карточки, а не по изображению PPTX.

Общие сценарии — в [корневом README](../../README.md).
