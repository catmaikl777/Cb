import {
  CATEGORIES, CATEGORY_NAMES, COMMANDS, REPORTERS, EVENT_DEFS, KEYS, KEY_LABELS,
  SOUND_PRESETS, PROPERTIES, defaultBlock, eventScript, findBlockInfo,
} from './defs.js';
import { deepClone, el, escapeHtml, uid } from './util.js';
import { icon, modal, toast } from './ui.js';
import { compileStatements } from './compiler.js';

const REPORTER_TYPES = new Set(Object.keys(REPORTERS));
const GAME_ONLY_EVENTS = new Set(['pointerdown', 'pointerup', 'pointermove']);

function eventAvailable(event, targetId) {
  if (GAME_ONLY_EVENTS.has(event)) return targetId === '__game__';
  if (event === 'collide') return targetId !== '__game__';
  return true;
}

function cloneBlockTree(block) {
  const copy = deepClone(block);
  reassign(copy);
  return copy;
}

function reassign(block) {
  block.id = uid('b');
  if (block.c) {
    for (const list of Object.values(block.c)) {
      if (Array.isArray(list)) {
        for (const child of list) reassign(child);
      }
    }
  }
  const def = COMMANDS[block.t] || REPORTERS[block.t];
  for (const field of def?.fields || []) {
    const value = block.f?.[field.key];
    if (value && typeof value === 'object' && value.$b) reassign(value.$b);
  }
}

function isExprValue(v) {
  return v && typeof v === 'object' && v.$b;
}

export class BlockEditor {
  constructor(app) {
    this.app = app;
    this.root = null;
    this.targetId = '__game__';
    this.activeScriptId = '';
    this.activeListCat = 'all';
    this.query = '';
    this.lastSlot = null;
    this.editSnapshot = null;
    this.drag = null;
    this.dropLine = null;
    this._handlers = [];
  }

  mount(root) {
    this.root = root;
    root.innerHTML = `
      <div class="blocks-layout">
        <aside class="palette-panel" id="blockPalette">
          <div class="palette-search">
            ${icon('search', 16)}
            <input class="input" id="paletteSearch" placeholder="Поиск блоков…" autocomplete="off">
          </div>
          <div class="palette-cats" id="paletteCats"></div>
          <div class="palette-scroll" id="paletteScroll"></div>
        </aside>
        <div class="blocks-main">
          <div class="blocks-bar">
            <button class="btn small" id="btnPaletteToggle" type="button">Палитра</button>
            <select class="select target-select" id="targetSelect" aria-label="Кого программируем"></select>
            <button class="btn small primary" id="btnAddEvent" type="button">${icon('plus', 14)} Событие</button>
            <span class="spacer"></span>
            <span class="blocks-meta" id="blocksMeta"></span>
          </div>
          <div class="script-canvas" id="scriptCanvas">
            <div class="scripts-root" id="scriptsRoot"></div>
          </div>
        </div>
      </div>
    `;
    this.palette = root.querySelector('#blockPalette');
    this.paletteSearch = root.querySelector('#paletteSearch');
    this.paletteCats = root.querySelector('#paletteCats');
    this.paletteScroll = root.querySelector('#paletteScroll');
    this.targetSelect = root.querySelector('#targetSelect');
    this.scriptsRoot = root.querySelector('#scriptsRoot');
    this.scriptCanvas = root.querySelector('#scriptCanvas');
    this.meta = root.querySelector('#blocksMeta');

    root.querySelector('#btnPaletteToggle').addEventListener('click', () => {
      this.palette.classList.toggle('open');
    });
    root.querySelector('#btnAddEvent').addEventListener('click', () => this.openEventPicker());
    this.paletteSearch.addEventListener('input', () => {
      this.query = this.paletteSearch.value.trim().toLowerCase();
      this.renderPalette();
    });
    this.targetSelect.addEventListener('change', () => {
      this.targetId = this.targetSelect.value;
      this.app.project.blocksTarget = this.targetId;
      this.activeScriptId = '';
      this.lastSlot = null;
      this.app.markDirty();
      this.render();
    });

    this.bindDelegates();
  }

  bindDelegates() {
    const root = this.root;

    root.addEventListener('pointerdown', (event) => {
      const slot = event.target.closest('.expr-slot');
      if (slot) {
        this.lastSlot = { ownerId: slot.dataset.owner, field: slot.dataset.field };
      }
      const scriptCard = event.target.closest('.script-card');
      if (scriptCard && !event.target.closest('button')) {
        this.activeScriptId = scriptCard.dataset.sid;
        for (const card of root.querySelectorAll('.script-card')) {
          card.classList.toggle('dim', card.dataset.sid !== this.activeScriptId);
        }
      }
    });

    root.addEventListener('focusin', (event) => {
      const field = event.target.closest('[data-bid] input, [data-bid] select, [data-bid] textarea');
      if (!field) return;
      if (!this.editSnapshot) this.editSnapshot = this.app.capture();
      const slot = field.closest('.expr-slot');
      if (slot) {
        this.lastSlot = { ownerId: slot.dataset.owner, field: slot.dataset.field };
        slot.classList.add('slot-ghost-target');
        setTimeout(() => slot.classList.remove('slot-ghost-target'), 450);
      }
    });
    root.addEventListener('focusout', () => {
      if (this.editSnapshot) {
        const snap = this.editSnapshot;
        this.editSnapshot = null;
        this.app.commitSnapshot(snap, 'Изменить поле');
      }
    });

    // Field edits
    root.addEventListener('input', (event) => {
      const input = event.target;
      const blockEl = input.closest('[data-bid]');
      if (!blockEl) return;
      const block = this.findAnyBlock(blockEl.dataset.bid);
      if (!block) return;
      const fieldKey = input.dataset.field;
      if (!fieldKey) return;
      const fieldDef = this.fieldDef(block, fieldKey);
      block.f[fieldKey] = this.readInputValue(input, fieldDef);
      this.app.markDirty();
    });
    root.addEventListener('change', (event) => {
      const input = event.target;
      if (input.classList.contains('expr-input')) return;
      const blockEl = input.closest('[data-bid]');
      if (!blockEl) return;
      const block = this.findAnyBlock(blockEl.dataset.bid);
      if (!block) return;
      const fieldKey = input.dataset.field;
      if (!fieldKey) return;
      const fieldDef = this.fieldDef(block, fieldKey);
      block.f[fieldKey] = this.readInputValue(input, fieldDef);
      this.app.markDirty();
    });

    // Buttons inside blocks
    root.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-act]');
      if (button) {
        const blockEl = button.closest('[data-bid]');
        if (!blockEl) return;
        event.stopPropagation();
        this.handleBlockAction(button.dataset.act, blockEl.dataset.bid);
        return;
      }
      const remove = event.target.closest('.reporter-remove');
      if (remove) {
        event.stopPropagation();
        const ownerId = remove.dataset.owner;
        const fieldKey = remove.dataset.field;
        this.clearSlot(ownerId, fieldKey);
        return;
      }
      const scriptButton = event.target.closest('[data-sact]');
      if (scriptButton) {
        event.stopPropagation();
        this.handleScriptAction(scriptButton.dataset.sact, scriptButton.dataset.sid);
      }
    });

    // Reporter picker
    root.addEventListener('click', (event) => {
      const fx = event.target.closest('.expr-btn');
      if (fx) {
        event.stopPropagation();
        const ownerId = fx.dataset.owner;
        const fieldKey = fx.dataset.field;
        this.openReporterPicker(ownerId, fieldKey);
      }
    });

    // Drag existing blocks
    root.addEventListener('pointerdown', (event) => {
      if (event.button != null && event.button !== 0) return;
      if (event.target.closest('input, select, textarea, button, .expr-btn, .reporter-remove')) return;
      const blockEl = event.target.closest('.script-canvas .block, .script-canvas .reporter-block');
      if (!blockEl) return;
      const id = blockEl.dataset.bid;
      if (!id) return;
      const origin = this.locateBlock(id);
      if (!origin) return;
      event.preventDefault();
      this.startDrag({
        block: origin.info.block,
        origin: origin.info,
        scriptId: origin.script.id,
        sourceEl: blockEl,
        draft: false,
      }, event.clientX, event.clientY);
    });

    // Palette: click or drag
    this.paletteScroll.addEventListener('pointerdown', (event) => {
      if (event.button != null && event.button !== 0) return;
      const item = event.target.closest('.palette-item');
      if (!item) return;
      if (event.target.closest('input, select')) return;
      const type = item.dataset.type;
      const isReporter = item.dataset.reporter === '1';
      const draft = defaultBlock(type);
      if (!draft) return;
      event.preventDefault();
      this.startPaletteGesture(draft, isReporter, event.clientX, event.clientY);
    });

    this.paletteCats.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-cat]');
      if (!chip) return;
      this.activeListCat = chip.dataset.cat;
      this.renderPalette();
    });
  }

  /* ----------------------------- rendering ----------------------------- */

  render() {
    if (!this.root) return;
    if (this.targetId !== '__game__' && !this.app.project.objectTypes.some((t) => t.id === this.targetId)) {
      this.targetId = '__game__';
    }
    this.renderTargetSelect();
    this.renderPalette();
    this.renderScripts();
    this.updateMeta();
  }

  renderTargetSelect() {
    const project = this.app.project;
    const current = this.targetId === '__game__' ? '__game__' : this.targetId;
    const options = [
      { value: '__game__', label: 'Игра (глобальные скрипты)', count: (project.gameScripts || []).length },
      ...project.objectTypes.map((t) => ({ value: t.id, label: t.name, count: (t.scripts || []).length })),
    ];
    this.targetSelect.innerHTML = options.map((o) =>
      `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}${o.count ? ` · ${o.count}` : ''}</option>`
    ).join('');
    this.targetSelect.value = current;
    if (this.targetSelect.value !== current) this.targetSelect.value = '__game__';
  }

  getScripts() {
    if (this.targetId === '__game__') {
      if (!Array.isArray(this.app.project.gameScripts)) this.app.project.gameScripts = [];
      return this.app.project.gameScripts;
    }
    const type = this.app.project.objectTypes.find((t) => t.id === this.targetId);
    if (!type) return [];
    if (!Array.isArray(type.scripts)) type.scripts = [];
    return type.scripts;
  }

  updateMeta() {
    const scripts = this.getScripts();
    let blocks = 0;
    for (const script of scripts) blocks += countBlocks(script.blocks || []);
    this.meta.textContent = `${scripts.length} скрипт${plural(scripts.length, '', 'а', 'ов')} · ${blocks} блок${plural(blocks, '', 'а', 'ов')}`;
  }

  renderScripts() {
    const scrollTop = this.scriptCanvas.scrollTop;
    const scrollLeft = this.scriptCanvas.scrollLeft;
    this.scriptsRoot.innerHTML = '';
    const scripts = this.getScripts();
    if (!scripts.length) {
      this.scriptsRoot.append(el('div', { class: 'script-empty', style: { width: '100%', maxWidth: '340px', padding: '28px 18px', lineHeight: '1.6' }, html: 'Здесь пока нет скриптов.<br>Нажмите <b>«+ Событие»</b>, чтобы начать программировать.' }));
      this.scriptCanvas.scrollTop = scrollTop;
      return;
    }
    if (!scripts.some((s) => s.id === this.activeScriptId)) {
      this.activeScriptId = scripts[0]?.id || '';
    }
    for (const script of scripts) {
      this.scriptsRoot.append(this.renderScript(script));
    }
    requestAnimationFrame(() => {
      this.scriptCanvas.scrollTop = scrollTop;
      this.scriptCanvas.scrollLeft = scrollLeft;
    });
    this.updateMeta();
  }

  renderScript(script) {
    const def = EVENT_DEFS[script.event] || EVENT_DEFS.update;
    const card = el('div', { class: 'script-card', dataset: { sid: script.id } });
    const hat = el('div', { class: 'hat' });
    hat.innerHTML = icon(def.icon, 14);

    const label = el('span', { class: 'hat-label' }, this.eventLabel(script));
    hat.append(label);

    for (const field of def.fields || []) {
      hat.append(this.renderEventField(script, field));
    }

    const tools = el('div', { class: 'hat-tools' });
    tools.append(
      el('button', { type: 'button', title: 'Дублировать скрипт', dataset: { sact: 'duplicate', sid: script.id }, html: icon('copy', 12) }),
      el('button', { type: 'button', title: 'Удалить скрипт', dataset: { sact: 'delete', sid: script.id }, html: icon('trash', 12) }),
    );
    hat.append(tools);
    card.append(hat);

    const body = el('div', { class: 'script-body' });
    const list = el('div', { class: 'stack-list', dataset: { script: script.id, list: 'main' } });
    for (const block of script.blocks || []) list.append(this.renderBlock(block, { scriptId: script.id }));
    body.append(list);
    card.append(body);

    const foot = el('div', { class: 'script-foot' });
    const add = el('button', { class: 'script-add', type: 'button' }, '+ Блок');
    add.addEventListener('click', () => {
      this.activeScriptId = script.id;
      this.palette.classList.add('open');
      this.paletteSearch.focus();
    });
    foot.append(add, el('span', { class: 'muted' }, def.hint || ''));
    card.append(foot);
    if (script.id !== this.activeScriptId) card.classList.add('dim');
    return card;
  }

  eventLabel(script) {
    const def = EVENT_DEFS[script.event] || EVENT_DEFS.update;
    if (script.event === 'tap' && this.targetId === '__game__') return 'когда тапнули по экрану';
    return def.label || 'событие';
  }

  renderEventField(script, field) {
    const wrap = el('label', { class: 'hat-field' });
    if (field.type === 'key') {
      const select = el('select', { dataset: { eventfield: field.key } });
      for (const key of KEYS) select.append(el('option', { value: key.value }, key.label));
      select.value = script.key || field.default;
      select.addEventListener('change', () => {
        const snap = this.app.capture();
        script.key = select.value;
        this.app.commitSnapshot(snap, 'Изменить событие');
      });
      wrap.append(select);
    } else if (field.type === 'number') {
      const input = el('input', { type: 'number', min: field.min ?? 0.1, step: field.step ?? 0.1, value: script.every ?? field.default, style: { width: '58px' }, dataset: { eventfield: field.key } });
      input.addEventListener('change', () => {
        const snap = this.app.capture();
        script.every = Math.max(0.05, parseFloat(input.value) || 1);
        this.app.commitSnapshot(snap, 'Изменить интервал');
      });
      wrap.append(input, document.createTextNode(' сек'));
    } else if (field.type === 'select') {
      const select = el('select', { dataset: { eventfield: field.key } });
      const options = this.getOptions(field, script.tag || field.default);
      for (const [value, label] of options) select.append(el('option', { value }, label));
      select.value = script.tag || field.default;
      select.addEventListener('change', () => {
        const snap = this.app.capture();
        script.tag = select.value;
        this.app.commitSnapshot(snap, 'Изменить событие');
      });
      wrap.append(select);
    }
    return wrap;
  }

  renderBlock(block, opts = {}) {
    const { palette = false, depth = 0 } = opts;
    if (!block || depth > 25) return el('span');
    const def = COMMANDS[block.t] || REPORTERS[block.t];
    if (!def) return el('span', { class: 'block' }, '???');
    const isReporter = REPORTER_TYPES.has(block.t);
    if (isReporter) return this.renderReporter(block, def, palette, depth, opts.ownerId, opts.ownerField, opts.scriptId);

    const node = el('div', { class: `block cat-${def.cat}`, dataset: { bid: block.id } });
    const head = el('div', { class: 'block-head' });
    this.renderLabelInto(head, block, def, palette, opts.scriptId);
    if (!palette) {
      const tools = el('div', { class: 'block-tools' });
      tools.append(
        el('button', { type: 'button', title: 'Дублировать', dataset: { act: 'duplicate' }, html: icon('copy', 12) }),
        el('button', { type: 'button', title: 'Удалить', class: 'danger', dataset: { act: 'delete' }, html: icon('trash', 12) }),
      );
      head.append(tools);
    }
    node.append(head);

    if (def.cBody) {
      const body = el('div', { class: 'c-body' });
      const list = el('div', { class: 'stack-list', dataset: { script: opts.scriptId || this.activeScriptId, owner: block.id, list: 'do' } });
      for (const child of block.c?.do || []) list.append(this.renderBlock(child, { depth: depth + 1, scriptId: opts.scriptId }));
      body.append(list);
      node.append(body);
    }
    if (def.cElse) {
      node.append(el('span', { class: 'c-else-label' }, 'иначе'));
      const body = el('div', { class: 'c-body else-body' });
      const list = el('div', { class: 'stack-list', dataset: { script: opts.scriptId || this.activeScriptId, owner: block.id, list: 'else' } });
      for (const child of block.c?.else || []) list.append(this.renderBlock(child, { depth: depth + 1, scriptId: opts.scriptId }));
      body.append(list);
      node.append(body);
    }
    return node;
  }

  renderReporter(block, def, palette, depth, ownerId, ownerField, scriptId) {
    const node = el('span', { class: `reporter-block cat-${def.cat}`, dataset: { bid: block.id } });
    const head = el('span', { class: 'block-head' });
    this.renderLabelInto(head, block, def, palette, scriptId);
    if (!palette) {
      const remove = el('button', {
        class: 'reporter-remove', type: 'button', title: 'Убрать выражение',
        dataset: { owner: ownerId || '', field: ownerField || '' },
      }, '×');
      head.append(remove);
    }
    node.append(head);
    return node;
  }

  renderLabelInto(head, block, def, palette, scriptId) {
    const label = def.label || '';
    const re = /\{(\w+)\}/g;
    let last = 0;
    let match;
    while ((match = re.exec(label))) {
      if (match.index > last) head.append(document.createTextNode(label.slice(last, match.index)));
      const fieldKey = match[1];
      const field = (def.fields || []).find((f) => f.key === fieldKey);
      if (field) head.append(this.renderField(block, field, palette, scriptId));
      last = re.lastIndex;
    }
    if (last < label.length) head.append(document.createTextNode(label.slice(last)));
  }

  renderField(block, field, palette, scriptId) {
    if (field.type === 'expr') {
      const slot = el('span', { class: 'expr-slot', dataset: { owner: block.id, field: field.key } });
      const value = block.f?.[field.key];
      if (isExprValue(value)) {
        slot.append(this.renderBlock(value.$b, { palette, depth: 1, ownerId: block.id, ownerField: field.key, scriptId }));
      } else {
        const input = el('input', {
          class: `expr-input${typeof field.default === 'string' ? ' text' : ''}`,
          dataset: { field: field.key },
          value: value ?? '',
          placeholder: field.kind === 'bool' ? '0' : String(field.default ?? 0),
          inputmode: typeof field.default === 'string' ? 'text' : 'decimal',
          disabled: palette || null,
        });
        slot.append(input);
      }
      if (!palette) {
        const fx = el('button', {
          class: 'expr-btn', type: 'button', title: 'Выбрать выражение',
          dataset: { owner: block.id, field: field.key },
        }, 'ƒ');
        slot.append(fx);
      }
      return slot;
    }
    if (field.type === 'select') {
      const select = el('select', { class: 'select-mini', dataset: { field: field.key }, disabled: palette || null });
      const options = this.getOptions(field, block.f?.[field.key]);
      for (const [value, label] of options) {
        select.append(el('option', { value }, label));
      }
      select.value = block.f?.[field.key] ?? field.default ?? '';
      return select;
    }
    if (field.type === 'key') {
      const select = el('select', { class: 'select-mini', dataset: { field: field.key }, disabled: palette || null });
      for (const key of KEYS) select.append(el('option', { value: key.value }, key.label));
      select.value = block.f?.[field.key] ?? 'Space';
      return select;
    }
    if (field.type === 'bool') {
      const select = el('select', { class: 'select-mini', dataset: { field: field.key }, disabled: palette || null });
      select.append(el('option', { value: '1' }, 'да'), el('option', { value: '0' }, 'нет'));
      select.value = block.f?.[field.key] ? '1' : '0';
      return select;
    }
    if (field.type === 'color') {
      return el('input', { class: 'input-mini color', type: 'color', dataset: { field: field.key }, value: block.f?.[field.key] ?? '#38bdf8', disabled: palette || null });
    }
    if (field.type === 'number') {
      return el('input', {
        class: 'input-mini', type: 'number', dataset: { field: field.key },
        value: block.f?.[field.key] ?? field.default ?? 0,
        min: field.min ?? null, max: field.max ?? null, step: field.step ?? 'any',
        disabled: palette || null,
      });
    }
    return el('input', {
      class: 'input-mini text', type: 'text', dataset: { field: field.key },
      value: block.f?.[field.key] ?? field.default ?? '',
      placeholder: 'текст', disabled: palette || null,
    });
  }

  getOptions(field, currentValue = '') {
    let options = [];
    if (field.options) options = field.options.map(([v, l]) => [v, l]);
    else if (field.source === 'tags') options = this.app.getTagOptions();
    else if (field.source === 'vars') options = this.app.getVariableOptions();
    else if (field.source === 'types') options = this.app.project.objectTypes.map((t) => [t.id, t.name]);
    else if (field.source === 'scenes') options = this.app.project.scenes.map((s) => [s.id, s.name]);
    else if (field.source === 'sprites') {
      options = Object.values(this.app.project.assets.images || {}).map((a) => [a.id, a.name || a.id]);
    } else if (field.source === 'sounds') {
      options = [
        ...SOUND_PRESETS.map((s) => [s.value, s.label]),
        ...Object.values(this.app.project.assets.sounds || {}).map((s) => [s.id, s.name || s.id]),
      ];
    }
    if (!options.length) options = [['', '— нет —']];
    if (currentValue != null && currentValue !== '' && !options.some(([v]) => v === currentValue)) {
      options.unshift([currentValue, `⚠ ${currentValue}`]);
    }
    return options;
  }

  fieldDef(block, key) {
    const def = COMMANDS[block.t] || REPORTERS[block.t];
    return (def?.fields || []).find((f) => f.key === key);
  }

  readInputValue(input, field) {
    if (input.type === 'checkbox') return input.checked;
    if (input.type === 'number') {
      const n = parseFloat(input.value);
      return Number.isFinite(n) ? n : 0;
    }
    if (field?.type === 'bool') return input.value === '1' || input.value === 'true';
    if (field?.type === 'number') {
      const n = parseFloat(input.value);
      return Number.isFinite(n) ? n : 0;
    }
    if (field?.type === 'expr' && typeof field.default === 'number' && field.kind !== 'bool') {
      const n = parseFloat(String(input.value).replace(',', '.'));
      return Number.isFinite(n) ? n : 0;
    }
    return input.value;
  }

  /* ----------------------------- palette ----------------------------- */

  renderPalette() {
    this.paletteCats.innerHTML = '';
    const chips = [
      { id: 'all', label: 'Всё' },
      { id: 'events', label: 'События' },
      ...CATEGORIES.map((c) => ({ id: c.id, label: c.name })),
    ];
    for (const chip of chips) {
      this.paletteCats.append(el('button', {
        class: `cat-chip${this.activeListCat === chip.id ? ' active' : ''}`,
        type: 'button', dataset: { cat: chip.id },
        style: chip.id !== 'all' && chip.id !== 'events' ? { '--chip': `var(--cat-color, #38bdf8)` } : {},
      }, chip.label));
    }
    this.paletteScroll.innerHTML = '';

    const showEvents = this.activeListCat === 'events' || (this.activeListCat === 'all' && !this.query);
    if (showEvents && this.queryMatch('событие')) {
      const group = el('div', { class: 'palette-group' });
      group.append(el('h4', {}, 'События'));
      const wrap = el('div', { class: 'event-palette' });
      for (const [event, def] of Object.entries(EVENT_DEFS)) {
        if (!eventAvailable(event, this.targetId)) continue;
        const btn = el('button', { class: 'event-chip', type: 'button' });
        btn.innerHTML = `${icon(def.icon, 15)}<span>${escapeHtml(def.label)}</span>`;
        btn.addEventListener('click', () => this.addEvent(event));
        wrap.append(btn);
      }
      group.append(wrap, el('div', { class: 'palette-hint' }, 'Событие задаёт, когда выполнять блоки.'));
      this.paletteScroll.append(group);
    }

    const byCat = CATEGORIES.map((cat) => ({ cat, entries: [] }));
    for (const [type, def] of Object.entries(COMMANDS)) {
      byCat.find((g) => g.cat.id === def.cat)?.entries.push({ type, def, reporter: false });
    }
    for (const [type, def] of Object.entries(REPORTERS)) {
      byCat.find((g) => g.cat.id === def.cat)?.entries.push({ type, def, reporter: true });
    }
    for (const group of byCat) {
      if (this.activeListCat !== 'all' && this.activeListCat !== group.cat.id) continue;
      const entries = group.entries.filter((entry) => {
        if (!this.query) return true;
        return (entry.def.label + ' ' + entry.type).toLowerCase().includes(this.query);
      });
      if (!entries.length) continue;
      const block = el('div', { class: 'palette-group' });
      block.append(el('h4', {}, CATEGORY_NAMES[group.cat.id]));
      for (const entry of entries) {
        const draft = defaultBlock(entry.type);
        const item = el('div', {
          class: 'palette-item', dataset: { type: entry.type, reporter: entry.reporter ? '1' : '0' },
          style: { pointerEvents: 'auto' },
        });
        item.append(this.renderBlock(draft, { palette: true }));
        block.append(item);
      }
      this.paletteScroll.append(block);
    }
    if (!this.paletteScroll.children.length) {
      this.paletteScroll.append(el('div', { class: 'palette-hint' }, 'Ничего не найдено.'));
    }
  }

  queryMatch(text) {
    return !this.query || text.toLowerCase().includes(this.query);
  }

  /* ----------------------------- actions ----------------------------- */

  addEvent(event) {
    if (!eventAvailable(event, this.targetId)) {
      toast(GAME_ONLY_EVENTS.has(event) ? 'Касания экрана доступны для игры, а не для объекта' : 'Столкновения доступны для объектов, а не для игры', 'error');
      return;
    }
    const snap = this.app.capture();
    const script = eventScript(event);
    this.getScripts().push(script);
    this.activeScriptId = script.id;
    this.app.commitSnapshot(snap, 'Добавить событие');
    this.render();
    this.palette.classList.remove('open');
    toast('Событие добавлено. Перетащите блоки в скрипт');
  }

  openEventPicker() {
    const options = Object.entries(EVENT_DEFS)
      .filter(([event]) => eventAvailable(event, this.targetId))
      .map(([event, def]) => ({ event, def }));
    const body = el('div', { class: 'pick-list' });
    for (const { event, def } of options) {
      const row = el('button', { class: 'pick-row', type: 'button' });
      row.innerHTML = `<span style="display:flex;align-items:center;gap:9px;color:#fbbf24">${icon(def.icon, 17)}<b>${escapeHtml(def.label)}</b></span><span class="pk">${escapeHtml(def.hint || '')}</span>`;
      row.addEventListener('click', () => {
        dialog.close();
        this.addEvent(event);
      });
      body.append(row);
    }
    const dialog = modal({ title: 'Добавить событие', body, wide: true });
  }

  handleScriptAction(action, scriptId) {
    const scripts = this.getScripts();
    const index = scripts.findIndex((s) => s.id === scriptId);
    if (index < 0) return;
    const snap = this.app.capture();
    if (action === 'delete') {
      scripts.splice(index, 1);
      if (this.activeScriptId === scriptId) this.activeScriptId = scripts[0]?.id || '';
      this.app.commitSnapshot(snap, 'Удалить скрипт');
      this.render();
      toast('Скрипт удалён');
    } else if (action === 'duplicate') {
      const source = scripts[index];
      const copy = {
        ...deepClone(source),
        id: uid('s'),
        blocks: (source.blocks || []).map((b) => cloneBlockTree(b)),
      };
      if (source.event === 'key') copy.key = source.key;
      scripts.splice(index + 1, 0, copy);
      this.activeScriptId = copy.id;
      this.app.commitSnapshot(snap, 'Дублировать скрипт');
      this.render();
    }
  }

  handleBlockAction(action, blockId) {
    const located = this.locateBlock(blockId);
    if (!located) return;
    const info = located.info;
    const snap = this.app.capture();
    if (action === 'delete') {
      this.removeFromOrigin(info);
      this.app.commitSnapshot(snap, 'Удалить блок');
      this.render();
    } else if (action === 'duplicate') {
      const copy = cloneBlockTree(info.block);
      if (info.kind === 'list') {
        info.list.splice(info.index + 1, 0, copy);
      } else if (info.kind === 'slot') {
        info.owner.f[info.field] = { $b: copy };
      }
      this.app.commitSnapshot(snap, 'Дублировать блок');
      this.render();
    }
  }

  removeFromOrigin(info) {
    if (info.kind === 'list') {
      info.list.splice(info.index, 1);
    } else if (info.kind === 'slot') {
      const def = COMMANDS[info.owner.t] || REPORTERS[info.owner.t];
      const field = (def?.fields || []).find((f) => f.key === info.field);
      info.owner.f[info.field] = field?.default ?? 0;
    }
  }

  clearSlot(ownerId, fieldKey) {
    const owner = this.findAnyBlock(ownerId);
    if (!owner) return;
    const snap = this.app.capture();
    const def = COMMANDS[owner.t] || REPORTERS[owner.t];
    const field = (def?.fields || []).find((f) => f.key === fieldKey);
    owner.f[fieldKey] = field?.default ?? 0;
    this.lastSlot = null;
    this.app.commitSnapshot(snap, 'Убрать выражение');
    this.render();
  }

  locateBlock(blockId) {
    for (const script of this.getScripts()) {
      const info = findBlockInfo(script.blocks, blockId);
      if (info) return { script, info };
    }
    return null;
  }

  findAnyBlock(blockId) {
    for (const script of this.getScripts()) {
      const info = findBlockInfo(script.blocks, blockId);
      if (info) return info.block;
    }
    return null;
  }

  openReporterPicker(ownerId, fieldKey) {
    const owner = this.findAnyBlock(ownerId);
    if (!owner) return;
    const body = el('div');
    const groups = el('div', { class: 'palette-scroll', style: { maxHeight: '56vh', padding: '0' } });
    for (const cat of CATEGORIES) {
      const entries = Object.entries(REPORTERS).filter(([, def]) => def.cat === cat.id);
      if (!entries.length) continue;
      const group = el('div', { class: 'palette-group' });
      group.append(el('h4', {}, CATEGORY_NAMES[cat.id]));
      for (const [type, def] of entries) {
        const item = el('div', { class: 'palette-item' });
        item.style.display = 'inline-block';
        item.style.marginRight = '5px';
        item.append(this.renderBlock(defaultBlock(type), { palette: true }));
        item.addEventListener('click', () => {
          const snap = this.app.capture();
          owner.f[fieldKey] = { $b: defaultBlock(type) };
          this.app.commitSnapshot(snap, 'Добавить выражение');
          dialog.close();
          this.render();
        });
        group.append(item);
      }
      groups.append(group);
    }
    body.append(groups);
    const dialog = modal({ title: 'Выберите выражение', body, wide: true, closeText: 'Отмена' });
    this.lastSlot = { ownerId, field: fieldKey };
  }

  /* ----------------------------- drag & drop ----------------------------- */

  startPaletteGesture(draft, isReporter, startX, startY) {
    let moved = false;
    const move = (event) => {
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 7) {
        moved = true;
        this.startDrag({ block: draft, origin: null, scriptId: '', sourceEl: null, draft: true });
      }
      if (moved) this.moveDrag(event.clientX, event.clientY);
    };
    const up = (event) => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (moved) {
        this.finishDrag(event.clientX, event.clientY);
      } else {
        this.addFromPalette(draft, isReporter);
      }
    };
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up, { passive: false });
    document.addEventListener('pointercancel', up, { passive: false });
  }

  startDrag({ block, origin, scriptId, sourceEl, draft }, x, y) {
    if (this.drag) this.cleanupDrag();
    this.palette.classList.remove('open');
    const ghost = this.renderBlock(block, { palette: true });
    ghost.classList.add('drop-ghost');
    ghost.style.position = 'fixed';
    ghost.style.zIndex = '999';
    document.body.append(ghost);
    if (sourceEl) sourceEl.classList.add('dragging-src');
    this.drag = {
      block, origin, scriptId, sourceEl, draft, ghost,
      isReporter: REPORTER_TYPES.has(block.t),
      target: null,
    };
    this.moveDrag(x, y);
    this._dragMove = (event) => { event.preventDefault(); this.moveDrag(event.clientX, event.clientY); };
    this._dragUp = (event) => { event.preventDefault(); this.finishDrag(event.clientX, event.clientY); };
    document.addEventListener('pointermove', this._dragMove, { passive: false });
    document.addEventListener('pointerup', this._dragUp, { passive: false });
    document.addEventListener('pointercancel', this._dragUp, { passive: false });
    this.scriptCanvas.classList.add('dragging');
  }

  moveDrag(x, y) {
    const drag = this.drag;
    if (!drag) return;
    drag.ghost.style.transform = `translate3d(${Math.round(x + 10)}px, ${Math.round(y - 20)}px, 0)`;
    const next = this.findDropTarget(x, y, drag);
    this.setDropVisual(next, drag);
    drag.target = next;
  }

  findDropTarget(x, y, drag) {
    const elements = document.elementsFromPoint(x, y);
    const sourceEl = drag.sourceEl;
    if (drag.isReporter) {
      for (const node of elements) {
        const slot = node.closest?.('.expr-slot');
        if (!slot || !this.scriptCanvas.contains(slot)) continue;
        if (sourceEl && (sourceEl === slot || sourceEl.contains(slot))) continue;
        if (drag.origin?.kind === 'slot') {
          const owner = this.findAnyBlock(drag.origin.owner.id);
          if (owner && slot.dataset.owner === owner.id && slot.dataset.field === drag.origin.field) continue;
        }
        return { type: 'slot', el: slot, ownerId: slot.dataset.owner, field: slot.dataset.field };
      }
      return null;
    }
    for (const node of elements) {
      const list = node.closest?.('.stack-list');
      if (!list || !this.scriptCanvas.contains(list)) continue;
      if (sourceEl && sourceEl.contains(list)) continue;
      if (list.closest('.dragging-src')) continue;
      const blocks = Array.from(list.children).filter((child) => child.classList?.contains('block'));
      let index = blocks.length;
      for (let i = 0; i < blocks.length; i++) {
        const rect = blocks[i].getBoundingClientRect();
        if (y < rect.top + rect.height / 2) { index = i; break; }
      }
      return { type: 'list', el: list, index };
    }
    return null;
  }

  setDropVisual(target, drag) {
    this.clearDropVisual();
    if (!target) return;
    if (target.type === 'slot') {
      target.el.classList.add('slot-ghost-target');
      return;
    }
    if (target.type === 'list') {
      const line = el('div', { class: 'drop-line' });
      const blocks = Array.from(target.el.children).filter((child) => child.classList?.contains('block'));
      if (target.index >= blocks.length) target.el.append(line);
      else target.el.insertBefore(line, blocks[target.index]);
      this.dropLine = line;
    }
  }

  clearDropVisual() {
    if (this.dropLine) { this.dropLine.remove(); this.dropLine = null; }
    for (const node of this.root.querySelectorAll('.slot-ghost-target')) node.classList.remove('slot-ghost-target');
  }

  finishDrag(x, y) {
    const drag = this.drag;
    if (!drag) return;
    const target = this.findDropTarget(x, y, drag);
    this.cleanupDrag();
    if (!target) {
      if (!drag.draft) this.render();
      return;
    }
    const snap = this.app.capture();
    try {
      if (target.type === 'slot') {
        const owner = this.findAnyBlock(target.ownerId);
        if (!owner) { toast('Не удалось найти поле', 'error'); return; }
        this.removeFromOrigin(drag.origin);
        owner.f[target.field] = { $b: drag.block };
      } else {
        const listInfo = this.resolveDropList(target.el);
        if (!listInfo) return;
        let index = target.index;
        if (drag.origin?.kind === 'list') {
          if (drag.origin.list === listInfo.list) {
            if (drag.origin.index < index) index--;
            else if (drag.origin.index === index) { this.render(); return; }
          }
          drag.origin.list.splice(drag.origin.index, 1);
        } else if (drag.origin?.kind === 'slot') {
          this.removeFromOrigin(drag.origin);
        }
        listInfo.list.splice(Math.max(0, Math.min(index, listInfo.list.length)), 0, drag.block);
      }
      this.activeScriptId = listInfoScript(target.el, this.activeScriptId);
      this.app.commitSnapshot(snap, drag.draft ? 'Добавить блок' : 'Переместить блок');
      this.render();
      if (drag.draft) toast('Блок добавлен');
    } catch (err) {
      console.warn('Drop failed', err);
      this.render();
      toast('Не удалось перетащить блок', 'error');
    }
  }

  resolveDropList(listEl) {
    const scriptId = listEl.dataset.script;
    const ownerId = listEl.dataset.owner;
    const listName = listEl.dataset.list || 'main';
    const script = this.getScripts().find((s) => s.id === scriptId);
    if (!script) return null;
    if (!ownerId) return { script, list: script.blocks };
    const info = findBlockInfo(script.blocks, ownerId);
    if (!info) return null;
    const block = info.block;
    if (!block.c) block.c = {};
    if (!Array.isArray(block.c[listName])) block.c[listName] = [];
    return { script, list: block.c[listName] };
  }

  cleanupDrag() {
    if (this._dragMove) document.removeEventListener('pointermove', this._dragMove);
    if (this._dragUp) {
      document.removeEventListener('pointerup', this._dragUp);
      document.removeEventListener('pointercancel', this._dragUp);
    }
    this._dragMove = null;
    this._dragUp = null;
    if (this.drag?.ghost) this.drag.ghost.remove();
    if (this.drag?.sourceEl) this.drag.sourceEl.classList.remove('dragging-src');
    this.clearDropVisual();
    this.scriptCanvas.classList.remove('dragging');
    this.drag = null;
  }

  addFromPalette(draft, isReporter) {
    const isReporterBlock = isReporter || REPORTER_TYPES.has(draft.t);
    if (isReporterBlock) {
      if (!this.lastSlot) {
        toast('Сначала нажмите на поле в блоке или кнопку ƒ');
        return;
      }
      const owner = this.findAnyBlock(this.lastSlot.ownerId);
      if (!owner) { toast('Поле не найдено', 'error'); return; }
      const snap = this.app.capture();
      owner.f[this.lastSlot.field] = { $b: draft };
      this.app.commitSnapshot(snap, 'Добавить выражение');
      this.render();
      return;
    }
    const scripts = this.getScripts();
    if (!scripts.length) {
      const event = 'update';
      const script = eventScript(event);
      scripts.push(script);
      this.activeScriptId = script.id;
    }
    let script = scripts.find((s) => s.id === this.activeScriptId) || scripts[0];
    if (!script) return;
    const snap = this.app.capture();
    script.blocks.push(draft);
    this.activeScriptId = script.id;
    this.app.commitSnapshot(snap, 'Добавить блок');
    this.render();
    this.scriptCanvas.scrollTop = this.scriptCanvas.scrollHeight;
  }

  setTarget(id) {
    this.targetId = id || '__game__';
    this.app.project.blocksTarget = this.targetId;
    this.activeScriptId = '';
    this.lastSlot = null;
    this.render();
  }

  onShow() {
    this.render();
  }

  refresh() {
    this.render();
  }
}

function countBlocks(blocks) {
  let n = 0;
  for (const block of blocks || []) {
    n++;
    if (block.c) n += countBlocks(block.c.do) + countBlocks(block.c.else);
    const def = COMMANDS[block.t] || REPORTERS[block.t];
    for (const field of def?.fields || []) {
      const value = block.f?.[field.key];
      if (isExprValue(value)) n += countBlocks([value.$b]);
    }
  }
  return n;
}

function plural(n, one, few, many) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

function listInfoScript(el, fallback) {
  return el?.dataset?.script || fallback;
}
