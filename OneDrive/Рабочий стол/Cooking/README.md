# Cooking app onboarding

Этот репозиторий содержит требования, дизайн и техническую спецификацию для мобильного приложения бронирования кулинарных классов. Для старта backend-части добавлен базовый шаблон PostgreSQL и инструкции по инициализации базы данных.

## Что уже есть в репозитории

- требования и пользовательские истории в папке [1-elicitation](1-elicitation) и [2-requirements](2-requirements)
- дизайн экранов и технический дизайн в [3-design](3-design) и [4-technical-design](4-technical-design)
- технические правила для booking-формы в [5-technical-spec](5-technical-spec)
- OpenAPI-контракт в [api](api)

## Быстрый старт

1. Скопируйте переменные окружения:
   ```bash
   copy .env.example .env
   ```
2. Запустите PostgreSQL:
   ```bash
   docker compose up -d postgres
   ```
3. Проверьте, что база инициализировалась:
   ```bash
   docker compose ps
   ```
4. При необходимости подключитесь к базе:
   ```bash
   psql "postgresql://cooking:cooking@localhost:5432/cooking_app"
   ```

## Инициализация базы данных

Схема PostgreSQL находится в [db/postgresql/001_init.sql](db/postgresql/001_init.sql). Она создает:

- таблицы для программ, шефов, опций аренды и слотов
- таблицы для броней, опций брони, аллергий и причин отмены
- ограничения, которые отражают правила из ТЗ:
  - слот доступен только при `status = 'available'` и `remaining_seats > 0`
  - `remaining_seats` не может быть отрицательным и не может превышать `capacity`
  - бронь поддерживает статусы `active`, `cancelled_by_client`, `cancelled_by_studio`, `conducted`, `no_show`
  - для статуса `cancelled_by_studio` обязательно указывать причину отмены
  - одна активная бронь на один слот для одного клиента

## Ограничения, проверенные в миграции

- `slots.capacity > 0`
- `slots.remaining_seats >= 0`
- `slots.remaining_seats <= capacity`
- `slots.status IN ('available','cancelled')`
- `slot_rental_options.available_quantity >= 0`
- `rental_options.price >= 0`
- `booking_rental_options.quantity >= 1`
- `booking_allergies.allergy_text` не пустой
- `booking_cancellations.reason_text` не пустой для отмены студией

## Следующие шаги

После запуска базы можно переходить к реализации backend-слоя и API по контракту из [api](api).
