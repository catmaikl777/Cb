import { el, escapeHtml } from './util.js';

let toastTimer = 0;
let openModal = null;

export function toast(message, type = '', ms = 2600) {
  const node = document.getElementById('toast');
  if (!node) return;
  node.textContent = message;
  node.className = `toast show${type === 'error' ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.className = 'toast'; }, ms);
}

export function closeModal() {
  const node = openModal;
  openModal = null;
  if (node) {
    node.classList.remove('show');
    setTimeout(() => node.remove(), 80);
  }
}

export function modal({ title = '', body = '', actions = [], wide = false, onClose = null, closeText = 'Готово' } = {}) {
  closeModal();
  const backdrop = el('div', { class: 'modal-backdrop' });
  const card = el('div', { class: `modal-card${wide ? ' wide' : ''}` });

  const head = el('div', { class: 'modal-head' }, [
    el('h3', {}, title),
    el('button', {
      class: 'icon-btn', type: 'button', 'aria-label': 'Закрыть',
      html: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>',
      onclick: () => api.close(),
    }),
  ]);
  const content = el('div', { class: 'modal-body' });
  if (body instanceof Node) content.append(body);
  else content.innerHTML = body;

  const foot = el('div', { class: 'modal-foot' });
  const api = {
    card, body: content, foot,
    close() {
      if (closeModal === api) closeModal = null;
      backdrop.remove();
      onClose?.();
    },
  };

  const actionList = actions && actions.length ? actions : [{ label: closeText, class: 'ghost' }];
  for (const action of actionList) {
    foot.append(el('button', {
      class: `btn ${action.class || 'ghost'}`,
      type: 'button',
      onclick: async () => {
        if (action.onClick) {
          const result = await action.onClick(api);
          if (result === false) return;
        }
        api.close();
      },
    }, action.label));
  }

  card.append(head, content, foot);
  backdrop.append(card);
  backdrop.addEventListener('pointerdown', (event) => {
    if (event.target === backdrop) api.close();
  });
  document.getElementById('modalRoot').append(backdrop);
  openModal = api;
  setTimeout(() => {
    const focusable = card.querySelector('input, textarea, select, button.primary');
    focusable?.focus?.({ preventScroll: true });
  }, 40);
  return api;
}

export function confirmDialog({ title = 'Подтвердить', message = '', confirmText = 'Да', cancelText = 'Отмена', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const body = el('p', { style: { margin: '0', lineHeight: '1.6', color: '#b9c8dd' } }, message);
    const api = modal({
      title,
      body,
      actions: [
        { label: cancelText, class: 'ghost', onClick: () => { done = true; resolve(false); } },
        { label: confirmText, class: danger ? 'danger' : 'primary', onClick: () => { done = true; resolve(true); } },
      ],
      onClose: () => { if (!done) resolve(false); },
    });
    api.card.querySelector('.modal-foot .btn:last-child')?.focus();
  });
}

export function promptDialog({ title = 'Введите значение', label = '', value = '', placeholder = '', confirmText = 'Сохранить', validate = null, type = 'text', min = null, max = null, step = null, multiline = false } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const body = el('div', { class: 'form-stack' });
    const field = el('div', { class: 'field' });
    if (label) field.append(el('label', {}, label));
    const input = multiline
      ? el('textarea', { class: 'input', rows: 4, placeholder })
      : el('input', { class: 'input', type, placeholder, value, min, max, step });
    if (!multiline) input.value = value;
    field.append(input);
    const error = el('div', { class: 'modal-error' });
    body.append(field, error);

    const submit = () => {
      const raw = input.value;
      if (validate) {
        const message = validate(raw);
        if (message) { error.textContent = message; input.focus(); return; }
      }
      settled = true;
      api.close();
      resolve(raw);
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !multiline) { event.preventDefault(); submit(); }
    });
    const api = modal({
      title,
      body,
      actions: [
        { label: 'Отмена', class: 'ghost', onClick: () => { settled = true; resolve(null); } },
        { label: confirmText, class: 'primary', onClick: submit },
      ],
      onClose: () => { if (!settled) resolve(null); },
    });
    setTimeout(() => { input.focus(); input.select?.(); }, 50);
  });
}

export function chooseDialog({ title = 'Выберите', options = [] } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const body = el('div', { class: 'pick-list' });
    for (const option of options) {
      body.append(el('button', {
        class: 'pick-row', type: 'button',
        onclick: () => { settled = true; api.close(); resolve(option.value); },
      }, [
        el('span', {}, option.label),
        option.hint ? el('span', { class: 'pk' }, option.hint) : null,
      ]));
    }
    const api = modal({
      title, body,
      actions: [{ label: 'Отмена', class: 'ghost' }],
      onClose: () => { if (!settled) resolve(null); },
    });
  });
}

export function icon(name, size = 18) {
  const paths = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="m20 6-11 11-5-5"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="m3 3 18 18"/><path d="M10.5 5.2A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.2 6.4A17 17 0 0 0 2 12s3.5 7 10 7a10.3 10.3 0 0 0 4.6-1.1"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>',
    grid: '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10V6a2 2 0 0 0-4 0v8a6 6 0 0 0 6 6h2a6 6 0 0 0 6-6v-3a2 2 0 0 0-4 0"/>',
    fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
    sound: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.2 3h-4.4l-.4 2.7a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.7h4.4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    blocks: '<rect x="3" y="4" width="8" height="6" rx="1.5"/><rect x="13" y="4" width="8" height="6" rx="1.5"/><rect x="7" y="14" width="10" height="6" rx="1.5"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.7v.5M12 17h.01"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    fx: '<path d="M6 20c2-6 3-12 3-15h7M7 10h6"/>',
  };
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
}

export function showHelp() {
  const body = el('div', { class: 'help-content' });
  body.innerHTML = `
    <div class="help-note"><strong>BlockForge</strong> — визуальная IDE для 2D игр. Всё хранится на устройстве; интернет не нужен после первой загрузки.</div>
    <h4>1. Сцена</h4>
    <p>Выберите тип объекта слева и нажимайте на сцену, чтобы размещать. Один палец — выбор и перетаскивание, два пальца — зум и панорама. Панель справа меняет координаты, поворот, масштаб и слой. Кнопка «+» создаёт новые объекты.</p>
    <h4>2. Блоки</h4>
    <p>Сначала добавьте событие: «когда игра начнётся», «каждый кадр», «когда нажата клавиша», «когда касание началось», «когда столкнулся с…». Затем перетаскивайте блоки из палитры в скрипт. В пустые овальные поля можно перетаскивать зелёные блоки-выражения или нажать «fx» и выбрать выражение.</p>
    <h4>3. Жанр и камера</h4>
    <p>Движок не привязан к платформерам. Платформер: гравитация 1600–2000, у игрока «динамический» и «гравитация 1», земля «твёрдая». Вид сверху: гравитация 0, камера следует за тегом <code>player</code>. Для кликеров используйте событие «когда касание началось» и блоки «создать у пальца», «двигаться к пальцу».</p>
    <h4>4. Проверка и экспорт</h4>
    <p>«Играть» запускает игру прямо в редакторе. На телефоне появятся экранные кнопки. «Экспорт игры» скачивает один HTML-файл, который можно открыть где угодно или загрузить на сайт.</p>
    <h4>Горячие клавиши</h4>
    <p><kbd>Ctrl</kbd>+<kbd>Z</kbd> — отменить, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> — повторить, <kbd>Delete</kbd> — удалить объект, <kbd>Ctrl</kbd>+<kbd>S</kbd> — сохранить, <kbd>Ctrl</kbd>+<kbd>Enter</kbd> — играть.</p>
    <h4>Советы</h4>
    <ul>
      <li>Давайте объектам теги: <code>player</code>, <code>enemy</code>, <code>coin</code>, <code>ground</code>.</li>
      <li>Событие «когда столкнулся с» проверяет теги другого объекта; события касаний экрана доступны в блокноте «Игра».</li>
      <li>Используйте переменные для очков, здоровья и таймера, включите «HUD», чтобы видеть их в игре.</li>
      <li>Экранные кнопки: стрелки + A (Пробел) + B (Z); джойстик включается в настройках.</li>
      <li>Если объект «проваливается», сделайте землю твёрдой, а игрока — динамическим; для вида сверху поставьте гравитацию 0.</li>
    </ul>
  `;
  modal({ title: 'Справка и горячие клавиши', body, wide: true });
}
