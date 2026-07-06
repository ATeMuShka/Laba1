const app = document.getElementById('app');
const bookingLogic = window.CookingBookingLogic || {};

const baseSlots = [
  {
    id: 'slot-1',
    startsAt: '2026-07-08T18:00:00',
    title: 'Сырные гастрономические эксперименты',
    chefName: 'Анна Петрова',
    remainingSeats: 4,
    status: 'available',
    description: 'Практический мастер-класс по сырной гастрономии.',
    programDescription: 'Изучите сырную гастрономию и создайте собственный набор закусок.',
    rentalOptions: [
      { id: 'rental-1', name: 'Кухонный набор', unit: 'шт', price: 1200, availableQuantity: 2 },
      { id: 'rental-2', name: 'Папка с рецептами', unit: 'шт', price: 500, availableQuantity: 4 }
    ]
  },
  {
    id: 'slot-2',
    startsAt: '2026-07-09T19:30:00',
    title: 'Итальянский вечер в домашних условиях',
    chefName: 'Михаил Кузнецов',
    remainingSeats: 2,
    status: 'available',
    description: 'Настоящие пасты, соусы и атмосфера Италии.',
    programDescription: 'Подборка паст, соусов и десертных нот для домашнего ужина.',
    rentalOptions: [
      { id: 'rental-3', name: 'Паста-набор', unit: 'шт', price: 900, availableQuantity: 1 },
      { id: 'rental-4', name: 'Сырный набор', unit: 'шт', price: 650, availableQuantity: 3 }
    ]
  },
  {
    id: 'slot-3',
    startsAt: '2026-07-10T17:00:00',
    title: 'Быстрые десерты на каждый день',
    chefName: 'Елена Соколова',
    remainingSeats: 0,
    status: 'available',
    description: 'Подборка десертов без лишних сложностей.',
    programDescription: 'Минимум усилий, максимум удовольствия и быстрые десерты для дома.',
    rentalOptions: [
      { id: 'rental-5', name: 'Форма для кексов', unit: 'шт', price: 1100, availableQuantity: 0 }
    ]
  }
];

const state = {
  isAuthenticated: false,
  user: null,
  filter: 'all',
  view: 'slots',
  activeSheet: null,
  selectedSlotId: null,
  slots: [],
  bookings: [],
  bookingForm: {
    selections: [],
    allergies: '',
    isSubmitting: false,
    error: null
  },
  successBooking: null
};

function getAuthToken() {
  return localStorage.getItem('cooking_token');
}

function setAuthToken(token) {
  if (token) {
    localStorage.setItem('cooking_token', token);
  } else {
    localStorage.removeItem('cooking_token');
  }
}

function loadState() {
  const savedUser = localStorage.getItem('cooking_user');
  const savedToken = getAuthToken();

  if (savedUser && savedToken) {
    state.isAuthenticated = true;
    state.user = JSON.parse(savedUser);
  }

  const savedSlots = localStorage.getItem('cooking_slots');
  const savedBookings = localStorage.getItem('cooking_bookings');

  state.slots = savedSlots ? JSON.parse(savedSlots) : baseSlots.map((slot) => ({ ...slot }));
  state.bookings = savedBookings ? JSON.parse(savedBookings) : [];
}

function saveState() {
  if (state.isAuthenticated && state.user) {
    localStorage.setItem('cooking_user', JSON.stringify(state.user));
  }

  localStorage.setItem('cooking_slots', JSON.stringify(state.slots));
  localStorage.setItem('cooking_bookings', JSON.stringify(state.bookings));
}

function clearState() {
  state.isAuthenticated = false;
  state.user = null;
  state.view = 'slots';
  state.activeSheet = null;
  state.selectedSlotId = null;
  state.slots = [];
  state.bookings = [];
  state.bookingForm = {
    selections: [],
    allergies: '',
    isSubmitting: false,
    error: null
  };
  state.successBooking = null;
  localStorage.removeItem('cooking_user');
  localStorage.removeItem('cooking_slots');
  localStorage.removeItem('cooking_bookings');
  setAuthToken(null);
}

function formatDate(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  }).format(date);
}

function formatTime(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat('ru-RU', {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

function formatDateTime(value) {
  return `${formatDate(value)} · ${formatTime(value)}`;
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }

  return `id-${Math.random().toString(36).slice(2, 10)}`;
}

function getSlotById(slotId) {
  return state.slots.find((slot) => slot.id === slotId);
}

function getFilteredSlots() {
  const slots = state.slots || [];

  return slots.filter((slot) => {
    if (state.filter === 'available') {
      return slot.remainingSeats > 0 && slot.status === 'available';
    }

    if (state.filter === 'full') {
      return slot.remainingSeats === 0 && slot.status === 'available';
    }

    return true;
  });
}

function getBookingStatusClass(status) {
  if (status === 'active') {
    return 'status-active';
  }

  return 'status-cancelled';
}

function getSelectedSlot() {
  return getSlotById(state.selectedSlotId);
}

function getActiveBookingForSlot(slotId) {
  return state.bookings.find((booking) => booking.slotId === slotId && booking.status === 'active');
}

function resetBookingForm(slot) {
  state.bookingForm = {
    selections: (slot?.rentalOptions || []).map((option) => ({
      rentalOptionId: option.id,
      quantity: 0
    })),
    allergies: '',
    isSubmitting: false,
    error: null
  };
}

async function apiRequest(path, options = {}) {
  const apiBaseUrl = '/api';
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const error = new Error(data?.message || response.statusText || 'Ошибка сети');
    error.status = response.status;
    error.body = data;
    throw error;
  }

  return data;
}

async function loadProfile() {
  const data = await apiRequest('/profile');
  return data.profile;
}

async function loadSlots() {
  const data = await apiRequest('/slots');
  state.slots = data.slots || [];
  saveState();
}

async function loadSlotDetails(slotId) {
  const data = await apiRequest(`/slots/${encodeURIComponent(slotId)}`);
  const slot = data.slot;
  if (!slot) {
    throw new Error('Слот не найден');
  }

  const existingIndex = state.slots.findIndex((existing) => existing.id === slot.id);
  if (existingIndex !== -1) {
    state.slots[existingIndex] = slot;
  } else {
    state.slots.push(slot);
  }

  saveState();
  return slot;
}

async function loadBookings() {
  const data = await apiRequest('/bookings');
  state.bookings = data.bookings || [];
  saveState();
}

async function createBookingRequest(payload) {
  const data = await apiRequest('/bookings', { method: 'POST', body: payload });
  return data.booking;
}

async function cancelBookingRequest(bookingId, reason) {
  await apiRequest(`/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'DELETE',
    body: reason ? { reason } : undefined
  });
}

function handleAuthError(error) {
  if (error?.status === 401 || error?.status === 403) {
    clearState();
    render();
  }
}

function render() {
  if (!state.isAuthenticated) {
    renderLogin();
    attachSheetEvents();
    return;
  }

  if (state.view === 'bookings') {
    renderBookings();
    attachSheetEvents();
    return;
  }

  if (state.view === 'success') {
    renderSuccess();
    attachSheetEvents();
    return;
  }

  renderSlots();
  attachSheetEvents();
}

function renderLogin() {
  app.innerHTML = `
    <div class="screen">
      <div class="auth-card">
        <h1>Вход в Cooking Studio</h1>
        <p>Введите данные, чтобы продолжить к просмотру слотов и бронированию.</p>
        <form id="login-form" class="auth-form">
          <label>
            Email
            <input id="email" name="email" type="email" placeholder="name@example.com" required />
          </label>
          <label>
            Пароль
            <input id="password" name="password" type="password" placeholder="••••••••" required />
          </label>
          <button class="primary-btn" type="submit">Войти</button>
        </form>
      </div>
    </div>
  `;

  document.getElementById('login-form').addEventListener('submit', handleLoginSubmit);
}

function renderSlots() {
  const filteredSlots = getFilteredSlots();

  app.innerHTML = `
    <div class="screen">
      <div class="screen-header">
        <div>
          <h1>Доступные слоты</h1>
          <p>Выберите удобный класс и продолжайте бронирование.</p>
        </div>
        <div class="toolbar">
          <button class="secondary-btn" id="my-bookings-btn">Мои брони</button>
          <button class="ghost-btn" id="logout-btn">Выйти</button>
        </div>
      </div>

      <div class="toolbar">
        <label for="filter">Показать</label>
        <select id="filter" name="filter">
          <option value="all" ${state.filter === 'all' ? 'selected' : ''}>Все</option>
          <option value="available" ${state.filter === 'available' ? 'selected' : ''}>Доступные</option>
          <option value="full" ${state.filter === 'full' ? 'selected' : ''}>Заполненные</option>
        </select>
      </div>

      ${filteredSlots.length === 0 ? `
        <div class="empty-state">
          <h2>Слоты не найдены</h2>
          <p>Попробуйте изменить фильтр или зайти позже.</p>
        </div>
      ` : `
        <div class="slot-list">
          ${filteredSlots.map((slot) => {
            const availability = bookingLogic.getSlotAvailabilityState
              ? bookingLogic.getSlotAvailabilityState(slot)
              : { isAvailable: slot.status === 'available' && slot.remainingSeats > 0, reason: null };
            const isAvailable = availability.isAvailable;
            const isBooked = getActiveBookingForSlot(slot.id);
            const chefName = slot.chef?.fullName || slot.chefName || slot.chef || 'Шеф не указан';
            return `
              <article class="slots-card">
                <div class="slot-topline">
                  <strong>${formatDate(slot.startsAt)}</strong>
                  <span class="badge ${slot.remainingSeats === 0 ? 'full' : 'available'}">
                    ${slot.remainingSeats === 0 ? 'Мест нет' : 'Доступно'}
                  </span>
                </div>
                <div class="slot-grid">
                  <div><strong>${formatTime(slot.startsAt)}</strong></div>
                  <div>${slot.title}</div>
                  <div class="meta">Шеф: ${chefName}</div>
                  <div class="card-description">${slot.description || slot.program?.description || ''}</div>
                </div>
                <div class="slot-actions">
                  <strong>${slot.remainingSeats > 0 ? `${slot.remainingSeats} мест` : 'Мест нет'}</strong>
                  <div class="muted">${isAvailable ? 'Можно записаться' : (availability.reason || 'Слот недоступен')}</div>
                  <div class="toolbar">
                    <button class="secondary-btn" data-action="details" data-slot-id="${slot.id}">Подробнее</button>
                    <button class="primary-btn" ${!isAvailable || isBooked ? 'disabled' : ''} data-action="book" data-slot-id="${slot.id}">
                      ${isBooked ? 'Вы уже записаны' : isAvailable ? 'Записаться' : 'Недоступно'}
                    </button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    </div>

    ${state.activeSheet === 'details' ? renderDetailsSheet() : ''}
    ${state.activeSheet === 'booking' ? renderBookingSheet() : ''}
  `;

  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('my-bookings-btn').addEventListener('click', () => {
    state.view = 'bookings';
    render();
  });
  document.getElementById('filter').addEventListener('change', handleFilterChange);
  document.querySelectorAll('[data-action="details"]').forEach((button) => {
    button.addEventListener('click', handleOpenDetails);
  });
  document.querySelectorAll('[data-action="book"]').forEach((button) => {
    button.addEventListener('click', handleOpenBooking);
  });
}

function renderDetailsSheet() {
  const slot = getSelectedSlot();

  if (!slot) {
    return '';
  }

  const chefName = slot.chef?.fullName || slot.chefName || slot.chef || 'Шеф не указан';
  const programDescription = slot.program?.description || slot.programDescription || '';
  const availability = bookingLogic.getSlotAvailabilityState
    ? bookingLogic.getSlotAvailabilityState(slot)
    : { isAvailable: slot.status === 'available' && slot.remainingSeats > 0, reason: null };

  return `
    <div class="sheet-overlay" id="details-overlay">
      <div class="sheet-card">
        <div class="sheet-header">
          <div>
            <h2>${slot.title}</h2>
            <p>${formatDateTime(slot.startsAt)}</p>
          </div>
          <button class="ghost-btn" id="close-details-btn">Закрыть</button>
        </div>
        <div class="booking-grid">
          <div><strong>Шеф:</strong> ${chefName}</div>
          <div><strong>Свободно мест:</strong> ${slot.remainingSeats}</div>
          <div><strong>Программа:</strong> ${programDescription}</div>
          <div><strong>Описание:</strong> ${slot.description || ''}</div>
        </div>
        <div class="sheet-footer">
          <strong>${availability.isAvailable ? 'Слот доступен для записи' : (availability.reason || 'Слот недоступен')}</strong>
          <button class="primary-btn" ${availability.isAvailable ? '' : 'disabled'} id="open-booking-btn">Записаться</button>
        </div>
      </div>
    </div>
  `;
}

function renderBookingSheet() {
  const slot = getSelectedSlot();

  if (!slot) {
    return '';
  }

  const validation = bookingLogic.validateRentalSelections
    ? bookingLogic.validateRentalSelections(state.bookingForm.selections, slot.rentalOptions || [])
    : { hasErrors: false, errors: {} };
  const summary = bookingLogic.getRentalSelectionSummary
    ? bookingLogic.getRentalSelectionSummary(state.bookingForm.selections, slot.rentalOptions || [])
    : { totalCost: 0, details: [], hasSelections: false };
  const availability = bookingLogic.getSlotAvailabilityState
    ? bookingLogic.getSlotAvailabilityState(slot)
    : { isAvailable: slot.status === 'available' && slot.remainingSeats > 0, reason: null };

  const chefName = slot.chef?.fullName || slot.chefName || slot.chef || 'Шеф не указан';
  const programDescription = slot.program?.description || slot.programDescription || '';
  return `
    <div class="sheet-overlay" id="booking-overlay">
      <div class="sheet-card">
        <div class="sheet-header">
          <div>
            <h2>Запись на класс</h2>
            <p>${slot.title}</p>
          </div>
          <button class="ghost-btn" id="close-booking-btn">Отмена</button>
        </div>

        <form id="booking-form" class="booking-form">
          <div class="booking-card">
            <div class="booking-topline">
              <strong>${formatDateTime(slot.startsAt)}</strong>
              <span class="badge ${slot.remainingSeats === 0 ? 'full' : 'available'}">${slot.remainingSeats === 0 ? 'Мест нет' : 'Доступно'}</span>
            </div>
            <div class="booking-grid">
              <div><strong>Шеф:</strong> ${chefName}</div>
              <div><strong>Свободно мест:</strong> ${slot.remainingSeats}</div>
              <div class="muted">${programDescription}</div>
            </div>
          </div>

          <div class="booking-card">
            <h3>Опции аренды</h3>
            ${!availability.isAvailable ? `<div class="inline-error">${availability.reason}</div>` : ''}
            ${(slot.rentalOptions || []).map((option) => {
              const selection = state.bookingForm.selections.find((item) => item.rentalOptionId === option.id);
              const quantity = selection ? selection.quantity : 0;
              return `
                <div class="option-row">
                  <div>
                    <strong>${option.name}</strong>
                    <div class="muted">${option.price} ₽ · ${option.unit}</div>
                    ${validation.errors[option.id] ? `<div class="error-text">${validation.errors[option.id]}</div>` : ''}
                  </div>
                  <div class="option-controls">
                    <input type="number" min="0" max="${option.availableQuantity}" value="${quantity}" data-option-id="${option.id}" />
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="booking-card">
            <div class="booking-topline">
              <strong>Итого за аренду</strong>
              <span class="badge available">${bookingLogic.formatCurrency ? bookingLogic.formatCurrency(summary.totalCost) : `${summary.totalCost} ₽`}</span>
            </div>
            ${summary.hasSelections ? summary.details.map((item) => `
              <div class="muted">${item.optionName}: ${item.quantity} × ${bookingLogic.formatCurrency ? bookingLogic.formatCurrency(item.unitPrice) : `${item.unitPrice} ₽`}</div>
            `).join('') : '<div class="muted">Без дополнительных опций</div>'}
          </div>

          <div class="booking-card">
            <label for="allergies-input">
              Аллергии и особенности
              <textarea id="allergies-input" placeholder="Например: орехи, лактоза">${state.bookingForm.allergies}</textarea>
            </label>
          </div>

          ${state.bookingForm.error ? `<div class="inline-error">${state.bookingForm.error}</div>` : ''}

          <div class="sheet-footer">
            <button class="secondary-btn" type="button" id="back-to-details-btn">Назад</button>
            <button class="primary-btn" type="submit" ${state.bookingForm.isSubmitting || !availability.isAvailable ? 'disabled' : ''}>
              ${state.bookingForm.isSubmitting ? 'Отправляем...' : 'Записаться'}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderBookings() {
  app.innerHTML = `
    <div class="screen">
      <div class="screen-header">
        <div>
          <h1>Мои брони</h1>
          <p>Следите за активными и прошедшими записями.</p>
        </div>
        <button class="secondary-btn" id="back-to-slots-btn">К слотам</button>
      </div>

      ${state.bookings.length === 0 ? `
        <div class="empty-state">
          <h2>Пока нет броней</h2>
          <p>Здесь появятся ваши записи после первой успешной заявки.</p>
        </div>
      ` : `
        <div class="booking-list">
          ${state.bookings.map((booking) => {
            const slot = getSlotById(booking.slotId);
            return `
              <article class="booking-card">
                <div class="booking-topline">
                  <strong>${slot ? slot.title : 'Класс'}</strong>
                  <span class="badge ${getBookingStatusClass(booking.status)}">${bookingLogic.getBookingStatusLabel ? bookingLogic.getBookingStatusLabel(booking.status) : booking.status}</span>
                </div>
                <div class="booking-grid">
                  <div>${slot ? formatDateTime(slot.startsAt) : 'Дата скоро появится'}</div>
                  <div class="muted">Создана ${new Date(booking.createdAt).toLocaleString('ru-RU')}</div>
                  ${booking.cancellationReason ? `<div class="muted">Причина: ${booking.cancellationReason}</div>` : ''}
                </div>
                <div class="booking-actions">
                  <strong>${booking.status === 'active' ? 'Активная бронь' : 'Бронирование закрыто'}</strong>
                  ${booking.status === 'active' ? `<button class="ghost-btn" data-cancel-booking="${booking.id}">Отменить</button>` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;

  document.getElementById('back-to-slots-btn').addEventListener('click', () => {
    state.view = 'slots';
    state.activeSheet = null;
    render();
  });
  document.querySelectorAll('[data-cancel-booking]').forEach((button) => {
    button.addEventListener('click', handleCancelBooking);
  });
}

function renderSuccess() {
  const booking = state.successBooking;

  app.innerHTML = `
    <div class="screen">
      <div class="success-card">
        <h2>Вы записаны!</h2>
        <p>Бронирование подтверждено. Мы сохранили вашу запись и отправили её в список броней.</p>
        <div class="booking-grid">
          <div><strong>Класс:</strong> ${booking?.slotTitle || 'Ваш слот'}</div>
          <div><strong>Время:</strong> ${booking?.slotTime || 'Скоро'}</div>
        </div>
        <div class="success-actions">
          <button class="primary-btn" id="success-to-bookings-btn">К моим броням</button>
          <button class="secondary-btn" id="success-to-slots-btn">К слотам</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('success-to-bookings-btn').addEventListener('click', () => {
    state.view = 'bookings';
    render();
  });

  document.getElementById('success-to-slots-btn').addEventListener('click', () => {
    state.view = 'slots';
    state.activeSheet = null;
    state.selectedSlotId = null;
    render();
  });
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  if (!email || !password) {
    alert('Пожалуйста, заполните оба поля.');
    return;
  }

  try {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: { username: email, password }
    });

    setAuthToken(response.accessToken);
    state.isAuthenticated = true;
    state.user = await loadProfile();
    await Promise.all([loadSlots(), loadBookings()]);
    saveState();
    state.view = 'slots';
    render();
  } catch (error) {
    alert(error.message || 'Ошибка входа');
  }
}

function handleLogout() {
  clearState();
  render();
}

function handleFilterChange(event) {
  state.filter = event.target.value;
  render();
}

async function handleOpenDetails(event) {
  const slotId = event.currentTarget.getAttribute('data-slot-id');
  state.selectedSlotId = slotId;
  state.activeSheet = 'details';

  try {
    await loadSlotDetails(slotId);
  } catch (error) {
    handleAuthError(error);
  }

  render();
}

async function handleOpenBooking(event) {
  const slotId = event.currentTarget.getAttribute('data-slot-id');
  state.selectedSlotId = slotId;
  state.activeSheet = 'booking';

  try {
    const slot = await loadSlotDetails(slotId);
    if (!slot || (bookingLogic.isSlotAvailable && !bookingLogic.isSlotAvailable(slot))) {
      return;
    }
    resetBookingForm(slot);
  } catch (error) {
    handleAuthError(error);
  }

  render();
}

function handleBookingInputChange(event) {
  const optionId = event.target.getAttribute('data-option-id');
  const quantity = Number(event.target.value);
  const nextSelections = state.bookingForm.selections.map((selection) => {
    if (selection.rentalOptionId === optionId) {
      return { ...selection, quantity: Number.isNaN(quantity) ? 0 : quantity };
    }

    return selection;
  });

  state.bookingForm.selections = nextSelections;
}

async function handleBookingSubmit(event) {
  event.preventDefault();
  const slot = getSelectedSlot();

  if (!slot) {
    return;
  }

  const validation = bookingLogic.validateRentalSelections
    ? bookingLogic.validateRentalSelections(state.bookingForm.selections, slot.rentalOptions || [])
    : { hasErrors: false, errors: {} };

  if (validation.hasErrors) {
    state.bookingForm.error = 'Проверьте количество опций аренды.';
    render();
    return;
  }

  if (bookingLogic.isSlotAvailable && !bookingLogic.isSlotAvailable(slot)) {
    state.bookingForm.error = 'Слот больше недоступен.';
    render();
    return;
  }

  const existingBooking = getActiveBookingForSlot(slot.id);
  if (existingBooking) {
    state.bookingForm.error = 'У вас уже есть активная бронь на этот слот.';
    render();
    return;
  }

  state.bookingForm.isSubmitting = true;
  state.bookingForm.error = null;
  render();

  try {
    const payload = bookingLogic.buildBookingPayload
      ? bookingLogic.buildBookingPayload(slot.id, state.bookingForm.selections, state.bookingForm.allergies)
      : { slotId: slot.id, rentalItems: [], allergies: [] };

    const booking = await createBookingRequest(payload);
    state.successBooking = {
      slotTitle: slot.title,
      slotTime: formatDateTime(slot.startsAt),
      ...booking
    };

    await Promise.all([loadBookings(), loadSlots()]);
    state.view = 'success';
    state.activeSheet = null;
    state.selectedSlotId = null;
    saveState();
    render();
  } catch (error) {
    state.bookingForm.error = error.message || 'Не удалось создать бронь';
    handleAuthError(error);
    render();
  } finally {
    state.bookingForm.isSubmitting = false;
  }
}

function handleBookingInputBlur() {
  const slot = getSelectedSlot();
  if (!slot) {
    return;
  }

  const value = document.getElementById('allergies-input')?.value || '';
  state.bookingForm.allergies = value;
}

function handleCloseSheet() {
  state.activeSheet = null;
  state.selectedSlotId = null;
  render();
}

async function handleCancelBooking(event) {
  const bookingId = event.currentTarget.getAttribute('data-cancel-booking');
  const booking = state.bookings.find((item) => item.id === bookingId);

  if (!booking || booking.status !== 'active') {
    return;
  }

  const reason = typeof window !== 'undefined' && typeof window.prompt === 'function'
    ? window.prompt('Укажите причину отмены (необязательно)', '')
    : '';

  try {
    await cancelBookingRequest(bookingId, reason || undefined);
    await Promise.all([loadBookings(), loadSlots()]);
    render();
  } catch (error) {
    alert(error.message || 'Не удалось отменить бронь');
    handleAuthError(error);
  }
}

function attachSheetEvents() {
  const closeDetails = document.getElementById('close-details-btn');
  const closeBooking = document.getElementById('close-booking-btn');
  const openBooking = document.getElementById('open-booking-btn');
  const backToDetails = document.getElementById('back-to-details-btn');
  const bookingForm = document.getElementById('booking-form');
  const allergiesInput = document.getElementById('allergies-input');
  const bookingInputs = document.querySelectorAll('[data-option-id]');

  closeDetails?.addEventListener('click', handleCloseSheet);
  closeBooking?.addEventListener('click', handleCloseSheet);
  openBooking?.addEventListener('click', () => {
    state.activeSheet = 'booking';
    render();
  });
  backToDetails?.addEventListener('click', () => {
    state.activeSheet = 'details';
    render();
  });
  bookingForm?.addEventListener('submit', handleBookingSubmit);
  allergiesInput?.addEventListener('input', handleBookingInputBlur);
  bookingInputs.forEach((input) => {
    input.addEventListener('input', handleBookingInputChange);
  });
}

async function initializeApp() {
  loadState();

  if (state.isAuthenticated) {
    try {
      state.user = await loadProfile();
      await Promise.all([loadSlots(), loadBookings()]);
    } catch (error) {
      handleAuthError(error);
    }
  }

  render();
}

initializeApp();

window.addEventListener('DOMContentLoaded', () => {
  attachSheetEvents();
});
