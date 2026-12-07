import { defaultBlock, makeBlockId, eventScript } from './defs.js';
import { uid } from './util.js';

/* ------------------------------------------------------------------ */
/* Procedural sprite library                                           */
/* ------------------------------------------------------------------ */

const OUTLINE = '#0b1622';

function rr(ctx, x, y, w, h, r, fill, stroke = OUTLINE, lw = 3) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function poly(ctx, points, fill, stroke = OUTLINE, lw = 3) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = OUTLINE, lw = 3) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function starPath(ctx, cx, cy, outer, inner, points = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

const SPRITES = {
  player: {
    w: 64, h: 64, name: 'Игрок', draw(ctx) {
      rr(ctx, 24, 9, 16, 5, 2.5, '#fde68a');
      dot(ctx, 32, 8, 3.4, '#fbbf24');
      rr(ctx, 16, 15, 32, 25, 9, '#38bdf8');
      rr(ctx, 21, 20, 22, 13, 5, '#0c2c3e', '#0b1622', 2.5);
      rr(ctx, 25, 24, 5, 5, 1.6, '#7dd3fc', 'none', 0);
      rr(ctx, 35, 24, 5, 5, 1.6, '#7dd3fc', 'none', 0);
      rr(ctx, 18, 39, 28, 15, 6, '#0ea5e9');
      rr(ctx, 22, 42, 20, 5, 2.5, '#67e8f9', 'none', 0);
      rr(ctx, 18, 52, 11, 7, 3, '#1e4f66');
      rr(ctx, 35, 52, 11, 7, 3, '#1e4f66');
      dot(ctx, 27, 41, 1.7, '#e0f2fe');
      dot(ctx, 37, 41, 1.7, '#e0f2fe');
    },
  },
  slime: {
    w: 64, h: 64, name: 'Слизень', draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(9, 51);
      ctx.bezierCurveTo(7, 35, 16, 17, 32, 17);
      ctx.bezierCurveTo(48, 17, 57, 35, 55, 51);
      ctx.bezierCurveTo(52, 57, 44, 55, 32, 55);
      ctx.bezierCurveTo(20, 55, 12, 57, 9, 51);
      ctx.closePath();
      ctx.fillStyle = '#34d399'; ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
      ellipse(ctx, 24, 34, 6.5, 7, '#ecfdf5', 'none', 0);
      ellipse(ctx, 40, 34, 6.5, 7, '#ecfdf5', 'none', 0);
      dot(ctx, 25.5, 36, 3, '#0f172a');
      dot(ctx, 41.5, 36, 3, '#0f172a');
      dot(ctx, 19, 47, 2.2, 'rgba(255,255,255,.35)');
      ctx.beginPath();
      ctx.arc(32, 46, 5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = '#065f46'; ctx.lineWidth = 2.2; ctx.stroke();
    },
  },
  coin: {
    w: 64, h: 64, name: 'Монета', draw(ctx) {
      ellipse(ctx, 32, 33, 22, 22, '#f59e0b');
      ellipse(ctx, 32, 33, 16, 16, '#fbbf24', 'none', 0);
      starPath(ctx, 32, 33, 9.5, 4.4, 5);
      ctx.fillStyle = '#fef3c7'; ctx.fill();
      dot(ctx, 22, 24, 3, 'rgba(255,255,255,.6)');
      ctx.beginPath();
      ctx.arc(32, 33, 18, -0.4, 0.5);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
    },
  },
  ground: {
    w: 64, h: 32, name: 'Земля', draw(ctx) {
      rr(ctx, 1, 2, 62, 29, 4, '#6b4423', OUTLINE, 3);
      rr(ctx, 3, 3, 58, 11, 4, '#4ade80', '#14532d', 2.5);
      rr(ctx, 3, 14, 58, 4, 1, '#7c4a24', 'none', 0);
      dot(ctx, 15, 23, 2.2, '#8b5a2b');
      dot(ctx, 31, 26, 2.6, '#5a381d');
      dot(ctx, 48, 22, 2.1, '#8b5a2b');
      dot(ctx, 56, 27, 1.7, '#5a381d');
      dot(ctx, 10, 9, 2, '#86efac');
      dot(ctx, 40, 8, 2.3, '#86efac');
    },
  },
  ship: {
    w: 64, h: 64, name: 'Корабль', draw(ctx) {
      poly(ctx, [[32, 5], [53, 34], [40, 55], [32, 47], [24, 55], [11, 34]], '#38bdf8');
      poly(ctx, [[32, 12], [45, 33], [38, 44], [32, 39], [26, 44], [19, 33]], '#0f3b52', 'none', 0);
      ellipse(ctx, 32, 30, 6.5, 11, '#a5f3fc', 'none', 0);
      rr(ctx, 24, 49, 5, 10, 2.5, '#f97316', 'none', 0);
      rr(ctx, 35, 49, 5, 10, 2.5, '#f97316', 'none', 0);
      poly(ctx, [[17, 40], [4, 50], [16, 50]], '#0ea5e9');
      poly(ctx, [[47, 40], [60, 50], [48, 50]], '#0ea5e9');
      dot(ctx, 32, 32, 2.4, 'rgba(255,255,255,.8)');
    },
  },
  bullet: {
    w: 24, h: 48, name: 'Пуля', draw(ctx) {
      rr(ctx, 5, 5, 14, 36, 7, '#fde047', '#a16207', 2.5);
      rr(ctx, 8, 10, 8, 10, 4, '#fffbeb', 'none', 0);
      rr(ctx, 8, 30, 8, 10, 4, '#fb923c', 'none', 0);
    },
  },
  alien: {
    w: 64, h: 64, name: 'Пришелец', draw(ctx) {
      ellipse(ctx, 32, 36, 24, 20, '#a855f7');
      ellipse(ctx, 22, 31, 7.5, 9, '#f5e8ff', 'none', 0);
      ellipse(ctx, 42, 31, 7.5, 9, '#f5e8ff', 'none', 0);
      dot(ctx, 23, 33, 3.2, '#2e1065');
      dot(ctx, 43, 33, 3.2, '#2e1065');
      ctx.beginPath();
      ctx.arc(32, 45, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = '#4c1d95'; ctx.lineWidth = 2.4; ctx.stroke();
      poly(ctx, [[14, 49], [8, 59], [18, 55]], '#7e22ce', OUTLINE, 2.4);
      poly(ctx, [[50, 49], [56, 59], [46, 55]], '#7e22ce', OUTLINE, 2.4);
      rr(ctx, 24, 9, 5, 10, 2.5, '#d8b4fe', OUTLINE, 2);
      rr(ctx, 36, 9, 5, 10, 2.5, '#d8b4fe', OUTLINE, 2);
      dot(ctx, 26.5, 8, 3, '#e9d5ff');
      dot(ctx, 38.5, 8, 3, '#e9d5ff');
    },
  },
  star: {
    w: 32, h: 32, name: 'Звезда', draw(ctx) {
      starPath(ctx, 16, 16, 13, 5.2, 5);
      ctx.fillStyle = '#fef9c3'; ctx.fill();
      ctx.strokeStyle = 'rgba(250,204,21,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      dot(ctx, 16, 16, 2.2, '#fde047');
    },
  },
  spike: {
    w: 64, h: 32, name: 'Шипы', draw(ctx) {
      for (let i = 0; i < 4; i++) {
        poly(ctx, [[i * 16 + 2, 30], [i * 16 + 8, 5], [i * 16 + 14, 30]], '#94a3b8', OUTLINE, 2.4);
        poly(ctx, [[i * 16 + 6, 30], [i * 16 + 8, 14], [i * 16 + 10, 30]], '#e2e8f0', 'none', 0);
      }
      rr(ctx, 0, 27, 64, 5, 2, '#475569', OUTLINE, 2);
    },
  },
  goal: {
    w: 48, h: 64, name: 'Финиш', draw(ctx) {
      rr(ctx, 10, 6, 4, 56, 2, '#cbd5e1', OUTLINE, 2);
      poly(ctx, [[14, 8], [42, 15], [14, 26]], '#f43f5e', OUTLINE, 2.4);
      poly(ctx, [[14, 28], [34, 33], [14, 40]], '#fbbf24', OUTLINE, 2.4);
      dot(ctx, 12, 7, 3, '#facc15');
      rr(ctx, 4, 60, 16, 3, 1.2, '#64748b', 'none', 0);
    },
  },
  gem: {
    w: 44, h: 56, name: 'Кристалл', draw(ctx) {
      poly(ctx, [[22, 4], [39, 22], [30, 50], [14, 50], [5, 22]], '#f472b6');
      poly(ctx, [[22, 4], [30, 22], [22, 34], [14, 22]], '#fbcfe8', 'none', 0);
      poly(ctx, [[5, 22], [22, 34], [14, 50]], '#db2777', 'none', 0);
      poly(ctx, [[39, 22], [22, 34], [30, 50]], '#be185d', 'none', 0);
      dot(ctx, 17, 15, 2.4, 'rgba(255,255,255,.8)');
    },
  },
  cloud: {
    w: 64, h: 64, name: 'Облако', draw(ctx) {
      ellipse(ctx, 22, 39, 14, 11, '#f1f5f9', 'none', 0);
      ellipse(ctx, 38, 35, 17, 14, '#f8fafc', 'none', 0);
      ellipse(ctx, 46, 42, 11, 9, '#e2e8f0', 'none', 0);
      ellipse(ctx, 26, 45, 15, 9, '#e2e8f0', 'none', 0);
      dot(ctx, 23, 30, 3, 'rgba(148,163,184,.5)');
    },
  },
  crate: {
    w: 64, h: 64, name: 'Ящик', draw(ctx) {
      rr(ctx, 7, 7, 50, 50, 5, '#b45309');
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(54, 54); ctx.moveTo(54, 10); ctx.lineTo(10, 54); ctx.stroke();
      rr(ctx, 7, 7, 50, 50, 5, null, '#78350f', 4);
      rr(ctx, 12, 12, 40, 40, 3, null, '#f59e0b', 2);
    },
  },
  heart: {
    w: 64, h: 64, name: 'Сердце', draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(32, 54);
      ctx.bezierCurveTo(4, 36, 8, 12, 24, 12);
      ctx.bezierCurveTo(30, 12, 32, 17, 32, 17);
      ctx.bezierCurveTo(32, 17, 34, 12, 40, 12);
      ctx.bezierCurveTo(56, 12, 60, 36, 32, 54);
      ctx.closePath();
      ctx.fillStyle = '#f43f5e'; ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
      dot(ctx, 22, 24, 4, 'rgba(255,255,255,.6)');
    },
  },
};

export const SPRITE_LIBRARY = Object.entries(SPRITES).map(([kind, def]) => ({
  kind,
  name: def.name,
  w: def.w,
  h: def.h,
  preview: () => makeSpriteData(kind),
}));

export function makeSpriteData(kind) {
  const def = SPRITES[kind];
  if (!def) return null;
  const canvas = document.createElement('canvas');
  canvas.width = def.w;
  canvas.height = def.h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  def.draw(ctx);
  return { src: canvas.toDataURL('image/png'), w: def.w, h: def.h, name: def.name };
}

function ensureSprite(project, kind) {
  const id = `img_${kind}`;
  if (project.assets.images[id]) return id;
  const data = makeSpriteData(kind);
  if (!data) return '';
  project.assets.images[id] = {
    id,
    kind: 'image',
    name: data.name,
    src: data.src,
    w: data.w,
    h: data.h,
    createdAt: Date.now(),
  };
  return id;
}

/* ------------------------------------------------------------------ */
/* Block helpers                                                       */
/* ------------------------------------------------------------------ */

function cmd(type, fields = {}, children = null) {
  const block = defaultBlock(type);
  if (!block) throw new Error(`Unknown block ${type}`);
  Object.assign(block.f, fields);
  if (children) {
    block.c = block.c || {};
    if (children.do) block.c.do = children.do;
    if (children.else) block.c.else = children.else;
  }
  return block;
}

function rep(type, fields = {}) {
  const block = defaultBlock(type);
  if (!block) throw new Error(`Unknown reporter ${type}`);
  Object.assign(block.f, fields);
  return { $b: block };
}

const R = {
  num: (v) => rep('num', { value: v }),
  text: (v) => rep('text', { value: v }),
  varGet: (name) => rep('varGet', { name }),
  prop: (prop) => rep('prop', { prop }),
  random: (a, b) => rep('random', { a, b }),
  math: (a, op, b) => rep('mathOp', { a, op, b }),
  mathFn: (fn, a) => rep('mathFn', { fn, a }),
  cmp: (a, op, b) => rep('compare', { a, op, b }),
  logic: (a, op, b) => rep('logic', { a, op, b }),
  not: (a) => rep('not', { a }),
  keyDown: (key) => rep('keyDown', { key }),
  keyPressed: (key) => rep('keyPressed', { key }),
  grounded: () => rep('grounded'),
  touching: (tag) => rep('touchingTag', { tag }),
  distance: (tag) => rep('distanceTo', { tag }),
  count: (tag) => rep('countTag', { tag }),
  sceneW: () => rep('sceneW'),
  sceneH: () => rep('sceneH'),
  axisH: () => rep('axisH'),
  axisV: () => rep('axisV'),
  clamp: (v, min, max) => rep('clampNum', { v, min, max }),
};

function script(event, blocks, extra = {}) {
  return { id: makeBlockId('s'), event, blocks, ...extra };
}

/* ------------------------------------------------------------------ */
/* Project skeleton                                                    */
/* ------------------------------------------------------------------ */

function baseProject(name, width = 960, height = 540) {
  return {
    format: 'blockforge-project',
    version: 1,
    id: uid('proj'),
    name,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    settings: {
      width,
      height,
      gravity: 1600,
      pixelPerfect: true,
      showFPS: false,
      debug: false,
      music: 'none',
      touch: true,
      smoothing: 'pixel',
      background: '#0b0f17',
      camera: { mode: 'fixed', tag: 'player', lerp: 0.12, zoom: 1 },
    },
    assets: { images: {}, sounds: {} },
    objectTypes: [],
    scenes: [],
    variables: [],
    gameScripts: [],
    startScene: '',
    blocksTarget: '__game__',
  };
}

function makeScene(name, width, height, bg = '#101826') {
  return { id: uid('scene'), name, width, height, bg, bgImage: '', objects: [] };
}

function place(scene, type, x, y, extra = {}) {
  const maxZ = scene.objects.reduce((m, o) => Math.max(m, o.z || 0), 0);
  const obj = {
    id: uid('obj'),
    type,
    x,
    y,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    visible: true,
    opacity: 1,
    z: maxZ + 1,
    ...extra,
  };
  scene.objects.push(obj);
  return obj;
}

function variable(name, value, label, show = false) {
  return { id: uid('var'), name, value, label: label || name, show };
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

function buildPlatformer(name = 'Платформер') {
  const p = baseProject(name, 960, 540);
  const imgPlayer = ensureSprite(p, 'player');
  const imgSlime = ensureSprite(p, 'slime');
  const imgCoin = ensureSprite(p, 'coin');
  const imgGround = ensureSprite(p, 'ground');
  const imgSpike = ensureSprite(p, 'spike');
  const imgGoal = ensureSprite(p, 'goal');
  p.settings.gravity = 1800;
  p.settings.music = 'adventure';
  p.settings.camera = { mode: 'follow', tag: 'player', lerp: 0.14, zoom: 1 };
  p.variables = [variable('score', 0, 'Очки', true)];

  const ground = {
    id: uid('type'), name: 'Земля', w: 64, h: 32, render: 'sprite', sprite: imgGround,
    shape: 'rect', color: '#6b4423', text: '', fontSize: 18, textColor: '#fff',
    tags: ['ground'], solid: true, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0.6, clamp: false, z: 0, scripts: [],
  };
  const player = {
    id: uid('type'), name: 'Игрок', w: 42, h: 56, render: 'sprite', sprite: imgPlayer,
    shape: 'rect', color: '#38bdf8', text: '', fontSize: 18, textColor: '#fff',
    tags: ['player'], solid: false, dynamic: true, gravityScale: 1, bounce: 0,
    friction: 0.75, clamp: false, z: 10,
    scripts: [
      script('update', [
        cmd('setVX', { x: R.math(R.axisH(), '*', 260) }),
        cmd('ifElse', {
          cond: R.logic(R.keyPressed('Space'), '&&', R.grounded()),
        }, {
          do: [
            cmd('jump', { force: 580 }),
            cmd('playSound', { sound: 'synth:jump', vol: 0.45 }),
          ],
          else: [],
        }),
        cmd('ifBlock', { cond: R.cmp(R.prop('y'), '>', R.math(R.sceneH(), '+', 360)) }, {
          do: [cmd('endLose', { text: R.text('Ты упал в пропасть!') })],
        }),
      ]),
      script('collide', [
        cmd('endLose', { text: R.text('Слизень тебя поймал!') }),
        cmd('shake', { force: 12, sec: 0.4 }),
      ], { tag: 'enemy' }),
      script('collide', [
        cmd('endLose', { text: R.text('Осторожно, шипы!') }),
        cmd('shake', { force: 10, sec: 0.3 }),
      ], { tag: 'spike' }),
      script('collide', [
        cmd('playSound', { sound: 'synth:win', vol: 0.8 }),
        cmd('flash', { color: '#ffffff' }),
        cmd('endWin', { text: R.text('Уровень пройден!') }),
      ], { tag: 'goal' }),
    ],
  };
  const coin = {
    id: uid('type'), name: 'Монета', w: 30, h: 30, render: 'sprite', sprite: imgCoin,
    shape: 'circle', color: '#fbbf24', text: '', fontSize: 18, textColor: '#fff',
    tags: ['coin'], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 6,
    scripts: [
      script('collide', [
        cmd('changeVar', { name: 'score', value: 1 }),
        cmd('playSound', { sound: 'synth:coin', vol: 0.55 }),
        cmd('burst', { color: '#fbbf24', n: 13 }),
        cmd('toast', { text: R.text('+1 монета'), sec: 0.7 }),
        cmd('destroySelf'),
      ], { tag: 'player' }),
      script('update', [cmd('rotateBy', { a: 2 })]),
    ],
  };
  const slime = {
    id: uid('type'), name: 'Слизень', w: 46, h: 42, render: 'sprite', sprite: imgSlime,
    shape: 'circle', color: '#34d399', text: '', fontSize: 18, textColor: '#fff',
    tags: ['enemy'], solid: false, dynamic: true, gravityScale: 1, bounce: 0,
    friction: 0.5, clamp: true, z: 8,
    scripts: [
      script('start', [cmd('setVX', { x: -55 })]),
      script('update', [
        cmd('ifBlock', { cond: R.cmp(R.prop('x'), '<', 34) }, {
          do: [cmd('setVX', { x: 60 })],
        }),
        cmd('ifBlock', { cond: R.cmp(R.prop('x'), '>', R.math(R.sceneW(), '-', 34)) }, {
          do: [cmd('setVX', { x: -60 })],
        }),
      ]),
    ],
  };
  const spike = {
    id: uid('type'), name: 'Шипы', w: 64, h: 30, render: 'sprite', sprite: imgSpike,
    shape: 'rect', color: '#94a3b8', text: '', fontSize: 18, textColor: '#fff',
    tags: ['spike'], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 5, scripts: [],
  };
  const goal = {
    id: uid('type'), name: 'Финиш', w: 48, h: 64, render: 'sprite', sprite: imgGoal,
    shape: 'rect', color: '#f43f5e', text: '', fontSize: 18, textColor: '#fff',
    tags: ['goal'], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 7, scripts: [],
  };
  p.objectTypes = [ground, player, coin, slime, spike, goal];

  const scene = makeScene('Уровень 1', 1280, 720, '#0f1a2b');
  place(scene, ground.id, 320, 700, { scaleX: 10, scaleY: 1, z: 0 });
  place(scene, ground.id, 960, 700, { scaleX: 10, scaleY: 1, z: 0 });
  place(scene, ground.id, 520, 470, { scaleX: 4, scaleY: 1, z: 0 });
  place(scene, ground.id, 920, 545, { scaleX: 4, scaleY: 1, z: 0 });
  place(scene, player.id, 110, 654, { z: 20 });
  place(scene, coin.id, 300, 648, { z: 6 });
  place(scene, coin.id, 520, 420, { z: 6 });
  place(scene, coin.id, 920, 495, { z: 6 });
  place(scene, coin.id, 1160, 648, { z: 6 });
  place(scene, slime.id, 680, 650, { z: 15 });
  place(scene, spike.id, 800, 669, { z: 5 });
  place(scene, goal.id, 1210, 650, { z: 7 });
  p.scenes = [scene];
  p.startScene = scene.id;
  p.gameScripts = [
    script('start', [cmd('toast', { text: R.text('← → двигайся, Пробел / A — прыжок'), sec: 3 })]),
    script('update', [
      cmd('ifBlock', { cond: R.cmp(R.varGet('score'), '>=', 4) }, {
        do: [cmd('endWin', { text: R.text('Все монеты собраны!') })],
      }),
    ]),
  ];
  return p;
}

function buildShooter(name = 'Космический шутер') {
  const p = baseProject(name, 960, 540);
  const imgShip = ensureSprite(p, 'ship');
  const imgAlien = ensureSprite(p, 'alien');
  const imgBullet = ensureSprite(p, 'bullet');
  const imgStar = ensureSprite(p, 'star');
  p.settings.gravity = 0;
  p.settings.music = 'space';
  p.settings.camera = { mode: 'fixed', tag: 'player', lerp: 0.12, zoom: 1 };
  p.variables = [variable('score', 0, 'Очки', true)];

  const player = {
    id: uid('type'), name: 'Корабль', w: 52, h: 52, render: 'sprite', sprite: imgShip,
    shape: 'rect', color: '#38bdf8', text: '', fontSize: 18, textColor: '#fff',
    tags: ['player'], solid: false, dynamic: true, gravityScale: 0, bounce: 0,
    friction: 0, clamp: true, z: 20,
    scripts: [
      script('update', [
        cmd('setVX', { x: R.math(R.axisH(), '*', 330) }),
        cmd('setVY', { y: R.math(R.axisV(), '*', 330) }),
      ]),
      script('key', [
        cmd('spawnAtSelf', { type: '' }),
      ], { key: 'Space' }),
    ],
  };
  const bullet = {
    id: uid('type'), name: 'Пуля', w: 14, h: 28, render: 'sprite', sprite: imgBullet,
    shape: 'rect', color: '#fde047', text: '', fontSize: 18, textColor: '#fff',
    tags: ['bullet'], solid: false, dynamic: true, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 18,
    scripts: [
      script('start', [cmd('setVY', { y: -720 })]),
      script('update', [
        cmd('ifBlock', { cond: R.cmp(R.prop('y'), '<', -40) }, { do: [cmd('destroySelf')] }),
      ]),
      script('collide', [cmd('destroySelf')], { tag: 'enemy' }),
    ],
  };
  const alien = {
    id: uid('type'), name: 'Пришелец', w: 52, h: 46, render: 'sprite', sprite: imgAlien,
    shape: 'circle', color: '#a855f7', text: '', fontSize: 18, textColor: '#fff',
    tags: ['enemy'], solid: false, dynamic: true, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 10,
    scripts: [
      script('start', [
        cmd('setVY', { y: 95 }),
        cmd('setVX', { x: R.random(-80, 80) }),
      ]),
      script('update', [
        cmd('ifBlock', { cond: R.cmp(R.prop('x'), '<', 30) }, {
          do: [cmd('setVX', { x: R.mathFn('abs', R.prop('vx')) })],
        }),
        cmd('ifBlock', { cond: R.cmp(R.prop('x'), '>', R.math(R.sceneW(), '-', 30)) }, {
          do: [cmd('setVX', { x: R.math(0, '-', R.mathFn('abs', R.prop('vx'))) })],
        }),
        cmd('ifBlock', { cond: R.cmp(R.prop('y'), '>', R.math(R.sceneH(), '+', 80)) }, {
          do: [cmd('destroySelf')],
        }),
      ]),
      script('collide', [
        cmd('changeVar', { name: 'score', value: 5 }),
        cmd('playSound', { sound: 'synth:explode', vol: 0.55 }),
        cmd('burst', { color: '#c084fc', n: 18 }),
        cmd('shake', { force: 5, sec: 0.18 }),
        cmd('destroySelf'),
      ], { tag: 'bullet' }),
    ],
  };
  const star = {
    id: uid('type'), name: 'Звезда', w: 18, h: 18, render: 'sprite', sprite: imgStar,
    shape: 'rect', color: '#fef9c3', text: '', fontSize: 18, textColor: '#fff',
    tags: ['decor'], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: -5, scripts: [],
  };
  p.objectTypes = [player, bullet, alien, star];

  const scene = makeScene('Космос', 960, 540, '#060a18');
  for (let i = 0; i < 46; i++) {
    place(scene, star.id, Math.random() * 960, Math.random() * 540, {
      scaleX: 0.5 + Math.random() * 0.8,
      scaleY: 0.5 + Math.random() * 0.8,
      opacity: 0.35 + Math.random() * 0.65,
      z: -5,
    });
  }
  place(scene, player.id, 480, 470, { z: 20 });
  for (let i = 0; i < 4; i++) {
    place(scene, alien.id, 110 + i * 240, 80 + (i % 2) * 40, { z: 10 });
  }
  p.scenes = [scene];
  p.startScene = scene.id;
  // Fill in the spawn block type after the type exists.
  const spawnBlock = player.scripts.find((s) => s.event === 'key')?.blocks?.[0];
  if (spawnBlock) spawnBlock.f.type = bullet.id;
  p.gameScripts = [
    script('start', [
      cmd('toast', { text: R.text('Двигайся стрелками, стреляй Пробелом / A'), sec: 3.2 }),
      cmd('cameraFollow', { tag: 'player' }),
    ]),
    script('timer', [
      cmd('spawn', {
        type: alien.id,
        x: R.random(70, R.math(R.sceneW(), '-', 70)),
        y: -50,
      }),
    ], { every: 1.15 }),
    script('update', [
      cmd('ifBlock', { cond: R.cmp(R.varGet('score'), '>=', 50) }, {
        do: [cmd('endWin', { text: R.text('Космос очищен!') })],
      }),
    ]),
  ];
  return p;
}

function buildTopDown(name = 'Вид сверху') {
  const p = baseProject(name, 960, 540);
  const imgPlayer = ensureSprite(p, 'player');
  const imgGem = ensureSprite(p, 'gem');
  const imgSlime = ensureSprite(p, 'slime');
  p.settings.gravity = 0;
  p.settings.music = 'calm';
  p.settings.camera = { mode: 'follow', tag: 'player', lerp: 0.12, zoom: 1 };
  p.variables = [variable('score', 0, 'Кристаллы', true)];

  const wall = {
    id: uid('type'), name: 'Стена', w: 160, h: 48, render: 'shape', sprite: '',
    shape: 'rect', color: '#334155', text: '', fontSize: 18, textColor: '#fff',
    tags: ['wall'], solid: true, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 2, scripts: [],
  };
  const player = {
    id: uid('type'), name: 'Игрок', w: 46, h: 46, render: 'sprite', sprite: imgPlayer,
    shape: 'circle', color: '#38bdf8', text: '', fontSize: 18, textColor: '#fff',
    tags: ['player'], solid: false, dynamic: true, gravityScale: 0, bounce: 0,
    friction: 0, clamp: true, z: 20,
    scripts: [
      script('update', [
        cmd('setVX', { x: R.math(R.axisH(), '*', 300) }),
        cmd('setVY', { y: R.math(R.axisV(), '*', 300) }),
      ]),
    ],
  };
  const gem = {
    id: uid('type'), name: 'Кристалл', w: 30, h: 42, render: 'sprite', sprite: imgGem,
    shape: 'rect', color: '#f472b6', text: '', fontSize: 18, textColor: '#fff',
    tags: ['gem'], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 8,
    scripts: [
      script('update', [cmd('rotateBy', { a: 1.8 })]),
      script('collide', [
        cmd('changeVar', { name: 'score', value: 1 }),
        cmd('playSound', { sound: 'synth:powerup', vol: 0.55 }),
        cmd('burst', { color: '#f472b6', n: 14 }),
        cmd('toast', { text: R.text('+1 кристалл'), sec: 0.7 }),
        cmd('destroySelf'),
      ], { tag: 'player' }),
    ],
  };
  const slime = {
    id: uid('type'), name: 'Слизень', w: 46, h: 42, render: 'sprite', sprite: imgSlime,
    shape: 'circle', color: '#34d399', text: '', fontSize: 18, textColor: '#fff',
    tags: ['enemy'], solid: false, dynamic: true, gravityScale: 0, bounce: 0,
    friction: 0, clamp: true, z: 12,
    scripts: [
      script('update', [cmd('moveTowardTag', { tag: 'player', speed: 95 })]),
      script('collide', [
        cmd('playSound', { sound: 'synth:hit', vol: 0.6 }),
        cmd('shake', { force: 11, sec: 0.35 }),
        cmd('endLose', { text: R.text('Слизень тебя поймал!') }),
      ], { tag: 'player' }),
    ],
  };
  p.objectTypes = [player, gem, slime, wall];

  const scene = makeScene('Арена', 1600, 900, '#0f1b2d');
  place(scene, player.id, 800, 450, { z: 20 });
  for (const [x, y] of [[320, 240], [1280, 260], [800, 720]]) {
    place(scene, gem.id, x, y, { z: 8 });
  }
  place(scene, slime.id, 280, 700, { z: 12 });
  place(scene, slime.id, 1320, 700, { z: 12 });
  place(scene, wall.id, 520, 450, { z: 2 });
  place(scene, wall.id, 1080, 450, { z: 2 });
  p.scenes = [scene];
  p.startScene = scene.id;
  p.gameScripts = [
    script('start', [cmd('toast', { text: R.text('Собери 3 кристалла. Двигайся стрелками или WASD'), sec: 3.2 })]),
    script('update', [
      cmd('ifBlock', { cond: R.cmp(R.varGet('score'), '>=', 3) }, {
        do: [cmd('endWin', { text: R.text('Все кристаллы собраны!') })],
      }),
    ]),
  ];
  return p;
}

function buildCoins(name = 'Собери монеты') {
  const p = baseProject(name, 960, 540);
  const imgPlayer = ensureSprite(p, 'player');
  const imgCoin = ensureSprite(p, 'coin');
  const imgGem = ensureSprite(p, 'gem');
  const imgSlime = ensureSprite(p, 'slime');
  p.settings.gravity = 0;
  p.settings.music = 'calm';
  p.settings.camera = { mode: 'fixed', tag: 'player', lerp: 0.12, zoom: 1 };
  p.variables = [
    variable('score', 0, 'Очки', true),
    variable('time', 60, 'Время', true),
  ];

  const player = {
    id: uid('type'), name: 'Игрок', w: 44, h: 44, render: 'sprite', sprite: imgPlayer,
    shape: 'circle', color: '#38bdf8', text: '', fontSize: 16, textColor: '#fff',
    tags: ['player'], solid: false, dynamic: true, gravityScale: 0, bounce: 0,
    friction: 0, clamp: true, z: 20,
    scripts: [
      script('update', [
        cmd('setVX', { x: R.math(R.axisH(), '*', 270) }),
        cmd('setVY', { y: R.math(R.axisV(), '*', 270) }),
      ]),
      script('collide', [
        cmd('playSound', { sound: 'synth:hit', vol: 0.6 }),
        cmd('shake', { force: 10, sec: 0.35 }),
        cmd('endLose', { text: R.text('Слизень догнал тебя!') }),
      ], { tag: 'enemy' }),
    ],
  };
  const coin = {
    id: uid('type'), name: 'Монета', w: 30, h: 30, render: 'sprite', sprite: imgCoin,
    shape: 'circle', color: '#fbbf24', text: '', fontSize: 18, textColor: '#fff',
    tags: ['coin'], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 8,
    scripts: [
      script('update', [cmd('rotateBy', { a: 2.5 })]),
      script('collide', [
        cmd('changeVar', { name: 'score', value: 1 }),
        cmd('playSound', { sound: 'synth:coin', vol: 0.5 }),
        cmd('burst', { color: '#fbbf24', n: 10 }),
        cmd('destroySelf'),
      ], { tag: 'player' }),
    ],
  };
  const gem = {
    id: uid('type'), name: 'Кристалл', w: 34, h: 44, render: 'sprite', sprite: imgGem,
    shape: 'rect', color: '#f472b6', text: '', fontSize: 18, textColor: '#fff',
    tags: ['gem'], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 9,
    scripts: [
      script('update', [cmd('rotateBy', { a: -1.5 })]),
      script('collide', [
        cmd('changeVar', { name: 'score', value: 5 }),
        cmd('playSound', { sound: 'synth:powerup', vol: 0.6 }),
        cmd('burst', { color: '#f472b6', n: 16 }),
        cmd('toast', { text: R.text('+5 очков!'), sec: 0.8 }),
        cmd('destroySelf'),
      ], { tag: 'player' }),
    ],
  };
  const slime = {
    id: uid('type'), name: 'Слизень', w: 46, h: 42, render: 'sprite', sprite: imgSlime,
    shape: 'circle', color: '#34d399', text: '', fontSize: 18, textColor: '#fff',
    tags: ['enemy'], solid: false, dynamic: true, gravityScale: 0, bounce: 0,
    friction: 0, clamp: true, z: 12,
    scripts: [
      script('start', [cmd('setVX', { x: 75 })]),
      script('update', [
        cmd('ifBlock', { cond: R.cmp(R.prop('x'), '<', 28) }, { do: [cmd('setVX', { x: 80 })] }),
        cmd('ifBlock', { cond: R.cmp(R.prop('x'), '>', R.math(R.sceneW(), '-', 28)) }, { do: [cmd('setVX', { x: -80 })] }),
      ]),
    ],
  };
  p.objectTypes = [player, coin, gem, slime];

  const scene = makeScene('Поле', 960, 540, '#10251d');
  place(scene, player.id, 480, 450, { z: 20 });
  const positions = [
    [120, 100], [300, 150], [500, 90], [720, 140], [850, 260],
    [160, 280], [380, 320], [610, 290], [800, 400], [250, 460],
    [540, 440], [900, 480], [80, 500], [680, 500],
  ];
  for (const [x, y] of positions) place(scene, coin.id, x, y, { z: 8 });
  place(scene, gem.id, 460, 240, { z: 9 });
  place(scene, gem.id, 830, 120, { z: 9 });
  place(scene, gem.id, 180, 400, { z: 9 });
  place(scene, slime.id, 650, 120, { z: 12 });
  place(scene, slime.id, 350, 470, { z: 12 });
  p.scenes = [scene];
  p.startScene = scene.id;
  p.gameScripts = [
    script('start', [cmd('toast', { text: R.text('Собери 20 очков за 60 секунд!'), sec: 3 })]),
    script('timer', [cmd('changeVar', { name: 'time', value: -1 })], { every: 1 }),
    script('update', [
      cmd('ifBlock', { cond: R.cmp(R.varGet('time'), '<=', 0) }, {
        do: [cmd('endLose', { text: R.text('Время вышло!') })],
      }),
      cmd('ifBlock', { cond: R.cmp(R.varGet('score'), '>=', 20) }, {
        do: [cmd('endWin', { text: R.text('Все сокровища собраны!') })],
      }),
    ]),
  ];
  return p;
}

function buildBlank(name = 'Свободная сцена') {
  const p = baseProject(name, 960, 540);
  p.settings.gravity = 0;
  p.settings.camera = { mode: 'fixed', tag: 'player', lerp: 0.12, zoom: 1 };
  const base = {
    id: uid('type'), name: 'Объект', w: 64, h: 64, render: 'shape', sprite: '',
    shape: 'rect', color: '#38bdf8', text: '', fontSize: 18, textColor: '#fff',
    tags: [], solid: false, dynamic: false, gravityScale: 0, bounce: 0,
    friction: 0, clamp: false, z: 1, scripts: [],
  };
  p.objectTypes = [base];
  const scene = makeScene('Сцена 1', 960, 540, '#101826');
  place(scene, base.id, 480, 270, { z: 1 });
  p.scenes = [scene];
  p.startScene = scene.id;
  p.gameScripts = [
    script('start', [cmd('toast', { text: R.text('Чистая сцена: добавьте свои объекты и правила'), sec: 2.6 })]),
  ];
  return p;
}

export const TEMPLATES = [
  {
    id: 'platformer',
    name: 'Платформер',
    icon: 'platform',
    tint: '#38bdf8',
    description: 'Прыжки, гравитация, монеты, враг, шипы и финиш. Камера следит за игроком.',
    build: () => buildPlatformer('Мой платформер'),
  },
  {
    id: 'topdown',
    name: 'Вид сверху',
    icon: 'arena',
    tint: '#2dd4bf',
    description: 'Свободное движение, камера за игроком, кристаллы и враги. Основа для RPG и аркад.',
    build: () => buildTopDown('Моя арена'),
  },
  {
    id: 'shooter',
    name: 'Космический шутер',
    icon: 'rocket',
    tint: '#c084fc',
    description: 'Движение, стрельба, бесконечные враги, очки, взрывы и экран победы.',
    build: () => buildShooter('Космический шутер'),
  },
  {
    id: 'coins',
    name: 'Собери монеты',
    icon: 'coin',
    tint: '#fbbf24',
    description: 'Вид сверху, таймер, кристаллы, опасные слизни и HUD с результатом.',
    build: () => buildCoins('Охота за монетами'),
  },
  {
    id: 'blank',
    name: 'Свободная сцена',
    icon: 'sparkles',
    tint: '#34d399',
    description: 'Сцена без жанровых правил и один нейтральный объект. Любой жанр: кликер, головоломка, история, песочница.',
    build: () => buildBlank('Свободная сцена'),
  },
];

export function createProjectFromTemplate(templateId = 'blank', name) {
  const template = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES.find((t) => t.id === 'blank') || TEMPLATES[TEMPLATES.length - 1];
  const project = template.build();
  if (name && name.trim()) project.name = name.trim();
  project.template = template.id;
  project.updatedAt = Date.now();
  return project;
}

export function createEmptyProject(name = 'Новая игра', width = 960, height = 540) {
  const p = baseProject(name, width, height);
  p.settings.gravity = 0;
  const scene = makeScene('Сцена 1', width, height, '#101826');
  p.scenes = [scene];
  p.startScene = scene.id;
  return p;
}
