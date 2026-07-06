(function (root, factory) {
  const api = factory();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  root.CookingBookingLogic = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function isSlotAvailable(slot) {
    return getSlotAvailabilityState(slot).isAvailable;
  }

  function getSlotAvailabilityState(slot) {
    if (!slot) {
      return { isAvailable: false, reason: 'Слот не найден' };
    }

    if (slot.status !== 'available') {
      return { isAvailable: false, reason: slot.cancellationReason || 'Слот недоступен' };
    }

    if (Number(slot.remainingSeats) <= 0) {
      return { isAvailable: false, reason: 'Нет свободных мест' };
    }

    if (slot.cancellationReason) {
      return { isAvailable: false, reason: slot.cancellationReason };
    }

    return { isAvailable: true, reason: null };
  }

  function normalizeAllergies(value) {
    return String(value || '')
      .split(/\n+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function validateRentalSelections(selections, rentalOptions) {
    const optionsById = new Map((rentalOptions || []).map((option) => [option.id, option]));
    const errors = {};

    (selections || []).forEach((selection) => {
      const option = optionsById.get(selection.rentalOptionId);

      if (!option) {
        errors[selection.rentalOptionId] = 'Недоступная опция';
        return;
      }

      const quantity = Number(selection.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > option.availableQuantity) {
        errors[selection.rentalOptionId] = `Количество должно быть от 1 до ${option.availableQuantity}`;
      }
    });

    return {
      hasErrors: Object.keys(errors).length > 0,
      errors
    };
  }

  function buildBookingPayload(slotId, selections, allergiesInput) {
    const rentalItems = (selections || [])
      .filter((selection) => Number(selection.quantity) > 0)
      .map((selection) => ({
        rentalOptionId: selection.rentalOptionId,
        quantity: Number(selection.quantity)
      }));

    return {
      slotId,
      rentalItems,
      allergies: normalizeAllergies(allergiesInput)
    };
  }

  function getRentalSelectionSummary(selections, rentalOptions) {
    const optionsById = new Map((rentalOptions || []).map((option) => [option.id, option]));
    const selectedItems = (selections || []).filter((selection) => Number(selection.quantity) > 0);

    const details = selectedItems.map((selection) => {
      const option = optionsById.get(selection.rentalOptionId);
      const quantity = Number(selection.quantity) || 0;
      const unitPrice = option ? Number(option.price || 0) : 0;

      return {
        rentalOptionId: selection.rentalOptionId,
        quantity,
        optionName: option?.name || 'Неизвестная опция',
        unitPrice,
        totalPrice: unitPrice * quantity
      };
    });

    return {
      totalItems: details.reduce((sum, item) => sum + item.quantity, 0),
      totalCost: details.reduce((sum, item) => sum + item.totalPrice, 0),
      details,
      hasSelections: details.length > 0
    };
  }

  function formatCurrency(value) {
    return `${Number(value || 0).toLocaleString('ru-RU')} ₽`;
  }

  function getBookingStatusLabel(status) {
    const labels = {
      active: 'Активна',
      cancelled_by_client: 'Отменена вами',
      cancelled_by_studio: 'Отменена студией',
      conducted: 'Проведена',
      no_show: 'Не пришли'
    };

    return labels[status] || 'Неизвестно';
  }

  return {
    isSlotAvailable,
    getSlotAvailabilityState,
    normalizeAllergies,
    validateRentalSelections,
    buildBookingPayload,
    getRentalSelectionSummary,
    formatCurrency,
    getBookingStatusLabel
  };
});
