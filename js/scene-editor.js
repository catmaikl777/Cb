import { clamp, deepClone, el, escapeHtml, loadImage, uid } from './util.js';
import { icon, modal, confirmDialog, promptDialog, toast } from './ui.js';

const SHAPES = [['rect', 'Прямоугольник'], ['circle', 'Круг'], ['triangle', 'Треугольник']];
const RENDERS = [['sprite', 'Спрайт'], ['shape', 'Фигура'], ['text', 'Текст']];
const COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#c084fc', '#fb923c', '#f87171', '#a3e635'];

function makeTypeDraft() {
  return {
    id: uid('type'),
    name: 'Новый объект',
    w: 32,
    h: 32,
    render: 'shape',
    shape: 'rect',
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    sprite: '',
    text: 'Текст',
    fontSize: 18,
    textColor: '#ffffff',
    font: 'sans-serif',
    tags: [],
    solid: false,
    dynamic: false,
    gravityScale: 1,
    bounce: 0,
    friction: 0.2,
    clamp: false,
    z: 0,
    scripts: [],
  };
}

function makeScene(name, width, height, bg = '#101826') {
  return { id: uid('scene'), name, width, height, bg, bgImage: '', objects: [] };
}

export class SceneEditor {
  constructor(app) {
    this.app = app;
    this.root = null;
    this.canvas = null;
    this.ctx = null;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.selectedId = '';
    this.pendingTypeId = '';
    this.tool = 'select';
    this.showGrid = true;
    this.snap = true;
    this.grid = 16;
    this.pointers = new Map();
    this.gesture = null;
    this.drag = null;
    this.imageCache = {};
    this._fitted = false;
    this._autoView = true;
    this._projectId = '';
    this._resizeObserver = null;
    this.inspectorSnapshot = null;
    this.leftTab = 'types';
  }

  mount(root) {
    this.root = root;
    root.innerHTML = `
      <div class="scene-layout">
        <aside class="panel" id="sceneLeft">
          <div class="panel-tabs">
            <button class="panel-tab active" data-pantab="types" type="button">Объекты</button>
            <button class="panel-tab" data-pantab="layers" type="button">Слои</button>
          </div>
          <div class="panel-head">
            <h3 id="sceneLeftTitle">Типы объектов</h3>
            <button class="icon-btn" id="btnNewType" type="button" title="Создать тип">${icon('plus', 17)}</button>
          </div>
          <div class="panel-scroll" id="sceneTypes"></div>
          <div class="panel-scroll hidden" id="sceneLayers"></div>
        </aside>

        <div class="scene-stage">
          <canvas class="scene-canvas" id="sceneCanvas"></canvas>
          <div class="scene-toolbar">
            <button class="tool-btn mobile-panel-toggle" id="btnLeftPanel" type="button" title="Объекты">${icon('layers', 18)}</button>
            <select class="scene-select" id="sceneSelect" aria-label="Сцена"></select>
            <button class="tool-btn" id="btnSceneMenu" type="button" title="Меню сцены">${icon('settings', 17)}</button>
            <div class="tool-group">
              <button class="tool-btn active" data-tool="select" type="button" title="Указатель">${icon('target', 18)}</button>
              <button class="tool-btn" data-tool="pan" type="button" title="Панорама">${icon('hand', 18)}</button>
            </div>
            <button class="tool-btn" id="btnGrid" type="button" title="Сетка">${icon('grid', 18)}</button>
            <button class="tool-btn" id="btnSnap" type="button" title="Привязка к сетке">${icon('check', 18)}</button>
            <span class="scene-spacer"></span>
            <button class="tool-btn" id="btnZoomOut" type="button" title="Уменьшить">−</button>
            <span class="zoom-indicator" id="zoomIndicator">100%</span>
            <button class="tool-btn" id="btnZoomIn" type="button" title="Увеличить">+</button>
            <button class="tool-btn" id="btnFit" type="button" title="Вся сцена">${icon('fit', 18)}</button>
            <button class="tool-btn mobile-panel-toggle" id="btnRightPanel" type="button" title="Свойства">${icon('settings', 18)}</button>
          </div>
          <div class="scene-hint" id="sceneHint"></div>
          <div class="scene-fab">
            <button class="fab" id="btnFabAdd" type="button" title="Добавить объект">${icon('plus', 22)}</button>
            <button class="fab primary" id="btnFabFit" type="button" title="Показать всю сцену">${icon('fit', 21)}</button>
          </div>
        </div>

        <aside class="panel right" id="sceneRight">
          <div class="panel-head">
            <h3>Свойства</h3>
            <button class="icon-btn" id="btnCloseRight" type="button" title="Закрыть">${icon('close', 16)}</button>
          </div>
          <div class="panel-scroll" id="inspector"></div>
          <div class="inspector-actions" id="inspectorActions"></div>
        </aside>
      </div>
    `;
    this.leftPanel = root.querySelector('#sceneLeft');
    this.rightPanel = root.querySelector('#sceneRight');
    this.canvas = root.querySelector('#sceneCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.typesEl = root.querySelector('#sceneTypes');
    this.layersEl = root.querySelector('#sceneLayers');
    this.leftTitle = root.querySelector('#sceneLeftTitle');
    this.sceneSelect = root.querySelector('#sceneSelect');
    this.inspector = root.querySelector('#inspector');
    this.inspectorActions = root.querySelector('#inspectorActions');
    this.hint = root.querySelector('#sceneHint');
    this.zoomIndicator = root.querySelector('#zoomIndicator');
    this.bind();
    this.observeResize();
  }

  bind() {
    const root = this.root;
    root.querySelector('#btnNewType').addEventListener('click', () => this.openTypeEditor());
    root.querySelector('#btnFabAdd').addEventListener('click', () => this.openAddObjectDialog());
    root.querySelector('#btnFabFit').addEventListener('click', () => this.fitScene());
    root.querySelector('#btnFit').addEventListener('click', () => this.fitScene());
    root.querySelector('#btnZoomIn').addEventListener('click', () => this.zoomAt(1.25));
    root.querySelector('#btnZoomOut').addEventListener('click', () => this.zoomAt(0.8));
    root.querySelector('#btnGrid').addEventListener('click', () => {
      this.showGrid = !this.showGrid;
      root.querySelector('#btnGrid').classList.toggle('active', this.showGrid);
      this.draw();
    });
    root.querySelector('#btnSnap').addEventListener('click', () => {
      this.snap = !this.snap;
      root.querySelector('#btnSnap').classList.toggle('active', this.snap);
      this.updateHint();
    });
    root.querySelector('#btnSceneMenu').addEventListener('click', () => this.openSceneMenu());
    root.querySelector('#btnLeftPanel').addEventListener('click', () => {
      this.leftPanel.classList.toggle('open');
      this.rightPanel.classList.remove('open');
    });
    root.querySelector('#btnRightPanel').addEventListener('click', () => {
      this.rightPanel.classList.toggle('open');
      this.leftPanel.classList.remove('open');
    });
    root.querySelector('#btnCloseRight').addEventListener('click', () => this.rightPanel.classList.remove('open'));
    for (const btn of root.querySelectorAll('[data-tool]')) {
      btn.addEventListener('click', () => this.setTool(btn.dataset.tool));
    }
    for (const tab of root.querySelectorAll('[data-pantab]')) {
      tab.addEventListener('click', () => {
        this.leftTab = tab.dataset.pantab;
        for (const t of root.querySelectorAll('[data-pantab]')) t.classList.toggle('active', t === tab);
        this.typesEl.classList.toggle('hidden', this.leftTab !== 'types');
        this.layersEl.classList.toggle('hidden', this.leftTab !== 'layers');
        this.leftTitle.textContent = this.leftTab === 'types' ? 'Типы объектов' : 'Слои сцены';
      });
    }
    this.sceneSelect.addEventListener('change', () => {
      this.app.activeSceneId = this.sceneSelect.value;
      this.selectedId = '';
      this.pendingTypeId = '';
      this.tool = 'select';
      this.syncTools();
      this.render();
      this.fitScene();
    });
    this.typesEl.addEventListener('click', (event) => {
      const edit = event.target.closest('[data-edittype]');
      if (edit) {
        this.openTypeEditor(edit.dataset.edittype);
        return;
      }
      const card = event.target.closest('[data-typeid]');
      if (!card) return;
      this.selectTypeForAdd(card.dataset.typeid);
    });
    this.layersEl.addEventListener('click', (event) => {
      const eye = event.target.closest('[data-vis]');
      if (eye) {
        const obj = this.currentScene()?.objects.find((o) => o.id === eye.dataset.vis);
        if (obj) {
          const snap = this.app.capture();
          obj.visible = obj.visible === false;
          this.app.commitSnapshot(snap, 'Видимость объекта');
          this.renderLayers();
          this.draw();
        }
        return;
      }
      const row = event.target.closest('[data-objid]');
      if (!row) return;
      this.select(row.dataset.objid);
      if (window.innerWidth < 1050) this.leftPanel.classList.remove('open');
    });

    this.inspector.addEventListener('focusin', (event) => {
      if (!event.target.closest('input, select, textarea')) return;
      if (!this.inspectorSnapshot) this.inspectorSnapshot = this.app.capture();
    });
    this.inspector.addEventListener('input', (event) => this.onInspectorInput(event));
    this.inspector.addEventListener('change', (event) => this.onInspectorInput(event));
    this.inspector.addEventListener('focusout', () => {
      if (this.inspectorSnapshot) {
        const snap = this.inspectorSnapshot;
        this.inspectorSnapshot = null;
        this.app.commitSnapshot(snap, 'Изменить объект');
        this.renderLayers();
      }
    });
    this.inspector.addEventListener('click', (event) => this.onInspectorAction(event));

    this.bindCanvas();
  }

  observeResize() {
    const stage = this.canvas.parentElement;
    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(stage);
  }

  bindCanvas() {
    const canvas = this.canvas;
    canvas.addEventListener('pointerdown', (event) => {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      this.app.audio?.unlock?.();
      canvas.setPointerCapture?.(event.pointerId);
      const point = this.eventPoint(event);
      this.pointers.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY });
      if (this.pointers.size === 2) {
        this.startPinch();
        return;
      }
      if (this.pointers.size > 2) return;
      this.pointerDown(point, event);
    }, { passive: false });

    canvas.addEventListener('pointermove', (event) => {
      if (!this.pointers.has(event.pointerId)) return;
      event.preventDefault();
      this.pointers.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY });
      if (this.gesture?.type === 'pinch' && this.pointers.size >= 2) {
        this.updatePinch();
        return;
      }
      const point = this.eventPoint(event);
      if (this.drag) this.pointerMove(point);
      else if (this.gesture?.type === 'pan') {
        const dx = (event.clientX - this.gesture.startClientX) / this.zoom;
        const dy = (event.clientY - this.gesture.startClientY) / this.zoom;
        this._autoView = false;
        this.panX = this.gesture.startPanX - dx;
        this.panY = this.gesture.startPanY - dy;
        this.clampPan();
        this.draw();
      }
    }, { passive: false });

    const end = (event) => {
      if (!this.pointers.has(event.pointerId)) return;
      event.preventDefault();
      this.pointers.delete(event.pointerId);
      if (this.pointers.size < 2) this.gesture = this.gesture?.type === 'pinch' ? null : this.gesture;
      if (this.pointers.size === 0) {
        if (this.drag) this.endDrag();
        this.gesture = null;
      }
    };
    canvas.addEventListener('pointerup', end, { passive: false });
    canvas.addEventListener('pointercancel', end, { passive: false });
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      const point = this.eventPoint(event);
      const factor = event.deltaY < 0 ? 1.12 : 0.89;
      this.zoomTo(this.zoom * factor, point.sx, point.sy);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /* ------------------------------ project ------------------------------ */

  currentScene() {
    const project = this.app.project;
    if (!project) return null;
    let scene = project.scenes.find((s) => s.id === this.app.activeSceneId);
    if (!scene) {
      scene = project.scenes.find((s) => s.id === project.startScene) || project.scenes[0];
      if (scene) this.app.activeSceneId = scene.id;
    }
    return scene || null;
  }

  currentProjectId() {
    return this.app.project?.id || '';
  }

  ensureProjectState() {
    const project = this.app.project;
    if (!project) return;
    if (project.id !== this._projectId) {
      this._projectId = project.id;
      this.imageCache = {};
      this._autoView = true;
      this.selectedId = '';
      this.pendingTypeId = '';
      this._fitted = false;
    }
    if (this.app.activeSceneId && !project.scenes.some((s) => s.id === this.app.activeSceneId)) {
      this.app.activeSceneId = project.startScene || project.scenes[0]?.id;
      this.selectedId = '';
    }
  }

  render() {
    if (!this.root) return;
    this.ensureProjectState();
    this.renderSceneSelect();
    this.renderTypes();
    this.renderLayers();
    this.renderInspector();
    this.syncTools();
    this.updateHint();
    this.updateZoom();
    if (!this._fitted) {
      requestAnimationFrame(() => {
        if (!this._fitted) this.fitScene();
      });
    } else {
      this.draw();
    }
  }

  renderSceneSelect() {
    const project = this.app.project;
    this.sceneSelect.innerHTML = project.scenes.map((s) =>
      `<option value="${s.id}">${escapeHtml(s.name)}</option>`
    ).join('');
    this.sceneSelect.value = this.app.activeSceneId;
  }

  renderTypes() {
    const project = this.app.project;
    const scene = this.currentScene();
    this.typesEl.innerHTML = '';
    if (!project.objectTypes.length) {
      this.typesEl.append(el('div', { class: 'panel-empty' }, 'Типов объектов пока нет. Нажмите «+», чтобы создать первый.'));
      return;
    }
    for (const type of project.objectTypes) {
      const count = scene?.objects.filter((o) => o.type === type.id).length || 0;
      const card = el('button', { class: `type-card${this.pendingTypeId === type.id ? ' active' : ''}`, type: 'button', dataset: { typeid: type.id } });
      const thumb = el('div', { class: 'type-thumb' });
      const img = this.typeSprite(type);
      if (img) thumb.append(el('img', { src: img, alt: '' }));
      else thumb.append(el('span', { class: 'shape-dot', style: { background: type.render === 'text' ? 'transparent' : type.color, color: type.color, display: 'grid', placeItems: 'center', fontWeight: 800 } }, type.render === 'text' ? 'T' : ''));
      const info = el('div', { class: 'type-info' });
      info.append(el('strong', {}, type.name), el('span', {}, `${count} на сцене · ${type.tags.join(', ') || 'без тегов'}`));
      const edit = el('span', { class: 'icon-btn', style: { width: '30px', height: '30px', flex: '0 0 auto' }, dataset: { edittype: type.id }, html: icon('edit', 14), title: 'Редактировать тип' });
      card.append(thumb, info, edit);
      this.typesEl.append(card);
    }
  }

  typeSprite(type) {
    if (type.render !== 'sprite') return '';
    return this.app.project.assets.images?.[type.sprite]?.src || '';
  }

  renderLayers() {
    const scene = this.currentScene();
    this.layersEl.innerHTML = '';
    if (!scene) return;
    const objects = [...scene.objects].sort((a, b) => (b.z || 0) - (a.z || 0));
    if (!objects.length) {
      this.layersEl.append(el('div', { class: 'panel-empty' }, 'На сцене пока нет объектов.'));
      return;
    }
    for (const obj of objects) {
      const type = this.app.project.objectTypes.find((t) => t.id === obj.type);
      const row = el('button', { class: `layer-row${this.selectedId === obj.id ? ' active' : ''}`, type: 'button', dataset: { objid: obj.id } });
      const eye = el('span', { class: 'icon-btn', style: { width: '24px', height: '24px', flex: '0 0 auto' }, dataset: { vis: obj.id }, title: obj.visible === false ? 'Показать' : 'Скрыть', html: icon(obj.visible === false ? 'eyeoff' : 'eye', 13) });
      row.append(el('span', { class: `dot${obj.visible === false ? ' off' : ''}` }), el('span', {}, type?.name || 'Объект'), el('span', { class: 'z' }, `z${obj.z || 0}`), eye);
      this.layersEl.append(row);
    }
  }

  /* ------------------------------ toolbar ------------------------------ */

  setTool(tool) {
    this.tool = tool === 'pan' ? 'pan' : 'select';
    if (this.tool === 'select' && this.pendingTypeId) {
      // Keep add mode until the user explicitly changes tools? Selecting select exits add mode.
      this.pendingTypeId = '';
    }
    this.syncTools();
    this.renderTypes();
    this.updateHint();
  }

  syncTools() {
    for (const btn of this.root.querySelectorAll('[data-tool]')) {
      btn.classList.toggle('active', btn.dataset.tool === this.tool);
    }
    this.root.querySelector('#btnGrid').classList.toggle('active', this.showGrid);
    this.root.querySelector('#btnSnap').classList.toggle('active', this.snap);
  }

  selectTypeForAdd(typeId) {
    this.pendingTypeId = typeId;
    this.tool = 'add';
    this.syncTools();
    this.renderTypes();
    this.updateHint();
    if (window.innerWidth < 1050) this.leftPanel.classList.remove('open');
  }

  updateHint() {
    if (!this.hint) return;
    if (this.tool === 'add' && this.pendingTypeId) {
      const type = this.app.project.objectTypes.find((t) => t.id === this.pendingTypeId);
      this.hint.textContent = `Нажмите на сцену, чтобы добавить «${type?.name || 'объект'}». Инструмент «Указатель» завершит режим.`;
    } else if (this.tool === 'pan') {
      this.hint.textContent = 'Панорама: перетаскивайте сцену. Два пальца — зум.';
    } else {
      this.hint.textContent = 'Тап — выбрать, перетаскивание — двигать, два пальца — зум и панорама.';
    }
  }

  updateZoom() {
    if (this.zoomIndicator) this.zoomIndicator.textContent = `${Math.round(this.zoom * 100)}%`;
  }

  /* ------------------------------ view ------------------------------ */

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const changed = this.viewW !== undefined && (rect.width !== this.viewW || rect.height !== this.viewH);
    this.viewW = rect.width;
    this.viewH = rect.height;
    this.dpr = dpr;
    if (!this._fitted || (this._autoView && changed)) this.fitScene();
    else this.draw();
  }

  fitScene() {
    const scene = this.currentScene();
    if (!scene || !this.viewW) return;
    this._fitted = true;
    this._autoView = true;
    const z = Math.min(this.viewW / scene.width, this.viewH / scene.height) * 0.9;
    this.zoom = clamp(z, 0.05, 4);
    this.panX = scene.width / 2 - this.viewW / (2 * this.zoom);
    this.panY = scene.height / 2 - this.viewH / (2 * this.zoom);
    this.clampPan();
    this.updateZoom();
    this.draw();
  }

  clampPan() {
    const scene = this.currentScene();
    if (!scene || !this.viewW) return;
    const visW = this.viewW / this.zoom;
    const visH = this.viewH / this.zoom;
    const margin = 80 / this.zoom;
    if (scene.width <= visW) this.panX = (scene.width - visW) / 2;
    else this.panX = clamp(this.panX, -margin, scene.width - visW + margin);
    if (scene.height <= visH) this.panY = (scene.height - visH) / 2;
    else this.panY = clamp(this.panY, -margin, scene.height - visH + margin);
  }

  zoomAt(factor) {
    if (!this.viewW) return;
    this.zoomTo(this.zoom * factor, this.viewW / 2, this.viewH / 2);
  }

  zoomTo(newZoom, screenX, screenY) {
    this._autoView = false;
    const z = clamp(newZoom, 0.06, 6);
    const worldX = screenX / this.zoom + this.panX;
    const worldY = screenY / this.zoom + this.panY;
    this.zoom = z;
    this.panX = worldX - screenX / z;
    this.panY = worldY - screenY / z;
    this.clampPan();
    this.updateZoom();
    this.draw();
  }

  eventPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = event.clientX - rect.left;
    const sy = event.clientY - rect.top;
    return { sx, sy, x: sx / this.zoom + this.panX, y: sy / this.zoom + this.panY };
  }

  /* ------------------------------ drawing ------------------------------ */

  draw() {
    const ctx = this.ctx;
    const scene = this.currentScene();
    if (!ctx || !this.viewW) return;
    const dpr = this.dpr || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);
    ctx.fillStyle = '#05080e';
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    if (!scene) return;

    ctx.save();
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.panX, -this.panY);

    ctx.fillStyle = scene.bg || '#101826';
    ctx.fillRect(0, 0, scene.width, scene.height);

    const bgImg = this.getImage(scene.bgImage);
    if (bgImg) {
      ctx.globalAlpha = 0.9;
      ctx.drawImage(bgImg, 0, 0, scene.width, scene.height);
      ctx.globalAlpha = 1;
    }

    if (this.showGrid) this.drawGrid(ctx, scene);

    const objects = [...scene.objects].sort((a, b) => (a.z || 0) - (b.z || 0) || a.y - b.y);
    for (const obj of objects) this.drawObject(ctx, scene, obj);

    // border
    ctx.strokeStyle = 'rgba(125, 211, 252, .5)';
    ctx.lineWidth = 1.5 / this.zoom;
    ctx.strokeRect(0, 0, scene.width, scene.height);

    // selection
    const selected = objects.find((o) => o.id === this.selectedId);
    if (selected) this.drawSelection(ctx, selected);

    ctx.restore();
  }

  drawGrid(ctx, scene) {
    let step = this.snap ? this.grid : 32;
    if (step * this.zoom < 7) step *= 4;
    ctx.lineWidth = 1 / this.zoom;
    const startX = Math.max(0, Math.floor(this.panX / step) * step);
    const endX = Math.min(scene.width, this.panX + this.viewW / this.zoom);
    const startY = Math.max(0, Math.floor(this.panY / step) * step);
    const endY = Math.min(scene.height, this.panY + this.viewH / this.zoom);
    ctx.strokeStyle = 'rgba(148, 163, 184, .10)';
    ctx.beginPath();
    for (let x = startX; x <= endX; x += step) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += step) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 163, 184, .2)';
    ctx.beginPath();
    for (let x = Math.ceil(startX / (step * 4)) * step * 4; x <= endX; x += step * 4) {
      ctx.moveTo(x, startY); ctx.lineTo(x, endY);
    }
    for (let y = Math.ceil(startY / (step * 4)) * step * 4; y <= endY; y += step * 4) {
      ctx.moveTo(startX, y); ctx.lineTo(endX, y);
    }
    ctx.stroke();
  }

  getImage(assetId) {
    if (!assetId) return null;
    if (this.imageCache[assetId]) return this.imageCache[assetId].complete ? this.imageCache[assetId] : null;
    const asset = this.app.project.assets.images?.[assetId];
    if (!asset?.src) return null;
    const img = new Image();
    img.onload = () => this.draw();
    img.src = asset.src;
    this.imageCache[assetId] = img;
    return null;
  }

  drawObject(ctx, scene, obj) {
    const type = this.app.project.objectTypes.find((t) => t.id === obj.type);
    if (!type || obj.visible === false) return;
    const w = type.w * (obj.scaleX ?? 1);
    const h = type.h * (obj.scaleY ?? 1);
    ctx.save();
    ctx.translate(obj.x, obj.y);
    if (obj.rotation) ctx.rotate((obj.rotation * Math.PI) / 180);
    ctx.globalAlpha = clamp(obj.opacity ?? 1, 0, 1);
    if (type.render === 'sprite') {
      const img = this.getImage(type.sprite);
      if (img) ctx.drawImage(img, -w / 2, -h / 2, w, h);
      else this.drawShape(ctx, type, w, h, true);
    } else if (type.render === 'text') {
      ctx.fillStyle = type.textColor || '#fff';
      ctx.font = `${type.fontSize || 18}px ${type.font || 'sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(obj.text != null ? obj.text : type.text), 0, 0);
    } else {
      this.drawShape(ctx, type, w, h, false);
    }
    ctx.restore();
  }

  drawShape(ctx, type, w, h, outline) {
    ctx.fillStyle = type.color || '#38bdf8';
    if (outline) { ctx.strokeStyle = 'rgba(5,12,20,.6)'; ctx.lineWidth = 2; }
    if (type.shape === 'circle') {
      ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
      if (outline) ctx.stroke();
    } else if (type.shape === 'triangle') {
      ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill();
      if (outline) ctx.stroke();
    } else {
      const r = Math.min(6, w / 4, h / 4);
      ctx.beginPath();
      ctx.moveTo(-w / 2 + r, -h / 2);
      ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
      ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
      ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
      ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
      ctx.closePath(); ctx.fill();
      if (outline) ctx.stroke();
    }
  }

  drawSelection(ctx, obj) {
    const type = this.app.project.objectTypes.find((t) => t.id === obj.type);
    if (!type) return;
    const w = type.w * (obj.scaleX ?? 1);
    const h = type.h * (obj.scaleY ?? 1);
    const pad = 5 / this.zoom;
    ctx.save();
    ctx.translate(obj.x, obj.y);
    if (obj.rotation) ctx.rotate((obj.rotation * Math.PI) / 180);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.6 / this.zoom;
    ctx.setLineDash([6 / this.zoom, 4 / this.zoom]);
    ctx.strokeRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
    ctx.setLineDash([]);
    const hs = 5 / this.zoom;
    ctx.fillStyle = '#0ea5e9';
    for (const [x, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]]) {
      ctx.fillRect(x - hs / 2, y - hs / 2, hs, hs);
    }
    ctx.restore();
  }

  /* ------------------------------ input ------------------------------ */

  pointerDown(point, event) {
    if (this.tool === 'add' && this.pendingTypeId) {
      this.placeObject(point);
      return;
    }
    if (this.tool === 'pan') {
      this.gesture = {
        type: 'pan',
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPanX: this.panX,
        startPanY: this.panY,
      };
      return;
    }
    const hit = this.hitTest(point.x, point.y);
    if (hit) {
      this.select(hit.id);
      const snap = this.app.capture();
      this.drag = {
        id: hit.id,
        startWorldX: point.x,
        startWorldY: point.y,
        startX: hit.x,
        startY: hit.y,
        moved: false,
        snapshot: snap,
      };
      this.canvas.style.cursor = 'grabbing';
    } else {
      this.selectedId = '';
      this.renderInspector();
      this.renderLayers();
      this.draw();
      this.gesture = {
        type: 'pan',
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPanX: this.panX,
        startPanY: this.panY,
      };
    }
  }

  pointerMove(point) {
    const drag = this.drag;
    if (!drag) return;
    const scene = this.currentScene();
    const obj = scene?.objects.find((o) => o.id === drag.id);
    if (!obj) return;
    let x = drag.startX + (point.x - drag.startWorldX);
    let y = drag.startY + (point.y - drag.startWorldY);
    if (this.snap) {
      x = Math.round(x / this.grid) * this.grid;
      y = Math.round(y / this.grid) * this.grid;
    }
    if (x !== obj.x || y !== obj.y) drag.moved = true;
    obj.x = x;
    obj.y = y;
    this.app.markDirty();
    this.syncInspectorPosition(obj);
    this.draw();
  }

  endDrag() {
    if (!this.drag) return;
    const drag = this.drag;
    this.drag = null;
    this.canvas.style.cursor = '';
    if (drag.moved) {
      this.app.commitSnapshot(drag.snapshot, 'Переместить объект');
      this.renderLayers();
    }
  }

  startPinch() {
    if (this.drag) {
      const moving = this.drag.moved;
      const snap = this.drag.snapshot;
      this.drag = null;
      this.canvas.style.cursor = '';
      if (moving) this.app.commitSnapshot(snap, 'Переместить объект');
    }
    const pts = Array.from(this.pointers.values());
    if (pts.length < 2) return;
    const dx = pts[0].clientX - pts[1].clientX;
    const dy = pts[0].clientY - pts[1].clientY;
    const rect = this.canvas.getBoundingClientRect();
    const cx = (pts[0].clientX + pts[1].clientX) / 2 - rect.left;
    const cy = (pts[0].clientY + pts[1].clientY) / 2 - rect.top;
    this.gesture = {
      type: 'pinch',
      startDist: Math.max(1, Math.hypot(dx, dy)),
      startZoom: this.zoom,
      worldX: cx / this.zoom + this.panX,
      worldY: cy / this.zoom + this.panY,
      cx, cy,
    };
  }

  updatePinch() {
    const g = this.gesture;
    const pts = Array.from(this.pointers.values());
    if (!g || pts.length < 2) return;
    const dx = pts[0].clientX - pts[1].clientX;
    const dy = pts[0].clientY - pts[1].clientY;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const rect = this.canvas.getBoundingClientRect();
    const cx = (pts[0].clientX + pts[1].clientX) / 2 - rect.left;
    const cy = (pts[0].clientY + pts[1].clientY) / 2 - rect.top;
    this._autoView = false;
    const z = clamp(g.startZoom * (dist / g.startDist), 0.06, 6);
    this.zoom = z;
    this.panX = g.worldX - cx / z;
    this.panY = g.worldY - cy / z;
    this.clampPan();
    this.updateZoom();
    this.draw();
  }

  hitTest(x, y) {
    const scene = this.currentScene();
    if (!scene) return null;
    const objects = [...scene.objects].sort((a, b) => (b.z || 0) - (a.z || 0) || b.y - a.y);
    for (const obj of objects) {
      if (obj.visible === false) continue;
      const type = this.app.project.objectTypes.find((t) => t.id === obj.type);
      if (!type) continue;
      const w = type.w * (obj.scaleX ?? 1);
      const h = type.h * (obj.scaleY ?? 1);
      const dx = x - obj.x;
      const dy = y - obj.y;
      const a = -(obj.rotation || 0) * Math.PI / 180;
      const rx = dx * Math.cos(a) - dy * Math.sin(a);
      const ry = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(rx) <= w / 2 && Math.abs(ry) <= h / 2) return obj;
    }
    return null;
  }

  placeObject(point) {
    const scene = this.currentScene();
    const type = this.app.project.objectTypes.find((t) => t.id === this.pendingTypeId);
    if (!scene || !type) return;
    const snap = this.app.capture();
    let x = point.x;
    let y = point.y;
    if (this.snap) {
      x = Math.round(x / this.grid) * this.grid;
      y = Math.round(y / this.grid) * this.grid;
    }
    const maxZ = scene.objects.reduce((m, o) => Math.max(m, o.z || 0), 0);
    const obj = {
      id: uid('obj'), type: type.id, x, y, rotation: 0, scaleX: 1, scaleY: 1,
      visible: true, opacity: 1, z: maxZ + 1,
    };
    scene.objects.push(obj);
    this.selectedId = obj.id;
    this.app.commitSnapshot(snap, 'Добавить объект');
    this.renderLayers();
    this.renderTypes();
    this.renderInspector();
    this.draw();
    toast(`Добавлен «${type.name}»`);
  }

  select(id) {
    this.selectedId = id;
    this.renderInspector();
    this.renderLayers();
    this.renderTypes();
    this.draw();
  }

  updateSelectionFromProject() {
    const scene = this.currentScene();
    if (this.selectedId && !scene?.objects.some((o) => o.id === this.selectedId)) this.selectedId = '';
  }

  /* ------------------------------ inspector ------------------------------ */

  renderInspector() {
    const scene = this.currentScene();
    this.inspector.innerHTML = '';
    this.inspectorActions.innerHTML = '';
    if (!scene) return;
    const obj = scene.objects.find((o) => o.id === this.selectedId);
    if (!obj) {
      const info = el('div', { class: 'inspector-empty' });
      info.innerHTML = `<b style="color:#cfe0f5">${escapeHtml(scene.name)}</b><br>${scene.width} × ${scene.height} px<br>${scene.objects.length} объект(ов)<br><br>Выберите объект на сцене или в списке слоёв.`;
      this.inspector.append(info);
      const actions = el('div', { class: 'form-stack', style: { padding: '4px 12px 12px' } });
      const settingsBtn = el('button', { class: 'btn wide', type: 'button' }, 'Настройки сцены');
      settingsBtn.addEventListener('click', () => this.openSceneSettings());
      const addBtn = el('button', { class: 'btn wide primary', type: 'button' }, 'Добавить объект');
      addBtn.addEventListener('click', () => this.openAddObjectDialog());
      const startBtn = el('button', { class: 'btn wide ghost', type: 'button' }, this.app.project.startScene === scene.id ? 'Стартовая сцена ✓' : 'Сделать стартовой');
      startBtn.disabled = this.app.project.startScene === scene.id;
      startBtn.addEventListener('click', () => {
        const snap = this.app.capture();
        this.app.project.startScene = scene.id;
        this.app.commitSnapshot(snap, 'Стартовая сцена');
        this.renderInspector();
      });
      actions.append(settingsBtn, addBtn, startBtn);
      this.inspector.append(actions);
      return;
    }
    const type = this.app.project.objectTypes.find((t) => t.id === obj.type);
    if (!type) return;
    const title = el('div', { class: 'inspector-title' });
    const thumb = el('div', { class: 'type-thumb' });
    const sprite = this.typeSprite(type);
    if (sprite) thumb.append(el('img', { src: sprite, alt: '' }));
    else thumb.append(el('span', { class: 'shape-dot', style: { background: type.render === 'text' ? 'transparent' : type.color } }, type.render === 'text' ? 'T' : ''));
    const titleText = el('div');
    titleText.append(el('strong', {}, type.name), el('span', {}, type.tags.length ? `#${type.tags.join(' #')}` : 'без тегов'));
    title.append(thumb, titleText);
    this.inspector.append(el('div', { class: 'inspector-section' }, title));

    const section = el('div', { class: 'inspector-section' });
    const grid = el('div', { class: 'prop-grid' });
    grid.append(
      this.numField('X', 'x', obj.x, 1),
      this.numField('Y', 'y', obj.y, 1),
      this.numField('Поворот°', 'rotation', obj.rotation || 0, 1),
      this.numField('Слой z', 'z', obj.z || 0, 1),
      this.numField('Масштаб X', 'scaleX', obj.scaleX ?? 1, 0.1),
      this.numField('Масштаб Y', 'scaleY', obj.scaleY ?? 1, 0.1),
      this.numField('Прозрачность', 'opacity', obj.opacity ?? 1, 0.05),
    );
    const vis = el('label', { class: 'switch' });
    vis.innerHTML = '<span>Видимый</span>';
    const checkbox = el('input', { type: 'checkbox', dataset: { objkey: 'visible' } });
    checkbox.checked = obj.visible !== false;
    vis.append(checkbox);
    grid.append(vis);
    section.append(grid);
    if (type.render === 'text') {
      const textField = el('div', { class: 'field', style: { marginTop: '9px' } });
      textField.append(el('label', {}, 'Текст объекта'));
      const input = el('input', { class: 'input', value: obj.text != null ? obj.text : type.text, dataset: { objtext: '1' } });
      textField.append(input);
      section.append(textField);
    }
    this.inspector.append(section);

    const actions = el('div', { class: 'inspector-actions', style: { padding: '0', display: 'grid', gap: '6px' } });
    const row1 = el('div', { class: 'row', style: { gap: '6px' } });
    row1.append(
      this.actionBtn('Дублировать', 'copy', () => this.duplicateSelected()),
      this.actionBtn('Удалить', 'trash', () => this.deleteSelected(), true),
    );
    const row2 = el('div', { class: 'row', style: { gap: '6px' } });
    row2.append(
      this.actionBtn('На передний', 'up', () => this.moveSelectedZ('front')),
      this.actionBtn('Назад', 'down', () => this.moveSelectedZ('back')),
    );
    const row3 = el('div', { class: 'row', style: { gap: '6px' } });
    row3.append(
      this.actionBtn('Блоки', 'blocks', () => this.app.openBlocks(type.id)),
      this.actionBtn('Тип объекта', 'edit', () => this.openTypeEditor(type.id)),
    );
    actions.append(row1, row2, row3);
    this.inspector.append(actions);
  }

  numField(label, key, value, step) {
    const field = el('div', { class: 'field' });
    field.append(el('label', {}, label));
    const input = el('input', {
      class: 'input', type: 'number', step: step || 1,
      value: Number.isFinite(value) ? Math.round(value * 100) / 100 : 0,
      dataset: { objkey: key },
    });
    field.append(input);
    return field;
  }

  actionBtn(label, iconName, handler, danger = false) {
    const btn = el('button', { class: `btn small${danger ? ' danger' : ''}`, type: 'button', style: { flex: '1' } });
    btn.innerHTML = `${icon(iconName, 14)}<span>${escapeHtml(label)}</span>`;
    btn.addEventListener('click', handler);
    return btn;
  }

  onInspectorInput(event) {
    const target = event.target;
    const obj = this.currentScene()?.objects.find((o) => o.id === this.selectedId);
    if (!obj) return;
    if (target.dataset.objtext) {
      obj.text = target.value;
      this.app.markDirty();
      this.draw();
      return;
    }
    const key = target.dataset.objkey;
    if (!key) return;
    if (key === 'visible') obj.visible = target.checked;
    else if (key === 'opacity') obj.opacity = clamp(parseFloat(target.value) || 0, 0, 1);
    else if (key === 'scaleX' || key === 'scaleY') obj[key] = Math.max(0.01, parseFloat(target.value) || 1);
    else if (key === 'z') obj.z = Math.round(parseFloat(target.value) || 0);
    else obj[key] = parseFloat(target.value) || 0;
    this.app.markDirty();
    this.draw();
  }

  onInspectorAction(event) {
    const button = event.target.closest('[data-iact]');
    if (!button) return;
    const action = button.dataset.iact;
    if (action === 'duplicate') this.duplicateSelected();
    else if (action === 'delete') this.deleteSelected();
    else if (action === 'front') this.moveSelectedZ('front');
    else if (action === 'back') this.moveSelectedZ('back');
  }

  syncInspectorPosition(obj) {
    for (const key of ['x', 'y']) {
      const input = this.inspector.querySelector(`[data-objkey="${key}"]`);
      if (input && document.activeElement !== input) input.value = Math.round(obj[key] * 100) / 100;
    }
  }

  duplicateSelected() {
    const scene = this.currentScene();
    const obj = scene?.objects.find((o) => o.id === this.selectedId);
    if (!obj) return;
    const snap = this.app.capture();
    const copy = { ...deepClone(obj), id: uid('obj'), x: obj.x + this.grid, y: obj.y + this.grid, z: (obj.z || 0) + 1 };
    scene.objects.push(copy);
    this.selectedId = copy.id;
    this.app.commitSnapshot(snap, 'Дублировать объект');
    this.renderLayers();
    this.renderTypes();
    this.renderInspector();
    this.draw();
  }

  async deleteSelected() {
    const scene = this.currentScene();
    const obj = scene?.objects.find((o) => o.id === this.selectedId);
    if (!obj) return;
    const type = this.app.project.objectTypes.find((t) => t.id === obj.type);
    if (!(await confirmDialog({ title: 'Удалить объект?', message: `«${type?.name || 'Объект'}» будет удалён со сцены.`, confirmText: 'Удалить', danger: true }))) return;
    const snap = this.app.capture();
    const index = scene.objects.indexOf(obj);
    scene.objects.splice(index, 1);
    this.selectedId = '';
    this.app.commitSnapshot(snap, 'Удалить объект');
    this.renderLayers();
    this.renderTypes();
    this.renderInspector();
    this.draw();
  }

  moveSelectedZ(direction) {
    const scene = this.currentScene();
    const obj = scene?.objects.find((o) => o.id === this.selectedId);
    if (!obj) return;
    const snap = this.app.capture();
    const zs = scene.objects.map((o) => o.z || 0);
    if (direction === 'front') obj.z = Math.max(0, ...zs) + 1;
    else obj.z = Math.min(0, ...zs) - 1;
    this.app.commitSnapshot(snap, 'Изменить слой');
    this.renderLayers();
    this.renderInspector();
    this.draw();
  }

  /* ------------------------------ dialogs ------------------------------ */

  openAddObjectDialog() {
    const project = this.app.project;
    if (!project.objectTypes.length) {
      this.openTypeEditor();
      return;
    }
    const body = el('div');
    const list = el('div', { class: 'pick-list' });
    for (const type of project.objectTypes) {
      const row = el('button', { class: 'pick-row', type: 'button' });
      const thumb = el('span', { class: 'type-thumb', style: { width: '30px', height: '30px' } });
      const sprite = this.typeSprite(type);
      if (sprite) thumb.append(el('img', { src: sprite, alt: '' }));
      else thumb.append(el('span', { class: 'shape-dot', style: { width: '16px', height: '16px', background: type.render === 'text' ? 'transparent' : type.color } }, type.render === 'text' ? 'T' : ''));
      row.append(thumb, el('span', {}, type.name), el('span', { class: 'pk' }, `${type.w}×${type.h}`));
      row.addEventListener('click', () => {
        dialog.close();
        this.selectTypeForAdd(type.id);
      });
      list.append(row);
    }
    body.append(list);
    const newBtn = el('button', { class: 'btn wide ghost', type: 'button', style: { marginTop: '10px' } }, '+ Новый тип объекта');
    const dialog = modal({
      title: 'Что добавить на сцену?',
      body,
      actions: [
        { label: 'Новый тип', class: 'ghost', onClick: () => { setTimeout(() => this.openTypeEditor(), 60); } },
        { label: 'Отмена', class: 'ghost' },
      ],
    });
  }

  openTypeEditor(typeId) {
    const project = this.app.project;
    const existing = typeId ? project.objectTypes.find((t) => t.id === typeId) : null;
    const draft = existing ? deepClone(existing) : makeTypeDraft();
    const isNew = !existing;
    const body = el('div', { class: 'form-stack' });

    const nameField = el('div', { class: 'field' });
    nameField.append(el('label', {}, 'Название'));
    const nameInput = el('input', { class: 'input', value: draft.name, maxlength: 40 });
    nameField.append(nameInput);

    const sizeRow = el('div', { class: 'grid2' });
    const wInput = inputField('Ширина, px', draft.w, 'number', 1);
    const hInput = inputField('Высота, px', draft.h, 'number', 1);
    sizeRow.append(wInput.field, hInput.field);

    const renderField = el('div', { class: 'field' });
    renderField.append(el('label', {}, 'Как рисовать'));
    const renderSelect = el('select', { class: 'select' });
    for (const [value, label] of RENDERS) renderSelect.append(el('option', { value }, label));
    renderSelect.value = draft.render;
    renderField.append(renderSelect);

    const spriteField = el('div', { class: 'field' });
    spriteField.append(el('label', {}, 'Спрайт'));
    const spriteSelect = el('select', { class: 'select' });
    spriteSelect.append(el('option', { value: '' }, 'Без спрайта (фигура)'));
    for (const asset of Object.values(project.assets.images || {})) {
      spriteSelect.append(el('option', { value: asset.id }, asset.name || asset.id));
    }
    spriteSelect.value = draft.sprite || '';
    spriteField.append(spriteSelect);

    const shapeRow = el('div', { class: 'grid2' });
    const shapeField = el('div', { class: 'field' });
    shapeField.append(el('label', {}, 'Форма'));
    const shapeSelect = el('select', { class: 'select' });
    for (const [value, label] of SHAPES) shapeSelect.append(el('option', { value }, label));
    shapeSelect.value = draft.shape;
    shapeField.append(shapeSelect);
    const colorField = el('div', { class: 'field' });
    colorField.append(el('label', {}, 'Цвет'));
    const colorInput = el('input', { class: 'input', type: 'color', value: draft.color });
    colorField.append(colorInput);
    shapeRow.append(shapeField, colorField);

    const textRow = el('div', { class: 'grid2' });
    const textInput = inputField('Текст', draft.text, 'text');
    const fontInput = inputField('Размер шрифта', draft.fontSize, 'number', 1);
    textRow.append(textInput.field, fontInput.field);
    const textColorField = el('div', { class: 'field' });
    textColorField.append(el('label', {}, 'Цвет текста'));
    const textColorInput = el('input', { class: 'input', type: 'color', value: draft.textColor || '#ffffff' });
    textColorField.append(textColorInput);

    const tagsField = el('div', { class: 'field' });
    tagsField.append(el('label', {}, 'Теги (через запятую)'));
    const tagsInput = el('input', { class: 'input', value: (draft.tags || []).join(', '), placeholder: 'player, enemy, coin' });
    tagsField.append(tagsInput, el('span', { class: 'muted small' }, 'Теги нужны для столкновений и поиска объектов.'));

    const physics = el('div', { class: 'card', style: { padding: '12px' } });
    physics.innerHTML = '<h3 style="font-size:12px;margin-bottom:6px">Физика</h3>';
    const solidLabel = el('label', { class: 'switch' });
    solidLabel.innerHTML = '<span>Твёрдый (на него можно вставать / упираться)</span>';
    const solidInput = el('input', { type: 'checkbox' });
    solidInput.checked = !!draft.solid;
    solidLabel.append(solidInput);
    const dynamicLabel = el('label', { class: 'switch' });
    dynamicLabel.innerHTML = '<span>Динамический (движется, гравитация, столкновения)</span>';
    const dynamicInput = el('input', { type: 'checkbox' });
    dynamicInput.checked = !!draft.dynamic;
    dynamicLabel.append(dynamicInput);
    const clampLabel = el('label', { class: 'switch' });
    clampLabel.innerHTML = '<span>Не выходить за границы сцены</span>';
    const clampInput = el('input', { type: 'checkbox' });
    clampInput.checked = !!draft.clamp;
    clampLabel.append(clampInput);
    physics.append(solidLabel, dynamicLabel, clampLabel);

    const physGrid = el('div', { class: 'grid2' });
    const gravityInput = inputField('Гравитация (множитель)', draft.gravityScale, 'number', 0.1);
    const bounceInput = inputField('Упругость (0–1)', draft.bounce, 'number', 0.05);
    const frictionInput = inputField('Трение', draft.friction, 'number', 0.05);
    const zInput = inputField('Слой z', draft.z, 'number', 1);
    physGrid.append(gravityInput.field, bounceInput.field, frictionInput.field, zInput.field);

    const error = el('div', { class: 'modal-error' });
    body.append(nameField, sizeRow, renderField, spriteField, shapeRow, textRow, textColorField, tagsField, physics, physGrid, error);

    const updateVisibility = () => {
      spriteField.classList.toggle('hidden', renderSelect.value !== 'sprite');
      shapeRow.classList.toggle('hidden', renderSelect.value !== 'shape');
      textRow.classList.toggle('hidden', renderSelect.value !== 'text');
      textColorField.classList.toggle('hidden', renderSelect.value !== 'text');
    };
    renderSelect.addEventListener('change', updateVisibility);
    updateVisibility();

    const dialog = modal({
      title: isNew ? 'Новый тип объекта' : `Тип: ${existing.name}`,
      body,
      wide: true,
      actions: [
        {
          label: isNew ? 'Создать' : 'Сохранить',
          class: 'primary',
          onClick: () => {
            const name = nameInput.value.trim();
            if (!name) { error.textContent = 'Введите название'; return false; }
            draft.name = name;
            draft.w = Math.max(1, parseInt(wInput.input.value, 10) || 32);
            draft.h = Math.max(1, parseInt(hInput.input.value, 10) || 32);
            draft.render = renderSelect.value;
            draft.sprite = spriteSelect.value;
            draft.shape = shapeSelect.value;
            draft.color = colorInput.value;
            draft.text = textInput.input.value;
            draft.fontSize = Math.max(4, parseInt(fontInput.input.value, 10) || 18);
            draft.textColor = textColorInput.value;
            draft.tags = tagsInput.value.split(',').map((t) => t.trim()).filter(Boolean);
            draft.solid = solidInput.checked;
            draft.dynamic = dynamicInput.checked;
            draft.clamp = clampInput.checked;
            draft.gravityScale = parseFloat(gravityInput.input.value) || 0;
            draft.bounce = clamp(parseFloat(bounceInput.input.value) || 0, 0, 1);
            draft.friction = clamp(parseFloat(frictionInput.input.value) || 0, 0, 10);
            draft.z = Math.round(parseFloat(zInput.input.value) || 0);
            const snap = this.app.capture();
            if (isNew) project.objectTypes.push(draft);
            else Object.assign(existing, draft, { id: existing.id, scripts: existing.scripts });
            this.app.commitSnapshot(snap, isNew ? 'Создать тип' : 'Изменить тип');
            this.render();
            toast(isNew ? 'Тип создан' : 'Тип сохранён');
          },
        },
        ...(isNew ? [] : [{ label: 'Удалить тип', class: 'danger', onClick: async () => { dialog.close(); await this.deleteType(existing.id); } }]),
        { label: 'Отмена', class: 'ghost' },
      ],
    });
  }

  async deleteType(typeId) {
    const project = this.app.project;
    const type = project.objectTypes.find((t) => t.id === typeId);
    if (!type) return;
    const used = project.scenes.reduce((n, s) => n + s.objects.filter((o) => o.type === typeId).length, 0);
    if (!(await confirmDialog({
      title: 'Удалить тип объекта?',
      message: `«${type.name}» и ${used} его экземпляр(ов) на сценах будут удалены. Скрипты этого типа тоже исчезнут.`,
      confirmText: 'Удалить',
      danger: true,
    }))) return;
    const snap = this.app.capture();
    project.objectTypes = project.objectTypes.filter((t) => t.id !== typeId);
    for (const scene of project.scenes) scene.objects = scene.objects.filter((o) => o.type !== typeId);
    if (this.pendingTypeId === typeId) this.pendingTypeId = '';
    this.selectedId = '';
    this.app.commitSnapshot(snap, 'Удалить тип');
    this.render();
  }

  openSceneSettings() {
    const scene = this.currentScene();
    if (!scene) return;
    this.openSceneEditor(scene, false);
  }

  openSceneMenu() {
    const scene = this.currentScene();
    const project = this.app.project;
    const body = el('div', { class: 'form-stack' });
    const options = [
      ['new', 'Новая сцена', 'Создать пустую сцену'],
      ['rename', 'Переименовать', scene?.name || ''],
      ['duplicate', 'Дублировать сцену', 'Копия со всеми объектами'],
      ['settings', 'Настройки сцены', 'Размер, фон, изображение'],
      ['start', project.startScene === scene?.id ? 'Стартовая сцена ✓' : 'Сделать стартовой', 'С этой сцены начинается игра'],
      ['delete', 'Удалить сцену', 'Объекты сцены будут удалены'],
    ];
    const list = el('div', { class: 'pick-list' });
    for (const [action, label, hint] of options) {
      if (action === 'delete' && project.scenes.length <= 1) continue;
      const row = el('button', { class: 'pick-row', type: 'button' });
      row.innerHTML = `<span>${escapeHtml(label)}</span><span class="pk">${escapeHtml(hint || '')}</span>`;
      row.addEventListener('click', () => {
        dialog.close();
        this.handleSceneMenu(action);
      });
      list.append(row);
    }
    body.append(list);
    const dialog = modal({ title: 'Сцена', body, wide: true });
  }

  async handleSceneMenu(action) {
    const project = this.app.project;
    const scene = this.currentScene();
    if (action === 'new') {
      const name = await promptDialog({ title: 'Новая сцена', label: 'Название', value: `Сцена ${project.scenes.length + 1}`, validate: (v) => v.trim() ? '' : 'Введите название' });
      if (name == null) return;
      const snap = this.app.capture();
      const created = makeScene(name.trim(), project.settings.width, project.settings.height, '#101826');
      project.scenes.push(created);
      this.app.activeSceneId = created.id;
      this.app.commitSnapshot(snap, 'Новая сцена');
      this.selectedId = '';
      this.render();
      this.fitScene();
    } else if (action === 'rename' && scene) {
      const name = await promptDialog({ title: 'Переименовать сцену', label: 'Название', value: scene.name, validate: (v) => v.trim() ? '' : 'Введите название' });
      if (name == null) return;
      const snap = this.app.capture();
      scene.name = name.trim();
      this.app.commitSnapshot(snap, 'Переименовать сцену');
      this.render();
    } else if (action === 'duplicate' && scene) {
      const snap = this.app.capture();
      const copy = deepClone(scene);
      copy.id = uid('scene');
      copy.name = `${scene.name} — копия`;
      copy.objects = copy.objects.map((o) => ({ ...o, id: uid('obj') }));
      project.scenes.push(copy);
      this.app.activeSceneId = copy.id;
      this.app.commitSnapshot(snap, 'Дублировать сцену');
      this.selectedId = '';
      this.render();
      this.fitScene();
    } else if (action === 'settings' && scene) {
      this.openSceneEditor(scene, true);
    } else if (action === 'start' && scene) {
      const snap = this.app.capture();
      project.startScene = scene.id;
      this.app.commitSnapshot(snap, 'Стартовая сцена');
      this.render();
      toast('Сцена назначена стартовой');
    } else if (action === 'delete' && scene) {
      if (!(await confirmDialog({ title: 'Удалить сцену?', message: `«${scene.name}» и все её объекты будут удалены.`, confirmText: 'Удалить', danger: true }))) return;
      const snap = this.app.capture();
      project.scenes = project.scenes.filter((s) => s.id !== scene.id);
      if (project.startScene === scene.id) project.startScene = project.scenes[0]?.id || '';
      this.app.activeSceneId = project.scenes[0]?.id || '';
      this.app.commitSnapshot(snap, 'Удалить сцену');
      this.selectedId = '';
      this.render();
      this.fitScene();
    }
  }

  openSceneEditor(scene, fromMenu) {
    const body = el('div', { class: 'form-stack' });
    const nameField = inputField('Название', scene.name, 'text');
    const sizeRow = el('div', { class: 'grid2' });
    const wField = inputField('Ширина', scene.width, 'number', 1);
    const hField = inputField('Высота', scene.height, 'number', 1);
    sizeRow.append(wField.field, hField.field);
    const bgField = el('div', { class: 'field' });
    bgField.append(el('label', {}, 'Цвет фона'));
    const bgInput = el('input', { class: 'input', type: 'color', value: scene.bg || '#101826' });
    bgField.append(bgInput);
    const imgField = el('div', { class: 'field' });
    imgField.append(el('label', {}, 'Фоновое изображение'));
    const imgSelect = el('select', { class: 'select' });
    imgSelect.append(el('option', { value: '' }, 'Без изображения'));
    for (const asset of Object.values(this.app.project.assets.images || {})) {
      imgSelect.append(el('option', { value: asset.id }, asset.name || asset.id));
    }
    imgSelect.value = scene.bgImage || '';
    imgField.append(imgSelect);
    const startBtn = el('button', { class: 'btn wide ghost', type: 'button' }, this.app.project.startScene === scene.id ? 'Это стартовая сцена' : 'Сделать стартовой');
    startBtn.disabled = this.app.project.startScene === scene.id;
    startBtn.addEventListener('click', () => {
      this.app.project.startScene = scene.id;
      this.app.markDirty();
      startBtn.textContent = 'Это стартовая сцена';
      startBtn.disabled = true;
    });
    body.append(nameField.field, sizeRow, bgField, imgField, startBtn);
    const dialog = modal({
      title: 'Настройки сцены',
      body,
      actions: [
        {
          label: 'Сохранить',
          class: 'primary',
          onClick: () => {
            const name = nameField.input.value.trim();
            if (!name) return false;
            const snap = this.app.capture();
            scene.name = name;
            scene.width = Math.max(64, parseInt(wField.input.value, 10) || scene.width);
            scene.height = Math.max(64, parseInt(hField.input.value, 10) || scene.height);
            scene.bg = bgInput.value;
            scene.bgImage = imgSelect.value;
            this.app.commitSnapshot(snap, 'Настройки сцены');
            this.render();
            this.fitScene();
          },
        },
        { label: 'Отмена', class: 'ghost' },
      ],
    });
  }

  openBlocks(typeId) {
    this.app.openBlocks(typeId);
  }
}

function inputField(label, value, type = 'text', step = null, placeholder = '') {
  const field = el('div', { class: 'field' });
  field.append(el('label', {}, label));
  const input = el('input', { class: 'input', type, value, placeholder, step: step ?? null });
  field.append(input);
  return { field, input };
}
