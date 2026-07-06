# Шаг 4 — Технический дизайн

Этот документ соединяет требования из [2-requirements/functional-requirements.md](../2-requirements/functional-requirements.md) и предметную область из [1-elicitation/domain.md](../1-elicitation/domain.md) с моделью данных и сценариями взаимодействия. Он служит мостом к будущему контракту API для создания и просмотра броней.

## 1. Что из требований становится данными

| Требование | Сущность/данные |
|---|---|
| FR-001, FR-010 | Slot, Program, Chef, вместимость и ограничения по классу |
| FR-002, FR-003, FR-004, FR-005 | Booking, BookingRentalOption, BookingAllergy, статус брони |
| FR-006, FR-007, FR-008, FR-011 | CancellationReason, lifecycle статуса брони, блокировка повторной записи |
| FR-009 | Feedback (можно добавить как следующий шаг расширения) |

## 2. ER-модель

### 2.1. Простая доменная модель

Сущности, которые приложение только читает, приходят из бэкенда и не создаются на стороне клиента:
- Slot
- Program
- Chef
- RentalOption
- SlotRentalOption

Сущности, которые приложение меняет:
- Booking
- BookingRentalOption
- BookingAllergy
- BookingCancellation

```mermaid
erDiagram
    CUSTOMER ||--o{ BOOKING : creates
    SLOT ||--o{ BOOKING : contains
    SLOT }o--|| PROGRAM : described_by
    SLOT }o--|| CHEF : conducted_by
    SLOT ||--o{ SLOT_RENTAL_OPTION : offers
    RENTAL_OPTION ||--o{ SLOT_RENTAL_OPTION : available_as
    BOOKING ||--o{ BOOKING_RENTAL_OPTION : selects
    BOOKING ||--o{ BOOKING_ALLERGY : declares
    BOOKING ||--o| BOOKING_CANCELLATION : may_have

    CUSTOMER {
        string id PK
        string externalUserId
    }

    SLOT {
        string id PK
        datetime startsAt
        int capacity
        int remainingSeats
        string status
        string cancellationReason
    }

    PROGRAM {
        string id PK
        string title
        string description
    }

    CHEF {
        string id PK
        string fullName
        string photoUrl
    }

    RENTAL_OPTION {
        string id PK
        string name
        string unit
        decimal price
    }

    SLOT_RENTAL_OPTION {
        string slotId FK
        string rentalOptionId FK
        int availableQuantity
    }

    BOOKING {
        string id PK
        string customerId FK
        string slotId FK
        string status
        datetime createdAt
        datetime cancelledAt
    }

    BOOKING_RENTAL_OPTION {
        string bookingId FK
        string rentalOptionId FK
        int quantity
    }

    BOOKING_ALLERGY {
        string bookingId FK
        string allergyText
    }

    BOOKING_CANCELLATION {
        string bookingId FK
        string reasonCode
        string reasonText
        datetime cancelledAt
    }
```

### 2.2. Ключевые правила данных

- Slot — источник правды по расписанию; клиент только читает его состояние и доступные места.
- Booking — единственная сущность, которую клиент создаёт и меняет в рамках текущего сценария.
- BookingRentalOption и BookingAllergy — свойства брони, которые передаются в запросе createBooking.
- Повторная запись на отменённый студией слот запрещена: это правило должно проверяться на уровне backend до создания новой Booking.
- Для сценария createBooking важно, что backend должен защищать от двойной записи на один слот даже при параллельных запросах.

## 3. Sequence-диаграмма createBooking

Сценарий покрывает три основных ответа API:
- 201 Created — бронь успешно создана
- 409 Conflict — конфликт по доступности или дублирующей броне
- 410 Gone — слот больше недоступен (отменён, уже начался, удалён)

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Клиент
    participant App as Mobile App
    participant API as API /bookings
    participant Backend as Backend Service
    participant Store as Booking Store

    Customer->>App: Нажатие «Забронировать»
    App->>API: POST /bookings { slotId, rentalItems, allergies }
    API->>Backend: createBooking(command)
    Backend->>Store: Проверить Slot и текущие Booking

    alt Успех
        Backend->>Store: Создать Booking, зафиксировать место
        Store-->>Backend: Booking created
        Backend-->>API: 201 Created + booking
        API-->>App: 201 Created
        App-->>Customer: Показать экран успешной записи

    else Конфликт доступности
        Backend-->>API: 409 Conflict
        API-->>App: 409 Conflict
        App-->>Customer: Показать ошибку «Место занято / бронь уже существует»

    else Слот недоступен
        Backend-->>API: 410 Gone
        API-->>App: 410 Gone
        App-->>Customer: Показать ошибку «Слот больше недоступен»
    end
```

## 4. Как этот дизайн переводится в API-контракт

На основе этой модели можно определить следующие ресурсы и операции:

- GET /slots — список доступных слотов
- GET /slots/{id} — детали слота и связанные программы/шефы
- POST /bookings — создание брони
- GET /bookings — список активных броней клиента
- DELETE /bookings/{id} — отмена брони

## 5. Краткий вывод

ER-модель и sequence-диаграмма дают единый язык для трёх уровней:
- бизнес-требования;
- состояние данных в системе;
- контракт API для клиентского приложения.
