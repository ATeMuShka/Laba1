# Functional Requirements — «Кулинарная студия»

Ниже — функциональные требования для текущей поставки: клиентское мобильное приложение и API для него. Требования сформированы на базе брифа и уточнений из этапа эликитации.

## Проверка корректности

- Требования соответствуют заявленному скоупу: только клиентское приложение и API.
- Требования покрывают основной сценарий просмотра слотов, бронирования, отмены и обратной связи после класса.
- В текущей версии не включены онлайн-оплата, роли шефа и администратора, а также управление расписанием, так как они не входят в скоуп.
- Оставшиеся вопросы по авторизации, правилам отмены и каналам уведомлений вынесены в открытые уточнения и не считаются обязательными для первой версии без подтверждения заказчиком.

## Функциональные требования

| ID | Формулировка | Приоритет | Источник |
|----|-------------|-----------|----------|
| FR-001 | Приложение должно показывать клиенту доступные слоты на кулинарные классы для ближайших 7 дней по умолчанию и поддерживать фильтр по датам для более длинного периода. | High | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-002 | Клиент должен иметь возможность выбрать слот и записаться на класс. | High | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-003 | В процессе бронирования клиент должен иметь возможность выбрать опциональный прокат фартука и/или набора ножей. | Medium | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-004 | В процессе бронирования клиент должен иметь возможность указать аллергии, если они есть. | Medium | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-005 | Система должна поддерживать жизненный цикл брони: активная, отменена клиентом, отменена студией, проведена, no-show. | High | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-006 | Клиент должен иметь возможность отменить свою бронь. | High | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-007 | При отмене класса студией бронь должна сохраняться со статусом «Отменён студией» и содержать причину отмены. | High | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-008 | При отмене класса студией клиент должен получать push-уведомление. | High | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-009 | После проведения класса клиент должен иметь возможность оставить оценку шефу. | Medium | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-010 | Приложение должно показывать клиенту информацию о классе: время начала, программу/меню, шефа, доступную вместимость и ограничения по вместимости для конкретного класса. | High | [brief-cooking.md](brief-cooking.md), [../1-elicitation/functional-requirements.md](../1-elicitation/functional-requirements.md) |
| FR-011 | При отмене класса студией повторная запись на этот слот должна быть запрещена. | High | [brief-cooking.md](brief-cooking.md) |
