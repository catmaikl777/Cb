import { el, formatBytes, dataUrlBytes, uid } from './util.js';
import { confirmDialog, icon } from './ui.js';

const MUSIC_OPTIONS = [
  ['none', 'Без музыки'],
  ['adventure', 'Приключение'],
  ['space', 'Космос'],
  ['calm', 'Спокойная'],
];

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function plural(n, one, few, many) {
  const value = Math.abs(n) % 100;
  const last = value % 10;
  if (value > 10 && value < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

function makeCard(title, description) {
  const card = el('section', { class: 'card' });
  card.append(el('h3', {}, title));
  if (description) card.append(el('p', { class: 'muted' }, description));
  const fields = el('div', { class: 'fields' });
  card.append(fields);
  return { card, fields };
}

function inputRow(label, input) {
  const field = el('div', { class: 'field' });
  field.append(el('label', {}, label), input);
  return field;
}

function makeInput(type, value, attrs = {}) {
  return el('input', { class: 'input', type, value, ...attrs });
}

function makeSelect(options, value) {
  const select = el('select', { class: 'select' });
  for (const [optionValue, label] of options) select.append(el('option', { value: optionValue }, label));
  select.value = value;
  return select;
}

function toggle(label, checked) {
  const wrap = el('label', { class: 'switch' });
  wrap.append(el('span', {}, label));
  const input = el('input', { type: 'checkbox' });
  input.checked = !!checked;
  wrap.append(input);
  return { wrap, input };
}

export class SettingsView {
  constructor(app) {
    this.app = app;
    this.root = null;
    this.body = null;
  }

  mount(root) {
    this.root = root;
    root.innerHTML = `
      <div class="assets-layout">
        <div class="view-toolbar">
          <h2>Настройки проекта</h2>
          <span class="muted small" id="settingsMeta"></span>
          <span class="spacer"></span>
          <button class="btn small" id="btnOpenGameBlocks" type="button">${icon('blocks', 15)} Блоки игры</button>
        </div>
        <div class="scroll-area">
          <div class="settings-wrap" id="settingsBody"></div>
        </div>
      </div>
    `;
    this.body = root.querySelector('#settingsBody');
    this.meta = root.querySelector('#settingsMeta');
    root.querySelector('#btnOpenGameBlocks').addEventListener('click', () => this.app.openBlocks('__game__'));
  }

  onShow() {
    this.render();
  }

  refresh() {
    this.render();
  }

  change(label, mutate) {
    return (event) => {
      const snapshot = this.app.capture();
      mutate(event.target);
      this.app.commitSnapshot(snapshot, label);
      this.app.refreshChrome();
      this.updateMeta();
    };
  }

  render() {
    if (!this.root || !this.app.project) return;
    const project = this.app.project;
    const settings = project.settings;
    this.body.innerHTML = '';
    const grid = el('div', { class: 'settings-grid' });
    grid.append(this.projectCard(project, settings));
    grid.append(this.cameraCard(settings));
    grid.append(this.screenCard(settings));
    grid.append(this.blocksCard(project));
    grid.append(this.variablesCard(project));
    grid.append(this.exportCard(project));
    grid.append(this.dangerCard(project));
    this.body.append(grid);
    this.updateMeta();
  }

  updateMeta() {
    if (!this.meta || !this.app.project) return;
    const project = this.app.project;
    this.meta.textContent = `${project.scenes.length} ${plural(project.scenes.length, 'сцена', 'сцены', 'сцен')} · ${project.objectTypes.length} ${plural(project.objectTypes.length, 'тип', 'типа', 'типов')} · ${project.variables.length} ${plural(project.variables.length, 'переменная', 'переменные', 'переменных')}`;
  }

  projectCard(project, settings) {
    const { card, fields } = makeCard('Проект', 'Основные параметры игры. Размер экрана — это виртуальное разрешение, сцена может быть больше.');
    const name = makeInput('text', project.name, { maxlength: 60 });
    name.addEventListener('change', this.change('Название проекта', (input) => {
      const value = input.value.trim();
      project.name = value || 'Без названия';
      input.value = project.name;
    }));
    fields.append(inputRow('Название', name));

    const size = el('div', { class: 'grid2' });
    const sizePresets = [
      ['960x540', '16:9 · 960×540'],
      ['540x960', '9:16 · 540×960'],
      ['800x600', '4:3 · 800×600'],
      ['600x600', '1:1 · 600×600'],
    ];
    const detectFormat = () => sizePresets.find(([value]) => value === `${settings.width}x${settings.height}`)?.[0] || 'custom';
    let format;
    const syncFormat = () => { if (format) format.value = detectFormat(); };
    const width = makeInput('number', settings.width, { min: 120, max: 4096, step: 1 });
    width.addEventListener('change', this.change('Размер экрана', (input) => {
      settings.width = Math.min(4096, Math.max(120, Math.round(num(input.value, 960))));
      input.value = settings.width;
      syncFormat();
    }));
    const height = makeInput('number', settings.height, { min: 120, max: 4096, step: 1 });
    height.addEventListener('change', this.change('Размер экрана', (input) => {
      settings.height = Math.min(4096, Math.max(120, Math.round(num(input.value, 540))));
      input.value = settings.height;
      syncFormat();
    }));
    size.append(inputRow('Ширина экрана', width), inputRow('Высота экрана', height));
    fields.append(size);

    format = makeSelect([...sizePresets, ['custom', 'Свои размеры']], detectFormat());
    format.addEventListener('change', () => {
      if (format.value === 'custom') return;
      const [w, h] = format.value.split('x').map(Number);
      if (!w || !h) return;
      const snapshot = this.app.capture();
      settings.width = w;
      settings.height = h;
      width.value = w;
      height.value = h;
      this.app.commitSnapshot(snapshot, 'Формат экрана');
      this.app.refreshChrome();
    });
    fields.append(inputRow('Формат экрана', format));

    const physics = el('div', { class: 'grid2' });
    const gravity = makeInput('number', settings.gravity, { min: 0, max: 8000, step: 50 });
    gravity.addEventListener('change', this.change('Гравитация', (input) => {
      settings.gravity = Math.min(8000, Math.max(0, num(input.value, 1600)));
      input.value = settings.gravity;
    }));
    const background = makeInput('color', settings.background || '#0b0f17');
    background.addEventListener('change', this.change('Фон игры', (input) => {
      settings.background = input.value;
    }));
    physics.append(inputRow('Гравитация, px/с² (0 — вид сверху)', gravity), inputRow('Фон вокруг сцены', background));
    fields.append(physics);

    const sceneOptions = project.scenes.map((scene) => [scene.id, scene.name]);
    const start = makeSelect(sceneOptions, project.startScene);
    start.addEventListener('change', this.change('Стартовая сцена', (input) => {
      project.startScene = input.value;
    }));
    fields.append(inputRow('Стартовая сцена', start));
    return card;
  }

  cameraCard(settings) {
    const { card, fields } = makeCard('Камера', 'Слежение работает по тегу объекта. Для платформера и вида сверху обычно player.');
    const camera = settings.camera || (settings.camera = {});
    const mode = makeSelect([['fixed', 'Фиксированная'], ['follow', 'Следить за объектом']], camera.mode || 'fixed');
    mode.addEventListener('change', this.change('Режим камеры', (input) => {
      camera.mode = input.value;
    }));
    fields.append(inputRow('Режим', mode));

    const tagOptions = this.app.getTagOptions().filter(([value]) => value !== '*');
    if (!tagOptions.some(([value]) => value === camera.tag) && camera.tag) tagOptions.unshift([camera.tag, camera.tag]);
    if (!tagOptions.length) tagOptions.push(['player', 'player']);
    const tag = makeSelect(tagOptions, camera.tag || 'player');
    tag.addEventListener('change', this.change('Тег камеры', (input) => {
      camera.tag = input.value;
    }));
    fields.append(inputRow('Следить за тегом', tag));

    const values = el('div', { class: 'grid2' });
    const lerp = makeInput('number', camera.lerp ?? 0.12, { min: 0.01, max: 1, step: 0.01 });
    lerp.addEventListener('change', this.change('Сглаживание камеры', (input) => {
      camera.lerp = Math.min(1, Math.max(0.01, num(input.value, 0.12)));
      input.value = camera.lerp;
    }));
    const zoom = makeInput('number', camera.zoom ?? 1, { min: 0.2, max: 4, step: 0.1 });
    zoom.addEventListener('change', this.change('Зум камеры', (input) => {
      camera.zoom = Math.min(4, Math.max(0.2, num(input.value, 1)));
      input.value = camera.zoom;
    }));
    values.append(inputRow('Плавность', lerp), inputRow('Зум', zoom));
    fields.append(values);
    return card;
  }

  screenCard(settings) {
    const { card, fields } = makeCard('Экран и управление', 'Настройки отрисовки, звука и экранных кнопок.');
    const smooth = makeSelect([['pixel', 'Пиксельная (резкая)'], ['smooth', 'Сглаженная']], settings.smoothing || 'pixel');
    smooth.addEventListener('change', this.change('Сглаживание', (input) => {
      settings.smoothing = input.value;
    }));
    const music = makeSelect(MUSIC_OPTIONS, settings.music || 'none');
    music.addEventListener('change', this.change('Музыка', (input) => {
      settings.music = input.value;
    }));
    fields.append(inputRow('Отрисовка', smooth), inputRow('Музыка', music));

    const touch = toggle('Экранные кнопки на телефоне', settings.touch !== false);
    touch.input.addEventListener('change', this.change('Экранные кнопки', (input) => {
      settings.touch = input.checked;
    }));
    const fps = toggle('Показывать FPS', settings.showFPS);
    fps.input.addEventListener('change', this.change('Показ FPS', (input) => {
      settings.showFPS = input.checked;
    }));
    const debug = toggle('Режим отладки', settings.debug);
    debug.input.addEventListener('change', this.change('Отладка', (input) => {
      settings.debug = input.checked;
    }));
    fields.append(touch.wrap, fps.wrap, debug.wrap);
    return card;
  }

  blocksCard(project) {
    const { card, fields } = makeCard('Игровые блоки', 'Скрипты, которые выполняются для всей игры: старт, таймеры, условия победы.');
    const typeScripts = project.objectTypes.reduce((sum, type) => sum + (type.scripts?.length || 0), 0);
    const info = el('div', { class: 'row wrap', style: { gap: '6px' } });
    info.append(
      el('span', { class: 'btn small ghost', style: { pointerEvents: 'none' } }, `Игра: ${project.gameScripts.length}`),
      el('span', { class: 'btn small ghost', style: { pointerEvents: 'none' } }, `Объекты: ${typeScripts}`),
    );
    fields.append(info);
    const open = el('button', { class: 'btn wide primary', type: 'button', html: `${icon('blocks', 15)} Открыть блоки игры` });
    open.addEventListener('click', () => this.app.openBlocks('__game__'));
    fields.append(open);
    return card;
  }

  variablesCard(project) {
    const { card, fields } = makeCard('Переменные', 'Очки, здоровье, таймер. Включите HUD, чтобы значение было видно в игре.');
    const list = el('div', { class: 'vars-list' });
    if (!project.variables.length) {
      list.append(el('div', { class: 'panel-empty' }, 'Переменных пока нет.'));
    }
    for (const variable of project.variables) {
      const row = el('div', { class: 'var-row' });
      const name = makeInput('text', variable.name, { maxlength: 32, placeholder: 'имя' });
      name.addEventListener('change', this.change('Изменить переменную', (input) => {
        const oldName = variable.name;
        const value = input.value.trim().replace(/\s+/g, '_') || 'var';
        variable.name = value;
        if (!variable.label || variable.label === oldName) variable.label = value;
        input.value = value;
      }));
      const value = makeInput('text', variable.value, { placeholder: '0' });
      value.addEventListener('change', this.change('Значение переменной', (input) => {
        const raw = input.value.trim();
        const numeric = Number(raw.replace(',', '.'));
        variable.value = raw !== '' && Number.isFinite(numeric) ? numeric : raw;
        input.value = variable.value;
      }));
      const hud = el('label', { class: 'check-label' });
      const show = el('input', { type: 'checkbox' });
      show.checked = !!variable.show;
      show.addEventListener('change', this.change('Показ переменной', (input) => {
        variable.show = input.checked;
      }));
      hud.append(show, el('span', {}, 'HUD'));
      const remove = el('button', { class: 'btn small danger', type: 'button', title: 'Удалить переменную', html: icon('trash', 13) });
      remove.addEventListener('click', async () => {
        if (!(await confirmDialog({
          title: 'Удалить переменную?',
          message: `«${variable.label || variable.name}» исчезнет из HUD и блоков.`,
          confirmText: 'Удалить',
          danger: true,
        }))) return;
        const snapshot = this.app.capture();
        project.variables = project.variables.filter((item) => item.id !== variable.id);
        this.app.commitSnapshot(snapshot, 'Удалить переменную');
        this.render();
      });
      row.append(name, value, hud, remove);
      list.append(row);
    }
    const add = el('button', { class: 'btn small ghost', type: 'button', style: { marginTop: '8px' }, html: `${icon('plus', 13)} Добавить переменную` });
    add.addEventListener('click', () => {
      const snapshot = this.app.capture();
      let index = project.variables.length + 1;
      let name = `var${index}`;
      while (project.variables.some((v) => v.name === name)) name = `var${++index}`;
      project.variables.push({ id: uid('var'), name, value: 0, label: name, show: false });
      this.app.commitSnapshot(snapshot, 'Добавить переменную');
      this.render();
    });
    fields.append(list, add);
    card.style.gridColumn = '1 / -1';
    return card;
  }

  exportCard(project) {
    const { card, fields } = makeCard('Экспорт и импорт', 'Готовая игра — один HTML-файл. Проект можно сохранить как JSON и продолжить позже.');
    const images = Object.values(project.assets.images || {});
    const sounds = Object.values(project.assets.sounds || {});
    const bytes = [...images, ...sounds].reduce((sum, item) => sum + dataUrlBytes(item.src), 0);
    fields.append(el('p', { class: 'muted small', style: { margin: '0' } }, `Ассетов: ${images.length + sounds.length} · ${formatBytes(bytes)}`));
    const actions = el('div', { class: 'export-actions' });
    const game = el('button', { class: 'btn green', type: 'button', html: `${icon('download', 15)} Экспорт игры` });
    game.addEventListener('click', () => this.app.exportCurrentGame());
    const json = el('button', { class: 'btn', type: 'button', html: `${icon('save', 15)} Экспорт JSON` });
    json.addEventListener('click', () => this.app.exportCurrentProject());
    const importBtn = el('button', { class: 'btn ghost', type: 'button', html: `${icon('upload', 15)} Импорт проекта` });
    importBtn.addEventListener('click', () => this.app.importProjectFile());
    actions.append(game, json, importBtn);
    fields.append(actions);
    return card;
  }

  dangerCard(project) {
    const { card, fields } = makeCard('Опасная зона', 'Дублирование создаёт независимую копию. Удаление необратимо.');
    card.classList.add('danger-zone');
    const actions = el('div', { class: 'export-actions' });
    const duplicate = el('button', { class: 'btn', type: 'button', html: `${icon('copy', 15)} Дублировать` });
    duplicate.addEventListener('click', () => this.app.duplicateCurrentProject());
    const remove = el('button', { class: 'btn danger', type: 'button', html: `${icon('trash', 15)} Удалить проект` });
    remove.addEventListener('click', () => this.app.deleteCurrentProject());
    actions.append(duplicate, remove);
    fields.append(actions);
    return card;
  }
}
