import { TEMPLATES, createProjectFromTemplate } from './templates.js';
import {
  deleteProject, lastProjectId, listProjects, saveProject, setLastProjectId, storageReady,
} from './storage.js';
import {
  deepClone, el, escapeHtml, pickFiles, readFile, svgIcon, timeAgo, uid,
} from './util.js';
import {
  closeModal, confirmDialog, icon, modal, showHelp, toast,
} from './ui.js';
import { buildGameHtml, exportGameHtml, exportProjectJson, parseImportedProject } from './player.js';
import { SceneEditor } from './scene-editor.js';
import { BlockEditor } from './block-editor.js';
import { AssetsView } from './assets-view.js';
import { SettingsView } from './settings-view.js';

const TEMPLATE_ICONS = {
  platform: '<rect x="3" y="15" width="18" height="4" rx="1"/><rect x="6" y="10" width="5" height="3" rx="1"/><circle cx="16" cy="8" r="2.5"/>',
  rocket: '<path d="M14 4c3 1 5 3 6 6l-4 4-6-6 4-4Z"/><path d="m10 8-4 4 6 6 4-4M6 14l-2 6 6-2"/><circle cx="15" cy="9" r="1.2"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.6h-3a1.8 1.8 0 0 0 0 3.6h4"/>',
  arena: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 9v6M9 12h6"/>',
  sparkles: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="M19 16v4M17 18h4M5 3v3M3.5 4.5h3"/>',
};

const PROJECT_MUSIC = new Set(['none', 'adventure', 'space', 'calm']);

function templateIcon(name) {
  return svgIcon(TEMPLATE_ICONS[name] || TEMPLATE_ICONS.sparkles, 24);
}

function clampNumber(value, fallback, min, max) {
  const n = Number(value);
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : fallback));
}

function assetMap(value, kind) {
  if (Array.isArray(value)) {
    const out = {};
    for (const item of value) {
      if (!item || typeof item !== 'object') continue;
      const id = String(item.id || uid(kind === 'sound' ? 'snd' : 'img'));
      out[id] = { ...item, id, kind: item.kind || kind };
    }
    return out;
  }
  if (!value || typeof value !== 'object') return {};
  const out = {};
  for (const [id, item] of Object.entries(value)) {
    if (!item || typeof item !== 'object') continue;
    out[id] = { ...item, id: item.id || id, kind: item.kind || kind };
  }
  return out;
}

function normalizeProject(input) {
  const project = deepClone(input);
  project.format = 'blockforge-project';
  project.version = 1;
  project.id = project.id || uid('proj');
  project.name = String(project.name || 'Новая игра').trim() || 'Новая игра';
  project.createdAt = Number(project.createdAt) || Date.now();
  project.updatedAt = Number(project.updatedAt) || Date.now();

  const raw = project.settings && typeof project.settings === 'object' ? project.settings : {};
  const camera = raw.camera && typeof raw.camera === 'object' ? raw.camera : {};
  project.settings = {
    width: clampNumber(raw.width, 960, 120, 4096),
    height: clampNumber(raw.height, 540, 120, 4096),
    gravity: clampNumber(raw.gravity, 1600, 0, 8000),
    pixelPerfect: raw.pixelPerfect !== false,
    showFPS: !!raw.showFPS,
    debug: !!raw.debug,
    music: PROJECT_MUSIC.has(raw.music) ? raw.music : 'none',
    touch: raw.touch !== false,
    smoothing: raw.smoothing === 'smooth' ? 'smooth' : 'pixel',
    background: raw.background || '#0b0f17',
    camera: {
      mode: camera.mode === 'follow' ? 'follow' : 'fixed',
      tag: String(camera.tag || 'player'),
      lerp: clampNumber(camera.lerp, 0.12, 0.01, 1),
      zoom: clampNumber(camera.zoom, 1, 0.2, 4),
    },
  };

  project.assets = project.assets && typeof project.assets === 'object' ? project.assets : {};
  project.assets.images = assetMap(project.assets.images, 'image');
  project.assets.sounds = assetMap(project.assets.sounds, 'sound');
  for (const [id, asset] of Object.entries(project.assets.images)) {
    asset.id = id;
    asset.name = asset.name || id;
    asset.w = Math.max(1, Number(asset.w) || 32);
    asset.h = Math.max(1, Number(asset.h) || 32);
  }
  for (const [id, asset] of Object.entries(project.assets.sounds)) {
    asset.id = id;
    asset.name = asset.name || id;
  }

  project.objectTypes = (Array.isArray(project.objectTypes) ? project.objectTypes : []).map((type) => ({
    id: type.id || uid('type'),
    name: String(type.name || 'Объект'),
    w: Math.max(1, Number(type.w) || 32),
    h: Math.max(1, Number(type.h) || 32),
    render: ['sprite', 'text'].includes(type.render) ? type.render : 'shape',
    shape: ['circle', 'triangle'].includes(type.shape) ? type.shape : 'rect',
    color: type.color || '#38bdf8',
    sprite: type.sprite || '',
    text: type.text ?? 'Текст',
    fontSize: Math.max(4, Number(type.fontSize) || 18),
    textColor: type.textColor || '#ffffff',
    font: type.font || 'sans-serif',
    tags: Array.isArray(type.tags) ? type.tags.filter(Boolean).map(String) : [],
    solid: !!type.solid,
    dynamic: !!type.dynamic,
    gravityScale: Number(type.gravityScale) || 0,
    bounce: clampNumber(type.bounce, 0, 0, 1),
    friction: clampNumber(type.friction, 0, 0, 10),
    clamp: !!type.clamp,
    z: Number(type.z) || 0,
    scripts: Array.isArray(type.scripts) ? type.scripts : [],
  }));

  project.scenes = (Array.isArray(project.scenes) ? project.scenes : []).map((scene) => ({
    id: scene.id || uid('scene'),
    name: String(scene.name || 'Сцена'),
    width: Math.max(64, Number(scene.width) || project.settings.width),
    height: Math.max(64, Number(scene.height) || project.settings.height),
    bg: scene.bg || '#101826',
    bgImage: scene.bgImage || '',
    objects: (Array.isArray(scene.objects) ? scene.objects : []).filter((object) => object && object.type).map((object) => ({
      ...object,
      id: object.id || uid('obj'),
      x: Number(object.x) || 0,
      y: Number(object.y) || 0,
      rotation: Number(object.rotation) || 0,
      scaleX: Number(object.scaleX) || 1,
      scaleY: Number(object.scaleY) || 1,
      visible: object.visible !== false,
      opacity: object.opacity == null ? 1 : clampNumber(object.opacity, 1, 0, 1),
      z: Number(object.z) || 0,
    })),
  }));
  if (!project.scenes.length) {
    project.scenes.push({
      id: uid('scene'),
      name: 'Сцена 1',
      width: project.settings.width,
      height: project.settings.height,
      bg: '#101826',
      bgImage: '',
      objects: [],
    });
  }

  project.variables = (Array.isArray(project.variables) ? project.variables : []).map((variable) => ({
    id: variable.id || uid('var'),
    name: String(variable.name || 'var'),
    value: variable.value ?? 0,
    label: String(variable.label || variable.name || 'var'),
    show: !!variable.show,
  }));

  project.gameScripts = Array.isArray(project.gameScripts) ? project.gameScripts : [];
  const ids = new Set(project.objectTypes.map((type) => type.id));
  if (project.blocksTarget !== '__game__' && !ids.has(project.blocksTarget)) project.blocksTarget = '__game__';
  if (!project.scenes.some((scene) => scene.id === project.startScene)) project.startScene = project.scenes[0].id;
  return project;
}

function projectThumb(project) {
  const scene = project.scenes?.find((item) => item.id === project.startScene) || project.scenes?.[0];
  const background = scene?.bgImage && project.assets?.images?.[scene.bgImage]?.src;
  if (background) return { src: background, fit: 'cover', badge: scene.name || 'Сцена' };
  const spriteTypes = (project.objectTypes || []).filter((item) => item.render === 'sprite' && project.assets?.images?.[item.sprite]?.src);
  const type = spriteTypes.find((item) => (item.tags || []).includes('player')) || spriteTypes[0];
  if (type) return { src: project.assets.images[type.sprite].src, fit: 'contain', badge: scene?.name || 'Сцена' };
  return { src: '', badge: scene?.name || 'Сцена' };
}

function plural(count, one, few, many) {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

class BlockForgeApp {
  constructor() {
    this.project = null;
    this.activeSceneId = '';
    this.currentView = '';
    this.undoStack = [];
    this.redoStack = [];
    this.historyLimit = 40;
    this._version = 0;
    this._dirty = false;
    this._saving = false;
    this._saveAgain = false;
    this._saveTimer = 0;
    this._hubToken = 0;
    this._playHtml = '';
    this._initialized = false;
  }

  async init() {
    if (this._initialized) return;
    this._initialized = true;
    await storageReady();

    this.hub = document.querySelector('#hub');
    this.ide = document.querySelector('#ide');
    this.projectGrid = document.querySelector('#projectGrid');
    this.projectEmpty = document.querySelector('#projectEmpty');
    this.projectCount = document.querySelector('#projectCount');
    this.templateGrid = document.querySelector('#templateGrid');
    this.projectNameEl = document.querySelector('#projectName');
    this.playOverlay = document.querySelector('#playOverlay');
    this.playFrame = document.querySelector('#playFrame');
    this.playTitle = document.querySelector('#playTitle');

    this.sceneEditor = new SceneEditor(this);
    this.blockEditor = new BlockEditor(this);
    this.assetsView = new AssetsView(this);
    this.settingsView = new SettingsView(this);
    this.sceneEditor.mount(document.querySelector('#view-scene'));
    this.blockEditor.mount(document.querySelector('#view-blocks'));
    this.assetsView.mount(document.querySelector('#view-assets'));
    this.settingsView.mount(document.querySelector('#view-settings'));

    this.bindShell();
    this.bindHub();
    this.renderTemplates();
    await this.renderHub();
    this.refreshChrome();
    this.registerServiceWorker();
  }

  capture() {
    if (!this.project) return null;
    return { project: deepClone(this.project), activeSceneId: this.activeSceneId };
  }

  commitSnapshot(snapshot, label) {
    if (!this.project || !snapshot?.project) return;
    if (JSON.stringify(snapshot.project) === JSON.stringify(this.project)) {
      this.refreshChrome();
      return;
    }
    this.undoStack.push(snapshot);
    if (this.undoStack.length > this.historyLimit) this.undoStack.shift();
    this.redoStack.length = 0;
    this.project.updatedAt = Date.now();
    this.touch();
    this.refreshChrome();
  }

  markDirty() {
    if (!this.project) return;
    this.project.updatedAt = Date.now();
    this.touch();
  }

  touch() {
    this._version++;
    this._dirty = true;
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this.saveNow().catch((err) => console.warn('Autosave failed', err));
    }, 900);
  }

  async saveNow({ announce = false } = {}) {
    if (!this.project) return null;
    clearTimeout(this._saveTimer);
    if (this._saving) {
      this._saveAgain = true;
      return null;
    }
    this._saving = true;
    const version = this._version;
    try {
      const saved = await saveProject(this.project);
      setLastProjectId(this.project.id);
      if (version === this._version) this._dirty = false;
      if (announce) toast('Проект сохранён');
      return saved;
    } catch (err) {
      console.warn(err);
      if (announce) toast(`Не удалось сохранить: ${err.message}`, 'error');
      return null;
    } finally {
      this._saving = false;
      if (this._saveAgain) {
        this._saveAgain = false;
        this.saveNow().catch((err) => console.warn(err));
      }
    }
  }

  undo() {
    if (!this.project || !this.undoStack.length) return;
    const current = this.capture();
    const previous = this.undoStack.pop();
    this.redoStack.push(current);
    this.restoreSnapshot(previous);
    toast('Действие отменено');
  }

  redo() {
    if (!this.project || !this.redoStack.length) return;
    const current = this.capture();
    const next = this.redoStack.pop();
    this.undoStack.push(current);
    this.restoreSnapshot(next);
    toast('Действие повторено');
  }

  restoreSnapshot(snapshot) {
    if (!snapshot?.project) return;
    this.project = snapshot.project;
    const sceneId = snapshot.activeSceneId;
    this.activeSceneId = this.project.scenes.some((scene) => scene.id === sceneId)
      ? sceneId
      : this.project.startScene;
    this.sceneEditor.imageCache = {};
    this.sceneEditor.inspectorSnapshot = null;
    this.blockEditor.editSnapshot = null;
    const target = this.project.blocksTarget;
    this.blockEditor.targetId = target === '__game__' || this.project.objectTypes.some((type) => type.id === target)
      ? target
      : '__game__';
    this.blockEditor.activeScriptId = '';
    this.blockEditor.lastSlot = null;
    this.project.updatedAt = Date.now();
    this.touch();
    this.refreshChrome();
    this.refreshCurrentView();
  }

  refreshCurrentView() {
    if (!this.project) return;
    if (this.currentView === 'scene') this.sceneEditor.render();
    else if (this.currentView === 'blocks') this.blockEditor.refresh();
    else if (this.currentView === 'assets') this.assetsView.refresh();
    else if (this.currentView === 'settings') this.settingsView.refresh();
  }

  refreshChrome() {
    if (this.projectNameEl) this.projectNameEl.textContent = this.project?.name || 'Проект';
    document.title = this.project ? `${this.project.name} — BlockForge` : 'BlockForge — IDE для 2D игр';
    const undo = document.querySelector('#btnUndo');
    const redo = document.querySelector('#btnRedo');
    if (undo) {
      undo.disabled = !this.undoStack.length;
      undo.classList.toggle('active', false);
    }
    if (redo) redo.disabled = !this.redoStack.length;
  }

  setView(view, force = false) {
    if (!this.project) return;
    const valid = ['scene', 'blocks', 'assets', 'settings'].includes(view) ? view : 'scene';
    const target = document.querySelector(`#view-${valid}`);
    if (!target) return;
    if (!force && this.currentView === valid && !target.classList.contains('hidden')) return;
    for (const name of ['scene', 'blocks', 'assets', 'settings']) {
      const node = document.querySelector(`#view-${name}`);
      if (node) node.classList.toggle('hidden', name !== valid);
    }
    for (const button of document.querySelectorAll('#rail [data-view]')) {
      button.classList.toggle('active', button.dataset.view === valid);
    }
    this.currentView = valid;
    this.sceneEditor.leftPanel?.classList.remove('open');
    this.sceneEditor.rightPanel?.classList.remove('open');
    this.blockEditor.palette?.classList.remove('open');
    if (valid === 'scene') {
      this.sceneEditor.render();
      requestAnimationFrame(() => this.sceneEditor.resize());
    } else if (valid === 'blocks') {
      this.blockEditor.refresh();
    } else if (valid === 'assets') {
      this.assetsView.onShow();
    } else if (valid === 'settings') {
      this.settingsView.onShow();
    }
  }

  async openProject(rawProject) {
    if (!rawProject) return;
    clearTimeout(this._saveTimer);
    this.project = normalizeProject(rawProject);
    this.activeSceneId = this.project.startScene || this.project.scenes[0]?.id || '';
    this.undoStack = [];
    this.redoStack = [];
    this._version++;
    this._dirty = false;
    this.sceneEditor._projectId = '';
    this.sceneEditor._fitted = false;
    this.sceneEditor.selectedId = '';
    this.sceneEditor.pendingTypeId = '';
    this.sceneEditor.tool = 'select';
    this.sceneEditor.drag = null;
    this.sceneEditor.gesture = null;
    this.sceneEditor.pointers.clear();
    this.sceneEditor.inspectorSnapshot = null;
    this.blockEditor.editSnapshot = null;
    this.blockEditor.activeScriptId = '';
    this.blockEditor.lastSlot = null;
    this.blockEditor.targetId = this.project.blocksTarget === '__game__'
      || this.project.objectTypes.some((type) => type.id === this.project.blocksTarget)
      ? this.project.blocksTarget
      : '__game__';
    this.currentView = '';
    this.hub.classList.add('hidden');
    this.ide.classList.remove('hidden');
    this.refreshChrome();
    this.setView('scene', true);
    await this.saveNow();
    setLastProjectId(this.project.id);
  }

  async showHub() {
    await this.saveNow();
    clearTimeout(this._saveTimer);
    this.playOverlay.classList.add('hidden');
    this.playFrame.removeAttribute('srcdoc');
    this.playFrame.src = 'about:blank';
    this.project = null;
    this.activeSceneId = '';
    this.currentView = '';
    this.undoStack = [];
    this.redoStack = [];
    this.ide.classList.add('hidden');
    this.hub.classList.remove('hidden');
    this.refreshChrome();
    await this.renderHub();
  }

  renderTemplates() {
    if (!this.templateGrid) return;
    this.templateGrid.innerHTML = '';
    for (const template of TEMPLATES) {
      const card = el('button', { class: 'template-card', type: 'button' });
      card.style.setProperty('--tint', template.tint);
      const iconBox = el('div', { class: 'template-icon', html: templateIcon(template.icon) });
      card.append(
        iconBox,
        el('h3', {}, template.name),
        el('p', {}, template.description),
        el('span', { class: 'go', html: `${icon('chevron', 14)} Создать` }),
      );
      card.addEventListener('click', () => this.createFromTemplate(template.id));
      this.templateGrid.append(card);
    }
  }

  async renderHub() {
    const token = ++this._hubToken;
    let projects = [];
    try {
      projects = await listProjects();
    } catch (err) {
      console.warn(err);
      toast('Не удалось прочитать список проектов', 'error');
    }
    if (token !== this._hubToken) return;
    this.projectGrid.innerHTML = '';
    this.projectEmpty.classList.toggle('hidden', projects.length > 0);
    this.projectGrid.classList.toggle('hidden', projects.length === 0);
    this.projectCount.textContent = projects.length
      ? `${projects.length} ${plural(projects.length, 'проект', 'проекта', 'проектов')}`
      : '';
    this.projectGrid.append(...projects.map((project) => this.projectCard(project)));
  }

  projectCard(project) {
    const card = el('div', { class: 'project-card', role: 'button', tabindex: '0', title: `Открыть «${project.name}»` });
    const thumb = projectThumb(project);
    const preview = el('div', { class: `project-thumb ${thumb.fit === 'contain' ? 'sprite' : ''}`.trim() });
    if (thumb.src) preview.append(el('img', { src: thumb.src, alt: '', loading: 'lazy' }));
    else preview.append(el('div', { class: 'fallback' }, escapeHtml(project.name || '?').slice(0, 1).toUpperCase()));
    const template = TEMPLATES.find((item) => item.id === project.template);
    preview.append(el('span', { class: 'badge' }, template?.name || `${project.scenes?.length || 0} сцен`));
    const meta = el('div', { class: 'project-meta' });
    const text = el('div', { style: { minWidth: '0' } });
    text.append(
      el('h3', { title: project.name }, project.name),
      el('time', {}, timeAgo(project.updatedAt)),
    );
    const actions = el('div', { class: 'card-actions' });
    const duplicate = el('button', { type: 'button', title: 'Дублировать', html: icon('copy', 14) });
    duplicate.addEventListener('click', async (event) => {
      event.stopPropagation();
      const copy = this.duplicateProjectData(project);
      await saveProject(copy);
      toast('Копия проекта создана');
      await this.renderHub();
    });
    const exportButton = el('button', { type: 'button', title: 'Экспорт JSON', html: icon('download', 14) });
    exportButton.addEventListener('click', (event) => {
      event.stopPropagation();
      exportProjectJson(project);
      toast('JSON проекта сохранён');
    });
    const remove = el('button', { class: 'danger', type: 'button', title: 'Удалить', html: icon('trash', 14) });
    remove.addEventListener('click', async (event) => {
      event.stopPropagation();
      if (!(await confirmDialog({
        title: 'Удалить проект?',
        message: `«${project.name}» будет удалён с устройства. Это нельзя отменить.`,
        confirmText: 'Удалить',
        danger: true,
      }))) return;
      await deleteProject(project.id);
      if (lastProjectId() === project.id) setLastProjectId('');
      toast('Проект удалён');
      await this.renderHub();
    });
    actions.append(duplicate, exportButton, remove);
    meta.append(text, actions);
    card.append(preview, meta);
    card.addEventListener('click', () => this.openProject(project));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.openProject(project);
      }
    });
    return card;
  }

  bindHub() {
    document.querySelector('#hubNewBtn').addEventListener('click', () => this.showNewProjectDialog());
    document.querySelector('#hubImportBtn').addEventListener('click', () => this.importProjectFile());
    document.querySelector('#hubHelpBtn').addEventListener('click', showHelp);
    this.projectEmpty.addEventListener('click', (event) => {
      if (event.target.closest('[data-action="new"]')) this.showNewProjectDialog();
    });
  }

  bindShell() {
    document.querySelector('#btnHub').addEventListener('click', () => this.showHub());
    document.querySelector('#btnUndo').addEventListener('click', () => this.undo());
    document.querySelector('#btnRedo').addEventListener('click', () => this.redo());
    document.querySelector('#btnHelp').addEventListener('click', showHelp);
    document.querySelector('#btnPlay').addEventListener('click', () => this.playProject());
    document.querySelector('#projectTitleBtn').addEventListener('click', () => this.setView('settings'));
    for (const button of document.querySelectorAll('#rail [data-view]')) {
      button.addEventListener('click', () => this.setView(button.dataset.view));
    }
    const closePlay = () => this.closePlay();
    document.querySelector('#btnPlayClose').addEventListener('click', closePlay);
    document.querySelector('#btnPlayRestart').addEventListener('click', () => this.restartPlay());
    document.querySelector('#btnPlayFullscreen').addEventListener('click', () => this.toggleFullscreen());
    document.addEventListener('keydown', (event) => this.onKeyDown(event));
  }

  onKeyDown(event) {
    const typing = event.target?.matches?.('input, textarea, select, [contenteditable="true"]');
    if (event.key === 'Escape') {
      if (!this.playOverlay.classList.contains('hidden')) {
        this.closePlay();
        return;
      }
      if (document.querySelector('.modal-backdrop')) {
        closeModal();
        return;
      }
    }
    if (this.ide.classList.contains('hidden')) return;
    const mod = event.ctrlKey || event.metaKey;
    if (mod && event.key.toLowerCase() === 'z') {
      if (typing) return;
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if (mod && event.key.toLowerCase() === 'y') {
      if (typing) return;
      event.preventDefault();
      this.redo();
      return;
    }
    if (mod && event.key.toLowerCase() === 's') {
      if (typing) return;
      event.preventDefault();
      this.saveNow({ announce: true });
      return;
    }
    if (mod && event.key === 'Enter') {
      event.preventDefault();
      this.playProject();
      return;
    }
    if (typing || document.querySelector('.modal-backdrop')) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (this.currentView !== 'scene' || !this.project) return;
      event.preventDefault();
      this.sceneEditor.deleteSelected();
    }
  }

  showNewProjectDialog() {
    const body = el('div', { class: 'form-stack' });
    const nameField = el('div', { class: 'field' });
    nameField.append(el('label', {}, 'Название проекта'));
    const nameInput = el('input', { class: 'input', value: 'Моя игра', maxlength: 60 });
    nameField.append(nameInput);
    const list = el('div', { class: 'pick-list' });
    let selected = 'blank';
    const rows = [];
    for (const template of TEMPLATES) {
      const row = el('button', { class: 'pick-row', type: 'button' });
      row.append(
        el('span', { class: 'template-icon', style: { width: '32px', height: '32px', borderRadius: '9px' }, html: templateIcon(template.icon) }),
        el('span', {}, template.name),
        el('span', { class: 'pk' }, template.description),
      );
      if (template.tint) {
        row.querySelector('.template-icon').style.setProperty('--tint', template.tint);
        row.querySelector('.template-icon').style.color = template.tint;
        row.querySelector('.template-icon').style.background = `${template.tint}22`;
      }
      row.addEventListener('click', () => {
        selected = template.id;
        for (const item of rows) item.classList.toggle('active', item === row);
      });
      rows.push(row);
      list.append(row);
    }
    rows[rows.length - 1]?.classList.add('active');
    const error = el('div', { class: 'modal-error' });
    body.append(nameField, el('span', { class: 'field-label' }, 'С чего начать'), list, error);
    modal({
      title: 'Новый проект',
      body,
      wide: true,
      actions: [
        {
          label: 'Создать',
          class: 'primary',
          onClick: async () => {
            const name = nameInput.value.trim();
            if (!name) {
              error.textContent = 'Введите название проекта';
              return false;
            }
            await this.createFromTemplate(selected, name);
          },
        },
        { label: 'Отмена', class: 'ghost' },
      ],
    });
  }

  async createFromTemplate(templateId, name) {
    const template = TEMPLATES.find((item) => item.id === templateId) || TEMPLATES.find((item) => item.id === 'blank') || TEMPLATES[TEMPLATES.length - 1];
    const project = createProjectFromTemplate(template.id, name || template.name);
    try {
      await this.openProject(project);
      toast(`Проект «${project.name}» создан`);
    } catch (err) {
      console.warn(err);
      toast(`Не удалось создать проект: ${err.message}`, 'error');
    }
  }

  duplicateProjectData(project) {
    const copy = deepClone(project);
    copy.id = uid('proj');
    copy.name = `${project.name} — копия`;
    copy.createdAt = Date.now();
    copy.updatedAt = Date.now();
    return copy;
  }

  async duplicateCurrentProject() {
    if (!this.project) return;
    await this.saveNow();
    const copy = this.duplicateProjectData(this.project);
    await saveProject(copy);
    toast('Копия создана');
    await this.openProject(copy);
  }

  async deleteCurrentProject() {
    if (!this.project) return;
    const name = this.project.name;
    if (!(await confirmDialog({
      title: 'Удалить проект?',
      message: `«${name}» будет удалён с устройства. Это нельзя отменить.`,
      confirmText: 'Удалить',
      danger: true,
    }))) return;
    await deleteProject(this.project.id);
    if (lastProjectId() === this.project.id) setLastProjectId('');
    clearTimeout(this._saveTimer);
    this.project = null;
    this.ide.classList.add('hidden');
    this.hub.classList.remove('hidden');
    this.refreshChrome();
    await this.renderHub();
    toast('Проект удалён');
  }

  async importProjectFile() {
    const files = await pickFiles({ accept: '.json,application/json', multiple: false });
    if (!files.length) return;
    await this.saveNow();
    try {
      const text = await readFile(files[0], 'text');
      const parsed = parseImportedProject(text);
      let project = normalizeProject(parsed);
      const existing = await listProjects();
      if (existing.some((item) => item.id === project.id)) {
        project.id = uid('proj');
        project.name = `${project.name} — импорт`;
      }
      project.updatedAt = Date.now();
      await saveProject(project);
      await this.openProject(project);
      toast('Проект импортирован');
    } catch (err) {
      console.warn(err);
      toast(`Импорт не удался: ${err.message}`, 'error');
    }
  }

  async exportCurrentGame() {
    if (!this.project) return;
    try {
      await exportGameHtml(this.project);
      toast('Игра экспортирована в HTML');
    } catch (err) {
      console.warn(err);
      toast(`Экспорт не удался: ${err.message}`, 'error');
    }
  }

  exportCurrentProject() {
    if (!this.project) return;
    exportProjectJson(this.project);
    toast('JSON проекта сохранён');
  }

  async playProject() {
    if (!this.project) return;
    try {
      this._playHtml = await buildGameHtml(this.project);
      this.playTitle.textContent = this.project.name;
      this.playFrame.srcdoc = this._playHtml;
      this.playOverlay.classList.remove('hidden');
      setTimeout(() => this.playFrame.contentWindow?.focus?.(), 80);
    } catch (err) {
      console.warn(err);
      toast(err.message || 'Не удалось запустить игру', 'error');
    }
  }

  restartPlay() {
    if (!this._playHtml) return;
    this.playFrame.srcdoc = '';
    setTimeout(() => {
      this.playFrame.srcdoc = this._playHtml;
    }, 30);
  }

  closePlay() {
    this.playOverlay.classList.add('hidden');
    this.playFrame.removeAttribute('srcdoc');
    this.playFrame.src = 'about:blank';
  }

  async toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await this.playOverlay.requestFullscreen();
      }
    } catch (err) {
      console.warn(err);
      toast('Полноэкранный режим недоступен', 'error');
    }
  }

  getTagOptions() {
    const tags = new Set();
    for (const type of this.project?.objectTypes || []) {
      for (const tag of type.tags || []) tags.add(tag);
    }
    if (!tags.size) {
      tags.add('player');
      tags.add('enemy');
      tags.add('coin');
    }
    return [['*', 'любой объект'], ...[...tags].sort().map((tag) => [tag, tag])];
  }

  getVariableOptions() {
    return (this.project?.variables || []).map((variable) => [variable.name, variable.label || variable.name]);
  }

  openBlocks(typeId) {
    if (!this.project) return;
    const target = typeId === '__game__' || this.project.objectTypes.some((type) => type.id === typeId)
      ? typeId
      : '__game__';
    this.project.blocksTarget = target;
    this.blockEditor.targetId = target;
    this.blockEditor.activeScriptId = '';
    this.blockEditor.lastSlot = null;
    this.setView('blocks', true);
  }

  registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), { scope: './' }).catch((err) => {
        console.warn('Service worker registration failed', err);
      });
    });
  }
}

const app = new BlockForgeApp();
window.__blockforge = app;
app.init().catch((err) => {
  console.error(err);
  toast(`Не удалось запустить BlockForge: ${err.message}`, 'error', 6000);
});
