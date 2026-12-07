import { SOUND_PRESETS } from './defs.js';
import { SPRITE_LIBRARY, makeSpriteData } from './templates.js';
import {
  compressImage, dataUrlBytes, el, formatBytes, pickFiles, readFile, uid,
} from './util.js';
import { confirmDialog, icon, promptDialog, toast } from './ui.js';

const AUDIO_LABELS = {
  coin: [880, 1320],
  jump: [330, 660],
  shoot: [760, 220],
  hit: [220, 110],
  explode: [150, 90, 50],
  powerup: [523, 659, 784, 1047],
  click: [1200],
  win: [523, 659, 784, 1047],
  lose: [440, 330, 220],
  blip: [1000],
};

function stripExtension(name) {
  return String(name || 'asset').replace(/\.[^.]+$/, '').slice(0, 48) || 'asset';
}

function walkSound(blocks, id) {
  for (const block of blocks || []) {
    if (!block) continue;
    if (block.t === 'playSound' && String(block.f?.sound || '') === id) return true;
    if (block.c) {
      for (const list of Object.values(block.c)) {
        if (walkSound(list, id)) return true;
      }
    }
    for (const value of Object.values(block.f || {})) {
      if (value && typeof value === 'object' && value.$b && walkSound([value.$b], id)) return true;
    }
  }
  return false;
}

export class AssetsView {
  constructor(app) {
    this.app = app;
    this.root = null;
    this.imageGrid = null;
    this.soundGrid = null;
    this.libraryGrid = null;
    this.presetGrid = null;
    this.scroll = null;
    this.previewAudio = null;
    this.audioCtx = null;
  }

  mount(root) {
    this.root = root;
    root.innerHTML = `
      <div class="assets-layout">
        <div class="view-toolbar">
          <h2>Ассеты</h2>
          <span class="muted small" id="assetSummary"></span>
          <span class="spacer"></span>
          <button class="btn small" id="btnImportImage" type="button">${icon('image', 15)} Изображение</button>
          <button class="btn small" id="btnImportSound" type="button">${icon('sound', 15)} Звук</button>
        </div>
        <div class="scroll-area" id="assetsScroll">
          <section id="imageSection">
            <div class="section-title"><h2>Изображения</h2><span class="muted" id="imageCount"></span></div>
            <div class="assets-grid" id="imageGrid"></div>
          </section>
          <section id="soundSection" style="margin-top:26px">
            <div class="section-title"><h2>Звуки</h2><span class="muted" id="soundCount"></span></div>
            <div class="assets-grid" id="soundGrid"></div>
          </section>
          <section style="margin-top:26px">
            <div class="section-title"><h2>Библиотека спрайтов</h2><span class="muted">нажмите, чтобы добавить в проект</span></div>
            <div class="library-grid" id="libraryGrid"></div>
          </section>
          <section style="margin-top:26px">
            <div class="section-title"><h2>Встроенные звуки</h2><span class="muted">доступны в блоках как synth:…</span></div>
            <div class="library-grid" id="presetGrid"></div>
          </section>
        </div>
      </div>
    `;
    this.scroll = root.querySelector('#assetsScroll');
    this.imageGrid = root.querySelector('#imageGrid');
    this.soundGrid = root.querySelector('#soundGrid');
    this.libraryGrid = root.querySelector('#libraryGrid');
    this.presetGrid = root.querySelector('#presetGrid');
    this.summary = root.querySelector('#assetSummary');
    this.imageCount = root.querySelector('#imageCount');
    this.soundCount = root.querySelector('#soundCount');

    root.querySelector('#btnImportImage').addEventListener('click', () => this.importImages());
    root.querySelector('#btnImportSound').addEventListener('click', () => this.importSounds());

    this.renderLibrary();
  }

  onShow() {
    this.render();
  }

  refresh() {
    this.render();
  }

  render() {
    if (!this.root || !this.app.project) return;
    this.renderImages();
    this.renderSounds();
    this.renderLibrary();
    const images = Object.values(this.app.project.assets.images || {});
    const sounds = Object.values(this.app.project.assets.sounds || {});
    const bytes = [...images, ...sounds].reduce((sum, item) => sum + dataUrlBytes(item.src), 0);
    this.imageCount.textContent = `${images.length} шт.`;
    this.soundCount.textContent = `${sounds.length} шт.`;
    this.summary.textContent = `${images.length + sounds.length} файлов · ${formatBytes(bytes)}`;
  }

  renderImages() {
    const project = this.app.project;
    const images = Object.values(project.assets.images || {}).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    this.imageGrid.innerHTML = '';
    if (!images.length) {
      this.imageGrid.append(el('div', { class: 'panel-empty', style: { gridColumn: '1 / -1' } }, 'Пока нет изображений. Импортируйте PNG или добавьте спрайт из библиотеки ниже.'));
      return;
    }
    for (const asset of images) {
      const card = el('article', { class: 'asset-card' });
      const preview = el('div', { class: 'asset-preview' });
      preview.append(
        el('img', { src: asset.src, alt: '', loading: 'lazy' }),
        el('span', { class: 'tag' }, 'PNG'),
      );
      const meta = el('div', { class: 'asset-meta' });
      const info = el('div');
      info.append(
        el('strong', { title: asset.name || asset.id }, asset.name || asset.id),
        el('span', {}, `${asset.w || '?'}×${asset.h || '?'} · ${formatBytes(dataUrlBytes(asset.src))}`),
      );
      const rename = el('button', { type: 'button', title: 'Переименовать', html: icon('edit', 14) });
      rename.addEventListener('click', () => this.renameImage(asset));
      const remove = el('button', { class: 'danger', type: 'button', title: 'Удалить', html: icon('trash', 14) });
      remove.addEventListener('click', () => this.deleteImage(asset));
      meta.append(info, rename, remove);
      card.append(preview, meta);
      this.imageGrid.append(card);
    }
  }

  renderSounds() {
    const project = this.app.project;
    const sounds = Object.values(project.assets.sounds || {}).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    this.soundGrid.innerHTML = '';
    if (!sounds.length) {
      this.soundGrid.append(el('div', { class: 'panel-empty', style: { gridColumn: '1 / -1' } }, 'Пока нет звуков. Импортируйте аудиофайл или используйте встроенные звуки.'));
      return;
    }
    for (const asset of sounds) {
      const card = el('article', { class: 'asset-card' });
      const preview = el('div', { class: 'asset-preview' });
      const art = el('div', { class: 'audio-art', html: icon('sound', 24) });
      preview.append(art, el('span', { class: 'tag' }, 'ЗВУК'));
      const meta = el('div', { class: 'asset-meta' });
      const info = el('div');
      info.append(
        el('strong', { title: asset.name || asset.id }, asset.name || asset.id),
        el('span', {}, formatBytes(dataUrlBytes(asset.src))),
      );
      const play = el('button', { type: 'button', title: 'Прослушать', html: icon('play', 14) });
      play.addEventListener('click', () => this.previewSound(asset.src));
      const rename = el('button', { type: 'button', title: 'Переименовать', html: icon('edit', 14) });
      rename.addEventListener('click', () => this.renameSound(asset));
      const remove = el('button', { class: 'danger', type: 'button', title: 'Удалить', html: icon('trash', 14) });
      remove.addEventListener('click', () => this.deleteSound(asset));
      meta.append(info, play, rename, remove);
      card.append(preview, meta);
      this.soundGrid.append(card);
    }
  }

  renderLibrary() {
    if (!this.libraryGrid || !this.presetGrid) return;
    this.libraryGrid.innerHTML = '';
    for (const sprite of SPRITE_LIBRARY) {
      const item = el('button', { class: 'library-item', type: 'button', title: `Добавить «${sprite.name}»` });
      item.append(
        el('img', { src: sprite.preview().src, alt: '', loading: 'lazy' }),
        el('span', {}, sprite.name),
      );
      item.addEventListener('click', () => this.addLibrarySprite(sprite));
      this.libraryGrid.append(item);
    }
    this.presetGrid.innerHTML = '';
    for (const preset of SOUND_PRESETS) {
      const presetName = preset.value.replace('synth:', '');
      const item = el('button', { class: 'library-item', type: 'button', title: `Прослушать «${preset.label}»` });
      item.append(
        el('span', {
          class: 'audio-art',
          style: {
            width: '46px', height: '46px', borderRadius: '12px', display: 'grid', placeItems: 'center',
            background: 'linear-gradient(135deg,#f472b6,#be185d)', color: '#fff',
          },
          html: icon('sound', 21),
        }),
        el('span', {}, preset.label.replace('Синтез: ', '')),
      );
      item.addEventListener('click', () => this.previewPreset(presetName));
      this.presetGrid.append(item);
    }
  }

  async importImages() {
    const files = await pickFiles({ accept: 'image/*', multiple: true });
    if (!files.length) return;
    const project = this.app.project;
    let snapshot = null;
    let added = 0;
    for (const file of files) {
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(file.name)) continue;
      try {
        const compressed = await compressImage(file, 512);
        if (!snapshot) snapshot = this.app.capture();
        const id = uid('img');
        project.assets.images[id] = {
          id,
          kind: 'image',
          name: stripExtension(file.name),
          src: compressed.src,
          w: compressed.width,
          h: compressed.height,
          createdAt: Date.now(),
        };
        added++;
      } catch (err) {
        toast(`Не удалось добавить «${file.name}»`, 'error');
        console.warn(err);
      }
    }
    if (added && snapshot) {
      this.app.commitSnapshot(snapshot, 'Импорт изображений');
      this.render();
      toast(`Добавлено изображений: ${added}`);
    }
  }

  async importSounds() {
    const files = await pickFiles({ accept: 'audio/*', multiple: true });
    if (!files.length) return;
    const project = this.app.project;
    let snapshot = null;
    let added = 0;
    for (const file of files) {
      if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|webm)$/i.test(file.name)) continue;
      if (file.size > 5 * 1024 * 1024) {
        toast(`«${file.name}» больше 5 МБ`, 'error');
        continue;
      }
      try {
        const src = await readFile(file, 'dataURL');
        if (!snapshot) snapshot = this.app.capture();
        const id = uid('snd');
        project.assets.sounds[id] = {
          id,
          kind: 'sound',
          name: stripExtension(file.name),
          src,
          createdAt: Date.now(),
        };
        added++;
      } catch (err) {
        toast(`Не удалось добавить «${file.name}»`, 'error');
        console.warn(err);
      }
    }
    if (added && snapshot) {
      this.app.commitSnapshot(snapshot, 'Импорт звуков');
      this.render();
      toast(`Добавлено звуков: ${added}`);
    }
  }

  addLibrarySprite(sprite) {
    const project = this.app.project;
    const data = makeSpriteData(sprite.kind);
    if (!data) {
      toast('Спрайт недоступен', 'error');
      return;
    }
    let id = `img_${sprite.kind}`;
    let n = 2;
    while (project.assets.images[id]) id = `img_${sprite.kind}_${n++}`;
    const snapshot = this.app.capture();
    project.assets.images[id] = {
      id,
      kind: 'image',
      name: sprite.name,
      src: data.src,
      w: data.w,
      h: data.h,
      createdAt: Date.now(),
    };
    this.app.commitSnapshot(snapshot, 'Добавить спрайт');
    this.render();
    toast(`Спрайт «${sprite.name}» добавлен`);
  }

  async renameImage(asset) {
    const name = await promptDialog({
      title: 'Переименовать изображение',
      label: 'Название',
      value: asset.name || '',
      validate: (v) => v.trim() ? '' : 'Введите название',
    });
    if (name == null) return;
    const snapshot = this.app.capture();
    asset.name = name.trim();
    this.app.commitSnapshot(snapshot, 'Переименовать изображение');
    this.render();
  }

  async renameSound(asset) {
    const name = await promptDialog({
      title: 'Переименовать звук',
      label: 'Название',
      value: asset.name || '',
      validate: (v) => v.trim() ? '' : 'Введите название',
    });
    if (name == null) return;
    const snapshot = this.app.capture();
    asset.name = name.trim();
    this.app.commitSnapshot(snapshot, 'Переименовать звук');
    this.render();
  }

  async deleteImage(asset) {
    const project = this.app.project;
    const types = project.objectTypes.filter((t) => t.sprite === asset.id).length;
    const scenes = project.scenes.filter((s) => s.bgImage === asset.id).length;
    const usage = types || scenes
      ? `Изображение используется: типов — ${types}, фонов сцен — ${scenes}. Ссылки останутся, но картинка пропадёт.`
      : 'Файл будет удалён из проекта.';
    if (!(await confirmDialog({ title: 'Удалить изображение?', message: usage, confirmText: 'Удалить', danger: true }))) return;
    const snapshot = this.app.capture();
    delete project.assets.images[asset.id];
    this.app.commitSnapshot(snapshot, 'Удалить изображение');
    this.render();
    toast('Изображение удалено');
  }

  async deleteSound(asset) {
    const project = this.app.project;
    let usage = 0;
    for (const type of project.objectTypes) {
      if (walkSound(type.scripts?.flatMap((s) => s.blocks || []), asset.id)) usage++;
    }
    if (walkSound(project.gameScripts?.flatMap((s) => s.blocks || []), asset.id)) usage++;
    const message = usage
      ? `Звук используется в ${usage} наборе(ах) блоков. Блоки останутся, но звук не заиграет.`
      : 'Файл будет удалён из проекта.';
    if (!(await confirmDialog({ title: 'Удалить звук?', message, confirmText: 'Удалить', danger: true }))) return;
    const snapshot = this.app.capture();
    delete project.assets.sounds[asset.id];
    this.app.commitSnapshot(snapshot, 'Удалить звук');
    this.render();
    toast('Звук удалён');
  }

  stopPreview() {
    if (this.previewAudio) {
      this.previewAudio.pause();
      this.previewAudio.currentTime = 0;
      this.previewAudio = null;
    }
  }

  previewSound(src) {
    if (!src) return;
    this.stopPreview();
    const audio = new Audio(src);
    this.previewAudio = audio;
    audio.volume = 0.8;
    audio.addEventListener('ended', () => {
      if (this.previewAudio === audio) this.previewAudio = null;
    });
    audio.play().catch(() => toast('Не удалось воспроизвести звук', 'error'));
  }

  previewPreset(name) {
    this.stopPreview();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!this.audioCtx) this.audioCtx = new Ctx();
    const ctx = this.audioCtx;
    ctx.resume().catch(() => {});
    const notes = AUDIO_LABELS[name] || [440];
    notes.forEach((freq, index) => {
      const start = ctx.currentTime + index * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = name === 'explode' || name === 'hit' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (name === 'explode' ? 0.22 : 0.15));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }
}
