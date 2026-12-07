import { COMMANDS, REPORTERS } from './defs.js';

function expr(v) {
  if (v && typeof v === 'object' && v.$b) return compileReporter(v.$b);
  if (typeof v === 'number') return `(${Number.isFinite(v) ? v : 0})`;
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return JSON.stringify(String(v ?? ''));
}

function compileReporter(block, depth = 0) {
  if (!block || depth > 40) return '0';
  const def = REPORTERS[block.t];
  if (!def) return '0';
  const C = { expr, body: compileStatements };
  try {
    return `(${def.gen(block, C)})`;
  } catch (err) {
    console.warn('Reporter compile error', block.t, err);
    return '0';
  }
}

export function compileStatements(blocks, depth = 0) {
  if (!Array.isArray(blocks) || depth > 60) return '';
  const lines = [];
  for (const block of blocks) {
    if (!block || !COMMANDS[block.t]) continue;
    const def = COMMANDS[block.t];
    const C = {
      expr,
      body: (list) => compileStatements(list, depth + 1),
    };
    try {
      const code = def.gen(block, C);
      if (code) lines.push(code);
    } catch (err) {
      console.warn('Block compile error', block.t, err);
      lines.push(`game.log(${JSON.stringify(`Ошибка блока: ${block.t}`)});`);
    }
  }
  return lines.join('\n');
}

function compileScripts(scripts) {
  const out = { start: [], update: [], key: [], tap: [], collide: [], timer: [], pointerdown: [], pointerup: [], pointermove: [] };
  for (const script of scripts || []) {
    if (!script || !script.event) continue;
    const code = compileStatements(script.blocks);
    if (!code.trim()) continue;
    if (script.event === 'start' || script.event === 'update' || script.event === 'tap' || script.event === 'pointerdown' || script.event === 'pointerup' || script.event === 'pointermove') {
      out[script.event].push({ id: script.id, code });
    } else if (script.event === 'key') {
      out.key.push({ id: script.id, key: script.key || 'Space', code });
    } else if (script.event === 'collide') {
      out.collide.push({ id: script.id, tag: script.tag || '*', code });
    } else if (script.event === 'timer') {
      out.timer.push({ id: script.id, every: Math.max(0.05, Number(script.every) || 1), code });
    }
  }
  return out;
}

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function compileObjectType(type) {
  return {
    id: type.id,
    name: type.name || 'Объект',
    w: Math.max(1, num(type.w, 32)),
    h: Math.max(1, num(type.h, 32)),
    render: type.render || 'shape',
    shape: type.shape || 'rect',
    color: type.color || '#38bdf8',
    sprite: type.sprite || '',
    text: type.text || 'Текст',
    fontSize: Math.max(4, num(type.fontSize, 18)),
    textColor: type.textColor || '#ffffff',
    font: type.font || 'sans-serif',
    tags: Array.isArray(type.tags) ? type.tags.filter(Boolean) : [],
    solid: !!type.solid,
    dynamic: !!type.dynamic,
    gravityScale: num(type.gravityScale, 1),
    bounce: num(type.bounce, 0),
    friction: num(type.friction, 0),
    clamp: !!type.clamp,
    z: num(type.z, 0),
    scripts: compileScripts(type.scripts || []),
  };
}

function compileScene(scene, typeIds) {
  const objects = [];
  for (const obj of scene.objects || []) {
    if (!typeIds.has(obj.type)) continue;
    objects.push({
      id: obj.id,
      type: obj.type,
      x: num(obj.x),
      y: num(obj.y),
      rotation: num(obj.rotation),
      scaleX: num(obj.scaleX, 1),
      scaleY: num(obj.scaleY, 1),
      visible: obj.visible !== false,
      opacity: num(obj.opacity, 1),
      z: num(obj.z),
      text: obj.text,
    });
  }
  return {
    id: scene.id,
    name: scene.name || 'Сцена',
    width: Math.max(1, num(scene.width, 960)),
    height: Math.max(1, num(scene.height, 540)),
    bg: scene.bg || '#101826',
    bgImage: scene.bgImage || '',
    objects,
  };
}

export function compileProject(project) {
  if (!project || !Array.isArray(project.scenes) || !project.scenes.length) {
    throw new Error('В проекте нет ни одной сцены');
  }
  const typeIds = new Set((project.objectTypes || []).map((t) => t.id));
  const images = {};
  for (const [id, asset] of Object.entries(project.assets?.images || {})) {
    if (!asset?.src) continue;
    images[id] = {
      name: asset.name || 'image',
      src: asset.src,
      w: num(asset.w, 32),
      h: num(asset.h, 32),
    };
  }
  const sounds = {};
  for (const [id, asset] of Object.entries(project.assets?.sounds || {})) {
    sounds[id] = { name: asset.name || 'sound', src: asset.src || '' };
  }
  const variables = (project.variables || []).map((v) => ({
    name: String(v.name || 'var'),
    value: typeof v.value === 'number' ? v.value : (v.value ?? 0),
    show: !!v.show,
    label: v.label || v.name || '',
  }));
  const startScene = project.scenes.some((s) => s.id === project.startScene)
    ? project.startScene
    : project.scenes[0].id;

  return {
    format: 'blockforge-game',
    version: 1,
    name: project.name || 'Игра',
    settings: {
      width: Math.max(120, num(project.settings?.width, 960)),
      height: Math.max(120, num(project.settings?.height, 540)),
      gravity: num(project.settings?.gravity, 1600),
      pixelPerfect: !!project.settings?.pixelPerfect,
      showFPS: !!project.settings?.showFPS,
      debug: !!project.settings?.debug,
      music: project.settings?.music || 'none',
      touch: project.settings?.touch !== false,
      smoothing: project.settings?.smoothing || 'pixel',
      background: project.settings?.background || '#0b0f17',
      camera: {
        mode: project.settings?.camera?.mode || 'fixed',
        tag: project.settings?.camera?.tag || 'player',
        lerp: num(project.settings?.camera?.lerp, 0.12),
        zoom: Math.max(0.2, num(project.settings?.camera?.zoom, 1)),
      },
    },
    assets: { images, sounds },
    objectTypes: (project.objectTypes || []).map(compileObjectType),
    scenes: project.scenes.map((s) => compileScene(s, typeIds)),
    startScene,
    variables,
    game: { scripts: compileScripts(project.gameScripts || []) },
  };
}

export function validateProject(project) {
  const errors = [];
  if (!project) errors.push('Проект не загружен');
  if (!project?.scenes?.length) errors.push('Добавьте хотя бы одну сцену');
  if (!project?.objectTypes?.length) errors.push('Добавьте хотя бы один тип объекта');
  if (project?.scenes?.every((s) => !s.objects?.length)) errors.push('Разместите объекты на сцене');
  const typeIds = new Set((project?.objectTypes || []).map((t) => t.id));
  for (const scene of project?.scenes || []) {
    for (const obj of scene.objects || []) {
      if (!typeIds.has(obj.type)) errors.push(`Сцена «${scene.name}» содержит объект неизвестного типа`);
    }
  }
  return [...new Set(errors)];
}
