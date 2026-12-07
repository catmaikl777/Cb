/* BlockForge standalone 2D runtime. No dependencies. */
(function (global) {
  'use strict';

  const VERSION = '1.0.0';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const STYLE = `
  .bf-root, .bf-root * { box-sizing: border-box; }
  .bf-root {
    position: fixed; inset: 0; overflow: hidden; background: #000;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    user-select: none; -webkit-user-select: none; touch-action: none; color: #fff;
    -webkit-tap-highlight-color: transparent;
  }
  .bf-stage { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); background: #000; box-shadow: 0 0 90px rgba(0,0,0,.65); }
  .bf-canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; }
  .bf-ui { position: absolute; inset: 0; pointer-events: none; z-index: 3; }
  .bf-top { position: absolute; left: calc(10px + env(safe-area-inset-left)); right: calc(10px + env(safe-area-inset-right)); top: calc(9px + env(safe-area-inset-top)); display: flex; align-items: flex-start; gap: 8px; }
  .bf-hud { display: flex; flex-wrap: wrap; gap: 5px; align-items: flex-start; pointer-events: none; }
  .bf-chip { background: rgba(7,13,23,.68); border: 1px solid rgba(160,190,230,.22); border-radius: 8px; padding: 5px 9px; font-size: 12px; font-weight: 700; color: #e8f2ff; backdrop-filter: blur(6px); white-space: nowrap; }
  .bf-chip b { color: #7dd3fc; font-weight: 800; margin-left: 4px; }
  .bf-topbtns { margin-left: auto; display: flex; gap: 4px; pointer-events: auto; }
  .bf-icon { width: 36px; height: 36px; border-radius: 9px; border: 1px solid rgba(160,190,230,.24); background: rgba(7,13,23,.68); color: #dce9fa; display: grid; place-items: center; padding: 0; backdrop-filter: blur(6px); }
  .bf-icon:active { transform: scale(.94); }
  .bf-icon svg { width: 17px; height: 17px; }
  .bf-toast { position: absolute; left: 50%; top: 16%; transform: translate(-50%, -8px); background: rgba(9,17,29,.9); border: 1px solid rgba(125,211,252,.4); color: #eaf6ff; padding: 8px 14px; border-radius: 10px; font-size: 13px; font-weight: 700; opacity: 0; transition: opacity .18s, transform .18s; pointer-events: none; max-width: 84vw; text-align: center; box-shadow: 0 8px 26px rgba(0,0,0,.4); }
  .bf-toast.show { opacity: 1; transform: translate(-50%, 0); }
  .bf-controls { position: absolute; bottom: calc(20px + env(safe-area-inset-bottom)); pointer-events: auto; }
  .bf-dpad { left: calc(18px + env(safe-area-inset-left)); display: grid; grid-template-columns: repeat(3, 54px); grid-template-rows: repeat(2, 54px); gap: 6px; }
  .bf-dpad .bf-key[data-k="ArrowUp"] { grid-area: 1 / 2; }
  .bf-dpad .bf-key[data-k="ArrowLeft"] { grid-area: 2 / 1; }
  .bf-dpad .bf-key[data-k="ArrowDown"] { grid-area: 2 / 2; }
  .bf-dpad .bf-key[data-k="ArrowRight"] { grid-area: 2 / 3; }
  .bf-actions { right: calc(18px + env(safe-area-inset-right)); display: flex; align-items: flex-end; gap: 9px; }
  .bf-key { width: 54px; height: 54px; border-radius: 14px; border: 1px solid rgba(170,200,240,.3); background: rgba(10,18,31,.6); color: #e9f4ff; font-size: 20px; font-weight: 800; display: grid; place-items: center; padding: 0; backdrop-filter: blur(5px); box-shadow: 0 4px 14px rgba(0,0,0,.28); touch-action: none; }
  .bf-key:active, .bf-key.down { background: rgba(56,189,248,.55); border-color: #7dd3fc; transform: scale(.95); }
  .bf-key.big { width: 68px; height: 68px; border-radius: 50%; background: rgba(14,165,233,.36); font-size: 24px; }
  .bf-key.small { width: 48px; height: 48px; border-radius: 50%; font-size: 17px; }
  .bf-root.hide-touch .bf-controls { display: none; }
  .bf-root.hide-dpad .bf-dpad { display: none; }
  .bf-pause, .bf-end { position: absolute; inset: 0; background: rgba(3,7,13,.72); backdrop-filter: blur(5px); display: none; place-items: center; z-index: 10; pointer-events: auto; padding: 22px; }
  .bf-pause.open, .bf-end.open { display: grid; }
  .bf-panel { width: min(360px, 94vw); background: #0e1828; border: 1px solid #2b405f; border-radius: 16px; padding: 22px; text-align: center; box-shadow: 0 30px 90px rgba(0,0,0,.7); }
  .bf-panel h1 { margin: 0 0 7px; font-size: 25px; letter-spacing: -.02em; }
  .bf-panel p { margin: 0 0 18px; color: #9db0ca; font-size: 13px; line-height: 1.5; }
  .bf-panel .bf-btn { display: block; width: 100%; border: 0; border-radius: 10px; min-height: 44px; margin-top: 8px; font-size: 14px; font-weight: 800; background: #1b2a40; color: #eaf4ff; }
  .bf-panel .bf-btn.primary { background: linear-gradient(135deg, #34d399, #10b981); color: #04140d; }
  .bf-panel .bf-btn.win { background: linear-gradient(135deg, #fbbf24, #f59e0b); color: #231603; }
  .bf-fps { position: absolute; right: 10px; top: 54px; font-family: ui-monospace, monospace; font-size: 10px; color: #7dd3fc; background: rgba(5,10,18,.7); padding: 3px 6px; border-radius: 5px; display: none; pointer-events: none; }
  .bf-fps.show { display: block; }
  .bf-debug { position: absolute; left: 10px; bottom: 10px; width: min(420px, 72vw); max-height: 26vh; overflow: hidden; font-family: ui-monospace, monospace; font-size: 10px; line-height: 1.5; color: #b9f6ca; background: rgba(4,9,16,.78); border: 1px solid rgba(52,211,153,.25); border-radius: 8px; padding: 7px 9px; display: none; white-space: pre-wrap; pointer-events: none; }
  .bf-debug.show { display: block; }
  @media (max-width: 560px) {
    .bf-dpad { grid-template-columns: repeat(3, 48px); grid-template-rows: repeat(2, 48px); gap: 5px; }
    .bf-key { width: 48px; height: 48px; border-radius: 12px; font-size: 18px; }
    .bf-key.big { width: 62px; height: 62px; }
    .bf-key.small { width: 44px; height: 44px; }
    .bf-chip { font-size: 11px; padding: 4px 7px; }
  }
  `;

  function injectStyle(doc) {
    if (doc.getElementById('bf-runtime-style')) return;
    const style = doc.createElement('style');
    style.id = 'bf-runtime-style';
    style.textContent = STYLE;
    doc.head.append(style);
  }

  const ICONS = {
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>',
    full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
  };

  /* ------------------------------------------------------------------ */
  /* Input                                                               */
  /* ------------------------------------------------------------------ */

  class Input {
    constructor(game) {
      this.game = game;
      this.keys = new Set();
      this.pressedSet = new Set();
      this.virtualCounts = new Map();
      this.gamepadKeys = new Set();
      this.px = 0;
      this.py = 0;
      this.sx = 0;
      this.sy = 0;
      this.pointerDown = false;
      this.pointerPressed = false;
      this.pointerReleased = false;
      this.pointerMoved = false;
      this.taps = [];
      this.pointers = new Map();
      this._bound = false;
    }

    bind() {
      if (this._bound) return;
      this._bound = true;
      const prevent = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter']);
      window.addEventListener('keydown', (e) => {
        if (prevent.has(e.code)) e.preventDefault();
        this.game.audio.unlock();
        if (!this.keys.has(e.code)) this.pressedSet.add(e.code);
        this.keys.add(e.code);
      }, { passive: false });
      window.addEventListener('keyup', (e) => {
        if (prevent.has(e.code)) e.preventDefault();
        this.keys.delete(e.code);
      }, { passive: false });
      window.addEventListener('blur', () => {
        this.keys.clear();
        this.virtualCounts.clear();
      });
      const canvas = this.game.canvas;
      const down = (e) => {
        if (this.game.paused || this.game.ended) return;
        this.game.audio.unlock();
        try { canvas.setPointerCapture?.(e.pointerId); } catch {}
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.pointerDown = true;
        this.pointerPressed = true;
        this.updatePointer(e.clientX, e.clientY);
        this.taps.push({ x: this.px, y: this.py });
        e.preventDefault();
      };
      const move = (e) => {
        if (!this.pointers.has(e.pointerId)) return;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this.updatePointer(e.clientX, e.clientY);
        this.pointerMoved = true;
        e.preventDefault();
      };
      const up = (e) => {
        this.pointers.delete(e.pointerId);
        if (!this.pointers.size) this.pointerDown = false;
        this.pointerReleased = true;
        e.preventDefault();
      };
      canvas.addEventListener('pointerdown', down, { passive: false });
      canvas.addEventListener('pointermove', move, { passive: false });
      canvas.addEventListener('pointerup', up, { passive: false });
      canvas.addEventListener('pointercancel', up, { passive: false });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
      document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
    }

    updatePointer(clientX, clientY) {
      const rect = this.game.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((clientX - rect.left) / rect.width) * this.game.designW;
      const y = ((clientY - rect.top) / rect.height) * this.game.designH;
      this.sx = x;
      this.sy = y;
      const cam = this.game.camera;
      this.px = (x - this.game.designW / 2) / cam.zoom + cam.x;
      this.py = (y - this.game.designH / 2) / cam.zoom + cam.y;
    }

    addVirtual(code) {
      if (this.game.paused || this.game.ended) return;
      this.game.audio.unlock();
      const count = this.virtualCounts.get(code) || 0;
      this.virtualCounts.set(code, count + 1);
      if (!this.keys.has(code)) this.pressedSet.add(code);
      this.keys.add(code);
    }

    removeVirtual(code) {
      const count = this.virtualCounts.get(code) || 0;
      if (count <= 1) {
        this.virtualCounts.delete(code);
        this.keys.delete(code);
      } else {
        this.virtualCounts.set(code, count - 1);
      }
    }

    pollGamepad() {
      if (!navigator.getGamepads) return;
      const next = new Set();
      for (const pad of navigator.getGamepads()) {
        if (!pad) continue;
        const ax = pad.axes[0] || 0;
        const ay = pad.axes[1] || 0;
        if (ax < -0.35) next.add('ArrowLeft');
        if (ax > 0.35) next.add('ArrowRight');
        if (ay < -0.35) next.add('ArrowUp');
        if (ay > 0.35) next.add('ArrowDown');
        if (pad.buttons[0]?.pressed) next.add('Space');
        if (pad.buttons[2]?.pressed) next.add('KeyZ');
        if (pad.buttons[1]?.pressed) next.add('KeyX');
        if (pad.buttons[9]?.pressed) next.add('Escape');
      }
      for (const code of next) {
        if (!this.gamepadKeys.has(code)) {
          this.gamepadKeys.add(code);
          if (!this.keys.has(code)) this.pressedSet.add(code);
          this.keys.add(code);
        }
      }
      for (const code of Array.from(this.gamepadKeys)) {
        if (!next.has(code)) {
          this.gamepadKeys.delete(code);
          if (!this.virtualCounts.has(code)) this.keys.delete(code);
        }
      }
    }

    down(code) { return this.keys.has(code); }
    pressed(code) { return this.pressedSet.has(code); }
    axisH() { return (this.down('ArrowRight') || this.down('KeyD') ? 1 : 0) - (this.down('ArrowLeft') || this.down('KeyA') ? 1 : 0); }
    axisV() { return (this.down('ArrowDown') || this.down('KeyS') ? 1 : 0) - (this.down('ArrowUp') || this.down('KeyW') ? 1 : 0); }

    endFrame() {
      this.pressedSet.clear();
      this.pointerPressed = false;
      this.pointerReleased = false;
      this.pointerMoved = false;
      this.taps.length = 0;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Audio                                                               */
  /* ------------------------------------------------------------------ */

  class AudioEngine {
    constructor(game) {
      this.game = game;
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.buffers = {};
      this.active = new Set();
      this.musicTimer = 0;
      this.musicName = 'none';
      this.musicStep = 0;
      this.pendingMusic = game.settings?.music || 'none';
    }

    init() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.8;
        this.master.connect(this.ctx.destination);
        return true;
      } catch (err) {
        console.warn('Audio init failed', err);
        return false;
      }
    }

    unlock() {
      if (!this.init()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this.pendingMusic && this.pendingMusic !== 'none') {
        const music = this.pendingMusic;
        this.pendingMusic = null;
        this.setMusic(music);
      }
    }

    tone({ freq = 440, dur = 0.12, type = 'square', vol = 0.18, slide = null, when = 0 }) {
      if (!this.ctx || this.muted) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
      this.active.add(osc);
      osc.onended = () => this.active.delete(osc);
    }

    noise(dur = 0.3, vol = 0.25, when = 0) {
      if (!this.ctx || this.muted) return;
      const ctx = this.ctx;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = vol;
      src.buffer = buffer;
      src.connect(gain);
      gain.connect(this.master);
      src.start(ctx.currentTime + when);
      this.active.add(src);
      src.onended = () => this.active.delete(src);
    }

    play(id, volume = 1) {
      if (!this.init()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      const vol = clamp(Number(volume), 0, 2);
      if (!id) return;
      if (id.startsWith('synth:')) {
        const name = id.slice(6);
        switch (name) {
          case 'coin':
            this.tone({ freq: 1046, dur: 0.08, type: 'square', vol: 0.13 * vol });
            this.tone({ freq: 1568, dur: 0.1, type: 'square', vol: 0.11 * vol, when: 0.06 });
            break;
          case 'jump':
            this.tone({ freq: 280, slide: 720, dur: 0.2, type: 'triangle', vol: 0.2 * vol });
            break;
          case 'shoot':
            this.tone({ freq: 920, slide: 180, dur: 0.13, type: 'square', vol: 0.12 * vol });
            break;
          case 'hit':
            this.tone({ freq: 150, slide: 70, dur: 0.16, type: 'sawtooth', vol: 0.18 * vol });
            break;
          case 'explode':
            this.noise(0.36, 0.3 * vol);
            this.tone({ freq: 90, slide: 40, dur: 0.3, type: 'sawtooth', vol: 0.15 * vol });
            break;
          case 'powerup':
            [523, 659, 784, 1046].forEach((f, i) => this.tone({ freq: f, dur: 0.1, type: 'square', vol: 0.1 * vol, when: i * 0.06 }));
            break;
          case 'click':
            this.tone({ freq: 1200, dur: 0.035, type: 'square', vol: 0.08 * vol });
            break;
          case 'win':
            [523, 659, 784, 1046, 1319].forEach((f, i) => this.tone({ freq: f, dur: 0.16, type: 'triangle', vol: 0.13 * vol, when: i * 0.1 }));
            break;
          case 'lose':
            [392, 330, 262, 196].forEach((f, i) => this.tone({ freq: f, dur: 0.2, type: 'sawtooth', vol: 0.11 * vol, when: i * 0.13 }));
            break;
          default:
            this.tone({ freq: 700, dur: 0.06, type: 'sine', vol: 0.1 * vol });
        }
        return;
      }
      this.playBuffer(id, vol);
    }

    async playBuffer(id, vol) {
      const asset = this.game.data.assets?.sounds?.[id];
      if (!asset?.src) return;
      try {
        if (!this.buffers[id]) {
          const res = await fetch(asset.src);
          const data = await res.arrayBuffer();
          this.buffers[id] = await this.ctx.decodeAudioData(data);
        }
        if (this.muted) return;
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        gain.gain.value = vol;
        src.buffer = this.buffers[id];
        src.connect(gain);
        gain.connect(this.master);
        src.start();
        this.active.add(src);
        src.onended = () => this.active.delete(src);
      } catch (err) {
        console.warn('Sound play failed', err);
      }
    }

    setMusic(name) {
      this.musicName = name || 'none';
      this.pendingMusic = this.musicName;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = 0;
      }
      if (this.musicName === 'none') return;
      if (!this.init()) return;
      this.pendingMusic = null;
      this.musicStep = 0;
      const patterns = {
        adventure: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23],
        space: [220.0, 174.61, 261.63, 196.0, 146.83, 220.0, 293.66, 196.0],
        calm: [261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 261.63, 220.0],
      };
      const pattern = patterns[this.musicName];
      if (!pattern) return;
      const type = this.musicName === 'space' ? 'triangle' : 'sine';
      this.musicTimer = setInterval(() => {
        if (this.muted || !this.ctx) return;
        const f = pattern[this.musicStep % pattern.length];
        this.tone({ freq: f, dur: 0.32, type, vol: this.musicName === 'space' ? 0.045 : 0.035 });
        if (this.musicStep % 4 === 0) this.tone({ freq: f / 2, dur: 0.5, type: 'sine', vol: 0.03 });
        this.musicStep++;
      }, this.musicName === 'space' ? 400 : 460);
    }

    stopAll() {
      for (const node of Array.from(this.active)) {
        try { node.stop(); } catch { /* ignore */ }
      }
      this.active.clear();
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = 0;
      }
      this.musicName = 'none';
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.8;
      return this.muted;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Camera & FX                                                         */
  /* ------------------------------------------------------------------ */

  class Camera {
    constructor(game) {
      this.game = game;
      this.mode = game.settings?.camera?.mode || 'fixed';
      this.tag = game.settings?.camera?.tag || 'player';
      this.lerpSpeed = game.settings?.camera?.lerp ?? 0.12;
      this.zoom = game.settings?.camera?.zoom ?? 1;
      this.x = game.designW / 2;
      this.y = game.designH / 2;
      this.shakeUntil = 0;
      this.shakeForce = 0;
      this.snap = true;
    }

    follow(tag) {
      this.mode = 'follow';
      this.tag = tag || 'player';
      this.snap = true;
    }

    shake(force = 8, seconds = 0.3) {
      this.shakeForce = Math.max(this.shakeForce, force);
      this.shakeUntil = Math.max(this.shakeUntil, this.game.time + seconds);
    }

    reset() {
      const game = this.game;
      const scene = game.scene;
      this.zoom = game.settings?.camera?.zoom ?? 1;
      this.mode = game.settings?.camera?.mode || 'fixed';
      this.tag = game.settings?.camera?.tag || 'player';
      this.snap = true;
      if (!scene) return;
      if (this.mode === 'follow') {
        const target = game.findTag(this.tag);
        this.x = target ? target.x : scene.width / 2;
        this.y = target ? target.y : scene.height / 2;
      } else {
        this.x = scene.width <= game.designW ? scene.width / 2 : game.designW / 2;
        this.y = scene.height <= game.designH ? scene.height / 2 : game.designH / 2;
      }
      this.clampToScene();
    }

    update(dt) {
      const game = this.game;
      const scene = game.scene;
      if (!scene) return;
      if (this.mode === 'follow') {
        const target = game.findTag(this.tag);
        if (target) {
          if (this.snap) {
            this.x = target.x;
            this.y = target.y;
            this.snap = false;
          } else {
            const t = 1 - Math.pow(1 - clamp(this.lerpSpeed, 0.02, 1), dt * 60);
            this.x = lerp(this.x, target.x, t);
            this.y = lerp(this.y, target.y, t);
          }
        }
      }
      this.clampToScene();
      if (this.game.time > this.shakeUntil) this.shakeForce = 0;
    }

    clampToScene() {
      const game = this.game;
      const scene = game.scene;
      if (!scene) return;
      const halfW = game.designW / (2 * this.zoom);
      const halfH = game.designH / (2 * this.zoom);
      if (scene.width <= halfW * 2) this.x = scene.width / 2;
      else this.x = clamp(this.x, halfW, scene.width - halfW);
      if (scene.height <= halfH * 2) this.y = scene.height / 2;
      else this.y = clamp(this.y, halfH, scene.height - halfH);
    }

    shakeOffset() {
      if (this.game.time > this.shakeUntil || this.shakeForce <= 0) return { x: 0, y: 0 };
      const f = this.shakeForce;
      return { x: (Math.random() * 2 - 1) * f, y: (Math.random() * 2 - 1) * f };
    }
  }

  class FX {
    constructor(game) {
      this.game = game;
      this.particles = [];
      this.flashColor = '#ffffff';
      this.flashAlpha = 0;
    }

    burst(x, y, color = '#fbbf24', count = 12) {
      const n = clamp(Math.floor(count), 0, 120);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 220;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 0.35 + Math.random() * 0.55,
          max: 0.35 + Math.random() * 0.55,
          size: 2 + Math.random() * 4,
          color,
          gravity: 320,
        });
      }
      if (this.particles.length > 500) this.particles.splice(0, this.particles.length - 500);
    }

    flash(color = '#ffffff') {
      this.flashColor = color;
      this.flashAlpha = 0.6;
    }

    clear() {
      this.particles.length = 0;
      this.flashAlpha = 0;
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.985;
      }
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.6);
    }

    draw(ctx) {
      for (const p of this.particles) {
        ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    }

    drawFlash(ctx, w, h) {
      if (this.flashAlpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Game                                                               */
  /* ------------------------------------------------------------------ */

  class Game {
    constructor(data, mount) {
      if (!data || data.format !== 'blockforge-game') {
        throw new Error('Неверный формат игры');
      }
      this.data = data;
      this.mount = mount || document.body;
      this.settings = data.settings || {};
      this.designW = Math.max(80, Number(this.settings.width) || 960);
      this.designH = Math.max(80, Number(this.settings.height) || 540);
      this.time = 0;
      this.sceneTime = 0;
      this.currentDt = 1 / 60;
      this.scene = null;
      this.sceneId = '';
      this.entities = [];
      this.vars = {};
      this.gravity = Number(this.settings.gravity) || 0;
      this.paused = false;
      this.ended = false;
      this.logs = [];
      this.hudRows = [];
      this.fps = 0;
      this._fpsAcc = 0;
      this._fpsFrames = 0;
      this._toastTimer = 0;
      this._lastFrame = 0;
      this._running = false;
      this._raf = 0;

      this.types = {};
      this.scenes = {};
      this.images = {};
      this.audio = new AudioEngine(this);
      this.input = new Input(this);
      this.camera = new Camera(this);
      this.fx = new FX(this);

      this.compileData();
      this.loadImages();
      this.buildDom();
      this.resetVariables();
      this.input.bind();
      this.resize();
      this.bindWindow();
      this.restartGame(true);
      this._running = true;
      this._lastFrame = performance.now();
      this._raf = requestAnimationFrame((t) => this.loop(t));
    }

    /* ---------------- setup ---------------- */

    compileData() {
      for (const type of this.data.objectTypes || []) {
        const scripts = type.scripts || {};
        this.types[type.id] = {
          ...type,
          compiled: {
            start: (scripts.start || []).map((s, i) => ({ key: `s${i}`, factory: this.makeFactory(s.code, type.name) })).filter((s) => s.factory),
            update: (scripts.update || []).map((s, i) => ({ key: `u${i}`, factory: this.makeFactory(s.code, type.name) })).filter((s) => s.factory),
            key: (scripts.key || []).map((s, i) => ({ key: `k${i}`, press: s.key, factory: this.makeFactory(s.code, type.name) })).filter((s) => s.factory),
            tap: (scripts.tap || []).map((s, i) => ({ key: `t${i}`, factory: this.makeFactory(s.code, type.name) })).filter((s) => s.factory),
            collide: (scripts.collide || []).map((s, i) => ({ key: `c${i}`, tag: s.tag || '*', factory: this.makeFactory(s.code, type.name) })).filter((s) => s.factory),
            timer: (scripts.timer || []).map((s, i) => ({ key: `r${i}`, every: Math.max(0.05, Number(s.every) || 1), factory: this.makeFactory(s.code, type.name) })).filter((s) => s.factory),
          },
        };
      }
      const gs = this.data.game?.scripts || {};
      this.gameScripts = {
        start: (gs.start || []).map((s, i) => ({ key: `gs${i}`, factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
        update: (gs.update || []).map((s, i) => ({ key: `gu${i}`, factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
        key: (gs.key || []).map((s, i) => ({ key: `gk${i}`, press: s.key, factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
        tap: (gs.tap || []).map((s, i) => ({ key: `gt${i}`, factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
        pointerdown: (gs.pointerdown || []).map((s, i) => ({ key: `gpd${i}`, factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
        pointerup: (gs.pointerup || []).map((s, i) => ({ key: `gpu${i}`, factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
        pointermove: (gs.pointermove || []).map((s, i) => ({ key: `gpm${i}`, factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
        collide: [],
        timer: (gs.timer || []).map((s, i) => ({ key: `gr${i}`, every: Math.max(0.05, Number(s.every) || 1), factory: this.makeFactory(s.code, 'Игра') })).filter((s) => s.factory),
      };
      for (const scene of this.data.scenes || []) this.scenes[scene.id] = scene;
    }

    makeFactory(code, label = '') {
      try {
        return new Function('obj', 'game', 'input', 'dt', 'helpers', `"use strict";\nreturn (function* () {\n${code}\n})();`);
      } catch (err) {
        console.error(`Ошибка компиляции скрипта (${label})`, err);
        this.log(`Синтаксическая ошибка в скрипте «${label}»`);
        return null;
      }
    }

    loadImages() {
      for (const [id, asset] of Object.entries(this.data.assets?.images || {})) {
        const img = new Image();
        img.onload = () => { this.images[id] = img; };
        img.onerror = () => { /* fallback shape */ };
        img.src = asset.src;
      }
    }

    buildDom() {
      injectStyle(document);
      const root = document.createElement('div');
      root.className = 'bf-root';
      root.innerHTML = `
        <div class="bf-stage"><canvas class="bf-canvas"></canvas></div>
        <div class="bf-ui">
          <div class="bf-top">
            <div class="bf-hud"></div>
            <div class="bf-topbtns">
              <button class="bf-icon" data-bf="full" title="Полный экран">${ICONS.full}</button>
              <button class="bf-icon" data-bf="mute" title="Звук">${ICONS.sound}</button>
              <button class="bf-icon" data-bf="pause" title="Пауза">${ICONS.pause}</button>
            </div>
          </div>
          <div class="bf-toast"></div>
          <div class="bf-controls bf-dpad">
            <button class="bf-key" data-k="ArrowUp" aria-label="Вверх">↑</button>
            <button class="bf-key" data-k="ArrowLeft" aria-label="Влево">←</button>
            <button class="bf-key" data-k="ArrowDown" aria-label="Вниз">↓</button>
            <button class="bf-key" data-k="ArrowRight" aria-label="Вправо">→</button>
          </div>
          <div class="bf-controls bf-actions">
            <button class="bf-key small" data-k="KeyZ" aria-label="Кнопка B">B</button>
            <button class="bf-key big" data-k="Space" aria-label="Кнопка A">A</button>
          </div>
          <div class="bf-fps"></div>
          <div class="bf-debug"></div>
          <div class="bf-pause"><div class="bf-panel">
            <h1>Пауза</h1><p>Игра приостановлена</p>
            <button class="bf-btn primary" data-bf="resume">Продолжить</button>
            <button class="bf-btn" data-bf="restart">Начать заново</button>
          </div></div>
          <div class="bf-end"><div class="bf-panel">
            <h1 class="bf-end-title">Победа!</h1><p class="bf-end-text"></p>
            <button class="bf-btn win" data-bf="restart">Играть снова</button>
          </div></div>
        </div>
      `;
      this.mount.append(root);
      this.root = root;
      this.stage = root.querySelector('.bf-stage');
      this.canvas = root.querySelector('.bf-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.ui = root.querySelector('.bf-ui');
      this.hudEl = root.querySelector('.bf-hud');
      this.toastEl = root.querySelector('.bf-toast');
      this.fpsEl = root.querySelector('.bf-fps');
      this.debugEl = root.querySelector('.bf-debug');
      this.pauseEl = root.querySelector('.bf-pause');
      this.endEl = root.querySelector('.bf-end');
      this.endTitle = root.querySelector('.bf-end-title');
      this.endText = root.querySelector('.bf-end-text');
      this.canvas.width = this.designW;
      this.canvas.height = this.designH;
      this.ctx.imageSmoothingEnabled = this.settings.smoothing !== 'smooth';
      this.canvas.style.imageRendering = this.settings.smoothing === 'smooth' ? 'auto' : 'pixelated';
      if (this.settings.touch === false) root.classList.add('hide-touch');
      if (this.settings.showFPS) this.fpsEl.classList.add('show');
      if (this.settings.debug && this.debugEl) {
        this.debugEl.classList.add('show');
        this.updateDebug();
      }
      this.bindUi();
      this.buildHud();
    }

    bindUi() {
      this.root.addEventListener('pointerdown', () => this.audio.unlock(), { passive: true });
      const ui = this.root;
      ui.addEventListener('click', (e) => {
        const action = e.target.closest?.('[data-bf]')?.dataset.bf;
        if (!action) return;
        if (action === 'pause') this.pause(!this.paused);
        else if (action === 'resume') this.pause(false);
        else if (action === 'restart') this.restartGame();
        else if (action === 'mute') {
          const muted = this.audio.toggleMute();
          const btn = ui.querySelector('[data-bf="mute"]');
          if (btn) btn.innerHTML = muted ? ICONS.mute : ICONS.sound;
        } else if (action === 'full') {
          this.requestFullscreen();
        }
      });
      const keys = ui.querySelectorAll('.bf-key[data-k]');
      for (const btn of keys) {
        const code = btn.dataset.k;
        let active = false;
        const press = (e) => {
          if (active) return;
          active = true;
          btn.classList.add('down');
          this.input.addVirtual(code);
          btn.setPointerCapture?.(e.pointerId);
          e.preventDefault();
        };
        const release = (e) => {
          if (!active) return;
          active = false;
          btn.classList.remove('down');
          this.input.removeVirtual(code);
          e.preventDefault();
        };
        btn.addEventListener('pointerdown', press, { passive: false });
        btn.addEventListener('pointerup', release, { passive: false });
        btn.addEventListener('pointercancel', release, { passive: false });
        btn.addEventListener('lostpointercapture', release, { passive: false });
      }
    }

    requestFullscreen() {
      const elem = document.documentElement;
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
        return;
      }
      elem.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {
        elem.webkitRequestFullscreen?.();
      });
    }

    bindWindow() {
      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);
      window.addEventListener('orientationchange', this._onResize);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && !this.ended) this.pause(true);
      });
    }

    resize() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = Math.min(vw / this.designW, vh / this.designH);
      const w = Math.max(1, Math.floor(this.designW * scale));
      const h = Math.max(1, Math.floor(this.designH * scale));
      this.stage.style.width = `${w}px`;
      this.stage.style.height = `${h}px`;
      this.scale = scale;
    }

    resetVariables() {
      this.vars = {};
      for (const variable of this.data.variables || []) {
        this.vars[variable.name] = variable.value;
      }
    }

    buildHud() {
      this.hudEl.innerHTML = '';
      this.hudRows = [];
      for (const variable of this.data.variables || []) {
        if (!variable.show) continue;
        const row = document.createElement('div');
        row.className = 'bf-chip';
        const label = document.createElement('span');
        label.textContent = variable.label || variable.name;
        const value = document.createElement('b');
        row.append(label, value);
        this.hudEl.append(row);
        this.hudRows.push({ name: variable.name, value, last: null });
      }
      this.hudEl.style.display = this.hudRows.length ? '' : 'none';
    }

    updateHud() {
      for (const row of this.hudRows) {
        const v = this.vars[row.name];
        const text = typeof v === 'number'
          ? (Number.isInteger(v) ? String(v) : v.toFixed(1))
          : String(v ?? '');
        if (text !== row.last) {
          row.value.textContent = text;
          row.last = text;
        }
      }
    }

    updateDebug() {
      if (!this.debugEl) return;
      const lines = this.logs.slice(-8).map((line) => line);
      this.debugEl.textContent = lines.join('\n');
    }

    log(message) {
      const line = `[${this.time.toFixed(1)}] ${message}`;
      this.logs.push(line);
      if (this.logs.length > 60) this.logs.shift();
      console.log(line);
      if (this.settings.debug) this.updateDebug();
    }

    /* ---------------- scene & entities ---------------- */

    createEntity(instance, type) {
      const scaleX = instance.scaleX ?? 1;
      const scaleY = instance.scaleY ?? 1;
      return {
        id: instance.id || this.uid('e'),
        typeId: type.id,
        name: type.name,
        x: Number(instance.x) || 0,
        y: Number(instance.y) || 0,
        w: Math.max(1, type.w * scaleX),
        h: Math.max(1, type.h * scaleY),
        scaleX,
        scaleY,
        rotation: Number(instance.rotation) || 0,
        opacity: instance.opacity ?? 1,
        visible: instance.visible !== false,
        z: instance.z ?? type.z ?? 0,
        vx: 0,
        vy: 0,
        solid: !!type.solid,
        dynamic: !!type.dynamic,
        gravityScale: type.gravityScale ?? 1,
        bounce: type.bounce ?? 0,
        friction: type.friction ?? 0,
        clamp: !!type.clamp,
        grounded: false,
        tags: Array.isArray(type.tags) ? type.tags.slice() : [],
        render: type.render || 'shape',
        shape: type.shape || 'rect',
        color: type.color || '#38bdf8',
        sprite: instance.sprite || type.sprite || '',
        text: instance.text != null ? instance.text : (type.text || ''),
        textColor: type.textColor || '#ffffff',
        fontSize: type.fontSize || 18,
        font: type.font || 'sans-serif',
        alive: true,
        runs: [],
        contacts: new Set(),
        timerLast: {},
        instance,
      };
    }

    spawn(typeId, x, y, extra = {}) {
      const type = this.types[typeId];
      if (!type) return null;
      const instance = {
        id: this.uid('e'),
        type: typeId,
        x: Number(x) || 0,
        y: Number(y) || 0,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        visible: true,
        opacity: 1,
        z: type.z ?? 0,
        ...extra,
      };
      const entity = this.createEntity(instance, type);
      this.entities.push(entity);
      this.triggerStart(entity);
      return entity;
    }

    uid(prefix) {
      return `${prefix}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
    }

    loadScene(sceneId) {
      const scene = this.scenes[sceneId] || this.scenes[this.data.startScene] || this.data.scenes?.[0];
      if (!scene) return;
      this.scene = scene;
      this.sceneId = scene.id;
      this.sceneTime = 0;
      this.entities = [];
      this.fx.clear();
      this.input.pointers.clear();
      this.input.pointerDown = false;
      this.input.pointerPressed = false;
      this.input.pointerReleased = false;
      this.input.pointerMoved = false;
      for (const instance of scene.objects || []) {
        const type = this.types[instance.type];
        if (!type) continue;
        this.entities.push(this.createEntity(instance, type));
      }
      this.camera.reset();
      for (const entity of this.entities) this.triggerStart(entity);
      this.advanceAll(1 / 60);
      this.updateHud();
    }

    restartGame(silent = false) {
      this.paused = false;
      this.ended = false;
      this.pauseEl.classList.remove('open');
      this.endEl.classList.remove('open');
      this.resetVariables();
      this.gameRuns = [];
      this.gameTimerLast = {};
      this.time = 0;
      this.loadScene(this.data.startScene);
      for (const script of this.gameScripts.start) {
        this.ensureRun(this.gameRuns, script.key, script.factory, null);
      }
      this.advanceAll(1 / 60);
      this.updateHud();
      if (!silent) this.toast('Игра началась', 1.1);
    }

    restartScene() {
      this.ended = false;
      this.endEl.classList.remove('open');
      this.loadScene(this.sceneId);
    }

    triggerStart(entity) {
      const compiled = this.types[entity.typeId]?.compiled;
      if (!compiled) return;
      for (const script of compiled.start) {
        this.ensureRun(entity.runs, script.key, script.factory, entity, true);
      }
    }

    findTag(tag) {
      if (!tag) return null;
      for (const entity of this.entities) {
        if (entity.alive && (entity.tags.includes(tag) || (tag === '*' && entity.tags.length))) return entity;
      }
      return null;
    }

    countTag(tag) {
      let n = 0;
      for (const entity of this.entities) {
        if (entity.alive && (tag === '*' || entity.tags.includes(tag))) n++;
      }
      return n;
    }

    touchingTag(obj, tag) {
      if (!obj) return false;
      for (const other of this.entities) {
        if (other === obj || !other.alive) continue;
        if (tag !== '*' && !other.tags.includes(tag)) continue;
        if (this.overlap(obj, other)) return true;
      }
      return false;
    }

    distanceToTag(obj, tag) {
      if (!obj) return 99999;
      let best = Infinity;
      for (const other of this.entities) {
        if (other === obj || !other.alive) continue;
        if (tag !== '*' && !other.tags.includes(tag)) continue;
        const d = Math.hypot(other.x - obj.x, other.y - obj.y);
        if (d < best) best = d;
      }
      return Number.isFinite(best) ? best : 99999;
    }

    overlap(a, b) {
      return Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
    }

    destroy(entity) {
      if (entity) entity.alive = false;
    }

    destroyTag(tag) {
      for (const entity of this.entities) {
        if (tag === '*' || entity.tags.includes(tag)) entity.alive = false;
      }
    }

    topZ() {
      let z = 0;
      for (const e of this.entities) if (e.alive) z = Math.max(z, e.z);
      return z;
    }

    bottomZ() {
      let z = 0;
      for (const e of this.entities) if (e.alive) z = Math.min(z, e.z);
      return z;
    }

    setBackground(color) {
      if (this.scene) this.scene.bg = color;
    }

    setTouchControls(on) {
      this.root.classList.toggle('hide-touch', !on);
    }

    setJoystick(on) {
      this.root.classList.toggle('hide-dpad', !on);
    }

    /* ---------------- script execution ---------------- */

    ensureRun(list, key, factory, entity, once = false) {
      if (!factory) return null;
      const existing = list.find((run) => run.key === key);
      if (existing) return existing;
      if (once && list.some((run) => run.key === key)) return null;
      let gen;
      try {
        gen = factory(entity, this, this.input, this.currentDt || 1 / 60, this.helpers());
      } catch (err) {
        console.error('Script start error', err);
        this.log(`Ошибка запуска скрипта: ${err.message}`);
        return null;
      }
      const run = { key, gen, waitUntil: 0, done: false, entity };
      list.push(run);
      return run;
    }

    helpers() {
      return {
        rand: (a, b) => {
          const min = Number(a) || 0;
          const max = Number(b) || 0;
          return min + Math.random() * (max - min);
        },
        clamp,
        sinDeg: (deg) => Math.sin((Number(deg) || 0) * Math.PI / 180),
        cosDeg: (deg) => Math.cos((Number(deg) || 0) * Math.PI / 180),
        tanDeg: (deg) => Math.tan((Number(deg) || 0) * Math.PI / 180),
      };
    }

    advanceRuns(list) {
      if (!list || !list.length) return;
      for (const run of list) {
        if (run.done) continue;
        if (this.sceneTime < run.waitUntil) continue;
        let guard = 0;
        while (guard++ < 1000) {
          let result;
          try {
            result = run.gen.next();
          } catch (err) {
            console.error('Script runtime error', err);
            this.log(`Ошибка выполнения: ${err.message}`);
            run.done = true;
            break;
          }
          if (result.done) { run.done = true; break; }
          const value = result.value;
          if (value && typeof value.wait === 'number') {
            run.waitUntil = this.sceneTime + Math.max(0, value.wait);
            break;
          }
        }
      }
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].done) list.splice(i, 1);
      }
    }

    advanceAll() {
      for (const entity of this.entities) {
        if (entity.alive) this.advanceRuns(entity.runs);
      }
      this.advanceRuns(this.gameRuns);
    }

    updateCompiledRuns(entity) {
      const compiled = this.types[entity.typeId]?.compiled;
      if (!compiled) return;
      for (const script of compiled.update) {
        if (!entity.runs.some((r) => r.key === script.key)) {
          this.ensureRun(entity.runs, script.key, script.factory, entity);
        }
      }
    }

    /* ---------------- main loop ---------------- */

    loop(timestamp) {
      if (!this._running) return;
      const last = this._lastFrame || timestamp;
      let dt = (timestamp - last) / 1000;
      this._lastFrame = timestamp;
      if (!Number.isFinite(dt) || dt < 0) dt = 0;
      dt = Math.min(dt, 0.05);
      this._fpsAcc += dt;
      this._fpsFrames++;
      if (this._fpsAcc >= 0.5) {
        this.fps = Math.round(this._fpsFrames / this._fpsAcc);
        this._fpsAcc = 0;
        this._fpsFrames = 0;
        if (this.settings.showFPS) this.fpsEl.textContent = `${this.fps} FPS`;
      }
      if (!this.paused && !this.ended) {
        this.update(dt);
        this.input.endFrame();
      } else {
        this.input.endFrame();
      }
      this.render();
      this._raf = requestAnimationFrame((ts) => this.loop(ts));
    }

    update(dt) {
      this.currentDt = dt;
      this.time += dt;
      this.sceneTime += dt;
      this.input.pollGamepad();

      for (const entity of this.entities) {
        if (entity.alive) this.updateCompiledRuns(entity);
      }
      for (const script of this.gameScripts.update) {
        if (!this.gameRuns.some((r) => r.key === script.key)) {
          this.ensureRun(this.gameRuns, script.key, script.factory, null);
        }
      }
      this.advanceAll();
      this.physics(dt);
      this.camera.update(dt);
      this.fx.update(dt);
      this.handleCollisions();
      this.handleKeys();
      this.handleTaps();
      this.handlePointerEvents();
      this.handleTimers();
      this.advanceAll();

      if (this.entities.some((e) => !e.alive)) {
        this.entities = this.entities.filter((e) => e.alive);
      }
      this.camera.update(dt);
      this.updateHud();
      if (this._toastTimer) {
        this._toastTimer -= dt;
        if (this._toastTimer <= 0) {
          this._toastTimer = 0;
          this.toastEl.classList.remove('show');
        }
      }
    }

    physics(dt) {
      const solids = this.entities.filter((e) => e.alive && e.solid && !e.dynamic);
      for (const entity of this.entities) {
        if (!entity.alive || !entity.dynamic) continue;
        const e = entity;
        if (e.gravityScale) e.vy += this.gravity * e.gravityScale * dt;
        e.vx = clamp(e.vx, -6000, 6000);
        e.vy = clamp(e.vy, -6000, 6000);

        e.x += e.vx * dt;
        for (const solid of solids) {
          if (!this.overlap(e, solid)) continue;
          const overlapX = (e.w + solid.w) / 2 - Math.abs(e.x - solid.x);
          if (overlapX <= 0) continue;
          if (e.x < solid.x) e.x -= overlapX;
          else e.x += overlapX;
          e.vx = -e.vx * e.bounce;
          if (Math.abs(e.vx) < 8) e.vx = 0;
        }

        e.grounded = false;
        e.y += e.vy * dt;
        for (const solid of solids) {
          if (!this.overlap(e, solid)) continue;
          const overlapY = (e.h + solid.h) / 2 - Math.abs(e.y - solid.y);
          if (overlapY <= 0) continue;
          if (e.vy >= 0) {
            e.y -= overlapY;
            e.vy = -e.vy * e.bounce;
            e.grounded = true;
            if (Math.abs(e.vy) < 30) e.vy = 0;
          } else {
            e.y += overlapY;
            e.vy = -e.vy * e.bounce;
            if (Math.abs(e.vy) < 30) e.vy = 0;
          }
        }

        if (e.grounded && e.friction > 0) {
          e.vx *= Math.max(0, 1 - e.friction * dt * 9);
          if (Math.abs(e.vx) < 1) e.vx = 0;
        }

        if (e.clamp) {
          const halfW = e.w / 2;
          const halfH = e.h / 2;
          if (e.x < halfW) { e.x = halfW; if (e.vx < 0) e.vx = 0; }
          if (e.x > this.scene.width - halfW) { e.x = this.scene.width - halfW; if (e.vx > 0) e.vx = 0; }
          if (e.y < halfH) { e.y = halfH; if (e.vy < 0) e.vy = 0; }
          if (e.y > this.scene.height - halfH) {
            e.y = this.scene.height - halfH;
            if (e.vy > 0) e.vy = 0;
            e.grounded = true;
          }
        }
      }
    }

    handleCollisions() {
      for (const entity of this.entities) {
        if (!entity.alive) continue;
        const compiled = this.types[entity.typeId]?.compiled;
        if (!compiled || !compiled.collide.length) continue;
        const contacts = new Set();
        for (const other of this.entities) {
          if (other === entity || !other.alive) continue;
          if (!this.overlap(entity, other)) continue;
          contacts.add(other.id);
          if (entity.contacts.has(other.id)) continue;
          for (const script of compiled.collide) {
            if (script.tag !== '*' && !other.tags.includes(script.tag)) continue;
            this.ensureRun(entity.runs, script.key, script.factory, entity);
          }
        }
        entity.contacts = contacts;
      }
    }

    handleKeys() {
      for (const entity of this.entities) {
        if (!entity.alive) continue;
        const compiled = this.types[entity.typeId]?.compiled;
        if (!compiled) continue;
        for (const script of compiled.key) {
          if (this.input.pressed(script.press)) {
            this.ensureRun(entity.runs, script.key, script.factory, entity);
          }
        }
      }
      for (const script of this.gameScripts.key) {
        if (this.input.pressed(script.press)) {
          this.ensureRun(this.gameRuns, script.key, script.factory, null);
        }
      }
    }

    handleTaps() {
      if (!this.input.taps.length) return;
      for (const tap of this.input.taps) {
        for (const entity of this.entities) {
          if (!entity.alive || !entity.visible) continue;
          const compiled = this.types[entity.typeId]?.compiled;
          if (!compiled || !compiled.tap.length) continue;
          if (Math.abs(tap.x - entity.x) <= entity.w / 2 && Math.abs(tap.y - entity.y) <= entity.h / 2) {
            for (const script of compiled.tap) {
              this.ensureRun(entity.runs, script.key, script.factory, entity);
            }
          }
        }
        for (const script of this.gameScripts.tap) {
          this.ensureRun(this.gameRuns, script.key, script.factory, null);
        }
      }
    }

    handlePointerEvents() {
      const fire = (name) => {
        for (const script of this.gameScripts[name] || []) {
          this.ensureRun(this.gameRuns, script.key, script.factory, null);
        }
      };
      if (this.input.pointerPressed) fire('pointerdown');
      if (this.input.pointerMoved) fire('pointermove');
      if (this.input.pointerReleased) fire('pointerup');
    }

    handleTimers() {
      for (const entity of this.entities) {
        if (!entity.alive) continue;
        const compiled = this.types[entity.typeId]?.compiled;
        if (!compiled) continue;
        for (const script of compiled.timer) {
          if (entity.timerLast[script.key] == null) entity.timerLast[script.key] = this.sceneTime;
          if (this.sceneTime - entity.timerLast[script.key] >= script.every) {
            entity.timerLast[script.key] = this.sceneTime;
            this.ensureRun(entity.runs, script.key, script.factory, entity);
          }
        }
      }
      for (const script of this.gameScripts.timer) {
        if (this.gameTimerLast[script.key] == null) this.gameTimerLast[script.key] = this.sceneTime;
        if (this.sceneTime - this.gameTimerLast[script.key] >= script.every) {
          this.gameTimerLast[script.key] = this.sceneTime;
          this.ensureRun(this.gameRuns, script.key, script.factory, null);
        }
      }
    }

    pause(state) {
      if (this.ended) return;
      this.paused = !!state;
      this.pauseEl.classList.toggle('open', this.paused);
      const btn = this.root.querySelector('[data-bf="pause"]');
      if (btn) btn.innerHTML = this.paused ? ICONS.play : ICONS.pause;
      if (this.paused) this.input.endFrame();
    }

    end(win, message) {
      if (this.ended) return;
      this.ended = true;
      this.paused = false;
      this.pauseEl.classList.remove('open');
      this.endTitle.textContent = win ? 'Победа!' : 'Игра окончена';
      this.endText.textContent = message || (win ? 'Вы прошли игру!' : 'Попробуйте ещё раз');
      this.endEl.classList.add('open');
    }

    toast(message, seconds = 2) {
      if (!message) return;
      this.toastEl.textContent = message;
      this.toastEl.classList.add('show');
      this._toastTimer = Math.max(0.3, Number(seconds) || 2);
    }

    /* ---------------- render ---------------- */

    render() {
      const ctx = this.ctx;
      if (!ctx) return;
      const scene = this.scene;
      const w = this.designW;
      const h = this.designH;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = scene?.bg || '#0b0f17';
      ctx.fillRect(0, 0, w, h);

      const shake = this.camera.shakeOffset();
      ctx.save();
      ctx.translate(w / 2 + shake.x, h / 2 + shake.y);
      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.x, -this.camera.y);

      this.drawBackground(ctx, scene);

      const sorted = this.entities
        .filter((e) => e.alive)
        .sort((a, b) => a.z - b.z || a.y - b.y);

      for (const entity of sorted) {
        this.drawEntity(ctx, entity);
      }
      this.fx.draw(ctx);

      if (this.settings.debug) {
        ctx.strokeStyle = 'rgba(52, 211, 153, .75)';
        ctx.lineWidth = 1 / this.camera.zoom;
        for (const entity of sorted) {
          ctx.strokeRect(entity.x - entity.w / 2, entity.y - entity.h / 2, entity.w, entity.h);
        }
      }
      ctx.restore();
      this.fx.drawFlash(ctx, w, h);
    }

    drawBackground(ctx, scene) {
      if (!scene) return;
      const asset = this.data.assets?.images?.[scene.bgImage];
      const img = asset ? this.images[scene.bgImage] : null;
      if (img) {
        const scale = Math.max(scene.width / img.width, scene.height / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (scene.width - dw) / 2, (scene.height - dh) / 2, dw, dh);
      }
    }

    drawEntity(ctx, entity) {
      if (!entity.visible || entity.opacity <= 0) return;
      ctx.save();
      ctx.globalAlpha = clamp(entity.opacity, 0, 1);
      ctx.translate(entity.x, entity.y);
      if (entity.rotation) ctx.rotate((entity.rotation * Math.PI) / 180);
      const w = entity.w;
      const h = entity.h;

      if (entity.render === 'sprite') {
        const img = this.images[entity.sprite];
        if (img) {
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
        } else {
          this.drawShape(ctx, entity, w, h, true);
        }
      } else if (entity.render === 'text') {
        ctx.fillStyle = entity.textColor || entity.color || '#fff';
        ctx.font = `${entity.fontSize || 18}px ${entity.font || 'sans-serif'}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(entity.text ?? ''), 0, 0);
      } else {
        this.drawShape(ctx, entity, w, h, false);
      }
      ctx.restore();
    }

    drawShape(ctx, entity, w, h, outline) {
      ctx.fillStyle = entity.color || '#38bdf8';
      if (outline) {
        ctx.strokeStyle = 'rgba(5,12,20,.55)';
        ctx.lineWidth = 2;
      }
      if (entity.shape === 'circle') {
        ctx.beginPath();
        ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (outline) ctx.stroke();
      } else if (entity.shape === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(0, -h / 2);
        ctx.lineTo(w / 2, h / 2);
        ctx.lineTo(-w / 2, h / 2);
        ctx.closePath();
        ctx.fill();
        if (outline) ctx.stroke();
      } else {
        const r = Math.min(6, w / 4, h / 4);
        ctx.beginPath();
        ctx.moveTo(-w / 2 + r, -h / 2);
        ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
        ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
        ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
        ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
        ctx.closePath();
        ctx.fill();
        if (outline) ctx.stroke();
      }
    }
  }

  function boot(data, mount) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => boot(data, mount), { once: true });
      return null;
    }
    return new Game(data, mount);
  }

  global.BlockForgeRuntime = { boot, version: VERSION };
})(typeof window !== 'undefined' ? window : globalThis);
