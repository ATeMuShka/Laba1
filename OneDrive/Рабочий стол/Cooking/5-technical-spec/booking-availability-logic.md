# Логика доступности booking-формы

Этот файл содержит правила, которые должны использоваться повторно в UI и бизнес-логике.

## Основные условия доступности слота

### Слот считается доступным, если:

- `slot.status == "available"`
- `slot.remainingSeats > 0`
- слот не отменён студией (`cancellationReason` пустой или не задан)

### Слот считается недоступным, если:

- `slot.status != "available"`
- или `slot.remainingSeats == 0`

В этом случае форма остаётся видимой, но кнопка `Записаться` заблокирована.

## Разрешение отправки формы

Форма может быть отправлена, если одновременно выполняются все условия:

1. Слот доступен по основным условиям.
2. Клиентская валидация `rentalItems` успешна.
3. Нет активного запроса отправки `createBooking`.

### Проверка `rentalItems`

Для каждого выбранного элемента:

- `quantity` должно быть целым числом
- `quantity >= 1`
- `quantity <= availableQuantity`

Элемент считается выбранным, если его `quantity` больше 0.

### Одна из форм заполнения

- `rentalItems` может быть пустым
- `allergies` может быть пустым
- `slotId` обязательный и приходит из выбранного слота

## Результат вычисления доступности

Рекомендуемые булевы флаги:

- `isSlotAvailable`
- `hasAvailableSeats`
- `isSlotCancelled`
- `isBookingButtonEnabled`
- `hasRentalValidationError`

### Пример формулы

```text
isSlotAvailable = slot.status == "available" && slot.remainingSeats > 0
hasRentalValidationError = rentalItems.some(item => item.quantity < 1 || item.quantity > item.availableQuantity || !Number.isInteger(item.quantity))
isBookingButtonEnabled = isSlotAvailable && !hasRentalValidationError && !isSubmitting
```

## Ошибки, связанные с доступностью

### Клиентские ошибки

- `quantity` меньше 1
- `quantity` больше `availableQuantity`
- нецелое `quantity`

### Серверные ошибки доступа

- `409 Conflict` — состояние изменилось, бронирование может быть уже создано или места закончились
- `410 Gone` — слот перестал существовать или стал полностью недоступен

## Как использовать

1. При загрузке `getSlot` вычислить `isSlotAvailable`.
2. При изменении количества аренды — вычислить `hasRentalValidationError`.
3. Перед отправкой `createBooking` — вычислить `isBookingButtonEnabled`.
4. При `409`/`410` — перезапросить `getSlot` и заново вычислить доступность.

## Что не дублировать

- условие `slot.status == "available"`
- условие `remainingSeats > 0`
- проверку `availableQuantity`
- форматирование `allergies` в массив строк

Эти правила должны использоваться как единственный источник правды для реализации booking-формы.
