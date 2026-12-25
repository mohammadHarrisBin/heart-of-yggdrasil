// Heart of Yggdrasil — game logic, state machine, combat, AI, HUD and input.
import { LEVELS } from './levels.js';
import { clamp } from './pixel.js';
import { drawTitleFrame } from './art-weapons.js';
import { Renderer } from './renderer.js';

export const WEAPONS = [
  { key: 'repeater', name: 'RUNE REPEATER', cost: 1, damage: 16, pellets: 1, spread: 0.012, cooldown: 0.135, range: 26, kick: 0.25 },
  { key: 'breaker', name: 'WORLD BREAKER', cost: 2, damage: 9, pellets: 8, spread: 0.115, cooldown: 0.72, range: 22, kick: 0.62 },
];

export const ENEMY_DEFS = {
  root: { hp: 34, speed: 2.35, radius: 0.34, hitRadius: 0.43, damage: 9, attackRange: 1.04, windup: 0.26, cooldown: 1.0 },
  hound: { hp: 76, speed: 2.5, radius: 0.44, hitRadius: 0.53, damage: 15, attackRange: 1.16, windup: 0.36, cooldown: 1.65, dashSpeed: 6.6 },
  raven: { hp: 34, speed: 2.25, radius: 0.36, hitRadius: 0.45, damage: 10, cooldown: 1.85, orbSpeed: 4.8, orb: 'spore', preferred: 4.7 },
  thrall: { hp: 62, speed: 1.65, radius: 0.36, hitRadius: 0.45, damage: 14, cooldown: 2.2, orbSpeed: 6.2, orb: 'rune', preferred: 5.3 },
};

const ENEMY_ART = {
  root: { w: 0.78, h: 0.72, z: 0 },
  hound: { w: 0.98, h: 0.84, z: 0 },
  raven: { w: 0.7, h: 0.66, z: 0.28 },
  thrall: { w: 0.66, h: 0.94, z: 0.02 },
};

const PARTICLE_COLORS = {
  wood: ['#d8b271', '#a87a45', '#7a522c', '#f1d9a6'],
  teal: ['#8affdf', '#3fd8c0', '#d6fff5', '#ffd36b'],
  ember: ['#ffd36b', '#ff9b3d', '#ff6a3a', '#fff0b8'],
  spore: ['#a5ffb8', '#4be0b0', '#e6fff2', '#2e8a75'],
  rune: ['#ff9ac8', '#ff6a9a', '#ffd5e6', '#7b2a4c'],
  gold: ['#ffe08a', '#ffd36b', '#ff9b3d', '#fff6cf'],
  red: ['#ff7a66', '#e04a3a', '#8f1e2e'],
  purple: ['#c58cff', '#7b4bd8', '#e6d6ff'],
};

function loadSettings() {
  const defaults = { sens: 1, muted: false };
  try {
    const raw = localStorage.getItem('hoy-settings-v1');
    if (!raw) return defaults;
    const data = JSON.parse(raw);
    return { sens: clamp(Number(data.sens) || 1, 0.4, 2.2), muted: !!data.muted };
  } catch {
    return defaults;
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem('hoy-settings-v1', JSON.stringify(settings));
  } catch {
    /* storage can be unavailable in private mode; settings simply are not persisted */
  }
}

function rayCircle(px, py, dx, dy, cx, cy, r) {
  const ox = cx - px;
  const oy = cy - py;
  const t = ox * dx + oy * dy;
  if (t < -r) return -1;
  const d2 = ox * ox + oy * oy - t * t;
  const r2 = r * r;
  if (d2 > r2) return -1;
  const th = t - Math.sqrt(r2 - d2);
  if (th >= 0) return th;
  const th2 = t + Math.sqrt(r2 - d2);
  return th2 >= 0 ? 0 : -1;
}

function dist2D(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export class Game {
  constructor(art, sfx) {
    this.art = art;
    this.sfx = sfx;
    this.canvas = document.getElementById('game-canvas');
    this.titleCanvas = document.getElementById('title-canvas');
    this.titleCtx = this.titleCanvas.getContext('2d');
    this.titleCtx.imageSmoothingEnabled = false;
    this.renderer = new Renderer(this.canvas, art);

    this.settings = loadSettings();
    this.sfx.setMuted(this.settings.muted);

    const params = new URLSearchParams(location.search);
    const forced = params.get('touch') === '1' ? true : params.get('touch') === '0' ? false : null;
    const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    this.isTouch = forced !== null ? forced : coarse || (navigator.maxTouchPoints > 0 && 'ontouchstart' in window);
    document.body.classList.toggle('is-touch', this.isTouch);

    const $ = (id) => document.getElementById(id);
    this.dom = {
      titleScreen: $('title-screen'),
      btnStart: $('btn-start'),
      hud: $('hud'),
      objectiveText: $('objective-text'),
      runeLabel: $('rune-label'),
      runePips: $('rune-pips'),
      healthPanel: $('health-panel'),
      healthValue: $('health-value'),
      healthFill: $('health-fill'),
      ammoValue: $('ammo-value'),
      ammoMax: $('ammo-max'),
      weaponName: $('weapon-name'),
      ammoPanel: $('ammo-panel'),
      minimap: $('minimap'),
      bossBar: $('boss-bar'),
      bossName: $('boss-name'),
      bossSub: $('boss-sub'),
      bossFill: $('boss-fill'),
      btnPause: $('btn-pause'),
      crosshair: $('crosshair'),
      hitmarker: $('hitmarker'),
      fxDamage: $('fx-damage'),
      fxLowHealth: $('fx-low-health'),
      fxGold: $('fx-gold'),
      toast: $('toast'),
      chapterCard: $('chapter-card'),
      chapterKicker: $('chapter-kicker'),
      chapterTitle: $('chapter-title'),
      chapterSub: $('chapter-sub'),
      interactPrompt: $('interact-prompt'),
      interactText: $('interact-text'),
      touchControls: $('touch-controls'),
      joyZone: $('joy-zone'),
      joystick: $('joystick'),
      joystickKnob: $('joystick-knob'),
      lookZone: $('look-zone'),
      btnFire: $('btn-fire'),
      btnFireLabel: $('btn-fire-label'),
      btnSwitch: $('btn-switch'),
      pauseScreen: $('pause-screen'),
      btnResume: $('btn-resume'),
      btnRestart: $('btn-restart'),
      btnQuit: $('btn-quit'),
      btnMute: $('btn-mute'),
      sensSlider: $('sens-slider'),
      sensValue: $('sens-value'),
      endScreen: $('end-screen'),
      endKicker: $('end-kicker'),
      endTitle: $('end-title'),
      endSub: $('end-sub'),
      statTime: $('stat-time'),
      statKills: $('stat-kills'),
      statAccuracy: $('stat-accuracy'),
      endRank: $('end-rank'),
      btnAgain: $('btn-again'),
      btnTitleEnd: $('btn-title-end'),
      ripOverlay: $('rip-overlay'),
      ripKicker: $('rip-kicker'),
      ripTitle: $('rip-title'),
      ripSub: $('rip-sub'),
      loading: $('loading'),
    };

    this.state = 'title';
    this.frozen = false;
    this.levelIndex = 0;
    this.level = null;
    this.enemies = [];
    this.enemySeq = 0;
    this.pickups = [];
    this.wards = [];
    this.boss = null;
    this.portal = null;
    this.projectiles = [];
    this.particles = [];
    this.keys = { a: false, b: false };
    this.player = this.makeBlankPlayer();
    this.run = { time: 0, kills: 0, shots: 0, hits: 0, deaths: 0 };
    this.levelSnapshot = { time: 0, kills: 0, shots: 0, hits: 0 };
    this.levelTime = 0;
    this.runTime = 0;
    this.animT = 0;
    this.levelKills = 0;
    this.flow = null;
    this.flowTimer = 0;
    this.flowDirty = false;
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.damageFlash = 0;
    this.hitMarker = 0;
    this.killMarker = 0;
    this.chapterTimer = 0;
    this.toastTimer = 0;
    this.portalWarnCd = 0;
    this.bossWarnCd = 0;
    this.ripTime = 0;
    this.ripHeartTaken = false;
    this.ripMode = 'win';
    this.interactReady = false;
    this.startTime = performance.now();
    this.lastTime = this.startTime;
    this.titleDrawAt = 0;
    this.titleT = 0;
    this.frameCount = 0;
    this.wasLocked = false;
    this.hudCache = {};
    this.debugGod = false;
    this.bot = { fire: false, active: false };

    this.input = {
      keys: new Set(),
      mouseDown: false,
      spaceDown: false,
      touchFire: false,
      joyX: 0,
      joyY: 0,
      joyId: null,
      joyMax: 44,
      lookId: null,
      lookLastX: 0,
      lookLastY: 0,
    };

    this.bindUI();
    this.bindInput();
    this.showTitle();

    this._loop = this.loop.bind(this);
    requestAnimationFrame(this._loop);
    window.addEventListener('resize', () => {
      this.renderer.resize(window.innerWidth, window.innerHeight);
    });
    this.debug = this.makeDebug();
  }

  makeBlankPlayer() {
    return {
      x: 0,
      y: 0,
      yaw: 0,
      pitch: 0,
      hp: 100,
      maxHp: 100,
      ammo: 56,
      maxAmmo: 140,
      weapon: 0,
      hasBreaker: false,
      cooldown: 0,
      recoil: 0,
      muzzle: 0,
      raise: 0,
      bobPhase: 0,
      moving: 0,
      invuln: 0,
      dead: false,
    };
  }

  setState(state) {
    this.state = state;
    document.body.dataset.state = state;
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0.0001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (this.state === 'title') {
      const t = now / 1000;
      if (t - this.titleDrawAt > 1 / 30) {
        drawTitleFrame(this.titleCtx, this.art.title, t);
        this.titleDrawAt = t;
        this.titleT = t;
      }
    }
    if (!this.frozen) this.advance(dt);
    requestAnimationFrame(this._loop);
  }

  advance(dt) {
    this.frameCount++;
    if (this.state === 'playing') {
      this.update(dt);
      this.renderer.render(this);
    } else if (this.state === 'rip') {
      this.updateRip(dt);
      this.renderer.render(this);
    }
  }

  /* ================================================================== */
  /* UI wiring, state transitions and pointer lock                        */
  /* ================================================================== */
  bindUI() {
    const d = this.dom;
    d.btnStart.addEventListener('click', () => {
      if (this.state === 'title') this.startRun();
    });
    d.btnPause.addEventListener('click', () => {
      if (this.state === 'playing') this.pauseGame();
    });
    d.btnResume.addEventListener('click', () => this.resumeGame());
    d.btnRestart.addEventListener('click', () => this.restartLevelFromPause());
    d.btnQuit.addEventListener('click', () => this.showTitle());
    d.btnMute.addEventListener('click', () => this.toggleMute());
    d.sensSlider.addEventListener('input', () => {
      this.settings.sens = clamp((Number(d.sensSlider.value) || 100) / 100, 0.4, 2.2);
      this.syncSettingsUI();
      saveSettings(this.settings);
    });
    d.btnAgain.addEventListener('click', () => {
      if (this.endMode === 'win') this.startRun();
      else this.retryLevel();
    });
    d.btnTitleEnd.addEventListener('click', () => this.showTitle());
    d.interactPrompt.addEventListener('click', (e) => {
      e.preventDefault();
      this.interact();
    });
    this.syncSettingsUI();
  }

  syncSettingsUI() {
    const d = this.dom;
    d.sensSlider.value = String(Math.round(this.settings.sens * 100));
    d.sensValue.textContent = `${Math.round(this.settings.sens * 100)}%`;
    d.btnMute.textContent = this.settings.muted ? 'SOUND: OFF' : 'SOUND: ON';
    d.btnMute.setAttribute('aria-pressed', String(this.settings.muted));
  }

  toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.sfx.ensure();
    this.sfx.setMuted(this.settings.muted);
    if (!this.settings.muted) this.sfx.pickup();
    saveSettings(this.settings);
    this.syncSettingsUI();
  }

  requestPointerLock() {
    if (this.isTouch) return;
    try {
      const r = this.canvas.requestPointerLock && this.canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => {});
    } catch {
      /* pointer lock is an enhancement; the game still runs without it */
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        /* ignore */
      }
    }
    this.wasLocked = false;
  }

  clearInput() {
    this.input.keys.clear();
    this.input.mouseDown = false;
    this.input.spaceDown = false;
    this.input.touchFire = false;
    this.input.joyX = 0;
    this.input.joyY = 0;
    this.bot = { fire: false, active: false };
    this.input.joyId = null;
    this.input.lookId = null;
    this.dom.btnFire.classList.remove('held');
    this.resetTouchVisuals();
  }

  resetTouchVisuals() {
    const d = this.dom;
    d.joystick.classList.remove('active');
    d.joystick.style.left = '';
    d.joystick.style.top = '';
    d.joystick.style.bottom = '';
    d.joystick.style.transform = '';
    d.joystickKnob.style.transform = 'translate(-50%, -50%)';
    d.lookZone.classList.remove('active');
  }

  showTitle() {
    const d = this.dom;
    this.clearInput();
    this.exitPointerLock();
    this.sfx.stopAmbient();
    this.setState('title');
    d.titleScreen.classList.remove('hidden');
    d.pauseScreen.classList.add('hidden');
    d.endScreen.classList.add('hidden');
    d.ripOverlay.classList.remove('active', 'show');
    d.chapterCard.classList.remove('show');
    d.interactPrompt.classList.remove('show');
    d.toast.classList.remove('show');
    d.bossBar.classList.add('hidden');
    d.fxDamage.style.opacity = '0';
    d.fxLowHealth.style.opacity = '0';
    d.fxGold.style.opacity = '0';
    d.hitmarker.style.opacity = '0';
    d.crosshair.classList.remove('firing');
    this.titleDrawAt = 0;
  }

  startRun() {
    const d = this.dom;
    this.sfx.ensure();
    this.clearInput();
    this.exitPointerLock();
    d.titleScreen.classList.add('hidden');
    d.pauseScreen.classList.add('hidden');
    d.endScreen.classList.add('hidden');
    d.ripOverlay.classList.remove('active', 'show');
    this.run = { time: 0, kills: 0, shots: 0, hits: 0, deaths: 0 };
    this.player = this.makeBlankPlayer();
    this.setState('playing');
    this.loadLevel(0, { kind: 'fresh' });
    this.sfx.startAmbient(0);
    this.requestPointerLock();
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    const d = this.dom;
    this.clearInput();
    this.setState('paused');
    this.pausedAt = performance.now();
    d.pauseScreen.classList.remove('hidden');
    d.interactPrompt.classList.remove('show');
    d.chapterCard.classList.remove('show');
    this.chapterTimer = 0;
    this.sfx.stopAmbient();
    this.exitPointerLock();
    this.syncSettingsUI();
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.dom.pauseScreen.classList.add('hidden');
    this.setState('playing');
    this.sfx.ensure();
    this.sfx.startAmbient(this.levelIndex);
    this.requestPointerLock();
    this.updateHud(true);
  }

  restartLevelFromPause() {
    if (this.state !== 'paused') return;
    this.dom.pauseScreen.classList.add('hidden');
    this.sfx.ensure();
    this.restoreSnapshot();
    this.player.hp = this.player.maxHp;
    this.player.ammo = Math.max(this.player.ammo, 64);
    this.player.dead = false;
    this.setState('playing');
    this.loadLevel(this.levelIndex, { kind: 'retry' });
    this.sfx.startAmbient(this.levelIndex);
    this.requestPointerLock();
  }

  retryLevel() {
    this.dom.pauseScreen.classList.add('hidden');
    this.dom.endScreen.classList.add('hidden');
    this.dom.ripOverlay.classList.remove('active', 'show');
    this.sfx.ensure();
    this.restoreSnapshot();
    this.run.deaths++;
    this.player.hp = this.player.maxHp;
    this.player.ammo = Math.max(this.player.ammo, 64);
    this.player.dead = false;
    this.setState('playing');
    this.loadLevel(this.levelIndex, { kind: 'retry' });
    this.sfx.startAmbient(this.levelIndex);
    this.requestPointerLock();
  }

  restoreSnapshot() {
    if (!this.levelSnapshot) return;
    this.run.time = this.levelSnapshot.time;
    this.run.kills = this.levelSnapshot.kills;
    this.run.shots = this.levelSnapshot.shots;
    this.run.hits = this.levelSnapshot.hits;
  }

  computedStats() {
    const shots = this.run.shots;
    const accuracy = shots > 0 ? Math.round((this.run.hits / shots) * 100) : 0;
    return { time: this.run.time, kills: this.run.kills, shots, hits: this.run.hits, accuracy, deaths: this.run.deaths };
  }

  showEndScreen(mode) {
    const d = this.dom;
    const stats = this.computedStats();
    this.endMode = mode;
    d.endScreen.dataset.mode = mode;
    d.ripOverlay.classList.remove('active', 'show');
    d.interactPrompt.classList.remove('show');
    d.bossBar.classList.add('hidden');
    d.fxDamage.style.opacity = '0';
    d.fxLowHealth.style.opacity = '0';
    d.fxGold.style.opacity = '0';
    d.crosshair.classList.remove('firing');
    d.toast.classList.remove('show');
    d.chapterCard.classList.remove('show');
    let rank;
    if (mode === 'win') {
      d.endKicker.textContent = 'THE WORLD TREE TREMBLES';
      d.endTitle.textContent = 'THE HEART IS YOURS';
      d.endSub.textContent = 'Loki is broken. The heart of Yggdrasil beats in your hand.';
      d.btnAgain.textContent = 'RUN IT AGAIN';
      if (stats.accuracy >= 65 && stats.time <= 420) rank = 'GODSLAYER';
      else if (stats.accuracy >= 50 && stats.time <= 660) rank = 'HEART-THIEF';
      else if (stats.time <= 780) rank = 'TRICKSTER\'S BANE';
      else rank = 'WORLD-TREE WALKER';
    } else {
      const lvl = LEVELS[this.levelIndex];
      d.endKicker.textContent = 'THE WORLD TREE CLAIMS ANOTHER';
      d.endTitle.textContent = 'THE ROOTS TAKE YOU';
      d.endSub.textContent = `Fallen in ${lvl ? lvl.name : 'the roots'}. Loki's heart still beats on the throne.`;
      d.btnAgain.textContent = 'RISE AGAIN';
      rank = 'ROOT-FODDER';
    }
    d.statTime.textContent = formatTime(stats.time);
    d.statKills.textContent = String(stats.kills);
    d.statAccuracy.textContent = `${stats.accuracy}%`;
    d.endRank.textContent = `RANK // ${rank}`;
    d.endScreen.classList.remove('hidden');
  }

  /* ================================================================== */
  /* Keyboard, mouse and touch input                                      */
  /* ================================================================== */
  bindInput() {
    const input = this.input;
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => {
      input.keys.delete(e.code);
      if (e.code === 'Space') input.spaceDown = false;
    });
    document.addEventListener('mousemove', (e) => {
      if (this.isTouch || this.state !== 'playing') return;
      if (document.pointerLockElement !== this.canvas) return;
      const s = this.settings.sens;
      this.player.yaw += (e.movementX || 0) * 0.0021 * s;
      this.player.pitch = clamp(this.player.pitch - (e.movementY || 0) * 0.0015 * s, -0.5, 0.5);
    });
    document.addEventListener('mousedown', (e) => {
      if (this.isTouch || e.button !== 0 || e.target !== this.canvas) return;
      if (this.state !== 'playing') return;
      if (document.pointerLockElement !== this.canvas) this.requestPointerLock();
      input.mouseDown = true;
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) input.mouseDown = false;
    });
    window.addEventListener('contextmenu', (e) => {
      if (e.target === this.canvas) e.preventDefault();
    });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === this.canvas) {
        this.wasLocked = true;
      } else if (this.wasLocked) {
        this.wasLocked = false;
        if (this.state === 'playing' && !this.isTouch && !this.frozen) this.pauseGame();
      }
    });
    document.addEventListener('pointerlockerror', () => {
      if (this.state === 'playing' && !this.isTouch) this.toast('CLICK THE VIEW TO CAPTURE YOUR MOUSE', 2.2);
    });
    this.canvas.addEventListener('click', () => {
      if (this.state === 'playing' && !this.isTouch && document.pointerLockElement !== this.canvas) this.requestPointerLock();
    });

    const d = this.dom;
    const touchReset = (e) => {
      e.preventDefault();
    };
    d.touchControls.addEventListener('touchstart', touchReset, { passive: false });
    d.touchControls.addEventListener('touchmove', touchReset, { passive: false });

    // virtual stick zone (left side)
    d.joyZone.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing' || input.joyId !== null) return;
      e.preventDefault();
      input.joyId = e.pointerId;
      try {
        d.joyZone.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      d.joystick.classList.add('active');
      d.joystick.style.left = `${e.clientX}px`;
      d.joystick.style.top = `${e.clientY}px`;
      d.joystick.style.bottom = 'auto';
      d.joystick.style.transform = 'translate(-50%, -50%)';
      this.updateJoy(e.clientX, e.clientY);
    });
    d.joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== input.joyId) return;
      e.preventDefault();
      this.updateJoy(e.clientX, e.clientY);
    });
    const endJoy = (e) => {
      if (e.pointerId !== input.joyId) return;
      e.preventDefault();
      input.joyId = null;
      input.joyX = 0;
      input.joyY = 0;
      d.joystick.classList.remove('active');
      d.joystick.style.left = '';
      d.joystick.style.top = '';
      d.joystick.style.bottom = '';
      d.joystick.style.transform = '';
      d.joystickKnob.style.transform = 'translate(-50%, -50%)';
    };
    d.joyZone.addEventListener('pointerup', endJoy);
    d.joyZone.addEventListener('pointercancel', endJoy);
    d.joyZone.addEventListener('lostpointercapture', endJoy);

    // drag-to-look zone (right side)
    d.lookZone.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing' || input.lookId !== null) return;
      e.preventDefault();
      input.lookId = e.pointerId;
      input.lookLastX = e.clientX;
      input.lookLastY = e.clientY;
      d.lookZone.classList.add('active');
      try {
        d.lookZone.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    });
    d.lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== input.lookId || this.state !== 'playing') return;
      e.preventDefault();
      const dx = e.clientX - input.lookLastX;
      const dy = e.clientY - input.lookLastY;
      input.lookLastX = e.clientX;
      input.lookLastY = e.clientY;
      const s = this.settings.sens;
      this.player.yaw += dx * 0.0048 * s;
      this.player.pitch = clamp(this.player.pitch - dy * 0.0034 * s, -0.5, 0.5);
    });
    const endLook = (e) => {
      if (e.pointerId !== input.lookId) return;
      input.lookId = null;
      d.lookZone.classList.remove('active');
    };
    d.lookZone.addEventListener('pointerup', endLook);
    d.lookZone.addEventListener('pointercancel', endLook);
    d.lookZone.addEventListener('lostpointercapture', endLook);

    // fire / rip button
    d.btnFire.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.state !== 'playing') return;
      if (this.interactReady) {
        this.interact();
        return;
      }
      input.touchFire = true;
      d.btnFire.classList.add('held');
      try {
        d.btnFire.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    });
    const endFire = (e) => {
      if (e) e.preventDefault();
      input.touchFire = false;
      d.btnFire.classList.remove('held');
    };
    d.btnFire.addEventListener('pointerup', endFire);
    d.btnFire.addEventListener('pointercancel', endFire);
    d.btnFire.addEventListener('lostpointercapture', endFire);
    d.btnSwitch.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.state !== 'playing') return;
      this.selectWeapon(this.player.weapon === 0 ? 1 : 0);
    });
  }

  updateJoy(clientX, clientY) {
    const joy = this.dom.joystick;
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const maxR = this.input.joyMax;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    this.input.joyX = dx / maxR;
    this.input.joyY = dy / maxR;
    this.dom.joystickKnob.style.transform = `translate(-50%, -50%) translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  }

  onKeyDown(e) {
    const code = e.code;
    const input = this.input;
    if (code === 'Enter' || code === 'NumpadEnter') {
      if (this.state === 'title') {
        e.preventDefault();
        this.startRun();
        return;
      }
      if (this.state === 'victory' || this.state === 'dead') {
        e.preventDefault();
        this.dom.btnAgain.click();
        return;
      }
      if (this.state === 'paused') {
        e.preventDefault();
        this.resumeGame();
        return;
      }
    }
    if (code === 'Escape') {
      if (this.state === 'playing') {
        this.pauseGame();
      } else if (this.state === 'paused' && performance.now() - (this.pausedAt || 0) > 300) {
        this.resumeGame();
      }
      return;
    }
    if (code === 'KeyP') {
      if (this.state === 'playing') this.pauseGame();
      else if (this.state === 'paused') this.resumeGame();
      return;
    }
    if (this.state !== 'playing') return;
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(code)) {
      input.keys.add(code);
      if (code.startsWith('Arrow')) e.preventDefault();
      return;
    }
    if (code === 'Space') {
      e.preventDefault();
      input.spaceDown = true;
      return;
    }
    if (e.repeat) return;
    if (code === 'KeyE') {
      this.interact();
      return;
    }
    if (code === 'Digit1') {
      this.selectWeapon(0);
      return;
    }
    if (code === 'Digit2') {
      this.selectWeapon(1);
      return;
    }
    if (code === 'KeyQ') {
      this.selectWeapon(this.player.weapon === 0 ? 1 : 0);
    }
  }

  selectWeapon(index) {
    if (this.state !== 'playing') return;
    if (index === 1 && !this.player.hasBreaker) {
      this.toast('THE WORLD BREAKER STILL SLEEPS IN THE ARMOURY', 1.8);
      return;
    }
    if (this.player.weapon === index) return;
    this.player.weapon = index;
    this.player.raise = 1;
    this.player.cooldown = Math.max(this.player.cooldown, 0.2);
    this.sfx.empty();
    this.updateHud(true);
  }

  /* ================================================================== */
  /* Level loading and world queries                                      */
  /* ================================================================== */
  spawnEnemy(type, x, y, opts = {}) {
    const def = ENEMY_DEFS[type];
    return {
      id: `e${this.enemySeq++}`,
      type,
      x,
      y,
      hp: def.hp,
      maxHp: def.hp,
      radius: def.radius,
      hitRadius: def.hitRadius,
      alive: true,
      alerted: !!opts.alerted,
      summoned: !!opts.summoned,
      state: 'idle',
      animT: Math.random() * 2,
      hurtT: 0,
      attackCd: 0.4 + Math.random() * 0.6,
      attackT: 0,
      dashT: 0,
      dashDX: 0,
      dashDY: 0,
      dashHit: false,
      castT: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeT: 1.2 + Math.random() * 2,
      teleportCd: 2.5 + Math.random() * 3,
      bobSeed: Math.random() * 6,
      frames: this.art.enemies[type].frames,
    };
  }

  loadLevel(index, opts = {}) {
    const kind = opts.kind || 'fresh';
    const base = LEVELS[index];
    const d = this.dom;
    this.clearInput();
    this.levelIndex = index;
    this.level = { ...base, tiles: new Uint8Array(base.tiles) };
    const p = this.player;
    const st = base.start;
    p.x = st.x;
    p.y = st.y;
    p.yaw = st.yaw;
    p.pitch = 0;
    p.cooldown = 0;
    p.recoil = 0;
    p.muzzle = 0;
    p.raise = 0;
    p.bobPhase = 0;
    p.moving = 0;
    p.invuln = 0;
    p.dead = false;
    if (kind === 'next') {
      p.hp = Math.min(p.maxHp, p.hp + 20);
      p.ammo = Math.min(p.maxAmmo, p.ammo + 24);
    }
    this.keys = { a: false, b: false };
    this.enemies = [];
    this.pickups = [];
    this.wards = [];
    this.boss = null;
    this.portal = null;
    this.projectiles = [];
    this.particles = [];
    this.enemySeq = 0;
    this.flow = null;
    this.flowTimer = 0;
    this.flowDirty = false;

    for (const e of base.entities) {
      switch (e.kind) {
        case 'player':
          break;
        case 'portal':
          this.portal = { x: e.x, y: e.y, open: this.enemies.length === 0 && !base.isBossLevel, wasOpen: false };
          break;
        case 'boss':
          this.boss = {
            x: e.x,
            y: e.y,
            hp: 560,
            maxHp: 560,
            state: 'dormant',
            attackCd: 1.6,
            summonCd: 5,
            pattern: 0,
            roarT: 0,
            castT: 0,
            animT: 0,
            hurtT: 0,
          };
          break;
        case 'ward':
          this.wards.push({ x: e.x, y: e.y, hp: 44, maxHp: 44, alive: true, hurtT: 0, bobSeed: Math.random() * 6 });
          break;
        case 'root':
        case 'hound':
        case 'raven':
        case 'thrall':
          this.enemies.push(this.spawnEnemy(e.kind, e.x, e.y, { alerted: false }));
          break;
        case 'health':
        case 'megahealth':
        case 'ammo':
        case 'weapon':
        case 'runeA':
        case 'runeB':
          this.pickups.push({ kind: e.kind, x: e.x, y: e.y, taken: false, bobSeed: Math.random() * 6 });
          break;
      }
    }
    if (base.isBossLevel) this.portal = null;

    this.levelTime = 0;
    this.runTime = 0;
    this.animT = 0;
    this.levelKills = 0;
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.damageFlash = 0;
    this.hitMarker = 0;
    this.killMarker = 0;
    this.portalWarnCd = 0;
    this.bossWarnCd = 0;
    this.chapterTimer = 0;
    this.toastTimer = 0;
    this.interactReady = false;
    this.ripTime = 0;
    this.ripHeartTaken = false;
    this.levelSnapshot = { kills: this.run.kills, shots: this.run.shots, hits: this.run.hits, time: this.run.time };
    d.ripOverlay.classList.remove('active', 'show');
    d.endScreen.classList.add('hidden');
    d.pauseScreen.classList.add('hidden');
    d.titleScreen.classList.add('hidden');
    d.toast.classList.remove('show');
    d.fxGold.style.opacity = '0';
    d.interactPrompt.classList.remove('show');
    this.computeFlow();
    this.showChapterCard();
    this.updateInteractDom();
    this.updateHud(true);
  }

  /* -------------------------- collision ---------------------------- */
  canStand(x, y, r) {
    const w = this.level.w;
    const h = this.level.h;
    const tiles = this.level.tiles;
    const xl = Math.floor(x - r);
    const xr = Math.floor(x + r);
    const yt = Math.floor(y - r);
    const yb = Math.floor(y + r);
    if (xl < 0 || yt < 0 || xr >= w || yb >= h) return false;
    if (tiles[yt * w + xl] !== 0 || tiles[yt * w + xr] !== 0 || tiles[yb * w + xl] !== 0 || tiles[yb * w + xr] !== 0) return false;
    return true;
  }

  blockedBySolids(x, y, r, self) {
    if (this.boss && self !== this.boss) {
      const dx = x - this.boss.x;
      const dy = y - this.boss.y;
      const rr = r + 0.72;
      if (dx * dx + dy * dy < rr * rr) return true;
    }
    for (const w of this.wards) {
      if (!w.alive || self === w) continue;
      const dx = x - w.x;
      const dy = y - w.y;
      const rr = r + 0.46;
      if (dx * dx + dy * dy < rr * rr) return true;
    }
    return false;
  }

  canActorStand(x, y, r, self) {
    return this.canStand(x, y, r) && !this.blockedBySolids(x, y, r, self);
  }

  moveActor(actor, dx, dy, r, self = actor) {
    let moved = 0;
    const nx = actor.x + dx;
    if (this.canActorStand(nx, actor.y, r, self)) {
      actor.x = nx;
      moved += Math.abs(dx);
    }
    const ny = actor.y + dy;
    if (this.canActorStand(actor.x, ny, r, self)) {
      actor.y = ny;
      moved += Math.abs(dy);
    }
    return moved;
  }

  /* --------------------------- ray casting -------------------------- */
  castRay(x, y, dx, dy, maxDist = 40) {
    const w = this.level.w;
    const h = this.level.h;
    const tiles = this.level.tiles;
    let mapX = x | 0;
    let mapY = y | 0;
    const deltaX = dx === 0 ? 1e30 : Math.abs(1 / dx);
    const deltaY = dy === 0 ? 1e30 : Math.abs(1 / dy);
    let stepX;
    let stepY;
    let sideDistX;
    let sideDistY;
    if (dx < 0) {
      stepX = -1;
      sideDistX = (x - mapX) * deltaX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1 - x) * deltaX;
    }
    if (dy < 0) {
      stepY = -1;
      sideDistY = (y - mapY) * deltaY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1 - y) * deltaY;
    }
    let side = 0;
    let steps = 0;
    while (steps++ < 110) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaY;
        mapY += stepY;
        side = 1;
      }
      const d = side === 0 ? sideDistX - deltaX : sideDistY - deltaY;
      if (d > maxDist) break;
      if (mapX < 0 || mapY < 0 || mapX >= w || mapY >= h) return { dist: d, tile: 1, side, hit: true };
      const t = tiles[mapY * w + mapX];
      if (t !== 0) return { dist: d, tile: t, side, hit: true };
    }
    return { dist: maxDist, tile: 0, side, hit: false };
  }

  hasLOS(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const d = Math.hypot(dx, dy);
    if (d < 0.001) return true;
    const r = this.castRay(x1, y1, dx / d, dy / d, d);
    return r.dist >= d - 0.07;
  }

  /* --------------------------- flow field --------------------------- */
  computeFlow() {
    if (!this.level) return;
    const w = this.level.w;
    const h = this.level.h;
    const tiles = this.level.tiles;
    const flow = new Int16Array(w * h).fill(-1);
    const queue = new Int32Array(w * h);
    const sx = clamp(Math.floor(this.player.x), 0, w - 1);
    const sy = clamp(Math.floor(this.player.y), 0, h - 1);
    let head = 0;
    let tail = 0;
    const start = sy * w + sx;
    if (tiles[start] !== 0) {
      // player is somehow inside a wall; pick the nearest open neighbour
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = sx + dx;
        const ny = sy + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && tiles[ny * w + nx] === 0) {
          flow[ny * w + nx] = 0;
          queue[tail++] = ny * w + nx;
        }
      }
    } else {
      flow[start] = 0;
      queue[tail++] = start;
    }
    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % w;
      const cy = (cur / w) | 0;
      const nd = flow[cur] + 1;
      if (cx > 0) {
        const ni = cur - 1;
        if (tiles[ni] === 0 && flow[ni] < 0) { flow[ni] = nd; queue[tail++] = ni; }
      }
      if (cx < w - 1) {
        const ni = cur + 1;
        if (tiles[ni] === 0 && flow[ni] < 0) { flow[ni] = nd; queue[tail++] = ni; }
      }
      if (cy > 0) {
        const ni = cur - w;
        if (tiles[ni] === 0 && flow[ni] < 0) { flow[ni] = nd; queue[tail++] = ni; }
      }
      if (cy < h - 1) {
        const ni = cur + w;
        if (tiles[ni] === 0 && flow[ni] < 0) { flow[ni] = nd; queue[tail++] = ni; }
      }
    }
    this.flow = flow;
    this.flowTimer = 0.22;
  }

  flowDir(e) {
    if (!this.flow) return null;
    const w = this.level.w;
    const cx = Math.floor(e.x);
    const cy = Math.floor(e.y);
    if (cx < 0 || cy < 0 || cx >= w || cy >= this.level.h) return null;
    const cur = cy * w + cx;
    let best = this.flow[cur];
    if (best < 0) return null;
    let bx = -1;
    let by = -1;
    const check = (nx, ny) => {
      if (nx < 0 || ny < 0 || nx >= w || ny >= this.level.h) return;
      const v = this.flow[ny * w + nx];
      if (v >= 0 && v < best) {
        best = v;
        bx = nx;
        by = ny;
      }
    };
    check(cx - 1, cy);
    check(cx + 1, cy);
    check(cx, cy - 1);
    check(cx, cy + 1);
    if (bx < 0) return null;
    const tx = bx + 0.5 - e.x;
    const ty = by + 0.5 - e.y;
    const len = Math.hypot(tx, ty);
    if (len < 0.02) return null;
    return { x: tx / len, y: ty / len };
  }

  /* ------------------------ render list ---------------------------- */
  getRenderables() {
    const list = [];
    const art = this.art;
    const t = this.animT;
    if (this.portal) {
      list.push({ x: this.portal.x, y: this.portal.y, z: 0.015, w: 0.9, h: 1.0, frame: art.portal[Math.floor(t * 4) % 2], emissive: this.portal.open ? 1 : 6 });
    }
    for (const pk of this.pickups) {
      if (pk.taken) continue;
      let frame;
      let w = 0.34;
      let h = 0.36;
      if (pk.kind === 'health') frame = art.pickups.health;
      else if (pk.kind === 'megahealth') { frame = art.pickups.megahealth; w = 0.42; h = 0.42; }
      else if (pk.kind === 'ammo') frame = art.pickups.ammo;
      else if (pk.kind === 'weapon') { frame = art.pickups.weapon; w = 0.84; h = 0.47; }
      else if (pk.kind === 'runeA') { frame = art.pickups.runeA; w = 0.44; h = 0.44; }
      else frame = art.pickups.runeB;
      if (pk.kind === 'runeB') { w = 0.44; h = 0.44; }
      const z = 0.07 + Math.sin(t * 2.2 + pk.bobSeed) * 0.045;
      list.push({ x: pk.x, y: pk.y, z, w, h, frame, emissive: 2 });
    }
    for (const wd of this.wards) {
      if (!wd.alive) continue;
      list.push({ x: wd.x, y: wd.y, z: 0, w: 0.52, h: 0.88, frame: art.wards.frames[wd.hp < wd.maxHp * 0.55 ? 1 : 0], flash: wd.hurtT > 0.08, emissive: 4 });
    }
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const info = ENEMY_ART[e.type];
      const g = art.enemies[e.type];
      let fi;
      if (e.type === 'root') fi = e.state === 'attack' ? 2 : Math.floor(e.animT * 8) % 2;
      else if (e.type === 'hound') fi = e.state === 'windup' ? 2 : e.state === 'dash' ? 3 : Math.floor(e.animT * 7) % 2;
      else if (e.type === 'raven') fi = Math.floor(e.animT * 8) % 3;
      else fi = e.castT > 0 ? 2 : Math.floor(e.animT * 5) % 2;
      let z = info.z;
      if (e.type === 'raven') z += Math.sin(t * 3 + e.bobSeed) * 0.055;
      list.push({ x: e.x, y: e.y, z, w: info.w, h: info.h, frame: g.frames[fi], flash: e.hurtT > 0.07, emissive: e.type === 'raven' ? 6 : 0 });
    }
    if (this.boss) {
      const b = this.boss;
      const key = b.state === 'dormant' || b.state === 'warded' ? 'warded' : b.state === 'active' ? 'active' : b.state === 'phase2' ? 'phase2' : b.state === 'down' ? 'down' : 'heartless';
      list.push({ x: b.x, y: b.y, z: 0, w: 1.42, h: 1.34, frame: art.boss.frames[key], flash: false, emissive: b.state === 'down' ? 5 : 0 });
      if (b.state === 'warded' || b.state === 'dormant') {
        list.push({ x: b.x, y: b.y, z: -0.44, w: 2.15, h: 2.15, frame: art.bossWard, emissive: 2 });
      }
    }
    for (const pr of this.projectiles) {
      const frames = art.orbs[pr.type] || art.orbs.boss;
      list.push({ x: pr.x, y: pr.y, z: pr.z - 0.14, w: 0.3, h: 0.3, frame: frames[Math.floor(t * 10 + pr.seed) % 2], emissive: 0 });
    }
    return list;
  }

  /* ================================================================== */
  /* Core update: movement, weapons, pickups and damage                   */
  /* ================================================================== */
  update(dt) {
    const p = this.player;
    this.animT += dt;
    this.levelTime += dt;
    this.run.time += dt;
    p.invuln = Math.max(0, p.invuln - dt);
    p.cooldown = Math.max(0, p.cooldown - dt);
    p.muzzle = Math.max(0, p.muzzle - dt);
    p.recoil = Math.max(0, p.recoil - dt * 7.5);
    p.raise = Math.max(0, p.raise - dt * 5.5);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 3.2);
    this.hitMarker = Math.max(0, this.hitMarker - dt);
    this.killMarker = Math.max(0, this.killMarker - dt);
    this.portalWarnCd = Math.max(0, this.portalWarnCd - dt);
    this.bossWarnCd = Math.max(0, this.bossWarnCd - dt);
    this.updateShake(dt);
    this.updatePlayer(dt);
    this.updateFiring();
    this.flowTimer -= dt;
    if (this.flowTimer <= 0 || this.flowDirty) {
      this.computeFlow();
      this.flowDirty = false;
    }
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    if (this.state !== 'playing') return;
    this.updatePickups();
    if (this.state !== 'playing') return;
    this.updatePortal();
    if (this.state !== 'playing') return;
    this.updateChapterToast(dt);
    this.updateInteract();
    this.updateHud();
  }

  updateShake(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.3);
    if (this.shake > 0.003) {
      this.shakeX = (Math.random() * 2 - 1) * this.shake * 6;
      this.shakeY = (Math.random() * 2 - 1) * this.shake * 6;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  updatePlayer(dt) {
    const p = this.player;
    const k = this.input.keys;
    if (k.has('ArrowLeft')) p.yaw -= 2.3 * dt;
    if (k.has('ArrowRight')) p.yaw += 2.3 * dt;
    const up = k.has('KeyW') || k.has('ArrowUp');
    const down = k.has('KeyS') || k.has('ArrowDown');
    let fwd = (up ? 1 : 0) - (down ? 1 : 0) - this.input.joyY;
    let strafe = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.input.joyX;
    const mag = Math.hypot(fwd, strafe);
    if (mag > 1) {
      fwd /= mag;
      strafe /= mag;
    }
    const joyMag = Math.hypot(this.input.joyX, this.input.joyY);
    const sprint = k.has('ShiftLeft') || k.has('ShiftRight') || joyMag > 0.94;
    const speed = sprint ? 4.3 : 3.2;
    const dx = Math.cos(p.yaw);
    const dy = Math.sin(p.yaw);
    const bx = p.x;
    const by = p.y;
    if (Math.abs(fwd) > 0.01 || Math.abs(strafe) > 0.01) {
      const vx = (dx * fwd - dy * strafe) * speed;
      const vy = (dy * fwd + dx * strafe) * speed;
      this.moveActor(p, vx * dt, vy * dt, 0.27, p);
    }
    const moved = Math.hypot(p.x - bx, p.y - by);
    const target = moved > 0.0004 ? 1 : 0;
    p.moving += (target - p.moving) * Math.min(1, dt * 9);
    const spdFactor = sprint ? 1.3 : 1;
    p.bobPhase += dt * (7.2 * spdFactor) * (0.25 + 0.75 * p.moving);
  }

  /* -------------------------- firing ------------------------------- */
  updateFiring() {
    if (this.bot.active && this.bot.fire) {
      this.tryFire();
      return;
    }
    if (this.input.mouseDown || this.input.spaceDown || this.input.touchFire) this.tryFire();
  }

  tryFire() {
    const p = this.player;
    if (this.state !== 'playing' || p.dead || p.cooldown > 0 || p.raise > 0.35) return;
    const weapon = WEAPONS[p.weapon];
    if (p.ammo < weapon.cost) {
      this.sfx.empty();
      p.cooldown = 0.28;
      this.toast('NO SAP — FIND A SAP VIAL', 1.3);
      return;
    }
    p.ammo -= weapon.cost;
    p.cooldown = weapon.cooldown;
    p.recoil = 1;
    p.muzzle = 0.07;
    this.run.shots++;
    const key = weapon.key;
    let hitAny = false;
    for (let i = 0; i < weapon.pellets; i++) {
      const a = p.yaw + (Math.random() * 2 - 1) * weapon.spread;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const wall = this.castRay(p.x, p.y, dx, dy, weapon.range);
      const maxD = Math.min(weapon.range, wall.dist + 0.03);
      let best = null;
      let bestD = maxD + 0.001;
      const consider = (kind, ref, cx, cy, r) => {
        const th = rayCircle(p.x, p.y, dx, dy, cx, cy, r);
        if (th >= 0 && th < bestD) {
          bestD = th;
          best = { kind, ref, th };
        }
      };
      for (const e of this.enemies) if (e.alive) consider('enemy', e, e.x, e.y, e.hitRadius);
      for (const wd of this.wards) if (wd.alive) consider('ward', wd, wd.x, wd.y, 0.5);
      if (this.boss && (this.boss.state === 'warded' || this.boss.state === 'active' || this.boss.state === 'phase2')) {
        consider('boss', this.boss, this.boss.x, this.boss.y, 0.74);
      }
      if (best) {
        hitAny = true;
        this.applyHit(best, weapon, dx, dy, key);
        if (this.state !== 'playing') return;
      } else if (wall.hit && weapon.pellets > 1) {
        const hitD = Math.min(wall.dist, weapon.range);
        this.spawnBurst(p.x + dx * hitD - dx * 0.05, p.y + dy * hitD - dy * 0.05, 0.55, 3, PARTICLE_COLORS.wood, { speed: 1.2, up: 1.0, life: 0.35, size: 0.04 });
      }
    }
    if (hitAny) this.run.hits++;
    this.sfx.shoot(key);
    this.shake = Math.max(this.shake, key === 'breaker' ? 0.5 : 0.18);
    this.alertNearbyEnemies(11);
    this.updateHud(true);
  }

  applyHit(best, weapon, dx, dy, key) {
    const p = this.player;
    const hx = p.x + dx * best.th;
    const hy = p.y + dy * best.th;
    if (best.kind === 'enemy') {
      const e = best.ref;
      e.hp -= weapon.damage;
      e.hurtT = 0.12;
      e.alerted = true;
      this.hitMarker = 0.15;
      const cols = e.type === 'raven' ? PARTICLE_COLORS.spore : e.type === 'thrall' ? PARTICLE_COLORS.rune : PARTICLE_COLORS.wood;
      this.spawnBurst(hx, hy, 0.5, key === 'breaker' ? 4 : 5, cols, { dirX: -dx, dirY: -dy, speed: 2.0, up: 1.8, life: 0.45, size: 0.045 });
      this.sfx.hit();
      if (e.hp <= 0) this.killEnemy(e, dx, dy);
      return;
    }
    if (best.kind === 'ward') {
      const wd = best.ref;
      if (this.boss && this.boss.state === 'dormant') this.wakeBoss();
      wd.hp -= weapon.damage;
      wd.hurtT = 0.16;
      this.hitMarker = 0.15;
      this.spawnBurst(hx, hy, 0.5, 5, PARTICLE_COLORS.teal, { dirX: -dx, dirY: -dy, speed: 2.2, up: 1.6, life: 0.5, size: 0.045 });
      this.sfx.wardHit();
      if (wd.hp <= 0) this.destroyWard(wd);
      return;
    }
    if (best.kind === 'boss') {
      const b = best.ref;
      if (b.state === 'warded') {
        this.hitMarker = 0.07;
        this.spawnBurst(hx, hy, 0.55, 4, PARTICLE_COLORS.teal, { dirX: -dx, dirY: -dy, speed: 1.8, up: 1.2, life: 0.4, size: 0.04 });
        this.sfx.wardHit();
        if (this.bossWarnCd <= 0) {
          this.toast('THE WARD HOLDS — SHATTER THE THREE RUNE STONES', 2.0);
          this.bossWarnCd = 2.6;
        }
        return;
      }
      b.hp = Math.max(0, b.hp - weapon.damage);
      b.hurtT = 0.12;
      this.hitMarker = 0.15;
      this.spawnBurst(hx, hy, 0.6, key === 'breaker' ? 6 : 4, PARTICLE_COLORS.ember, { dirX: -dx, dirY: -dy, speed: 2.4, up: 2.0, life: 0.5, size: 0.05 });
      this.sfx.hit();
      if (b.hp <= 0) {
        this.defeatBoss();
        return;
      }
      if (b.state === 'active' && b.hp <= b.maxHp * 0.5) this.enterPhase2();
    }
  }

  alertNearbyEnemies(range) {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive || e.alerted) continue;
      const d = dist2D(e.x, e.y, p.x, p.y);
      if (d < range && (d < 5 || this.hasLOS(e.x, e.y, p.x, p.y))) {
        e.alerted = true;
      }
    }
  }

  killEnemy(e, dx = 0, dy = 0) {
    if (!e.alive) return;
    e.alive = false;
    this.levelKills++;
    this.run.kills++;
    this.killMarker = 0.24;
    this.hitMarker = 0.18;
    const cols = e.type === 'raven' ? PARTICLE_COLORS.spore : e.type === 'thrall' ? PARTICLE_COLORS.rune : PARTICLE_COLORS.wood;
    this.spawnBurst(e.x, e.y, 0.45, 18, cols, { dirX: dx, dirY: dy, speed: 3.2, up: 2.4, life: 0.7, size: 0.06 });
    this.sfx.kill();
    if (!this.level.isBossLevel) {
      const alive = this.enemies.reduce((n, x) => n + (x.alive ? 1 : 0), 0);
      if (alive === 0 && !this.level.clearedMsg) {
        this.level.clearedMsg = true;
        this.toast('ALL GUARDIANS SLAIN — THE BIFROST GATE IS OPEN', 3.2, 'gold');
        this.sfx.arp([523.25, 659.25, 783.99, 1046.5], 0.08, { type: 'triangle', vol: 0.12, dur: 0.5 });
        if (this.portal) this.portal.open = true;
      }
    }
    this.updateHud(true);
  }

  /* -------------------------- pickups ------------------------------ */
  updatePickups() {
    const p = this.player;
    for (const pk of this.pickups) {
      if (pk.taken) continue;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) > 0.7) continue;
      if (pk.kind === 'health') {
        if (p.hp >= p.maxHp) continue;
        p.hp = Math.min(p.maxHp, p.hp + 25);
        pk.taken = true;
        this.sfx.heal();
        this.spawnBurst(pk.x, pk.y, 0.35, 12, PARTICLE_COLORS.ember, { speed: 1.6, up: 2.0, life: 0.55, size: 0.045 });
        this.toast('+25 VITALITY', 1.1, 'green');
      } else if (pk.kind === 'megahealth') {
        if (p.hp >= p.maxHp) continue;
        p.hp = Math.min(p.maxHp, p.hp + 50);
        pk.taken = true;
        this.sfx.heal();
        this.sfx.arp([783.99, 1046.5, 1318.5], 0.06, { type: 'sine', vol: 0.12, dur: 0.3 });
        this.spawnBurst(pk.x, pk.y, 0.35, 20, PARTICLE_COLORS.gold, { speed: 2.0, up: 2.4, life: 0.7, size: 0.05 });
        this.toast('+50 VITALITY — IDUNN\'S BLESSING', 1.5, 'green');
      } else if (pk.kind === 'ammo') {
        if (p.ammo >= p.maxAmmo) continue;
        p.ammo = Math.min(p.maxAmmo, p.ammo + 18);
        pk.taken = true;
        this.sfx.pickup();
        this.spawnBurst(pk.x, pk.y, 0.35, 8, PARTICLE_COLORS.ember, { speed: 1.2, up: 1.8, life: 0.45, size: 0.04 });
        this.toast('+18 SAP', 1.0, 'gold');
      } else if (pk.kind === 'weapon') {
        pk.taken = true;
        this.player.hasBreaker = true;
        this.player.weapon = 1;
        this.player.raise = 1;
        this.player.cooldown = 0.3;
        if (p.ammo < 12) p.ammo = 12;
        this.sfx.weaponPickup();
        this.spawnBurst(pk.x, pk.y, 0.4, 28, PARTICLE_COLORS.ember, { speed: 2.6, up: 2.6, life: 0.8, size: 0.055 });
        this.toast('WORLD BREAKER CLAIMED — PRESS 2 OR SWAP TO SWITCH', 3.4, 'gold');
      } else if (pk.kind === 'runeA' || pk.kind === 'runeB') {
        pk.taken = true;
        const isA = pk.kind === 'runeA';
        this.keys[isA ? 'a' : 'b'] = true;
        this.sfx.rune();
        this.spawnBurst(pk.x, pk.y, 0.45, 30, isA ? PARTICLE_COLORS.teal : PARTICLE_COLORS.gold, { speed: 2.8, up: 2.6, life: 0.85, size: 0.055 });
        this.openGates(isA ? 5 : 6);
        let msg;
        if (isA) msg = this.levelIndex === 0 ? 'RUNE OF ROOTS CLAIMED — THE RUNE-GATE AWAKENS' : 'ROOT RUNE CLAIMED — THE ARMOURY GATE OPENS';
        else msg = 'BOUGH RUNE CLAIMED — THE BIFROST GATE OPENS';
        this.toast(msg, 3.4, 'gold');
        this.shake = Math.max(this.shake, 0.25);
      }
      this.updateHud(true);
    }
  }

  openGates(tileId) {
    const tiles = this.level.tiles;
    const w = this.level.w;
    let opened = 0;
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] === tileId) {
        tiles[i] = 0;
        opened++;
        const cx = (i % w) + 0.5;
        const cy = Math.floor(i / w) + 0.5;
        this.spawnBurst(cx, cy, 0.5, 16, tileId === 5 ? PARTICLE_COLORS.teal : PARTICLE_COLORS.gold, { speed: 2.4, up: 2.2, life: 0.8, size: 0.055 });
      }
    }
    if (opened > 0) {
      this.sfx.gate();
      this.flowDirty = true;
      this.flowTimer = 0;
      this.computeFlow();
    }
  }

  /* ------------------------- particles ----------------------------- */
  spawnBurst(x, y, z, count, colors, opts = {}) {
    const speed = opts.speed ?? 2.0;
    const up = opts.up ?? 1.8;
    const life = opts.life ?? 0.55;
    const size = opts.size ?? 0.05;
    const gravity = opts.gravity ?? 5.5;
    const dirX = opts.dirX || 0;
    const dirY = opts.dirY || 0;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.8);
      const l = life * (0.6 + Math.random() * 0.7);
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * s * 0.65 + dirX * s * 0.7,
        vy: Math.sin(a) * s * 0.65 + dirY * s * 0.7,
        vz: up * (0.35 + Math.random() * 0.85),
        life: l,
        maxLife: l,
        size: size * (0.7 + Math.random() * 0.7),
        color: colors[(Math.random() * colors.length) | 0],
        gravity,
        alpha: 1,
      });
    }
    if (this.particles.length > 420) this.particles.splice(0, this.particles.length - 420);
  }

  updateParticles(dt) {
    const arr = this.particles;
    let n = 0;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= p.gravity * dt;
      if (p.z < 0.015) {
        p.z = 0.015;
        p.vz = Math.abs(p.vz) * 0.28;
        p.vx *= 0.65;
        p.vy *= 0.65;
      }
      p.vx *= 0.985;
      p.vy *= 0.985;
      arr[n++] = p;
    }
    arr.length = n;
  }

  /* ----------------------- player damage --------------------------- */
  damagePlayer(amount, sx = 0, sy = 0) {
    if (this.state !== 'playing' || this.debugGod) return;
    const p = this.player;
    if (p.invuln > 0 || p.dead) return;
    p.hp = Math.max(0, p.hp - amount);
    p.invuln = 0.42;
    this.damageFlash = 1;
    this.shake = Math.max(this.shake, 0.62);
    this.sfx.hurt();
    this.spawnBurst(p.x, p.y, 0.55, 5, PARTICLE_COLORS.red, { speed: 1.4, up: 1.2, life: 0.4, size: 0.045 });
    if (p.hp <= 0) this.playerDie();
    this.updateHud(true);
  }

  playerDie() {
    const p = this.player;
    p.dead = true;
    p.hp = 0;
    this.clearInput();
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.exitPointerLock();
    this.sfx.death();
    this.sfx.stopAmbient();
    this.setState('dead');
    this.dom.chapterCard.classList.remove('show');
    this.dom.interactPrompt.classList.remove('show');
    this.showEndScreen('lose');
  }

  updatePortal() {
    const portal = this.portal;
    if (!portal) return;
    const alive = this.enemies.reduce((n, e) => n + (e.alive ? 1 : 0), 0);
    portal.open = alive === 0;
    if (portal.open && !portal.wasOpen) {
      portal.wasOpen = true;
      if (!this.level.clearedMsg) {
        this.level.clearedMsg = true;
        this.toast('THE BIFROST GATE IS OPEN', 2.6, 'gold');
      }
    }
    const p = this.player;
    if (Math.hypot(portal.x - p.x, portal.y - p.y) < 0.64) {
      if (portal.open) {
        this.completeLevel();
      } else if (this.portalWarnCd <= 0) {
        this.portalWarnCd = 2.8;
        this.toast(`THE BIFROST IS SEALED — ${alive} GUARDIAN${alive > 1 ? 'S' : ''} REMAIN`, 2.4);
      }
    }
  }

  completeLevel() {
    if (this.levelIndex >= LEVELS.length - 1) return;
    this.sfx.portal();
    const next = this.levelIndex + 1;
    this.loadLevel(next, { kind: 'next' });
    this.sfx.startAmbient(next);
  }

  distToBoss() {
    if (!this.boss) return Infinity;
    return Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y);
  }

  updateInteract() {
    const ready = !!(this.boss && this.boss.state === 'down' && this.state === 'playing' && this.distToBoss() <= 1.95);
    if (ready !== this.interactReady) {
      this.interactReady = ready;
      this.updateInteractDom();
    }
  }

  updateInteractDom() {
    const d = this.dom;
    d.interactPrompt.classList.toggle('show', this.interactReady);
    d.interactText.textContent = this.isTouch ? 'RIP HIS HEART' : '[ E ]  RIP HIS HEART';
    this.updateTouchLabels();
  }

  interact() {
    if (this.state !== 'playing' || !this.boss) return;
    if (this.boss.state === 'down' && this.distToBoss() <= 1.95) {
      this.startRip();
    } else if (this.boss.state === 'down') {
      this.toast('MOVE CLOSER TO THE THRONE', 1.4);
    }
  }

  updateTouchLabels() {
    const d = this.dom;
    if (!d.btnFireLabel) return;
    if (this.interactReady) {
      d.btnFire.classList.add('rip-ready');
      d.btnFireLabel.textContent = 'RIP';
    } else {
      d.btnFire.classList.remove('rip-ready');
      d.btnFireLabel.textContent = 'FIRE';
    }
  }

  /* ================================================================== */
  /* Enemies: movement, attacks and projectiles                           */
  /* ================================================================== */
  moveFlow(e, speed, dt, fallbackX, fallbackY) {
    const fd = this.flowDir(e);
    const ux = fd ? fd.x : fallbackX;
    const uy = fd ? fd.y : fallbackY;
    if (!fd && (!isFinite(ux) || !isFinite(uy))) return 0;
    return this.moveActor(e, ux * speed * dt, uy * speed * dt, e.radius, e);
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.hurtT = Math.max(0, e.hurtT - dt);
      e.attackCd = Math.max(0, e.attackCd - dt);
      e.castT = Math.max(0, e.castT - dt);
      e.teleportCd = Math.max(0, e.teleportCd - dt);
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const los = d < 15 && this.hasLOS(e.x, e.y, p.x, p.y);
      if (!e.alerted) {
        if ((los && d < 9.5) || d < 2.6) e.alerted = true;
        else {
          e.animT += dt * 0.35;
          continue;
        }
      }
      e.animT += dt;
      if (e.type === 'root') this.updateRoot(e, dt, dx, dy, d, los);
      else if (e.type === 'hound') this.updateHound(e, dt, dx, dy, d, los);
      else if (e.type === 'raven') this.updateRaven(e, dt, dx, dy, d, los);
      else this.updateThrall(e, dt, dx, dy, d, los);
      if (this.state !== 'playing') return;
    }
    // keep monsters from stacking on one another
    const arr = this.enemies;
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j];
        if (!b.alive) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        const minD = a.radius + b.radius + 0.06;
        if (d < minD) {
          if (d < 0.001) {
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
            d = Math.hypot(dx, dy) || 1;
          }
          const push = (minD - d) * 0.5;
          const ux = dx / d;
          const uy = dy / d;
          this.moveActor(a, -ux * push, -uy * push, a.radius, a);
          this.moveActor(b, ux * push, uy * push, b.radius, b);
        }
      }
    }
  }

  updateRoot(e, dt, dx, dy, d, los) {
    const def = ENEMY_DEFS.root;
    if (e.state === 'attack') {
      e.attackT -= dt;
      if (d > 0.6) {
        const ux = dx / d;
        const uy = dy / d;
        this.moveActor(e, ux * def.speed * 0.55 * dt, uy * def.speed * 0.55 * dt, e.radius, e);
      }
      if (e.attackT <= 0) {
        if (d <= 1.32 && this.hasLOS(e.x, e.y, this.player.x, this.player.y)) this.damagePlayer(def.damage, e.x, e.y);
        e.state = 'chase';
        e.attackCd = def.cooldown;
      }
      return;
    }
    if (los && d <= def.attackRange && e.attackCd <= 0) {
      e.state = 'attack';
      e.attackT = def.windup;
      return;
    }
    if (los) {
      const ux = dx / d;
      const uy = dy / d;
      if (d > 0.74) this.moveActor(e, ux * def.speed * dt, uy * def.speed * dt, e.radius, e);
    } else {
      this.moveFlow(e, def.speed, dt, dx / d, dy / d);
    }
  }

  updateHound(e, dt, dx, dy, d, los) {
    const def = ENEMY_DEFS.hound;
    if (e.state === 'windup') {
      e.attackT -= dt;
      if (e.attackT <= 0) {
        e.state = 'dash';
        e.dashT = 0.42;
        const ux = dx / d;
        const uy = dy / d;
        e.dashDX = ux;
        e.dashDY = uy;
        e.dashHit = false;
      }
      return;
    }
    if (e.state === 'dash') {
      e.dashT -= dt;
      const step = def.dashSpeed * dt;
      const moved = this.moveActor(e, e.dashDX * step, e.dashDY * step, e.radius, e);
      if (!e.dashHit && Math.hypot(this.player.x - e.x, this.player.y - e.y) < 1.04) {
        e.dashHit = true;
        this.damagePlayer(def.damage, e.x, e.y);
      }
      if (e.dashT <= 0 || moved < step * 0.3) {
        e.state = 'chase';
        e.attackCd = def.cooldown;
      }
      return;
    }
    if (los && d < 5.8 && e.attackCd <= 0) {
      e.state = 'windup';
      e.attackT = def.windup;
      return;
    }
    if (los) {
      const ux = dx / d;
      const uy = dy / d;
      if (d > 1.2) this.moveActor(e, ux * def.speed * dt, uy * def.speed * dt, e.radius, e);
    } else {
      this.moveFlow(e, def.speed, dt, dx / d, dy / d);
    }
  }

  updateRaven(e, dt, dx, dy, d, los) {
    const def = ENEMY_DEFS.raven;
    e.strafeT -= dt;
    if (e.strafeT <= 0) {
      e.strafeDir *= -1;
      e.strafeT = 1.2 + Math.random() * 2.2;
    }
    if (!los) {
      this.moveFlow(e, def.speed, dt, dx / d, dy / d);
      return;
    }
    const ux = dx / d;
    const uy = dy / d;
    let mx = 0;
    let my = 0;
    if (d > def.preferred + 0.9) {
      mx += ux;
      my += uy;
    } else if (d < def.preferred - 0.9) {
      mx -= ux;
      my -= uy;
    }
    mx += -uy * e.strafeDir * 0.95;
    my += ux * e.strafeDir * 0.95;
    const ml = Math.hypot(mx, my) || 1;
    const moved = this.moveActor(e, (mx / ml) * def.speed * 0.82 * dt, (my / ml) * def.speed * 0.82 * dt, e.radius * 0.85, e);
    if (moved < 0.0005 && Math.random() < 0.08) e.strafeDir *= -1;
    if (e.attackCd <= 0 && d < 11) {
      this.spawnProjectile(e.x + ux * 0.45, e.y + uy * 0.45, ux * def.orbSpeed, uy * def.orbSpeed, def.damage, def.orb, 5.5);
      e.castT = 0.25;
      e.attackCd = def.cooldown + Math.random() * 0.35;
      this.sfx.enemyShoot('spore');
    }
  }

  updateThrall(e, dt, dx, dy, d, los) {
    const def = ENEMY_DEFS.thrall;
    if (los && d < 2.3 && e.teleportCd <= 0) {
      const spot = this.findTeleportSpot();
      if (spot) {
        this.spawnBurst(e.x, e.y, 0.45, 14, PARTICLE_COLORS.purple, { speed: 2.0, up: 1.6, life: 0.5, size: 0.05 });
        e.x = spot.x;
        e.y = spot.y;
        e.teleportCd = 5.5;
        this.spawnBurst(e.x, e.y, 0.45, 14, PARTICLE_COLORS.purple, { speed: 2.0, up: 1.6, life: 0.5, size: 0.05 });
        return;
      }
      e.teleportCd = 1.2;
    }
    e.strafeT -= dt;
    if (e.strafeT <= 0) {
      e.strafeDir *= -1;
      e.strafeT = 1.5 + Math.random() * 2.4;
    }
    if (!los) {
      this.moveFlow(e, def.speed, dt, dx / d, dy / d);
      return;
    }
    const ux = dx / d;
    const uy = dy / d;
    if (e.castT <= 0) {
      let mx = 0;
      let my = 0;
      if (d > def.preferred + 1.2) {
        mx += ux;
        my += uy;
      } else if (d < def.preferred - 1.5) {
        mx -= ux;
        my -= uy;
      }
      mx += -uy * e.strafeDir * 0.55;
      my += ux * e.strafeDir * 0.55;
      const ml = Math.hypot(mx, my) || 1;
      this.moveActor(e, (mx / ml) * def.speed * dt, (my / ml) * def.speed * dt, e.radius, e);
    }
    if (e.attackCd <= 0 && d < 12) {
      this.spawnProjectile(e.x + ux * 0.4, e.y + uy * 0.4, ux * def.orbSpeed, uy * def.orbSpeed, def.damage, def.orb, 6.2);
      e.castT = 0.42;
      e.attackCd = def.cooldown + Math.random() * 0.4;
      this.sfx.enemyShoot('rune');
      this.spawnBurst(e.x + ux * 0.5, e.y + uy * 0.5, 0.66, 4, PARTICLE_COLORS.rune, { speed: 0.8, up: 0.8, life: 0.3, size: 0.035 });
    }
  }

  findTeleportSpot() {
    const p = this.player;
    for (let tries = 0; tries < 40; tries++) {
      const tx = 1 + Math.random() * (this.level.w - 2);
      const ty = 1 + Math.random() * (this.level.h - 2);
      const x = Math.floor(tx) + 0.5;
      const y = Math.floor(ty) + 0.5;
      if (this.level.tiles[Math.floor(y) * this.level.w + Math.floor(x)] !== 0) continue;
      if (this.blockedBySolids(x, y, 0.42, null)) continue;
      const dp = Math.hypot(x - p.x, y - p.y);
      if (dp < 3.8 || dp > 7.5) continue;
      if (!this.hasLOS(x, y, p.x, p.y)) continue;
      let clear = true;
      for (const o of this.enemies) {
        if (o.alive && Math.hypot(o.x - x, o.y - y) < 0.9) {
          clear = false;
          break;
        }
      }
      if (clear) return { x, y };
    }
    return null;
  }

  spawnProjectile(x, y, vx, vy, damage, type, life = 6, z = 0.56) {
    this.projectiles.push({ x, y, z, vx, vy, damage, type, life, seed: Math.random() * 10 });
  }

  updateProjectiles(dt) {
    const arr = this.projectiles;
    const p = this.player;
    let n = 0;
    for (let i = 0; i < arr.length; i++) {
      const pr = arr[i];
      pr.life -= dt;
      if (pr.life <= 0) continue;
      const nx = pr.x + pr.vx * dt;
      const ny = pr.y + pr.vy * dt;
      const cx = Math.floor(nx);
      const cy = Math.floor(ny);
      const cols = pr.type === 'boss' ? PARTICLE_COLORS.ember : pr.type === 'rune' ? PARTICLE_COLORS.rune : PARTICLE_COLORS.spore;
      if (cx < 0 || cy < 0 || cx >= this.level.w || cy >= this.level.h || this.level.tiles[cy * this.level.w + cx] !== 0) {
        this.spawnBurst(pr.x, pr.y, pr.z, 5, cols, { speed: 1.5, up: 1.0, life: 0.35, size: 0.04 });
        continue;
      }
      pr.x = nx;
      pr.y = ny;
      if (this.state === 'playing' && Math.hypot(pr.x - p.x, pr.y - p.y) < 0.42) {
        this.damagePlayer(pr.damage, pr.x, pr.y);
        this.spawnBurst(pr.x, pr.y, pr.z, 8, cols, { speed: 1.8, up: 1.2, life: 0.4, size: 0.045 });
        if (this.state !== 'playing') return;
        continue;
      }
      arr[n++] = pr;
    }
    arr.length = n;
  }

  /* ================================================================== */
  /* Boss fight and the heart-rip finale                                  */
  /* ================================================================== */
  wakeBoss() {
    const b = this.boss;
    if (!b || b.state !== 'dormant') return;
    b.state = 'warded';
    b.attackCd = 1.8;
    b.summonCd = 4.5;
    b.pattern = 0;
    b.roarT = 1.0;
    this.shake = Math.max(this.shake, 0.6);
    this.sfx.bossRoar();
    this.toast('LOKI AWAKENS — SHATTER HIS THREE RUNE STONES', 3.4, 'gold');
    this.updateHud(true);
  }

  aliveAddsCount() {
    let n = 0;
    for (const e of this.enemies) if (e.alive) n++;
    return n;
  }

  updateBoss(dt) {
    const b = this.boss;
    if (!b) return;
    b.animT += dt;
    b.hurtT = Math.max(0, b.hurtT - dt);
    b.roarT = Math.max(0, b.roarT - dt);
    b.castT = Math.max(0, b.castT - dt);
    if (b.state === 'dormant') {
      if (this.player.y < 17.25) this.wakeBoss();
      return;
    }
    if (b.state === 'down' || b.state === 'heartless') return;
    b.attackCd -= dt;
    b.summonCd -= dt;
    if (b.state === 'warded') {
      if (b.attackCd <= 0 && b.roarT <= 0) {
        this.bossFan(3, 0.3, 3.7, 11);
        b.attackCd = 2.2;
      }
      if (b.summonCd <= 0 && this.aliveAddsCount() < 2) {
        this.summonAdds(2, 'root');
        b.summonCd = 11;
      }
      return;
    }
    const phase2 = b.state === 'phase2';
    if (b.attackCd <= 0 && b.roarT <= 0) {
      const pat = b.pattern++ % 3;
      if (phase2) {
        if (pat === 0) {
          this.bossFan(7, 0.52, 4.0, 11);
          b.attackCd = 1.4;
        } else if (pat === 1) {
          this.bossFan(3, 0.1, 5.4, 12);
          b.attackCd = 1.15;
        } else {
          this.bossRing(10, 3.4, 10);
          b.attackCd = 1.55;
        }
      } else if (pat === 0) {
        this.bossFan(5, 0.38, 4.1, 12);
        b.attackCd = 1.75;
      } else if (pat === 1) {
        this.bossFan(2, 0.09, 5.0, 12);
        b.attackCd = 1.35;
      } else {
        this.bossFan(3, 0.58, 4.4, 12);
        b.attackCd = 1.5;
      }
    }
    const cap = phase2 ? 3 : 2;
    if (b.summonCd <= 0 && this.aliveAddsCount() < cap) {
      this.summonAdds(phase2 ? 2 : 1, phase2 && Math.random() < 0.5 ? 'thrall' : 'root');
      b.summonCd = phase2 ? 9.5 : 11.5;
    }
  }

  bossFan(n, halfSpread, speed, damage) {
    const b = this.boss;
    const p = this.player;
    const base = Math.atan2(p.y - b.y, p.x - b.x);
    for (let i = 0; i < n; i++) {
      const off = n > 1 ? (i - (n - 1) / 2) * ((2 * halfSpread) / (n - 1)) : 0;
      const a = base + off;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      this.spawnProjectile(b.x + ca * 0.62, b.y + sa * 0.62, ca * speed, sa * speed, damage, 'boss', 7, 0.58);
    }
    b.castT = 0.35;
    this.sfx.bossShoot();
    this.shake = Math.max(this.shake, 0.14);
  }

  bossRing(n, speed, damage) {
    const b = this.boss;
    const offset = b.pattern * 0.37;
    for (let i = 0; i < n; i++) {
      const a = offset + (i / n) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      this.spawnProjectile(b.x + ca * 0.66, b.y + sa * 0.66, ca * speed, sa * speed, damage, 'boss', 7, 0.58);
    }
    b.castT = 0.4;
    this.sfx.bossShoot();
    this.shake = Math.max(this.shake, 0.16);
  }

  findSummonSpot() {
    const p = this.player;
    const b = this.boss;
    for (let tries = 0; tries < 100; tries++) {
      const cx = 2 + Math.floor(Math.random() * 21);
      const cy = 5 + Math.floor(Math.random() * 12);
      const x = cx + 0.5;
      const y = cy + 0.5;
      if (this.level.tiles[cy * this.level.w + cx] !== 0) continue;
      if (this.blockedBySolids(x, y, 0.5, null)) continue;
      if (Math.hypot(x - p.x, y - p.y) < 2.6) continue;
      if (Math.hypot(x - b.x, y - b.y) < 1.8) continue;
      let clear = true;
      for (const e of this.enemies) {
        if (e.alive && Math.hypot(e.x - x, e.y - y) < 0.95) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      for (const wd of this.wards) {
        if (wd.alive && Math.hypot(wd.x - x, wd.y - y) < 0.95) {
          clear = false;
          break;
        }
      }
      if (clear) return { x, y };
    }
    return null;
  }

  summonAdds(n, type) {
    let spawned = 0;
    for (let i = 0; i < n; i++) {
      const spot = this.findSummonSpot();
      if (!spot) break;
      const e = this.spawnEnemy(type, spot.x, spot.y, { alerted: true, summoned: true });
      e.attackCd = 0.8 + Math.random() * 0.5;
      this.enemies.push(e);
      this.spawnBurst(spot.x, spot.y, 0.4, 16, type === 'thrall' ? PARTICLE_COLORS.rune : PARTICLE_COLORS.wood, { speed: 1.8, up: 2.0, life: 0.65, size: 0.055 });
      spawned++;
    }
    if (spawned > 0) {
      this.sfx.summon();
      this.shake = Math.max(this.shake, 0.16);
    }
  }

  enterPhase2() {
    const b = this.boss;
    if (!b || b.state !== 'active') return;
    b.state = 'phase2';
    b.pattern = 0;
    b.attackCd = 1.0;
    b.summonCd = 2.2;
    b.roarT = 0.55;
    this.sfx.phase2();
    this.shake = 1.0;
    this.toast('LOKI: YOU CANNOT HOLD THE WORLD\'S HEART!', 3.2, 'danger');
    this.spawnBurst(b.x, b.y, 0.6, 36, PARTICLE_COLORS.ember, { speed: 3.2, up: 2.8, life: 1.0, size: 0.06 });
    this.spawnBurst(b.x, b.y, 0.6, 18, PARTICLE_COLORS.purple, { speed: 2.4, up: 2.0, life: 0.8, size: 0.055 });
    if (this.aliveAddsCount() < 2) this.summonAdds(2, 'thrall');
    this.updateHud(true);
  }

  destroyWard(wd) {
    if (!wd.alive) return;
    wd.alive = false;
    const b = this.boss;
    this.spawnBurst(wd.x, wd.y, 0.5, 32, PARTICLE_COLORS.teal, { speed: 3.0, up: 2.4, life: 0.9, size: 0.06 });
    this.sfx.wardBreak();
    this.shake = Math.max(this.shake, 0.55);
    const remaining = this.wards.reduce((n, w) => n + (w.alive ? 1 : 0), 0);
    if (b && b.state === 'warded') {
      if (remaining > 0) {
        this.toast(`RUNESTONE SHATTERED — ${remaining} WARD${remaining > 1 ? 'S' : ''} REMAIN`, 2.0, 'teal');
      } else {
        b.state = 'active';
        b.pattern = 0;
        b.attackCd = 1.1;
        b.summonCd = 3.8;
        b.roarT = 0.85;
        b.castT = 0.5;
        this.sfx.bossRoar();
        this.shake = 0.85;
        this.toast('THE WARD IS SHATTERED — DESTROY LOKI', 3.0, 'gold');
        this.spawnBurst(b.x, b.y, 0.6, 30, PARTICLE_COLORS.teal, { speed: 3.0, up: 2.4, life: 0.9, size: 0.06 });
      }
    }
    this.updateHud(true);
  }

  defeatBoss() {
    const b = this.boss;
    if (!b || b.state === 'down' || b.state === 'heartless') return;
    b.state = 'down';
    b.hp = 0;
    b.castT = 0;
    b.hurtT = 0;
    this.run.kills++;
    this.levelKills++;
    this.projectiles = [];
    this.sfx.bossDown();
    this.shake = 1.0;
    this.spawnBurst(b.x, b.y, 0.6, 70, PARTICLE_COLORS.ember, { speed: 4.0, up: 3.2, life: 1.1, size: 0.065 });
    this.spawnBurst(b.x, b.y, 0.6, 30, PARTICLE_COLORS.gold, { speed: 3.0, up: 2.6, life: 1.0, size: 0.06 });
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.alive = false;
      this.run.kills++;
      this.levelKills++;
      this.spawnBurst(e.x, e.y, 0.45, 14, e.type === 'thrall' ? PARTICLE_COLORS.rune : PARTICLE_COLORS.wood, { speed: 2.4, up: 2.0, life: 0.6, size: 0.055 });
    }
    this.toast('LOKI FALLS — RIP THE HEART FROM HIS CHEST', 4.5, 'gold');
    this.updateHud(true);
    this.updateInteract();
  }

  startRip() {
    const b = this.boss;
    if (this.state !== 'playing' || !b || b.state !== 'down') return;
    const p = this.player;
    const d = this.dom;
    this.clearInput();
    this.exitPointerLock();
    this.setState('rip');
    this.ripTime = 0;
    this.ripHeartTaken = false;
    p.yaw = Math.atan2(b.y - p.y, b.x - p.x);
    p.pitch = 0.08;
    p.muzzle = 0;
    p.recoil = 0;
    p.invuln = 99;
    this.projectiles = [];
    this.damageFlash = 0;
    this.interactReady = false;
    this.updateInteractDom();
    d.chapterCard.classList.remove('show');
    d.pauseScreen.classList.add('hidden');
    d.interactPrompt.classList.remove('show');
    d.toast.classList.remove('show');
    this.toastTimer = 0;
    d.fxLowHealth.style.opacity = '0';
    d.fxDamage.style.opacity = '0';
    d.bossBar.classList.add('hidden');
    d.ripOverlay.classList.remove('show');
    d.ripOverlay.classList.add('active');
    d.ripKicker.textContent = 'THE WORLD TREE HOLDS ITS BREATH';
    d.ripTitle.textContent = 'THE HEART OF YGGDRASIL';
    d.ripSub.textContent = 'Tear it free.';
    this.sfx.stopAmbient();
    this.sfx.heartRip();
    this.shake = 1.0;
  }

  updateRip(dt) {
    const d = this.dom;
    const b = this.boss;
    const p = this.player;
    this.ripTime += dt;
    this.animT += dt;
    const t = this.ripTime;
    if (b) {
      p.yaw = Math.atan2(b.y - p.y, b.x - p.x);
      p.pitch = 0.08;
    }
    const decay = Math.max(0.16, 1 - t / 5.2);
    const beatPhase = (t % 0.62) / 0.62;
    const beat = Math.exp(-beatPhase * 6);
    const amp = 0.34 + decay * 1.1 + beat * 0.5 * decay;
    this.shakeX = (Math.random() * 2 - 1) * amp * 7;
    this.shakeY = (Math.random() * 2 - 1) * amp * 6;
    this.updateParticles(dt);
    if (t >= 0.42 && !this.ripHeartTaken) {
      this.ripHeartTaken = true;
      if (b) b.state = 'heartless';
      if (b) this.spawnBurst(b.x, b.y, 0.65, 54, PARTICLE_COLORS.gold, { speed: 3.6, up: 3.0, life: 1.1, size: 0.06 });
      this.shake = 1.25;
    }
    if (t < 0.42) d.fxGold.style.opacity = String((t / 0.42) * 0.3);
    else d.fxGold.style.opacity = String(Math.max(0, 1 - (t - 0.42) / 0.65) * 0.85);
    if (t >= 0.85) d.ripOverlay.classList.add('show');
    if (t >= 4.9) this.finishRip();
  }

  finishRip() {
    const p = this.player;
    p.invuln = 0;
    p.dead = false;
    this.dom.fxGold.style.opacity = '0';
    this.dom.ripOverlay.classList.remove('active', 'show');
    this.shakeX = 0;
    this.shakeY = 0;
    this.setState('victory');
    this.sfx.victory();
    this.showEndScreen('win');
    this.exitPointerLock();
  }

  /* ================================================================== */
  /* HUD, objectives, chapter cards, toast and minimap                    */
  /* ================================================================== */
  getObjective() {
    const lvl = this.level;
    if (!lvl) return '';
    const n = this.enemies.reduce((k, e) => k + (e.alive ? 1 : 0), 0);
    if (this.levelIndex === 0) {
      if (!this.keys.a) return 'CLAIM THE RUNE OF ROOTS';
      if (n > 0) return `SLAY THE GUARDIANS (${n} LEFT)`;
      return 'ENTER THE BIFROST GATE';
    }
    if (this.levelIndex === 1) {
      const got = (this.keys.a ? 1 : 0) + (this.keys.b ? 1 : 0);
      if (got < 2) {
        if (!this.keys.a) return 'CLAIM THE ROOT RUNE (0/2)';
        return 'CLAIM THE BOUGH RUNE (1/2)';
      }
      if (n > 0) return `SLAY THE GUARDIANS (${n} LEFT)`;
      return 'ENTER THE BIFROST GATE';
    }
    if (lvl.isBossLevel) {
      const b = this.boss;
      if (!b || b.state === 'dormant') return 'ENTER THE THRONE HALL';
      if (b.state === 'warded') {
        const broken = this.wards.reduce((k, w) => k + (w.alive ? 0 : 1), 0);
        return `SHATTER LOKI\'S WARDS (${broken}/3)`;
      }
      if (b.state === 'down') return 'RIP THE HEART FROM LOKI\'S CHEST';
      if (b.state === 'heartless' || this.state === 'rip' || this.state === 'victory') return 'THE HEART IS YOURS';
      return 'DESTROY LOKI';
    }
    return '';
  }

  updateHud(force = false) {
    const d = this.dom;
    const p = this.player;
    const c = this.hudCache;
    if (!this.level || !p) return;
    const hp = Math.max(0, Math.round(p.hp));
    if (force || c.hp !== hp) {
      c.hp = hp;
      d.healthValue.textContent = String(hp);
      d.healthFill.style.width = `${clamp((hp / p.maxHp) * 100, 0, 100)}%`;
      d.healthPanel.classList.toggle('danger', hp <= 30);
    }
    if (force || c.ammo !== p.ammo) {
      c.ammo = p.ammo;
      d.ammoValue.textContent = String(p.ammo);
      d.ammoMax.textContent = `/ ${p.maxAmmo}`;
    }
    const wkey = `${p.weapon}:${p.hasBreaker}`;
    if (force || c.wkey !== wkey) {
      c.wkey = wkey;
      d.weaponName.textContent = WEAPONS[p.weapon].name;
      d.ammoPanel.dataset.weapon = WEAPONS[p.weapon].key;
    }
    const obj = this.getObjective();
    if (force || c.obj !== obj) {
      c.obj = obj;
      d.objectiveText.textContent = obj;
    }
    const broken = this.wards.reduce((k, w) => k + (w.alive ? 0 : 1), 0);
    const pkey = `${this.levelIndex}:${this.keys.a}:${this.keys.b}:${broken}`;
    if (force || c.pkey !== pkey) {
      c.pkey = pkey;
      this.renderRunePips(broken);
    }
    // boss bar
    const b = this.boss;
    const showBoss = !!(b && (b.state === 'warded' || b.state === 'active' || b.state === 'phase2'));
    if (force || c.showBoss !== showBoss || (showBoss && (c.bossHp !== b.hp || c.bossState !== b.state))) {
      c.showBoss = showBoss;
      d.bossBar.classList.toggle('hidden', !showBoss);
      if (showBoss) {
        c.bossHp = b.hp;
        c.bossState = b.state;
        d.bossFill.style.width = `${clamp((b.hp / b.maxHp) * 100, 0, 100)}%`;
        d.bossBar.dataset.form = b.state;
        d.bossSub.textContent = b.state === 'warded' ? 'WARDED — SHATTER THE THREE RUNESTONES' : b.state === 'phase2' ? 'PHASE II — THE TRICKSTER UNBOUND' : 'THE WARD IS BROKEN — DESTROY HIM';
      }
    }
    const dmg = clamp(this.damageFlash, 0, 1) * 0.78;
    if (Math.abs((c.dmg ?? -1) - dmg) > 0.01) {
      c.dmg = dmg;
      d.fxDamage.style.opacity = dmg.toFixed(3);
    }
    let low = 0;
    if (p.hp <= 32 && this.state === 'playing') low = clamp((32 - p.hp) / 32, 0, 1) * (0.5 + 0.18 * Math.sin(this.animT * 5));
    const lowKey = low.toFixed(2);
    if (force || c.lowKey !== lowKey) {
      c.lowKey = lowKey;
      d.fxLowHealth.style.opacity = lowKey;
    }
    const hit = clamp(this.hitMarker / 0.15, 0, 1);
    const hitKey = `${hit.toFixed(2)}:${this.killMarker > 0}`;
    if (force || c.hitKey !== hitKey) {
      c.hitKey = hitKey;
      d.hitmarker.style.opacity = hit.toFixed(3);
      d.hitmarker.style.transform = `translate(-50%, -50%) scale(${(1 + hit * 0.35).toFixed(2)})`;
      d.hitmarker.classList.toggle('kill', this.killMarker > 0);
    }
    const firing = p.muzzle > 0;
    if (force || c.firing !== firing) {
      c.firing = firing;
      d.crosshair.classList.toggle('firing', firing);
    }
    if (force) this.updateTouchLabels();
    if (force || this.frameCount % 3 === 0) this.drawMinimap();
  }

  renderRunePips(broken) {
    const d = this.dom;
    if (!d.runePips) return;
    const frag = document.createDocumentFragment();
    const pip = (label, cls, filled, title) => {
      const el = document.createElement('span');
      el.className = `rune-pip ${cls}${filled ? ' filled' : ''}`;
      el.textContent = label;
      if (title) el.title = title;
      frag.appendChild(el);
    };
    if (this.levelIndex === 0) {
      d.runeLabel.textContent = 'RUNE OF ROOTS';
      pip('A', 'teal', this.keys.a, 'Rune of Roots');
    } else if (this.levelIndex === 1) {
      d.runeLabel.textContent = 'RUNES OF THE BOUGH';
      pip('A', 'teal', this.keys.a, 'Root rune — opens the armoury');
      pip('B', 'gold', this.keys.b, 'Bough rune — opens the Bifrost gate');
    } else {
      d.runeLabel.textContent = `WARD STONES ${broken}/3`;
      for (const w of this.wards) pip('W', 'ward', !w.alive, w.alive ? 'Rune stone still standing' : 'Rune stone shattered');
    }
    d.runePips.replaceChildren(frag);
  }

  showChapterCard() {
    const d = this.dom;
    const lv = this.level;
    d.chapterKicker.textContent = lv.chapter;
    d.chapterTitle.textContent = lv.name;
    d.chapterSub.textContent = lv.tagline || '';
    d.chapterCard.classList.remove('show');
    void d.chapterCard.offsetWidth;
    d.chapterCard.classList.add('show');
    this.chapterTimer = 3.2;
  }

  updateChapterToast(dt) {
    const d = this.dom;
    if (this.chapterTimer > 0) {
      this.chapterTimer -= dt;
      if (this.chapterTimer <= 0) d.chapterCard.classList.remove('show');
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) d.toast.classList.remove('show');
    }
  }

  toast(text, dur = 2.2, kind = '') {
    const d = this.dom;
    if (!d.toast) return;
    if (this.toastText === text && d.toast.classList.contains('show')) {
      this.toastTimer = dur;
      return;
    }
    this.toastText = text;
    d.toast.textContent = text;
    d.toast.dataset.kind = kind || '';
    d.toast.classList.remove('show');
    void d.toast.offsetWidth;
    d.toast.classList.add('show');
    this.toastTimer = dur;
  }

  drawMinimap() {
    const mm = this.dom.minimap;
    const lvl = this.level;
    if (!mm || !lvl) return;
    const ctx = mm.getContext('2d');
    const S = 128;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(6,11,14,0.9)';
    ctx.fillRect(0, 0, S, S);
    const cell = Math.max(2, Math.floor(Math.min((S - 10) / lvl.w, (S - 10) / lvl.h)));
    const ox = Math.floor((S - lvl.w * cell) / 2);
    const oy = Math.floor((S - lvl.h * cell) / 2);
    const wallCols = { 1: '#7a5531', 2: '#614264', 3: '#6c7783', 4: '#a07a36', 5: '#48e2c0', 6: '#ffac43' };
    const tiles = lvl.tiles;
    for (let y = 0; y < lvl.h; y++) {
      for (let x = 0; x < lvl.w; x++) {
        const t = tiles[y * lvl.w + x];
        const px = ox + x * cell;
        const py = oy + y * cell;
        if (t === 0) {
          ctx.fillStyle = (x + y) & 1 ? 'rgba(37,55,58,0.8)' : 'rgba(29,45,48,0.8)';
          ctx.fillRect(px, py, cell, cell);
        } else {
          ctx.fillStyle = wallCols[t] || '#7a5531';
          ctx.fillRect(px, py, cell, cell);
          if (t < 5) {
            ctx.fillStyle = 'rgba(255,255,255,0.09)';
            ctx.fillRect(px, py, cell, 1);
          }
        }
      }
    }
    // portal
    if (this.portal) {
      const px = ox + this.portal.x * cell;
      const py = oy + this.portal.y * cell;
      ctx.fillStyle = this.portal.open ? '#8affdf' : '#9a7b3a';
      ctx.fillRect(px - 3, py - 3, 6, 6);
      if (this.portal.open) {
        ctx.fillStyle = 'rgba(138,255,223,0.25)';
        ctx.fillRect(px - 6, py - 6, 12, 12);
      }
    }
    // pickups
    for (const pk of this.pickups) {
      if (pk.taken) continue;
      const px = Math.round(ox + pk.x * cell);
      const py = Math.round(oy + pk.y * cell);
      if (pk.kind === 'health' || pk.kind === 'megahealth') ctx.fillStyle = pk.kind === 'megahealth' ? '#b8ff6a' : '#74d45f';
      else if (pk.kind === 'ammo') ctx.fillStyle = '#ffd36b';
      else if (pk.kind === 'weapon') ctx.fillStyle = '#ff9b3d';
      else if (pk.kind === 'runeA') ctx.fillStyle = '#52f0c8';
      else ctx.fillStyle = '#ffb65a';
      const sz = pk.kind === 'weapon' || pk.kind === 'runeA' || pk.kind === 'runeB' ? 4 : 2;
      ctx.fillRect(px - (sz >> 1), py - (sz >> 1), sz, sz);
    }
    // wards
    for (const wd of this.wards) {
      if (!wd.alive) continue;
      const px = Math.round(ox + wd.x * cell);
      const py = Math.round(oy + wd.y * cell);
      ctx.fillStyle = '#52f0c8';
      ctx.fillRect(px - 2, py - 2, 5, 5);
      ctx.fillStyle = '#06201c';
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }
    // enemies
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const px = Math.round(ox + e.x * cell);
      const py = Math.round(oy + e.y * cell);
      ctx.fillStyle = '#ff5347';
      const sz = e.type === 'hound' ? 4 : 3;
      ctx.fillRect(px - (sz >> 1), py - (sz >> 1), sz, sz);
    }
    // boss
    if (this.boss && this.boss.state !== 'heartless') {
      const px = Math.round(ox + this.boss.x * cell);
      const py = Math.round(oy + this.boss.y * cell);
      ctx.fillStyle = this.boss.state === 'down' ? '#ffd36b' : '#ff4a3a';
      ctx.beginPath();
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px + 5, py);
      ctx.lineTo(px, py + 5);
      ctx.lineTo(px - 5, py);
      ctx.closePath();
      ctx.fill();
    }
    // player arrow and view cone
    const p = this.player;
    const px = ox + p.x * cell;
    const py = oy + p.y * cell;
    const yaw = p.yaw;
    ctx.save();
    ctx.translate(px, py);
    for (const off of [-0.42, 0.42]) {
      ctx.strokeStyle = 'rgba(255,224,138,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(yaw + off) * cell * 3.4, Math.sin(yaw + off) * cell * 3.4);
      ctx.stroke();
    }
    ctx.rotate(yaw);
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-3.8, -3.8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-3.8, 3.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ================================================================== */
  /* Debug / automation helpers (used by the test and screenshot scripts) */
  /* ================================================================== */
  makeDebug() {
    const g = this;
    return {
      freeze(v = true) {
        g.frozen = !!v;
        return g.frozen;
      },
      step(dt = 1 / 60) {
        g.advance(dt);
      },
      startRun() {
        g.startRun();
      },
      warp(idx) {
        g.clearInput();
        g.dom.titleScreen.classList.add('hidden');
        g.dom.endScreen.classList.add('hidden');
        g.dom.pauseScreen.classList.add('hidden');
        g.setState('playing');
        g.loadLevel(idx, { kind: 'warp' });
        g.sfx.startAmbient(idx);
        return g.levelIndex;
      },
      setPlayer(x, y, yaw, pitch = 0) {
        const p = g.player;
        p.x = x;
        p.y = y;
        p.yaw = yaw;
        p.pitch = pitch;
        g.computeFlow();
      },
      setGod(v = true) {
        g.debugGod = !!v;
      },
      setKeys(a, b) {
        g.keys.a = !!a;
        g.keys.b = !!b;
        g.updateHud(true);
      },
      grantAll() {
        g.player.hasBreaker = true;
        g.player.ammo = g.player.maxAmmo;
        g.player.hp = g.player.maxHp;
        g.updateHud(true);
      },
      hideCard() {
        g.chapterTimer = 0;
        g.dom.chapterCard.classList.remove('show');
      },
      clickFire(on = true) {
        g.bot.active = true;
        g.bot.fire = !!on;
      },
      state() {
        return {
          state: g.state,
          levelIndex: g.levelIndex,
          levelName: g.level ? g.level.name : null,
          hp: g.player.hp,
          ammo: g.player.ammo,
          weapon: g.player.weapon,
          hasBreaker: g.player.hasBreaker,
          pos: { x: g.player.x, y: g.player.y, yaw: g.player.yaw },
          keys: { ...g.keys },
          enemies: g.enemies.filter((e) => e.alive).length,
          enemyList: g.enemies.filter((e) => e.alive).map((e) => ({ type: e.type, hp: e.hp, x: e.x, y: e.y })),
          wards: g.wards.map((w) => ({ alive: w.alive, hp: w.hp, x: w.x, y: w.y })),
          boss: g.boss ? { state: g.boss.state, hp: g.boss.hp, maxHp: g.boss.maxHp, x: g.boss.x, y: g.boss.y } : null,
          portal: g.portal ? { x: g.portal.x, y: g.portal.y, open: g.portal.open } : null,
          pickups: g.pickups.filter((p) => !p.taken).map((p) => ({ kind: p.kind, x: p.x, y: p.y })),
          stats: { ...g.run },
          interactReady: g.interactReady,
          ripTime: g.ripTime,
          chapterTimer: g.chapterTimer,
          objective: g.getObjective(),
        };
      },
    };
  }
}

function formatTime(sec) {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

