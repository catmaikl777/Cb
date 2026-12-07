/* Block definitions: UI metadata + JavaScript code generation. */

export const CATEGORIES = [
  { id: 'motion', name: 'Движение' },
  { id: 'props', name: 'Свойства' },
  { id: 'physics', name: 'Физика' },
  { id: 'looks', name: 'Вид' },
  { id: 'control', name: 'Управление' },
  { id: 'input', name: 'Ввод' },
  { id: 'sound', name: 'Звук' },
  { id: 'objects', name: 'Объекты' },
  { id: 'effects', name: 'Эффекты' },
  { id: 'variables', name: 'Переменные' },
  { id: 'math', name: 'Математика' },
  { id: 'scene', name: 'Игра и сцена' },
];

export const CATEGORY_NAMES = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));

export const KEYS = [
  { value: 'ArrowLeft', label: '← влево' },
  { value: 'ArrowRight', label: '→ вправо' },
  { value: 'ArrowUp', label: '↑ вверх' },
  { value: 'ArrowDown', label: '↓ вниз' },
  { value: 'Space', label: 'Пробел' },
  { value: 'Enter', label: 'Enter' },
  { value: 'KeyA', label: 'A' },
  { value: 'KeyD', label: 'D' },
  { value: 'KeyW', label: 'W' },
  { value: 'KeyS', label: 'S' },
  { value: 'KeyZ', label: 'Z' },
  { value: 'KeyX', label: 'X' },
  { value: 'KeyJ', label: 'J' },
  { value: 'KeyK', label: 'K' },
  { value: 'Digit1', label: '1' },
  { value: 'Digit2', label: '2' },
  { value: 'Digit3', label: '3' },
];

export const KEY_LABELS = Object.fromEntries(KEYS.map((k) => [k.value, k.label]));

export const PROPERTIES = [
  { value: 'x', label: 'x (координата)' },
  { value: 'y', label: 'y (координата)' },
  { value: 'vx', label: 'скорость X' },
  { value: 'vy', label: 'скорость Y' },
  { value: 'speed', label: 'скорость' },
  { value: 'rotation', label: 'поворот' },
  { value: 'width', label: 'ширина' },
  { value: 'height', label: 'высота' },
  { value: 'opacity', label: 'прозрачность' },
  { value: 'visible', label: 'видимость' },
  { value: 'grounded', label: 'на земле' },
  { value: 'z', label: 'слой' },
];

const WRITABLE_PROPERTIES = [
  ['x', 'x (координата)'],
  ['y', 'y (координата)'],
  ['vx', 'скорость X'],
  ['vy', 'скорость Y'],
  ['rotation', 'поворот'],
  ['width', 'ширина'],
  ['height', 'высота'],
  ['opacity', 'прозрачность'],
  ['visible', 'видимость'],
  ['z', 'слой'],
];

const NUMERIC_PROPERTIES = WRITABLE_PROPERTIES.filter(([value]) => value !== 'visible');

export const SOUND_PRESETS = [
  { value: 'synth:coin', label: 'Синтез: монета' },
  { value: 'synth:jump', label: 'Синтез: прыжок' },
  { value: 'synth:shoot', label: 'Синтез: выстрел' },
  { value: 'synth:hit', label: 'Синтез: удар' },
  { value: 'synth:explode', label: 'Синтез: взрыв' },
  { value: 'synth:powerup', label: 'Синтез: бонус' },
  { value: 'synth:click', label: 'Синтез: клик' },
  { value: 'synth:win', label: 'Синтез: победа' },
  { value: 'synth:lose', label: 'Синтез: поражение' },
  { value: 'synth:blip', label: 'Синтез: блип' },
];

export const EVENT_DEFS = {
  start: {
    label: 'когда игра начнётся',
    hint: 'Один раз при запуске сцены',
    icon: '<path d="M8 5v14l11-7z"/>',
    fields: [],
  },
  update: {
    label: 'каждый кадр',
    hint: 'Выполняется постоянно',
    icon: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    fields: [],
  },
  key: {
    label: 'когда нажата',
    hint: 'Клавиша или кнопка на экране',
    icon: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>',
    fields: [{ key: 'key', type: 'key', default: 'Space' }],
  },
  tap: {
    label: 'когда тапнули',
    hint: 'Игрок нажал на объект',
    icon: '<path d="M9 11V4a2 2 0 0 1 4 0v7"/><path d="M13 11V6a2 2 0 0 1 4 0v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-2"/>',
    fields: [],
  },
  collide: {
    label: 'когда столкнулся с',
    hint: 'Пересечение с объектом по тегу',
    icon: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
    fields: [{ key: 'tag', type: 'select', source: 'tags', default: '*' }],
  },
  timer: {
    label: 'каждые',
    hint: 'Повторяющееся действие',
    icon: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
    fields: [{ key: 'every', type: 'number', default: 1, min: 0.1, step: 0.1 }],
  },
  pointerdown: {
    label: 'когда касание началось',
    hint: 'Тап или клик в любом месте игры',
    icon: '<path d="M9 11V4a2 2 0 0 1 4 0v7"/><path d="M13 11V6a2 2 0 0 1 4 0v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-2"/>',
    fields: [],
  },
  pointerup: {
    label: 'когда касание отпустили',
    hint: 'Палец или мышь отпущены',
    icon: '<path d="M9 11V4a2 2 0 0 1 4 0v7"/><path d="M13 11V6a2 2 0 0 1 4 0v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-2"/><path d="m4 4 16 16"/>',
    fields: [],
  },
  pointermove: {
    label: 'когда палец двигается',
    hint: 'Движение пальца или мыши',
    icon: '<path d="M9 11V4a2 2 0 0 1 4 0v7"/><path d="M13 11V6a2 2 0 0 1 4 0v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-2"/><path d="M3 12h4m10 0h4"/>',
    fields: [],
  },
};

const num = (v) => `(${Number(v) || 0})`;
const str = (v) => JSON.stringify(String(v ?? ''));

function setPropertyCode(prop, value, add = false) {
  const v = value;
  switch (prop) {
    case 'x': return add ? `obj.x += ${v};` : `obj.x = ${v};`;
    case 'y': return add ? `obj.y += ${v};` : `obj.y = ${v};`;
    case 'vx': return add ? `obj.vx += ${v};` : `obj.vx = ${v};`;
    case 'vy': return add ? `obj.vy += ${v};` : `obj.vy = ${v};`;
    case 'rotation': return add ? `obj.rotation += ${v};` : `obj.rotation = ${v};`;
    case 'width': return add ? `obj.w = Math.max(1, obj.w + ${v});` : `obj.w = Math.max(1, ${v});`;
    case 'height': return add ? `obj.h = Math.max(1, obj.h + ${v});` : `obj.h = Math.max(1, ${v});`;
    case 'opacity': return add ? `obj.opacity = Math.max(0, Math.min(1, obj.opacity + ${v}));` : `obj.opacity = Math.max(0, Math.min(1, ${v}));`;
    case 'visible': return `obj.visible = Boolean(${v});`;
    case 'z': return add ? `obj.z += ${v};` : `obj.z = ${v};`;
    default: return '';
  }
}

/* ------------------------------------------------------------------ */
/* Commands                                                            */
/* ------------------------------------------------------------------ */

export const COMMANDS = {
  /* --- motion --- */
  setPos: {
    cat: 'motion', label: 'переместить в x: {x} y: {y}',
    fields: [{ key: 'x', type: 'expr', default: 0 }, { key: 'y', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.x = ${C.expr(b.f.x)}; obj.y = ${C.expr(b.f.y)};`,
  },
  setX: {
    cat: 'motion', label: 'задать x: {x}',
    fields: [{ key: 'x', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.x = ${C.expr(b.f.x)};`,
  },
  setY: {
    cat: 'motion', label: 'задать y: {y}',
    fields: [{ key: 'y', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.y = ${C.expr(b.f.y)};`,
  },
  moveBy: {
    cat: 'motion', label: 'сместить на x: {x} y: {y}',
    fields: [{ key: 'x', type: 'expr', default: 0 }, { key: 'y', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.x += ${C.expr(b.f.x)}; obj.y += ${C.expr(b.f.y)};`,
  },
  setVX: {
    cat: 'motion', label: 'скорость X = {x}',
    fields: [{ key: 'x', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.vx = ${C.expr(b.f.x)};`,
  },
  setVY: {
    cat: 'motion', label: 'скорость Y = {y}',
    fields: [{ key: 'y', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.vy = ${C.expr(b.f.y)};`,
  },
  setVel: {
    cat: 'motion', label: 'скорость = x: {x} y: {y}',
    fields: [{ key: 'x', type: 'expr', default: 0 }, { key: 'y', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.vx = ${C.expr(b.f.x)}; obj.vy = ${C.expr(b.f.y)};`,
  },
  addVX: {
    cat: 'motion', label: 'добавить к скорости X {x}',
    fields: [{ key: 'x', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.vx += ${C.expr(b.f.x)};`,
  },
  addVY: {
    cat: 'motion', label: 'добавить к скорости Y {y}',
    fields: [{ key: 'y', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.vy += ${C.expr(b.f.y)};`,
  },
  jump: {
    cat: 'motion', label: 'прыгнуть с силой {force}',
    fields: [{ key: 'force', type: 'expr', default: 520 }],
    gen: (b, C) => `obj.vy = -Math.abs(${C.expr(b.f.force)});`,
  },
  rotateSet: {
    cat: 'motion', label: 'поворот = {a}°',
    fields: [{ key: 'a', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.rotation = ${C.expr(b.f.a)};`,
  },
  rotateBy: {
    cat: 'motion', label: 'повернуть на {a}°',
    fields: [{ key: 'a', type: 'expr', default: 15 }],
    gen: (b, C) => `obj.rotation += ${C.expr(b.f.a)};`,
  },
  scaleSet: {
    cat: 'motion', label: 'масштаб = {s}',
    fields: [{ key: 's', type: 'expr', default: 1 }],
    gen: (b, C) => `obj.scaleX = obj.scaleY = ${C.expr(b.f.s)};`,
  },
  facePointer: {
    cat: 'motion', label: 'смотреть на палец',
    fields: [],
    gen: () => `obj.rotation = Math.atan2(input.py - obj.y, input.px - obj.x) * 180 / Math.PI;`,
  },
  setSpeedAngle: {
    cat: 'motion', label: 'скорость {speed} под углом {angle}°',
    fields: [{ key: 'speed', type: 'expr', default: 220 }, { key: 'angle', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.vx = helpers.cosDeg(${C.expr(b.f.angle)}) * ${C.expr(b.f.speed)}; obj.vy = helpers.sinDeg(${C.expr(b.f.angle)}) * ${C.expr(b.f.speed)};`,
  },
  moveTowardPointer: {
    cat: 'motion', label: 'двигаться к пальцу со скоростью {speed}',
    fields: [{ key: 'speed', type: 'expr', default: 240 }],
    gen: (b, C) => `{ const _dx = input.px - obj.x; const _dy = input.py - obj.y; const _d = Math.hypot(_dx, _dy); if (_d > 2) { const _s = ${C.expr(b.f.speed)}; obj.vx = _dx / _d * _s; obj.vy = _dy / _d * _s; } else { obj.vx = 0; obj.vy = 0; } }`,
  },
  moveTowardTag: {
    cat: 'motion', label: 'двигаться к тегу {tag} со скоростью {speed}',
    fields: [
      { key: 'tag', type: 'select', source: 'tags', default: 'player' },
      { key: 'speed', type: 'expr', default: 120 },
    ],
    gen: (b, C) => `{ const _target = game.findTag(${str(b.f.tag)}); if (_target && _target !== obj) { const _dx = _target.x - obj.x; const _dy = _target.y - obj.y; const _d = Math.hypot(_dx, _dy) || 1; const _s = ${C.expr(b.f.speed)}; obj.vx = _dx / _d * _s; obj.vy = _dy / _d * _s; } else { obj.vx = 0; obj.vy = 0; } }`,
  },
  followPointer: {
    cat: 'motion', label: 'телепортировать к пальцу',
    fields: [],
    gen: () => 'obj.x = input.px; obj.y = input.py;',
  },

  /* --- properties --- */
  setProp: {
    cat: 'props', label: 'свойство {prop} = {value}',
    fields: [
      { key: 'prop', type: 'select', options: WRITABLE_PROPERTIES, default: 'vx' },
      { key: 'value', type: 'expr', default: 0 },
    ],
    gen: (b, C) => setPropertyCode(b.f.prop, C.expr(b.f.value)),
  },
  changeProp: {
    cat: 'props', label: 'изменить {prop} на {value}',
    fields: [
      { key: 'prop', type: 'select', options: NUMERIC_PROPERTIES, default: 'x' },
      { key: 'value', type: 'expr', default: 1 },
    ],
    gen: (b, C) => setPropertyCode(b.f.prop, C.expr(b.f.value), true),
  },

  /* --- physics --- */
  setGravityScale: {
    cat: 'physics', label: 'гравитация объекта = {g}',
    fields: [{ key: 'g', type: 'expr', default: 1 }],
    gen: (b, C) => `obj.gravityScale = ${C.expr(b.f.g)};`,
  },
  setBounce: {
    cat: 'physics', label: 'упругость = {v}',
    fields: [{ key: 'v', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.bounce = ${C.expr(b.f.v)};`,
  },
  setFriction: {
    cat: 'physics', label: 'трение = {v}',
    fields: [{ key: 'v', type: 'expr', default: 0.2 }],
    gen: (b, C) => `obj.friction = ${C.expr(b.f.v)};`,
  },
  setSolid: {
    cat: 'physics', label: 'твёрдый объект: {v}',
    fields: [{ key: 'v', type: 'bool', default: true }],
    gen: (b) => `obj.solid = ${b.f.v ? 'true' : 'false'};`,
  },
  setDynamic: {
    cat: 'physics', label: 'физика объекта: {v}',
    fields: [{ key: 'v', type: 'bool', default: true }],
    gen: (b) => `obj.dynamic = ${b.f.v ? 'true' : 'false'};`,
  },
  setClamp: {
    cat: 'physics', label: 'не выходить за сцену: {v}',
    fields: [{ key: 'v', type: 'bool', default: true }],
    gen: (b) => `obj.clamp = ${b.f.v ? 'true' : 'false'};`,
  },
  stopMotion: {
    cat: 'physics', label: 'остановить движение',
    fields: [],
    gen: () => 'obj.vx = 0; obj.vy = 0;',
  },

  /* --- looks --- */
  setVisible: {
    cat: 'looks', label: 'показывать: {v}',
    fields: [{ key: 'v', type: 'bool', default: true }],
    gen: (b) => `obj.visible = ${b.f.v ? 'true' : 'false'};`,
  },
  toggleVisible: {
    cat: 'looks', label: 'переключить видимость',
    fields: [],
    gen: () => 'obj.visible = !obj.visible;',
  },
  setOpacity: {
    cat: 'looks', label: 'прозрачность = {v}',
    fields: [{ key: 'v', type: 'expr', default: 1 }],
    gen: (b, C) => `obj.opacity = Math.max(0, Math.min(1, ${C.expr(b.f.v)}));`,
  },
  setSize: {
    cat: 'looks', label: 'размер = {w} × {h}',
    fields: [{ key: 'w', type: 'expr', default: 32 }, { key: 'h', type: 'expr', default: 32 }],
    gen: (b, C) => `obj.w = Math.max(1, ${C.expr(b.f.w)}); obj.h = Math.max(1, ${C.expr(b.f.h)});`,
  },
  setSprite: {
    cat: 'looks', label: 'спрайт: {sprite}',
    fields: [{ key: 'sprite', type: 'select', source: 'sprites', default: '' }],
    gen: (b) => `obj.sprite = ${str(b.f.sprite)};`,
  },
  setColor: {
    cat: 'looks', label: 'цвет: {color}',
    fields: [{ key: 'color', type: 'color', default: '#38bdf8' }],
    gen: (b) => `obj.color = ${str(b.f.color)};`,
  },
  setText: {
    cat: 'looks', label: 'текст = {text}',
    fields: [{ key: 'text', type: 'expr', default: 'Привет' }],
    gen: (b, C) => `obj.text = String(${C.expr(b.f.text)});`,
  },
  setZ: {
    cat: 'looks', label: 'слой = {z}',
    fields: [{ key: 'z', type: 'expr', default: 0 }],
    gen: (b, C) => `obj.z = ${C.expr(b.f.z)};`,
  },
  bringFront: {
    cat: 'looks', label: 'на передний план',
    fields: [],
    gen: () => 'obj.z = game.topZ() + 1;',
  },
  sendBack: {
    cat: 'looks', label: 'на задний план',
    fields: [],
    gen: () => 'obj.z = game.bottomZ() - 1;',
  },

  /* --- control --- */
  wait: {
    cat: 'control', label: 'ждать {sec} сек',
    fields: [{ key: 'sec', type: 'expr', default: 1 }],
    gen: (b, C) => `yield { wait: Math.max(0, ${C.expr(b.f.sec)}) };`,
  },
  ifBlock: {
    cat: 'control', label: 'если {cond}', cBody: true,
    fields: [{ key: 'cond', type: 'expr', kind: 'bool', default: 1 }],
    gen: (b, C) => `if (${C.expr(b.f.cond)}) {\n${C.body(b.c?.do)}\n}`,
  },
  ifElse: {
    cat: 'control', label: 'если {cond}', cBody: true, cElse: true,
    fields: [{ key: 'cond', type: 'expr', kind: 'bool', default: 1 }],
    gen: (b, C) => `if (${C.expr(b.f.cond)}) {\n${C.body(b.c?.do)}\n} else {\n${C.body(b.c?.else)}\n}`,
  },
  repeat: {
    cat: 'control', label: 'повторить {n} раз', cBody: true,
    fields: [{ key: 'n', type: 'expr', default: 3 }],
    gen: (b, C) => `{ const _n = Math.max(0, Math.floor(${C.expr(b.f.n)})); for (let _i = 0; _i < _n && _i < 100000; _i++) {\n${C.body(b.c?.do)}\n} }`,
  },
  whileBlock: {
    cat: 'control', label: 'пока {cond}', cBody: true,
    fields: [{ key: 'cond', type: 'expr', kind: 'bool', default: 1 }],
    gen: (b, C) => `{ let _guard = 0; while ((${C.expr(b.f.cond)}) && _guard++ < 10000) {\n${C.body(b.c?.do)}\n} }`,
  },
  stopScript: {
    cat: 'control', label: 'остановить этот скрипт',
    fields: [],
    gen: () => 'return;',
  },

  /* --- input --- */
  setTouchControls: {
    cat: 'input', label: 'экранные кнопки: {v}',
    fields: [{ key: 'v', type: 'bool', default: true }],
    gen: (b) => `game.setTouchControls(${b.f.v ? 'true' : 'false'});`,
  },
  setJoystick: {
    cat: 'input', label: 'показывать джойстик: {v}',
    fields: [{ key: 'v', type: 'bool', default: true }],
    gen: (b) => `game.setJoystick(${b.f.v ? 'true' : 'false'});`,
  },

  /* --- sound --- */
  playSound: {
    cat: 'sound', label: 'играть звук {sound} громко {vol}',
    fields: [
      { key: 'sound', type: 'select', source: 'sounds', default: 'synth:coin' },
      { key: 'vol', type: 'expr', default: 1 },
    ],
    gen: (b, C) => `game.audio.play(${str(b.f.sound)}, ${C.expr(b.f.vol)});`,
  },
  stopSounds: {
    cat: 'sound', label: 'остановить все звуки',
    fields: [],
    gen: () => 'game.audio.stopAll();',
  },
  playMusic: {
    cat: 'sound', label: 'музыка: {preset}',
    fields: [{ key: 'preset', type: 'select', options: [['none', 'выключить'], ['adventure', 'приключение'], ['space', 'космос'], ['calm', 'спокойная']], default: 'adventure' }],
    gen: (b) => `game.audio.setMusic(${str(b.f.preset)});`,
  },

  /* --- objects --- */
  spawn: {
    cat: 'objects', label: 'создать {type} в x: {x} y: {y}',
    fields: [
      { key: 'type', type: 'select', source: 'types', default: '' },
      { key: 'x', type: 'expr', default: 0 },
      { key: 'y', type: 'expr', default: 0 },
    ],
    gen: (b, C) => `game.spawn(${str(b.f.type)}, ${C.expr(b.f.x)}, ${C.expr(b.f.y)});`,
  },
  spawnAtSelf: {
    cat: 'objects', label: 'создать {type} на себе',
    fields: [{ key: 'type', type: 'select', source: 'types', default: '' }],
    gen: (b) => `game.spawn(${str(b.f.type)}, obj.x, obj.y);`,
  },
  spawnAtPointer: {
    cat: 'objects', label: 'создать {type} у пальца',
    fields: [{ key: 'type', type: 'select', source: 'types', default: '' }],
    gen: (b) => `game.spawn(${str(b.f.type)}, input.px, input.py);`,
  },
  cloneSelf: {
    cat: 'objects', label: 'создать копию себя',
    fields: [],
    gen: () => `game.spawn(obj.typeId, obj.x, obj.y);`,
  },
  destroySelf: {
    cat: 'objects', label: 'удалить себя',
    fields: [],
    gen: () => 'game.destroy(obj); return;',
  },
  destroyTag: {
    cat: 'objects', label: 'удалить всех с тегом {tag}',
    fields: [{ key: 'tag', type: 'select', source: 'tags', default: '*' }],
    gen: (b) => `game.destroyTag(${str(b.f.tag)});`,
  },

  /* --- effects --- */
  burst: {
    cat: 'effects', label: 'взрыв частиц {color} × {n}',
    fields: [
      { key: 'color', type: 'color', default: '#fbbf24' },
      { key: 'n', type: 'expr', default: 14 },
    ],
    gen: (b, C) => `game.fx.burst(obj.x, obj.y, ${str(b.f.color)}, Math.floor(${C.expr(b.f.n)}));`,
  },
  burstAt: {
    cat: 'effects', label: 'частицы в x: {x} y: {y} цвет {color} × {n}',
    fields: [
      { key: 'x', type: 'expr', default: 0 },
      { key: 'y', type: 'expr', default: 0 },
      { key: 'color', type: 'color', default: '#38bdf8' },
      { key: 'n', type: 'expr', default: 10 },
    ],
    gen: (b, C) => `game.fx.burst(${C.expr(b.f.x)}, ${C.expr(b.f.y)}, ${str(b.f.color)}, Math.floor(${C.expr(b.f.n)}));`,
  },
  flash: {
    cat: 'effects', label: 'вспышка {color}',
    fields: [{ key: 'color', type: 'color', default: '#ffffff' }],
    gen: (b) => `game.fx.flash(${str(b.f.color)});`,
  },
  shake: {
    cat: 'effects', label: 'тряска камеры {force} на {sec} сек',
    fields: [
      { key: 'force', type: 'expr', default: 8 },
      { key: 'sec', type: 'expr', default: 0.3 },
    ],
    gen: (b, C) => `game.camera.shake(${C.expr(b.f.force)}, ${C.expr(b.f.sec)});`,
  },
  toast: {
    cat: 'effects', label: 'сообщение {text} на {sec} сек',
    fields: [
      { key: 'text', type: 'expr', default: 'Привет!' },
      { key: 'sec', type: 'expr', default: 2 },
    ],
    gen: (b, C) => `game.toast(String(${C.expr(b.f.text)}), ${C.expr(b.f.sec)});`,
  },

  /* --- variables --- */
  setVar: {
    cat: 'variables', label: 'переменная {name} = {value}',
    fields: [
      { key: 'name', type: 'select', source: 'vars', default: 'score' },
      { key: 'value', type: 'expr', default: 0 },
    ],
    gen: (b, C) => `game.vars[${str(b.f.name)}] = ${C.expr(b.f.value)};`,
  },
  changeVar: {
    cat: 'variables', label: 'изменить {name} на {value}',
    fields: [
      { key: 'name', type: 'select', source: 'vars', default: 'score' },
      { key: 'value', type: 'expr', default: 1 },
    ],
    gen: (b, C) => `game.vars[${str(b.f.name)}] = (Number(game.vars[${str(b.f.name)}]) || 0) + ${C.expr(b.f.value)};`,
  },

  /* --- scene / game --- */
  loadScene: {
    cat: 'scene', label: 'перейти на сцену {scene}',
    fields: [{ key: 'scene', type: 'select', source: 'scenes', default: '' }],
    gen: (b) => `game.loadScene(${str(b.f.scene)}); return;`,
  },
  restartScene: {
    cat: 'scene', label: 'перезапустить сцену',
    fields: [],
    gen: () => 'game.restartScene(); return;',
  },
  setBackground: {
    cat: 'scene', label: 'фон сцены {color}',
    fields: [{ key: 'color', type: 'color', default: '#101826' }],
    gen: (b) => `game.setBackground(${str(b.f.color)});`,
  },
  setGravity: {
    cat: 'scene', label: 'гравитация мира = {g}',
    fields: [{ key: 'g', type: 'expr', default: 1600 }],
    gen: (b, C) => `game.gravity = ${C.expr(b.f.g)};`,
  },
  cameraFollow: {
    cat: 'scene', label: 'камера следит за тегом {tag}',
    fields: [{ key: 'tag', type: 'select', source: 'tags', default: 'player' }],
    gen: (b) => `game.camera.follow(${str(b.f.tag)});`,
  },
  cameraStop: {
    cat: 'scene', label: 'камера остановилась',
    fields: [],
    gen: () => `game.camera.mode = 'fixed';`,
  },
  cameraZoom: {
    cat: 'scene', label: 'масштаб камеры = {z}',
    fields: [{ key: 'z', type: 'expr', default: 1 }],
    gen: (b, C) => `game.camera.zoom = Math.max(0.2, Math.min(4, ${C.expr(b.f.z)}));`,
  },
  endWin: {
    cat: 'scene', label: 'победа! {text}',
    fields: [{ key: 'text', type: 'expr', default: 'Уровень пройден!' }],
    gen: (b, C) => `game.end(true, String(${C.expr(b.f.text)})); return;`,
  },
  endLose: {
    cat: 'scene', label: 'поражение {text}',
    fields: [{ key: 'text', type: 'expr', default: 'Игра окончена' }],
    gen: (b, C) => `game.end(false, String(${C.expr(b.f.text)})); return;`,
  },
  pauseGame: {
    cat: 'scene', label: 'поставить игру на паузу',
    fields: [],
    gen: () => 'game.pause(true);',
  },
  log: {
    cat: 'scene', label: 'вывести в консоль {text}',
    fields: [{ key: 'text', type: 'expr', default: 'отладка' }],
    gen: (b, C) => `game.log(String(${C.expr(b.f.text)}));`,
  },
};

/* ------------------------------------------------------------------ */
/* Reporters                                                           */
/* ------------------------------------------------------------------ */

const mathOps = [
  ['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷'], ['%', 'остаток'],
];

const compareOps = [
  ['>', '>'], ['<', '<'], ['>=', '≥'], ['<=', '≤'], ['==', '='], ['!=', '≠'],
];

export const REPORTERS = {
  num: {
    cat: 'math', label: '{value}', fields: [{ key: 'value', type: 'number', default: 1, step: 0.1 }],
    gen: (b) => num(b.f.value),
  },
  text: {
    cat: 'math', label: '{value}', fields: [{ key: 'value', type: 'text', default: 'текст' }],
    gen: (b) => str(b.f.value),
  },
  varGet: {
    cat: 'variables', label: 'переменная {name}',
    fields: [{ key: 'name', type: 'select', source: 'vars', default: 'score' }],
    gen: (b) => `(Number(game.vars[${str(b.f.name)}]) || 0)`,
  },
  prop: {
    cat: 'motion', label: '{prop}',
    fields: [{ key: 'prop', type: 'select', options: PROPERTIES.map((p) => [p.value, p.label]), default: 'x' }],
    gen: (b) => {
      const p = b.f.prop;
      if (p === 'width') return '(obj.w)';
      if (p === 'height') return '(obj.h)';
      if (p === 'speed') return 'Math.hypot(obj.vx, obj.vy)';
      if (p === 'visible') return '(obj.visible ? 1 : 0)';
      if (p === 'grounded') return '(obj.grounded ? 1 : 0)';
      if (p === 'rotation') return '(obj.rotation)';
      if (p === 'opacity') return '(obj.opacity)';
      if (p === 'z') return '(obj.z)';
      return `(obj.${p} || 0)`;
    },
  },
  random: {
    cat: 'math', label: 'случайное от {a} до {b}',
    fields: [{ key: 'a', type: 'expr', default: 0 }, { key: 'b', type: 'expr', default: 10 }],
    gen: (b, C) => `helpers.rand(${C.expr(b.f.a)}, ${C.expr(b.f.b)})`,
  },
  mathOp: {
    cat: 'math', label: '{a} {op} {b}',
    fields: [
      { key: 'a', type: 'expr', default: 1 },
      { key: 'op', type: 'select', options: mathOps, default: '+' },
      { key: 'b', type: 'expr', default: 1 },
    ],
    gen: (b, C) => `(${C.expr(b.f.a)} ${b.f.op === '%' ? '%' : b.f.op} ${C.expr(b.f.b)})`,
  },
  mathFn: {
    cat: 'math', label: '{fn} от {a}',
    fields: [
      { key: 'fn', type: 'select', options: [['abs', 'модуль'], ['round', 'округлить'], ['floor', 'вниз'], ['ceil', 'вверх'], ['sqrt', 'корень'], ['sin', 'sin°'], ['cos', 'cos°'], ['tan', 'tan°'], ['sign', 'знак']], default: 'abs' },
      { key: 'a', type: 'expr', default: 1 },
    ],
    gen: (b, C) => {
      const fn = b.f.fn;
      if (fn === 'sin') return `helpers.sinDeg(${C.expr(b.f.a)})`;
      if (fn === 'cos') return `helpers.cosDeg(${C.expr(b.f.a)})`;
      if (fn === 'tan') return `helpers.tanDeg(${C.expr(b.f.a)})`;
      if (fn === 'sign') return `Math.sign(${C.expr(b.f.a)})`;
      return `Math.${fn}(${C.expr(b.f.a)})`;
    },
  },
  mathPair: {
    cat: 'math', label: '{fn} из {a} и {b}',
    fields: [
      { key: 'fn', type: 'select', options: [['min', 'минимум'], ['max', 'максимум']], default: 'min' },
      { key: 'a', type: 'expr', default: 0 },
      { key: 'b', type: 'expr', default: 1 },
    ],
    gen: (b, C) => `Math.${b.f.fn}(${C.expr(b.f.a)}, ${C.expr(b.f.b)})`,
  },
  clampNum: {
    cat: 'math', label: 'ограничить {v} от {min} до {max}',
    fields: [
      { key: 'v', type: 'expr', default: 0 },
      { key: 'min', type: 'expr', default: 0 },
      { key: 'max', type: 'expr', default: 100 },
    ],
    gen: (b, C) => `helpers.clamp(${C.expr(b.f.v)}, ${C.expr(b.f.min)}, ${C.expr(b.f.max)})`,
  },
  compare: {
    cat: 'math', label: '{a} {op} {b}',
    fields: [
      { key: 'a', type: 'expr', default: 0 },
      { key: 'op', type: 'select', options: compareOps, default: '>' },
      { key: 'b', type: 'expr', default: 0 },
    ],
    gen: (b, C) => `(${C.expr(b.f.a)} ${b.f.op} ${C.expr(b.f.b)})`,
  },
  logic: {
    cat: 'math', label: '{a} {op} {b}',
    fields: [
      { key: 'a', type: 'expr', kind: 'bool', default: 1 },
      { key: 'op', type: 'select', options: [['&&', 'и'], ['||', 'или']], default: '&&' },
      { key: 'b', type: 'expr', kind: 'bool', default: 1 },
    ],
    gen: (b, C) => `((${C.expr(b.f.a)}) ${b.f.op} (${C.expr(b.f.b)}))`,
  },
  not: {
    cat: 'math', label: 'не {a}',
    fields: [{ key: 'a', type: 'expr', kind: 'bool', default: 1 }],
    gen: (b, C) => `(!(${C.expr(b.f.a)}))`,
  },
  keyDown: {
    cat: 'input', label: 'клавиша {key} зажата',
    fields: [{ key: 'key', type: 'key', default: 'ArrowRight' }],
    gen: (b) => `(input.down(${str(b.f.key)}) ? 1 : 0)`,
  },
  keyPressed: {
    cat: 'input', label: 'клавиша {key} только что нажата',
    fields: [{ key: 'key', type: 'key', default: 'Space' }],
    gen: (b) => `(input.pressed(${str(b.f.key)}) ? 1 : 0)`,
  },
  axisH: {
    cat: 'input', label: 'горизонтальная ось',
    fields: [],
    gen: () => '(input.axisH())',
  },
  axisV: {
    cat: 'input', label: 'вертикальная ось',
    fields: [],
    gen: () => '(input.axisV())',
  },
  pointerX: { cat: 'input', label: 'палец X', fields: [], gen: () => '(input.px)' },
  pointerY: { cat: 'input', label: 'палец Y', fields: [], gen: () => '(input.py)' },
  pointerDown: { cat: 'input', label: 'палец нажат', fields: [], gen: () => '(input.pointerDown ? 1 : 0)' },
  pointerDistance: { cat: 'input', label: 'расстояние до пальца', fields: [], gen: () => 'Math.hypot(input.px - obj.x, input.py - obj.y)' },
  pointerAngle: { cat: 'input', label: 'угол до пальца', fields: [], gen: () => 'Math.atan2(input.py - obj.y, input.px - obj.x) * 180 / Math.PI' },
  touchCount: { cat: 'input', label: 'пальцев на экране', fields: [], gen: () => '(input.pointers.size)' },
  grounded: { cat: 'physics', label: 'я на земле?', fields: [], gen: () => '(obj.grounded ? 1 : 0)' },
  touchingTag: {
    cat: 'physics', label: 'касаюсь тега {tag}',
    fields: [{ key: 'tag', type: 'select', source: 'tags', default: '*' }],
    gen: (b) => `(game.touchingTag(obj, ${str(b.f.tag)}) ? 1 : 0)`,
  },
  distanceTo: {
    cat: 'physics', label: 'расстояние до тега {tag}',
    fields: [{ key: 'tag', type: 'select', source: 'tags', default: 'player' }],
    gen: (b) => `(game.distanceToTag(obj, ${str(b.f.tag)}))`,
  },
  countTag: {
    cat: 'objects', label: 'количество с тегом {tag}',
    fields: [{ key: 'tag', type: 'select', source: 'tags', default: '*' }],
    gen: (b) => `(game.countTag(${str(b.f.tag)}))`,
  },
  time: { cat: 'scene', label: 'время игры', fields: [], gen: () => '(game.time)' },
  sceneTime: { cat: 'scene', label: 'время сцены', fields: [], gen: () => '(game.sceneTime)' },
  sceneW: { cat: 'scene', label: 'ширина сцены', fields: [], gen: () => '(game.scene.width)' },
  sceneH: { cat: 'scene', label: 'высота сцены', fields: [], gen: () => '(game.scene.height)' },
  delta: { cat: 'scene', label: 'дельта времени', fields: [], gen: () => '(dt)' },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function commandListByCategory() {
  const out = {};
  for (const cat of CATEGORIES) out[cat.id] = [];
  for (const [type, def] of Object.entries(COMMANDS)) out[def.cat].push({ type, ...def, reporter: false });
  for (const [type, def] of Object.entries(REPORTERS)) out[def.cat].push({ type, ...def, reporter: true });
  return out;
}

export function isReporterField(field) {
  return field && (field.type === 'expr' || field.type === 'tag-all');
}

export function defaultBlock(type) {
  const def = COMMANDS[type] || REPORTERS[type];
  if (!def) return null;
  const f = {};
  for (const field of def.fields || []) {
    f[field.key] = field.default;
  }
  const block = { id: makeBlockId(), t: type, f };
  if (def.cBody) block.c = { do: [] };
  if (def.cElse) block.c.else = [];
  return block;
}

export function makeScript(event, extra = {}) {
  return { id: makeBlockId('s'), event, blocks: [], ...extra };
}

let blockCounter = 0;
export function makeBlockId(prefix = 'b') {
  blockCounter = (blockCounter + 1) % 100000;
  return `${prefix}_${Date.now().toString(36)}_${blockCounter.toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

export function eventScript(event, opts = {}) {
  const s = { id: makeBlockId('s'), event, blocks: [] };
  if (event === 'key') s.key = opts.key || 'Space';
  if (event === 'collide') s.tag = opts.tag || '*';
  if (event === 'timer') s.every = opts.every ?? 1;
  return s;
}

export function walkBlocks(blocks, fn) {
  for (const block of blocks || []) {
    fn(block);
    if (block.c) {
      walkBlocks(block.c.do, fn);
      walkBlocks(block.c.else, fn);
    }
    const def = COMMANDS[block.t] || REPORTERS[block.t];
    for (const field of def?.fields || []) {
      if (field.type === 'expr') {
        const v = block.f?.[field.key];
        if (v && typeof v === 'object' && v.$b) fn(v.$b, true);
      }
    }
  }
}

export function findBlockInfo(blocks, id) {
  for (let i = 0; i < (blocks || []).length; i++) {
    const block = blocks[i];
    if (block.id === id) return { block, list: blocks, index: i, kind: 'list' };
    if (block.c) {
      const inDo = findBlockInfo(block.c.do, id);
      if (inDo) return inDo;
      const inElse = findBlockInfo(block.c.else, id);
      if (inElse) return inElse;
    }
    const def = COMMANDS[block.t] || REPORTERS[block.t];
    for (const field of def?.fields || []) {
      const v = block.f?.[field.key];
      if (v && typeof v === 'object' && v.$b && v.$b.id === id) {
        return { block: v.$b, owner: block, field: field.key, kind: 'slot' };
      }
      if (v && typeof v === 'object' && v.$b) {
        const nested = findReporterInfo(v.$b, id);
        if (nested) return nested;
      }
    }
  }
  return null;
}

function findReporterInfo(reporter, id) {
  if (reporter.id === id) return { block: reporter, kind: 'any' };
  const def = REPORTERS[reporter.t];
  for (const field of def?.fields || []) {
    const v = reporter.f?.[field.key];
    if (v && typeof v === 'object' && v.$b) {
      if (v.$b.id === id) return { block: v.$b, owner: reporter, field: field.key, kind: 'slot' };
      const nested = findReporterInfo(v.$b, id);
      if (nested) return nested;
    }
  }
  return null;
}

export function blockToText(block) {
  const def = COMMANDS[block.t] || REPORTERS[block.t];
  if (!def) return '';
  return (def.label || '').replace(/\{(\w+)\}/g, (_, key) => {
    const value = block.f?.[key];
    if (value && typeof value === 'object' && value.$b) return `[${blockToText(value.$b)}]`;
    return String(value ?? '');
  });
}
