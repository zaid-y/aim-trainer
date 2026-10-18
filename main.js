'use strict';

(() => {
  const bootFail = (msg) => { if (window.__vatBoot) window.__vatBoot.fail(msg); };
  if (!window.THREE) { bootFail('The 3D engine didn’t load. Check your internet connection, then reload.'); return; }
  const VERSION = '2.0';
  const DEG = Math.PI / 180;
  const tr = (s) => (window.vatI18n ? window.vatI18n.t(s) : s);   // for text drawn on canvases
  const EYE = 1.6;        // camera height (metres)
  const ARENA = 32;       // half-size of the room
  const $ = (id) => document.getElementById(id);
  // Gameplay randomness goes through one switchable source, so a Daily Challenge can replay
  // exactly the same targets for everyone (see seeded() / withRng()).
  let rngFn = Math.random;
  const rand = (a, b) => a + rngFn() * (b - a);
  const randIn = (r) => (Array.isArray(r) ? rand(r[0], r[1]) : (r || 0));
  const sign = () => (rngFn() < 0.5 ? -1 : 1);
  function withRng(r, fn) {
    const prev = rngFn;
    rngFn = r;
    try { return fn(); } finally { rngFn = prev; }
  }
  function mulberry32(a) {
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (v) => Math.round(v).toLocaleString();

  const SCENARIOS = window.SCENARIOS;
  const PLAYLISTS = window.PLAYLISTS;
  const byId = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
  const CATS = ['All', 'Clicking', 'Dynamic', 'Reactive', 'Tracking', 'Switching', 'Custom'];

  // Degrees turned per mouse count at sensitivity 1.0 in each game.
  const SENS_SCALES = {
    valorant: { name: 'Valorant', yaw: 0.07 },
    cs2: { name: 'CS2 / CS:GO / Apex', yaw: 0.022 },
    ow: { name: 'Overwatch 2 / CoD', yaw: 0.0066 },
  };

  const WEAPONS = {
    // rate = max shots per second. Hitscan's cap is above human clicking speed and only stops macros/double-click bounce.
    click: { label: 'Hitscan', fire: 'single', rate: 15, damage: 1, headMult: 1 },
    beam: { label: 'Beam', fire: 'auto', rate: 20, damage: 10, headMult: 1, beam: true },
    // valorant: true = Valorant gun, so shots go wide while you move (if "Movement inaccuracy" is on)
    vandal: { label: 'Vandal', fire: 'single', rate: 9.75, damage: 40, headMult: 4, valorant: true },
    sheriff: { label: 'Sheriff', fire: 'single', rate: 4, damage: 55, headMult: 159 / 55, valorant: true },
    // scope = zoom on right mouse (Valorant Operator: 2.5×). unscopedErr = spread in degrees when firing unscoped.
    operator: { label: 'Operator', fire: 'single', rate: 0.66, damage: 150, headMult: 1.7, valorant: true, scope: 2.5 },
    operatorScoped: { label: 'Operator', fire: 'single', rate: 0.66, damage: 150, headMult: 1.7, valorant: true, scope: 2.5, unscopedErr: 6 },
    phantom: { label: 'Phantom', fire: 'auto', rate: 11, damage: 39, headMult: 4, valorant: true },
    // Full-auto Vandal with a Vandal-style recoil pattern, a 25-round magazine and a 2.5 s reload.
    vandalSpray: { label: 'Vandal (spray)', fire: 'auto', rate: 9.75, damage: 40, headMult: 4, valorant: true, recoil: true, mag: 25, reload: 2.5 },
  };
  const weaponOf = (sc) => (typeof sc.weapon === 'object' ? { ...WEAPONS.click, ...sc.weapon } : WEAPONS[sc.weapon || 'click']);

  const THEMES = {
    kovaak: { name: 'Training Grey', bg: '#6b7886', floor: ['#40464e', '#575e68'], wall: ['#4d545d', '#626a74'], accent: '#ffb000' },
    valorant: { name: 'Valorant Range', bg: '#0f1923', floor: ['#2a3540', '#3b4957'], wall: ['#3a4654', '#4a5868'], accent: '#ff4655' },
    midnight: { name: 'Midnight', bg: '#05060a', floor: ['#0c0e14', '#1d2333'], wall: ['#0e1118', '#20283a'], accent: '#00e5ff' },
    light: { name: 'Daylight', bg: '#c9d4de', floor: ['#aeb8c2', '#909ca8'], wall: ['#d3dbe3', '#b3bec8'], accent: '#2d6cdf' },
  };

  // ---------------------------------------------------------------- settings / storage
  const DEFAULTS = {
    sensGame: 'valorant', sens: 0.4, dpi: 800, fov: 103,
    inputMode: 'raw', winSpeed: 6, inputScale: 1,
    durationOverride: 0, countdown: 3, movement: true, moveError: true, difficulty: 'normal', sensRandom: 0, dailyGoal: 15, hitPack: 'classic', favorites: [], myPlaylists: [], lang: 'en', scopedSens: 1, aimMode: 'toggle', trend: 's',
    theme: 'kovaak', targetColor: '#ff4655', targetScale: 1, healthBars: true, beamVisual: true, quality: 'high',
    volume: 0.5, shotSound: true, hitSound: true,
    ch: {
      color: '#00ffcc', outline: true, outlineOpacity: 0.6, outlineThickness: 1,
      dot: false, dotSize: 2, dotOpacity: 1,
      lines: true, length: 6, vLength: 0, thickness: 2, gap: 3, opacity: 1,
      outer: false, outerLength: 2, outerThickness: 2, outerGap: 10, outerOpacity: 0.35,
    },
  };

  // ?debug runs (the self-test) use their own storage so they never touch real scores or settings.
  const DEBUG = /[?&]debug\b/.test(location.search);
  const KEY = DEBUG ? 'vat_test_' : 'vat_';

  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function save(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
  }

  // Cloud save through the viewer's Claude account (see "account" below). Declared up here so the
  // save helpers can mark data dirty from the very first write.
  const cloud = { state: 'local', db: null, uid: null, me: null, dirty: new Set(), sent: {}, timer: 0, busy: false };
  const syncMeta = load(KEY + 'sync', { t: 0 });   // when settings last changed on this device
  function cloudDirty(kind) {
    if (cloud.state !== 'on') return;
    cloud.dirty.add(kind);
    clearTimeout(cloud.timer);
    cloud.timer = setTimeout(cloudFlush, 1200);   // coalesce bursts (sliders) into one write
  }

  // Hit/kill sound packs, synthesised (no audio files). Each: hit (body), head, kill, tick (beam).
  const HIT_PACKS = {
    classic: { n: 'Classic' },
    click: { n: 'Click' },
    pop: { n: 'Pop' },
    bell: { n: 'Bell' },
    arcade: { n: 'Arcade' },
  };
  function normalizeSettings(s) {
    s = s && typeof s === 'object' && !Array.isArray(s) ? s : null;
    const out = s ? { ...clone(DEFAULTS), ...s, ch: { ...DEFAULTS.ch, ...(s.ch && typeof s.ch === 'object' ? s.ch : {}) } } : clone(DEFAULTS);
    if (!SENS_SCALES[out.sensGame]) out.sensGame = 'valorant';
    if (!THEMES[out.theme]) out.theme = 'kovaak';
    if (!['high', 'balanced', 'performance'].includes(out.quality)) out.quality = 'high';
    if (!['raw', 'os'].includes(out.inputMode)) out.inputMode = 'raw';
    if (!['easy', 'normal', 'hard', 'adaptive'].includes(out.difficulty)) out.difficulty = 'normal';
    if (![0, 5, 10, 15].includes(Number(out.sensRandom))) out.sensRandom = 0;
    if (![5, 10, 15, 20, 30].includes(Number(out.dailyGoal))) out.dailyGoal = 15;
    if (!HIT_PACKS[out.hitPack]) out.hitPack = 'classic';
    out.scopedSens = clamp(Number(out.scopedSens) || 1, 0.1, 3);
    if (!['toggle', 'hold'].includes(out.aimMode)) out.aimMode = 'toggle';
    if (!['s', 'a', 'rt', 'sm'].includes(out.trend)) out.trend = 's';
    // language: first visit follows the browser (Thai browsers get Thai); afterwards the player's pick
    if (!s || !('lang' in s)) out.lang = !DEBUG && /^th\b/i.test(navigator.language || '') ? 'th' : 'en';
    if (!['en', 'th'].includes(out.lang)) out.lang = 'en';
    const sid = (x) => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x);
    out.favorites = Array.isArray(out.favorites) ? [...new Set(out.favorites.filter(sid))].slice(0, 200) : [];
    out.myPlaylists = (Array.isArray(out.myPlaylists) ? out.myPlaylists : [])
      .filter((pl) => pl && typeof pl.id === 'string' && /^p[a-z0-9]{3,20}$/.test(pl.id) && Array.isArray(pl.items))
      .slice(0, 30)
      .map((pl) => ({ id: pl.id, name: String(pl.name || 'My playlist').slice(0, 40), items: pl.items.filter(sid).slice(0, 20) }));
    out.winSpeed = clamp(Math.round(Number(out.winSpeed) || 6), 1, 11);
    out.inputScale = clamp(Number(out.inputScale) || 1, 0.25, 4);
    return out;
  }
  let settings = normalizeSettings(load(KEY + 'settings', null));
  const saveSettings = () => {
    save(KEY + 'settings', settings);
    syncMeta.t = Date.now();
    save(KEY + 'sync', syncMeta);
    cloudDirty('profile');
  };

  // { [scenarioId or scenarioId@duration]: [{ s: score, a: accuracy, k: kills, d: timestamp, t: seconds }] }
  let history = load(KEY + 'history', {});
  if (!history || typeof history !== 'object' || Array.isArray(history)) history = {};
  const saveHistory = () => { save(KEY + 'history', history); cloudDirty('history'); };
  const validRuns = (a) => (Array.isArray(a) ? a.filter((r) => r && Number.isFinite(r.s) && Number.isFinite(r.d)) : []);
  // Union of two run lists for one scenario (same run on two devices counts once), oldest first.
  function mergeRuns(a, b) {
    const m = new Map();
    for (const r of validRuns(a).concat(validRuns(b))) m.set(r.d + ':' + r.s, r);
    return [...m.values()].sort((x, y) => x.d - y.d).slice(-200);
  }
  // Each day adds a "daily~<date>~<id>" entry; keep 90 days so storage doesn't grow forever.
  (() => {
    const cutoff = Date.now() - 90 * 864e5;
    let pruned = false;
    for (const k of Object.keys(history)) {
      // drop anything malformed (corrupted storage must never crash the menu)
      const runs = Array.isArray(history[k]) ? history[k].filter((r) => r && Number.isFinite(r.s) && Number.isFinite(r.d)) : null;
      if (!runs || !runs.length) { delete history[k]; pruned = true; continue; }
      if (runs.length !== history[k].length) { history[k] = runs; pruned = true; }
      if (!k.startsWith('daily~')) continue;
      const [y, m, d] = k.split('~')[1].split('-').map(Number);
      if (new Date(y, m - 1, d).getTime() < cutoff) { delete history[k]; pruned = true; }
    }
    if (pruned) saveHistory();
  })();

  // ---------------------------------------------------------------- custom scenarios
  // Stored as editor parameters only. buildCustom() turns them into a scenario with every value
  // clamped, so a pasted share code can never produce something the engine can't run.
  const CUSTOM_WEAPONS = ['click', 'beam', 'vandal', 'sheriff', 'operator', 'phantom'];
  const CUSTOM_DEFAULTS = {
    name: 'My scenario', weapon: 'click', kind: 'sphere', count: 3, size: 0.35, tough: 1, life: 0,
    spawn: 'wall', dist: 12, spread: 4, move: 'none', speed: 3, change: 0.8, respawn: 'instant', delay: 0, duration: 60,
  };
  const isGun = (w) => !['click', 'beam'].includes(w);
  function sanitizeParams(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const num = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : d; };
    const pick = (v, list, d) => (list.includes(v) ? v : d);
    const D = CUSTOM_DEFAULTS;
    return {
      name: String(raw.name == null ? D.name : raw.name).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40) || D.name,
      weapon: pick(raw.weapon, CUSTOM_WEAPONS, D.weapon),
      kind: pick(raw.kind, ['sphere', 'bot'], D.kind),
      count: Math.round(num(raw.count, 1, 8, D.count)),
      size: Math.round(num(raw.size, 0.1, 1, D.size) * 100) / 100,
      tough: Math.round(num(raw.tough, 0, 10, D.tough)),
      life: (() => { const l = Math.round(num(raw.life, 0, 3, D.life) * 10) / 10; return l > 0 && l < 0.4 ? 0.4 : l; })(), // under 0.4 s is unreactable
      spawn: pick(raw.spawn, ['wall', 'arc', 'around', 'ground', 'grid', 'near', 'peek'], D.spawn),
      dist: Math.round(num(raw.dist, 5, 28, D.dist)),
      spread: Math.round(num(raw.spread, 1, 10, D.spread)),
      move: pick(raw.move, ['none', 'strafe', 'bounce', 'air'], D.move),
      speed: Math.round(num(raw.speed, 0.5, 7, D.speed) * 10) / 10,
      change: Math.round(num(raw.change, 0.2, 2, D.change) * 10) / 10,
      respawn: pick(raw.respawn, ['instant', 'wave'], D.respawn),
      delay: Math.round(num(raw.delay, 0, 1.5, D.delay) * 10) / 10,
      duration: Math.round(num(raw.duration, 15, 120, D.duration) / 15) * 15,
    };
  }
  function customHp(P) {
    if (isGun(P.weapon)) return 150;
    if (P.weapon === 'beam') return P.tough ? P.tough * 100 : Infinity;
    return Math.max(1, P.tough);
  }
  function autoDesc(P) {
    const bot = P.kind === 'bot';
    const size = bot ? '' : P.size < 0.2 ? 'tiny ' : P.size < 0.32 ? 'small ' : P.size > 0.6 ? 'large ' : '';
    if (P.spawn === 'peek') {
      return `Bots peek out from behind ${3 + Math.floor(P.spread / 4)} boxes at ${P.speed.toFixed(1)} m/s and stay out for ${(P.life || 1.6).toFixed(1)} s. Pre-aim the edges at head height: the closer your crosshair already is, the more each kill scores. ${WEAPONS[P.weapon].label}.`;
    }
    const where = { wall: 'on a wall', arc: 'across a wide arc', around: 'all around you', ground: 'on the ground', grid: 'on a grid', near: 'close to the last one (micro-flicks)' }[P.spawn];
    const sp = P.speed.toFixed(1);
    const how = { none: 'standing still', strafe: `strafing at up to ${sp} m/s`, bounce: `bouncing at up to ${sp} m/s`, air: `floating at up to ${sp} m/s` }[P.move];
    const hp = customHp(P);
    const tough = isGun(P.weapon) ? '' : !isFinite(hp) ? ', endless (score = damage)' : P.weapon === 'beam' ? `, ${hp} HP each` : hp > 1 ? `, ${hp} hits to kill` : '';
    const life = P.life ? ` Each one vanishes after ${P.life.toFixed(1)} s.` : '';
    return `${P.count} ${size}${bot ? 'bot' : 'target'}${P.count > 1 ? 's' : ''} ${where}, ${how}. ${WEAPONS[P.weapon].label}${tough}.${life}`;
  }
  function buildCustom(P, id) {
    if (P.spawn === 'peek') return buildPeek(P, id);
    const bot = P.kind === 'bot' && P.spawn !== 'grid' && P.spawn !== 'near', hp = customHp(P), d = P.dist, sp = P.spread;
    const pattern = bot && (P.spawn === 'wall' || P.spawn === 'arc') ? 'ground' : P.spawn; // bots stand on the floor
    // The spawner keeps targets (r1 + r2) * 1.6 + 0.15 m apart, centre to centre. If the requested
    // area can't hold the requested count at that spacing it gives up and overlaps them, so grow the
    // area until it fits (random placement only fills about half of an ideal packing, hence 2.2x).
    const gap = bot ? 1.59 : P.size * 3.2 + 0.15;   // ground spawns space bots by a 0.6 m body radius
    const need = P.count * 2.2 * gap * gap;          // m² for walls and ground (arcs use degrees, below)
    let spawn, half;
    if (pattern === 'wall') {
      let w = sp * 2.4, h = Math.min(5, 1 + sp * 0.5);
      if (w * h < need) { const f = Math.sqrt(need / (w * h)); w *= f; h = Math.min(6, h * f); w = Math.max(w, need / h); }
      w = Math.min(w, 46);
      // keep the bottom edge clear of the floor so the floor clamp never pushes targets together
      const y = Math.max(0.5, h / 2 + P.size + 0.1 - EYE);
      spawn = { type: 'wall', dist: d, w, h, y };
      half = w / 2;
    } else if (pattern === 'arc') {
      // Widen the arc first, then raise it, and as a last resort push the targets farther away
      // (angular size shrinks with distance) until the requested count fits.
      let dd = d, a, top, ang;
      for (;;) {
        ang = 2 * Math.atan(gap / 2 / dd) / DEG;     // angular spacing needed at this distance
        const needDeg = P.count * 2.2 * ang * ang;    // arcs curve away from the player, so allow more slack
        a = sp * 8; top = 4 + sp * 1.5;
        if (2 * a * (top + 2) < needDeg) { a = Math.min(85, needDeg / (2 * (top + 2))); if (2 * a * (top + 2) < needDeg) top = Math.min(35, needDeg / (2 * a) - 2); }
        if (2 * a * (top + 2) >= needDeg || dd >= 28) break;
        dd += 1;
      }
      spawn = { type: 'angle', dist: dd, yaw: [-a, a], pitch: [-2, top], minSep: Math.min(6, ang) };
      half = dd * Math.tan(Math.min(a, 80) * DEG);
    } else if (pattern === 'grid') {
      // like Tile Frenzy: a grid of cells, always a few more than targets so the next spot is a choice
      let cols = clamp(3 + Math.round(sp * 0.4), 3, 8), rows = clamp(2 + Math.round(sp * 0.25), 2, 5);
      while (cols * rows < P.count + 3) cols++;
      const cell = Math.max(P.size * 2.9, 0.5);
      spawn = { type: 'grid', dist: d, cols, rows, sx: cell, sy: cell * 0.8, y: 0.5 };
      half = (cols * cell) / 2;
    } else if (pattern === 'near') {
      const reach = 10 + sp * 4;
      spawn = { type: 'near', dist: d, step: [2, 2 + sp * 1.1], yaw: [-reach, reach], pitch: [-2, 4 + sp * 1.4] };
      half = d * Math.tan(reach * DEG);
    } else if (pattern === 'around') {
      spawn = { type: 'around', dist: [d * 0.8, Math.min(28, d * 1.1)], pitch: bot ? [0, 0] : [0, 18] };
      half = 20;
    } else {
      const depth = Math.min(29, d * 1.15) - d * 0.85;
      half = Math.max(sp * 1.2, need / depth / 2);
      half = Math.min(half, 24);
      spawn = { type: 'ground', dist: [d * 0.85, Math.min(29, d * 1.15)], x: [-half, half] };
    }
    half = Math.min(half, 24);
    const S = P.speed, C = P.change, spd = [S * 0.55, S];
    const mv = bot && P.move === 'bounce' ? 'strafe' : P.move;
    let move;
    if (mv === 'strafe') {
      move = { type: 'strafe', speed: spd, change: [C * 0.6, C * 1.4], x: [-half - 1, half + 1], accel: 10 };
      if (!bot) Object.assign(move, { vy: [-S * 0.2, S * 0.2], y: [0.6, 4.5] });
    } else if (mv === 'bounce') {
      move = { type: 'bounce', speed: spd, w: Math.max(2, half * 2), h: pattern === 'wall' ? spawn.h : 5, y: pattern === 'wall' ? spawn.y : 0.9, turn: [C * 0.7, C * 1.5] };
    } else if (mv === 'air') {
      const box = pattern === 'around' ? { x: [-20, 20], z: [-20, 20] }
        : { x: [-half - 1, half + 1], z: [-Math.min(30, d * 1.2 + 1), -Math.max(3, d * 0.8 - 1)] };
      move = bot ? { type: 'ground', speed: spd, turn: [C * 0.7, C * 1.5], accel: 6, box }
        : { type: 'air', speed: spd, turn: [C * 0.7, C * 1.5], accel: 5, box: { ...box, y: [0.8, 6] } };
    }
    return {
      id, custom: true, params: P, name: P.name, cat: 'Custom', desc: autoDesc(P), duration: P.duration,
      weapon: P.weapon, score: P.weapon === 'beam' ? 'damage' : undefined,
      killScore: P.weapon === 'beam' && isFinite(hp) ? 100 : undefined,
      targets: { count: P.count, kind: bot ? 'bot' : undefined, radius: bot ? undefined : P.size, hp, life: P.life || undefined },
      respawn: P.respawn === 'wave' ? 'wave' : undefined, respawnDelay: P.delay || undefined,
      headBonus: isGun(P.weapon) && bot ? 50 : undefined, spawn, move,
    };
  }
  // Peek from cover (like Crosshair Placement): boxes at different depths, one bot at a time
  // swings out from behind one of them. Spread adds boxes, distance pushes them back.
  function buildPeek(P, id) {
    const n = 3 + Math.floor(P.spread / 4), d = P.dist, cover = [];
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0.5 : i / (n - 1);
      cover.push({ x: Math.round((-9 + f * 18) * 10) / 10, z: -Math.round((d * (0.6 + ((i * 7) % n) / n * 0.8)) * 10) / 10, w: 2.6, h: 2.4, d: 1.4 });
    }
    const gun = isGun(P.weapon);
    return {
      id, custom: true, params: P, name: P.name, cat: 'Custom', desc: autoDesc(P), duration: P.duration,
      weapon: P.weapon, targets: { count: 1, kind: 'bot', hp: gun ? 150 : Math.max(1, P.tough), life: P.life || 1.6 },
      respawnDelay: [0.5 + P.delay, 1.3 + P.delay], headBonus: gun ? 50 : undefined, placeBonus: true,
      cover, spawn: { type: 'peek' }, move: { type: 'peek', speed: P.speed },
    };
  }
  // Share codes: "VAIM1." + base64url(JSON of the editor parameters).
  const CODE_PREFIX = 'VAIM1.';
  function encodeCode(P) {
    let bin = '';
    new TextEncoder().encode(JSON.stringify(P)).forEach((b) => { bin += String.fromCharCode(b); });
    return CODE_PREFIX + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeCode(code) {
    code = String(code).trim();
    if (!code.startsWith(CODE_PREFIX) || code.length > 4000) throw new Error('not a scenario code');
    let b = code.slice(CODE_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (ch) => ch.charCodeAt(0))));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not a scenario code');
    return sanitizeParams(raw);
  }
  let customs = load(KEY + 'custom', []);
  if (!Array.isArray(customs)) customs = [];
  customs = customs.filter((c) => c && typeof c.id === 'string' && /^c[a-z0-9]{4,16}$/.test(c.id));
  const saveCustoms = () => { save(KEY + 'custom', customs); cloudDirty('profile'); };
  function registerCustom(c) {
    const sc = buildCustom(sanitizeParams(c.p), c.id);
    const i = SCENARIOS.findIndex((x) => x.id === c.id);
    if (i >= 0) SCENARIOS[i] = sc; else SCENARIOS.push(sc);
    byId[c.id] = sc;
    return sc;
  }
  customs.forEach(registerCustom);

  // ---------------------------------------------------------------- sensitivity finder: test scenario
  // A hidden scenario (not in the list, no history): flick out to a wide target, then back to centre,
  // which punishes a sensitivity that is too low (slow wide flicks) and too high (missed centre taps).
  const SENS_TEST = {
    id: '__senstest', name: 'Sensitivity test', cat: 'Clicking', duration: 15, weapon: 'click', noHistory: true,
    desc: 'Flick out to a wide target, then back to the centre.',
    targets: { count: 1, radius: 0.32 }, speedBonus: true,
    spawn: { type: 'spider', dist: 12, yaw: [-60, 60], pitch: [-3, 20], centerPitch: 4 },
  };
  byId[SENS_TEST.id] = SENS_TEST;
  const SF_STEPS = [0.35, 0.2, 0.1];              // ± gap per step, narrowing
  const sf = { active: false };

  const yawPerCount = () => SENS_SCALES[settings.sensGame].yaw;
  // Windows pointer-speed multiplier for each slider notch (1–11), with "Enhance pointer precision" off.
  const WIN_SPEED = [0.03125, 0.0625, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 3.5];
  const cm360 = () => (360 / (settings.dpi * settings.sens * yawPerCount())) * 2.54;

  // ---------------------------------------------------------------- renderer / scene
  const canvas = $('game');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    bootFail('Your browser couldn’t start 3D graphics (WebGL). Turn on hardware acceleration in your browser settings, update your graphics driver, then reload.');
    return;
  }
  // Render resolution: native (capped at 2x), 1x, or 0.75x for more FPS on slower machines.
  const QUALITY = { high: () => Math.min(window.devicePixelRatio || 1, 2), balanced: () => 1, performance: () => 0.75 };
  const applyQuality = () => renderer.setPixelRatio((QUALITY[settings.quality] || QUALITY.high)());
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0x000000, 50, 110);

  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 250);
  camera.rotation.order = 'YXZ';
  camera.position.set(0, EYE, 0);
  let yaw = 0, pitch = 0, scoped = false, scopeZoom = 1;

  function applyFov() {
    // A zero-size window (hidden tab, frame not laid out yet) would make the aspect NaN and break
    // every hit test, so keep the last good projection until there is a real size.
    if (!window.innerWidth || !window.innerHeight) return;
    const aspect = window.innerWidth / window.innerHeight;
    camera.aspect = aspect;
    // Settings use horizontal FOV (like Valorant); three.js wants vertical.
    camera.fov = (2 * Math.atan(Math.tan((settings.fov * DEG) / 2) / (scoped ? scopeZoom : 1) / aspect)) / DEG;
    camera.updateProjectionMatrix();
  }
  // Operator scope (right mouse), like Valorant: the view zooms in and sensitivity drops with the zoom,
  // times the player's "scoped sensitivity multiplier" (1 = same feel as in Valorant at 1.0).
  function setScope(on) {
    on = !!on && !!run && !!run.weapon.scope && state.phase === 'running';
    if (on === scoped) return;
    scoped = on;
    scopeZoom = on ? run.weapon.scope : 1;
    document.body.classList.toggle('scoped', on);
    applyFov();
    if (on) sfx.tick && sfx.tick();
  }
  function resize() {
    applyQuality();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    applyFov();
  }
  window.addEventListener('resize', resize);
  resize();

  scene.add(new THREE.HemisphereLight(0xdde6ff, 0x1a222c, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 0.7);
  sun.position.set(8, 20, 12);
  scene.add(sun);

  function gridTexture(base, line, cells, size = 512) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    g.strokeStyle = line;
    const step = size / cells;
    for (let i = 0; i <= cells; i++) {
      g.lineWidth = i % cells === 0 ? 6 : 2;
      g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, size); g.stroke();
      g.beginPath(); g.moveTo(0, i * step); g.lineTo(size, i * step); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  const envMeshes = [];
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  const accentMat = new THREE.MeshBasicMaterial();
  const padMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.25 });
  function addPlane(w, h, mat, rx, ry, x, y, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.rotation.set(rx, ry, 0);
    m.position.set(x, y, z);
    scene.add(m);
    envMeshes.push(m);
  }
  (function buildArena() {
    const S = ARENA * 2, H = 24;
    addPlane(S, S, floorMat, -Math.PI / 2, 0, 0, 0, 0);
    addPlane(S, H, wallMat, 0, 0, 0, H / 2, -ARENA);
    addPlane(S, H, wallMat, 0, Math.PI, 0, H / 2, ARENA);
    addPlane(S, H, wallMat, 0, Math.PI / 2, -ARENA, H / 2, 0);
    addPlane(S, H, wallMat, 0, -Math.PI / 2, ARENA, H / 2, 0);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(S, 0.25), accentMat);
    stripe.position.set(0, 4, -ARENA + 0.02);
    scene.add(stripe);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.01;
    scene.add(pad);
  })();

  function applyTheme() {
    const th = THEMES[settings.theme];
    scene.background.set(th.bg);
    scene.fog.color.set(th.bg);
    if (floorMat.map) floorMat.map.dispose();
    if (wallMat.map) wallMat.map.dispose();
    floorMat.map = gridTexture(th.floor[0], th.floor[1], 4);
    floorMat.map.repeat.set(16, 16);
    wallMat.map = gridTexture(th.wall[0], th.wall[1], 4);
    wallMat.map.repeat.set(16, 6);
    floorMat.needsUpdate = wallMat.needsUpdate = true;
    accentMat.color.set(th.accent);
    padMat.color.set(th.accent);
  }
  applyTheme();

  // ---------------------------------------------------------------- materials / geometry
  const sphereGeo = new THREE.SphereGeometry(1, 32, 20);
  const bodyGeo = new THREE.CylinderGeometry(0.26, 0.22, 1.25, 20);
  const targetMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.05, emissiveIntensity: 0.3 });
  const litMat = new THREE.MeshStandardMaterial({ roughness: 0.35, emissiveIntensity: 0.7 });
  const flashMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const botBodyMat = new THREE.MeshStandardMaterial({ color: 0x3d5a73, roughness: 0.6 });
  function applyTargetColor() {
    targetMat.color.set(settings.targetColor).convertSRGBToLinear();
    targetMat.emissive.copy(targetMat.color);
    const light = new THREE.Color(settings.targetColor).lerp(new THREE.Color(0xffffff), 0.55).convertSRGBToLinear();
    litMat.color.copy(light);
    litMat.emissive.copy(light);
  }
  applyTargetColor();

  const barGeo = new THREE.PlaneGeometry(1, 1);

  // ---------------------------------------------------------------- 3D menu stage
  // Shown only behind the menu: glowing targets orbiting an aim emblem, strafing bots and drifting
  // dust in a dark, foggy room. The camera follows the mouse and the menu's scroll position.
  const menu3d = (() => {
    const g = new THREE.Group();
    g.visible = false;
    scene.add(g);
    const CATC = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#ff4655'];
    const glowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();
    const glow = (color, size, opacity = 0.6) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      sp.scale.set(size, size, 1);
      return sp;
    };
    const C = new THREE.Vector3(4.5, 4.2, -10);   // emblem centre
    // emblem: two counter-rotating rings, crosshair ticks and a red core
    const emblem = new THREE.Group();
    emblem.position.copy(C);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff4655, fog: false });
    const ring2Mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, fog: false });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.045, 10, 96), ringMat);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.025, 8, 80, Math.PI * 1.5), ring2Mat);
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.012, 6, 120), ring2Mat);
    emblem.add(r1, r2, r3);
    const ticks = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), ringMat);
      const a = (i * Math.PI) / 2;
      b.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0);
      b.rotation.z = a + Math.PI / 2;
      ticks.add(b);
    }
    emblem.add(ticks);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 20), new THREE.MeshStandardMaterial({ color: 0xff4655, emissive: 0xff2a3d, emissiveIntensity: 0.9, roughness: 0.3 }));
    emblem.add(core, glow(0xff4655, 9, 0.35), glow(0xff8890, 2.2, 0.8));
    g.add(emblem);
    // orbiting targets
    const orbs = [];
    for (let i = 0; i < 18; i++) {
      const col = new THREE.Color(CATC[i % CATC.length]).convertSRGBToLinear();
      const m = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.3 }));
      const r = 0.16 + Math.random() * 0.34;
      m.scale.setScalar(r);
      const o = { m, a: Math.random() * Math.PI * 2, rad: 2.8 + Math.random() * 3.4, h: (Math.random() - 0.5) * 4.5,
        sp: (0.08 + Math.random() * 0.16) * (Math.random() < 0.5 ? -1 : 1), bob: Math.random() * 6, tilt: (Math.random() - 0.5) * 0.6 };
      const halo = glow(CATC[i % CATC.length], r * 7, 0.5);
      m.add(halo); halo.scale.set(7, 7, 1);
      g.add(m);
      orbs.push(o);
    }
    // strafing bots on glowing pads
    const bots = [];
    const headMat = new THREE.MeshStandardMaterial({ color: 0xff4655, emissive: 0xff4655, emissiveIntensity: 0.4 });
    const padRingMat = new THREE.MeshBasicMaterial({ color: 0xff4655, transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false });
    for (const [x, z, ph] of [[-5.5, -15, 0], [-1.2, -19, 2], [8.5, -17, 4]]) {
      const bot = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, botBodyMat); body.position.y = 0.62;
      const head = new THREE.Mesh(sphereGeo, headMat); head.scale.setScalar(0.2); head.position.y = 1.48;
      bot.add(body, head);
      bot.position.set(x, 0, z);
      const pad = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.12, 48), padRingMat);
      pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.02, z);
      g.add(bot, pad);
      bots.push({ bot, x, ph });
    }
    // dust
    const N = 260, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = -Math.random() * 30 + 2; }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffd0d5, size: 0.06, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(dust);
    const light = new THREE.PointLight(0xff4655, 1.4, 16, 2);
    light.position.copy(C).add(new THREE.Vector3(0, 0, 2));
    g.add(light);

    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    window.addEventListener('mousemove', (e) => {
      if (isLocked()) return;
      mouse.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      mouse.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    });
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    let on = false, time = 0, scrollF = 0;
    const look = new THREE.Vector3();
    function setOn(v) {
      if (v === on) return;
      on = v;
      g.visible = v;
      const th = THEMES[settings.theme];
      if (v) { scene.background.set('#05080d'); scene.fog.color.set('#05080d'); scene.fog.near = 8; scene.fog.far = 40; }
      else { scene.background.set(th.bg); scene.fog.color.set(th.bg); scene.fog.near = 50; scene.fog.far = 110; applyFov(); }
      for (const m of envMeshes) m.visible = true;
    }
    function update(dt) {
      // a calm cinematic lens for the menu (the game's wide FOV stretches things at the edges)
      if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix(); }
      const calm = still();
      time += calm ? 0 : dt;
      mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3);
      mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);
      const sc = document.querySelector('.content');
      const target = sc ? clamp(sc.scrollTop / 900, 0, 1) : 0;
      scrollF += (target - scrollF) * Math.min(1, dt * 4);
      emblem.rotation.y = Math.sin(time * 0.4) * 0.35 + mouse.sx * 0.25;
      emblem.rotation.x = mouse.sy * 0.15;
      r1.rotation.z = time * 0.35; r2.rotation.z = -time * 0.8; r3.rotation.z = time * 0.12; ticks.rotation.z = time * 0.35;
      core.scale.setScalar(1 + Math.sin(time * 2.4) * 0.08);
      for (const o of orbs) {
        o.a += o.sp * dt * (calm ? 0 : 1);
        o.m.position.set(C.x + Math.cos(o.a) * o.rad, C.y + o.h + Math.sin(time * 0.9 + o.bob) * 0.35 + Math.sin(o.a) * o.tilt * o.rad, C.z + Math.sin(o.a) * o.rad * 0.6);
      }
      for (const b of bots) b.bot.position.x = b.x + Math.sin(time * 0.9 + b.ph) * 1.6 + Math.sin(time * 2.3 + b.ph) * 0.3;
      dust.rotation.y = time * 0.01;
      dust.position.y = (time * 0.15) % 2;
      // camera: slow drift + mouse parallax; scrolling the menu flies forward and tilts down to the floor
      camera.position.set(Math.sin(time * 0.07) * 1.2 + mouse.sx * 0.9, EYE + 0.9 - mouse.sy * 0.4 - scrollF * 0.6, 9 - scrollF * 6);
      look.set(C.x - 8.5 + mouse.sx * 0.6, C.y - 4.3 - scrollF * 2.2, C.z);
      camera.lookAt(look);
    }
    return { setOn, update };
  })();

  const barBgMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
  const barFillMat = new THREE.MeshBasicMaterial({ color: 0x3ddc84, transparent: true, depthWrite: false });

  const beamGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 6, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.85, depthWrite: false }));
  beam.visible = false;
  scene.add(beam);

  // ---------------------------------------------------------------- audio
  let actx = null, master = null;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      master = actx.createGain();
      master.connect(actx.destination);
    }
    master.gain.value = settings.volume;
    // While the browser keeps audio suspended (no user gesture yet, autoplay blocked), scheduled
    // sounds never finish and would pile up in the graph, so skip them until it is running.
    if (actx.state !== 'running') {
      const p = actx.resume();
      if (p && p.catch) p.catch(() => {});
      return null;
    }
    return actx;
  }
  function tone(freq, dur, vol, type = 'sine', slideTo = 0, delay = 0) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  let noiseBuf = null;
  function noise(dur, vol, freq, type = 'lowpass') {
    const a = audio(); if (!a) return;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf;
    f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(); s.stop(a.currentTime + dur + 0.02);
  }
  function packSound(kind) {
    switch (settings.hitPack) {
      case 'click':
        if (kind === 'kill') { noise(0.03, 0.3, 4500, 'highpass'); tone(2600, 0.03, 0.18, 'square'); }
        else if (kind === 'head') { noise(0.025, 0.3, 6000, 'highpass'); tone(3200, 0.04, 0.2, 'square'); }
        else if (kind === 'body') noise(0.025, 0.22, 3500, 'highpass');
        else noise(0.015, 0.06, 5000, 'highpass');
        break;
      case 'pop':
        if (kind === 'kill') tone(420, 0.09, 0.32, 'sine', 1400);
        else if (kind === 'head') { tone(600, 0.08, 0.32, 'sine', 1800); tone(1800, 0.08, 0.15, 'sine', 2600, 0.05); }
        else if (kind === 'body') tone(300, 0.07, 0.25, 'sine', 700);
        else tone(900, 0.025, 0.06, 'sine', 1200);
        break;
      case 'bell':
        if (kind === 'kill') { tone(1760, 0.35, 0.18, 'sine'); tone(2640, 0.25, 0.08, 'sine'); }
        else if (kind === 'head') { tone(2093, 0.45, 0.2, 'sine'); tone(3136, 0.3, 0.1, 'sine'); }
        else if (kind === 'body') tone(1320, 0.2, 0.12, 'sine');
        else tone(1760, 0.04, 0.05, 'sine');
        break;
      case 'arcade':
        if (kind === 'kill') { tone(880, 0.05, 0.18, 'square'); tone(1320, 0.07, 0.18, 'square', 0, 0.05); }
        else if (kind === 'head') { tone(988, 0.05, 0.2, 'square'); tone(1480, 0.05, 0.2, 'square', 0, 0.05); tone(1976, 0.08, 0.2, 'square', 0, 0.1); }
        else if (kind === 'body') tone(440, 0.06, 0.16, 'square', 330);
        else tone(1320, 0.02, 0.05, 'square');
        break;
      default:   // classic
        if (kind === 'kill') tone(1300, 0.07, 0.25, 'triangle', 1900);
        else if (kind === 'head') { tone(1600, 0.06, 0.3, 'triangle'); tone(2400, 0.12, 0.25, 'triangle', 0, 0.05); }
        else if (kind === 'body') tone(700, 0.06, 0.2, 'square', 500);
        else tone(1100, 0.03, 0.07, 'triangle');
    }
  }
  const sfx = {
    shot() { if (settings.shotSound) { noise(0.09, 0.35, 1800); tone(140, 0.08, 0.25, 'triangle', 60); } },
    kill() { if (settings.hitSound) packSound('kill'); },
    head() { if (settings.hitSound) packSound('head'); },
    body() { if (settings.hitSound) packSound('body'); },
    tick() { if (settings.hitSound) packSound('tick'); },
    miss() { if (settings.hitSound) noise(0.04, 0.12, 3000, 'highpass'); },
    count() { tone(660, 0.1, 0.2, 'sine'); },
    go() { tone(990, 0.18, 0.25, 'sine'); },
    end() { tone(880, 0.12, 0.2); tone(660, 0.2, 0.2, 'sine', 0, 0.12); },
  };

  // ---------------------------------------------------------------- crosshair
  // Drawn in physical screen pixels (like Valorant), so a 2px line is 2 real pixels at any display scaling.
  function drawCrosshair(cv, ch) {
    const P = 160, dpr = window.devicePixelRatio || 1;
    cv.width = cv.height = P;
    cv.style.width = cv.style.height = P / dpr + 'px';
    const g = cv.getContext('2d');
    g.clearRect(0, 0, P, P);
    const c = P / 2;
    const cross = (len, vlen, t, gap) => {
      const o = Math.round(c - t / 2);
      return [[o, c - gap - vlen, t, vlen], [o, c + gap, t, vlen], [c - gap - len, o, len, t], [c + gap, o, len, t]];
    };
    const groups = [];
    if (ch.lines && ch.length > 0 && ch.thickness > 0) groups.push({ rects: cross(ch.length, ch.vLength || ch.length, ch.thickness, ch.gap), a: ch.opacity });
    if (ch.outer && ch.outerLength > 0 && ch.outerThickness > 0) groups.push({ rects: cross(ch.outerLength, ch.outerLength, ch.outerThickness, ch.outerGap), a: ch.outerOpacity });
    if (ch.dot) {
      const d = ch.dotSize, od = Math.round(c - d / 2);
      groups.push({ rects: [[od, od, d, d]], a: ch.dotOpacity });
    }
    if (ch.outline && ch.outlineOpacity > 0) {
      const ot = ch.outlineThickness;
      g.fillStyle = `rgba(0,0,0,${ch.outlineOpacity})`;
      for (const grp of groups) if (grp.a > 0) for (const [x, y, w, h] of grp.rects) g.fillRect(x - ot, y - ot, w + 2 * ot, h + 2 * ot);
    }
    g.fillStyle = ch.color;
    for (const grp of groups) {
      g.globalAlpha = grp.a;
      for (const [x, y, w, h] of grp.rects) g.fillRect(x, y, w, h);
    }
    g.globalAlpha = 1;
  }

  // Valorant crosshair profile code, e.g. "0;P;c;5;h;0;0l;4;0o;2;0a;1;0f;0;1b;0".
  // Only the primary (P) section is read. Keys left out of a code mean "Valorant default".
  const VAL_COLORS = ['#ffffff', '#00ff00', '#7fff00', '#dfff00', '#ffff00', '#00ffff', '#ff00ff', '#ff0000'];
  function parseValorantCrosshair(code) {
    const tok = String(code).trim().split(';');
    const pi = tok.indexOf('P');
    if (pi < 0) throw new Error('no primary (P) section');
    const kv = {};
    for (let i = pi + 1; i + 1 < tok.length; i += 2) {
      if (tok[i] === 'A' || tok[i] === 'S') break; // ADS / sniper sections follow
      kv[tok[i]] = tok[i + 1];
    }
    const num = (k, d) => (kv[k] != null && isFinite(+kv[k]) ? +kv[k] : d);
    const bool = (k, d) => (kv[k] != null ? kv[k] === '1' : d);
    let color = VAL_COLORS[num('c', 0)] || VAL_COLORS[0];
    if (num('c', 0) === 8 && /^[0-9a-f]{6}/i.test(kv.u || '')) color = '#' + kv.u.slice(0, 6).toLowerCase();
    return {
      color,
      outline: bool('h', true), outlineThickness: num('t', 1), outlineOpacity: num('o', 0.5),
      dot: bool('d', false), dotSize: num('z', 2), dotOpacity: num('a', 1),
      lines: bool('0b', true), thickness: num('0t', 2), length: num('0l', 6), gap: num('0o', 3), opacity: num('0a', 0.8),
      vLength: bool('0g', false) ? num('0v', num('0l', 6)) : 0,
      outer: bool('1b', true), outerThickness: num('1t', 2), outerLength: num('1l', 2), outerGap: num('1o', 10), outerOpacity: num('1a', 0.35),
    };
  }

  function refreshCrosshair() {
    drawCrosshair($('crosshair'), settings.ch);
    drawCrosshair($('chPreview'), settings.ch);
  }

  // ---------------------------------------------------------------- game state
  const state = {
    phase: 'menu',          // menu | starting | countdown | running | paused | results
    prevPhase: null,
    scId: SCENARIOS[0].id,
    daily: null,            // { date, seed } while playing the Daily Challenge
    playlist: null,         // { pl, index }
    timeLeft: 0,
    gameTime: 0,
    countdown: 0,
    lastCount: 0,
    mouseDown: false,
  };
  let run = null;           // per-run scenario state
  Object.assign(state, { freeplay: false, fpTime: 1, fpSize: 1 });
  let stats = null;
  function resetStats() {
    stats = { score: 0, shots: 0, hits: 0, misses: 0, kills: 0, heads: 0, damage: 0, expired: 0, ttk: [], movingShots: 0, cleanStops: 0 };
  }
  resetStats();

  const player = { x: 0, z: 0, y: 0, vy: 0, vx: 0, vz: 0 };
  // Valorant-like movement: quick acceleration, friction when you let go of the keys, and a much
  // faster stop when you press the opposite direction (counter-strafing). Speeds in m/s.
  const RUN_SPEED = 5.4, ACCEL = 40, FRICTION = 22, STOP_DECEL = 60;
  const ACCURATE_SPEED = 0.6;          // at or below this a Valorant gun's first shot is accurate
  const playerSpeed = () => Math.hypot(player.vx, player.vz);
  const keys = new Set();

  // ---------------------------------------------------------------- targets
  const targets = [];
  const hitMeshes = () => targets.flatMap((t) => t.parts);

  function anglePos(yawDeg, pitchDeg, dist) {
    const y = yawDeg * DEG, p = pitchDeg * DEG;
    return new THREE.Vector3(-Math.sin(y) * Math.cos(p) * dist, EYE + Math.sin(p) * dist, -Math.cos(y) * Math.cos(p) * dist);
  }
  const farEnough = (pos, r) => targets.every((o) => o.obj.position.distanceTo(pos) > (o.radius + r) * 1.6 + 0.15);

  function spawnPosition(sp, r, kind) {
    const v = new THREE.Vector3();
    let tries = 0;
    switch (sp.type) {
      case 'grid': {
        const used = new Set(targets.map((o) => o.cell));
        const free = [];
        for (let i = 0; i < sp.cols * sp.rows; i++) if (!used.has(i) && i !== run.lastCell) free.push(i);
        const cell = free.length ? free[(rngFn() * free.length) | 0] : 0;
        const c = cell % sp.cols, row = Math.floor(cell / sp.cols);
        v.set((c - (sp.cols - 1) / 2) * sp.sx, EYE + (sp.y || 0) + (row - (sp.rows - 1) / 2) * sp.sy, -sp.dist);
        return { pos: v, cell };
      }
      case 'angle': {
        let y, p;
        do {
          y = randIn(sp.yaw); p = randIn(sp.pitch);
          v.copy(anglePos(y, p, randIn(sp.dist)));
        } while (++tries < 40 && ((run.last && Math.hypot(y - run.last.y, p - run.last.p) < (sp.minSep || 0)) || !farEnough(v, r)));
        run.last = { y, p };
        return { pos: v };
      }
      case 'near': {
        const L = run.last || { y: (sp.yaw[0] + sp.yaw[1]) / 2, p: (sp.pitch[0] + sp.pitch[1]) / 2 };
        let y, p;
        do {
          const a = rngFn() * Math.PI * 2, d = randIn(sp.step);
          y = L.y + Math.cos(a) * d; p = L.p + Math.sin(a) * d;
        } while (++tries < 60 && (y < sp.yaw[0] || y > sp.yaw[1] || p < sp.pitch[0] || p > sp.pitch[1]));
        if (tries >= 60) { y = (sp.yaw[0] + sp.yaw[1]) / 2; p = (sp.pitch[0] + sp.pitch[1]) / 2; }
        run.last = { y, p };
        return { pos: anglePos(y, p, sp.dist) };
      }
      case 'spider': {
        run.spider = !run.spider;
        const cp = sp.centerPitch || 0;
        if (run.spider) return { pos: anglePos(0, cp, sp.dist) };
        let y, p;
        do { y = randIn(sp.yaw); p = randIn(sp.pitch); } while (Math.hypot(y, p - cp) < 12);
        return { pos: anglePos(y, p, sp.dist) };
      }
      case 'around':
        do { v.copy(anglePos(rand(0, 360), randIn(sp.pitch), randIn(sp.dist))); } while (++tries < 30 && !farEnough(v, r));
        return { pos: v };
      case 'ground':
        do {
          v.set(sp.edge ? sign() * randIn(sp.edge) : randIn(sp.x), kind === 'bot' ? 0 : r, -randIn(sp.dist));
        } while (++tries < 30 && !farEnough(v, 0.6));
        return { pos: v };
      case 'popcorn':
        return { pos: v.set(randIn(sp.x), r, -randIn(sp.dist)) };
      case 'fixed':
        return { pos: v.fromArray(sp.pos) };
      case 'peek': {
        // Start hidden behind a cover box (in its shadow as seen from the player), then swing out.
        const covers = run.sc.cover, c = covers[(rngFn() * covers.length) | 0], side = rngFn() < 0.5 ? -1 : 1;
        const front = c.z + c.d / 2, zt = c.z - c.d / 2 - 1.1;     // bot stands 1.1 m behind the box
        const k = zt / front;                                     // shadow widens with depth
        const edge = (c.x + side * c.w / 2) * k;
        v.set(edge - side * 0.5, 0, zt);
        return { pos: v, peekTo: edge + side * (0.8 + rngFn() * 1.4) };
      }
      case 'wall':
      default:
        do {
          v.set(rand(-sp.w / 2, sp.w / 2), EYE + (sp.y || 0) + rand(-sp.h / 2, sp.h / 2), -sp.dist);
        } while (++tries < 40 && !farEnough(v, r));
        return { pos: v };
    }
  }

  function spawnTarget() {
    const sc = run.sc, tc = sc.targets, w = run.weapon;
    const kind = tc.kind || 'sphere';
    const hp = tc.hp != null ? tc.hp : (w.beam ? Infinity : 1);
    const radius = (tc.radius || 0.4) * settings.targetScale * (state.freeplay ? state.fpSize : 1);
    const n = run.spawnN++;
    const info = withRng(seeded('s' + n), () => spawnPosition(sc.spawn, radius, kind));
    if (kind !== 'bot' && sc.spawn.type !== 'peek') info.pos.y = Math.max(info.pos.y, radius + 0.1); // never spawn inside the floor
    let obj, body, head = null;
    if (kind === 'bot') {
      obj = new THREE.Group();
      body = new THREE.Mesh(bodyGeo, botBodyMat);
      body.position.y = 0.825;
      head = new THREE.Mesh(sphereGeo, targetMat);
      head.scale.setScalar(0.17 * settings.targetScale);
      head.position.y = 1.62;
      obj.add(body, head);
      obj.position.copy(info.pos);
      obj.position.y = 0;
    } else {
      obj = body = new THREE.Mesh(sphereGeo, targetMat);
      obj.scale.setScalar(radius);
      obj.position.copy(info.pos);
    }
    const t = {
      kind, obj, body, head, parts: head ? [body, head] : [body],
      radius: kind === 'bot' ? 0.3 : radius,
      hp, maxHp: hp, born: state.gameTime, life: tc.life || Infinity,
      vel: new THREE.Vector3(), m: {}, flash: 0, lit: 0, cell: info.cell,
      barY: kind === 'bot' ? 2.0 : radius + 0.22, bar: null, rng: seeded('m' + n), angPrev: null,
    };
    body.userData = { target: t, part: 'body' };
    if (head) head.userData = { target: t, part: 'head' };
    if (info.peekTo != null) { t.peekTo = info.peekTo; t.seen = false; }
    scene.add(obj);
    obj.updateMatrixWorld(true); // so a click before the next render can still hit it
    withRng(t.rng, () => initMover(t, sc.move));
    if (settings.healthBars && isFinite(hp) && hp > w.damage) addBar(t);
    targets.push(t);
    return t;
  }

  function addBar(t) {
    const g = new THREE.Group();
    const bg = new THREE.Mesh(barGeo, barBgMat);
    bg.scale.set(0.9, 0.09, 1);
    const fill = new THREE.Mesh(barGeo, barFillMat);
    fill.scale.set(0.86, 0.06, 1);
    fill.position.z = 0.001;
    g.add(bg, fill);
    scene.add(g);
    t.bar = { g, fill };
    updateBar(t);
  }
  function updateBar(t) {
    const frac = clamp(t.hp / t.maxHp, 0, 1);
    t.bar.fill.scale.x = 0.86 * frac;
    t.bar.fill.position.x = -0.43 * (1 - frac);
    t.bar.g.position.copy(t.obj.position);
    t.bar.g.position.y += t.barY;
    t.bar.g.quaternion.copy(camera.quaternion);
  }

  function removeTarget(t) {
    scene.remove(t.obj);
    if (t.bar) scene.remove(t.bar.g);
    const i = targets.indexOf(t);
    if (i >= 0) targets.splice(i, 1);
  }
  function clearTargets() { while (targets.length) removeTarget(targets[0]); }

  function queueSpawn(delay) {
    const lim = run.sc.limit;
    if (lim && run.spawnN + run.pending.length >= lim) return;   // all targets of a fixed-count run used
    if (delay <= 0) spawnTarget();
    else run.pending.push(delay);
  }
  function updatePending(dt) {
    for (let i = run.pending.length - 1; i >= 0; i--) {
      run.pending[i] -= dt;
      if (run.pending[i] <= 0) { run.pending.splice(i, 1); spawnTarget(); }
    }
  }
  function onTargetGone() {
    const sc = run.sc;
    const delay = () => withRng(seeded('d' + run.deathN++), () => randIn(sc.respawnDelay));
    if (sc.respawn === 'wave') {
      if (targets.length === 0 && run.pending.length === 0) {
        for (let i = 0; i < sc.targets.count; i++) queueSpawn(delay());
      }
    } else {
      queueSpawn(delay());
    }
  }
  // A Daily Challenge gives every spawn, target and respawn delay its own seeded stream, so the
  // pattern is identical for everyone however they play. Normal runs just use Math.random.
  const seeded = (tag) => (run.seed == null ? Math.random : mulberry32(hashStr(run.seed + ':' + tag)));
  function expireTarget(t) {
    stats.expired++;
    removeTarget(t);
    onTargetGone();
  }

  // ---------------------------------------------------------------- movement patterns
  function randomDir3(w = [1, 0.5, 1]) { return new THREE.Vector3(rand(-1, 1) * w[0], rand(-1, 1) * w[1], rand(-1, 1) * w[2]).normalize(); }
  function randomDirXZ() { const a = rand(0, Math.PI * 2); return new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); }

  function initMover(t, mv) {
    if (!mv) return;
    const m = t.m;
    switch (mv.type) {
      case 'strafe':
        m.tvx = randIn(mv.speed) * sign(); m.vx = m.tvx;
        m.tvy = mv.vy ? randIn(mv.vy) : 0; m.vy = m.tvy;
        m.next = randIn(mv.change);
        if (mv.inward) { m.tvx = m.vx = -Math.sign(t.obj.position.x || 1) * Math.abs(m.tvx); }
        break;
      case 'bounce': {
        const a = rand(0, Math.PI * 2), s = randIn(mv.speed);
        t.vel.set(Math.cos(a) * s, Math.sin(a) * s, 0);
        m.next = mv.turn ? randIn(mv.turn) : Infinity;
        break;
      }
      case 'air':
      case 'ground':
        m.tv = (mv.type === 'air' ? randomDir3(mv.dir) : randomDirXZ()).multiplyScalar(randIn(mv.speed));
        t.vel.copy(m.tv);
        m.next = randIn(mv.turn);
        break;
      case 'ballistic':
        t.vel.set(randIn(mv.vx), randIn(mv.vy), 0);
        break;
      case 'peek':
        m.dir = Math.sign(t.peekTo - t.obj.position.x) || 1;
        break;
      case 'orbit': {
        const d = t.obj.position.clone().sub(camera.position);
        m.dist = mv.dist;
        m.yaw = Math.atan2(-d.x, -d.z) / DEG;
        m.pitch = clamp(Math.asin(d.y / d.length()) / DEG, mv.pitch[0], mv.pitch[1]);
        m.wy = m.twy = randIn(mv.yawSpeed) * sign();
        m.wp = m.twp = randIn(mv.pitchSpeed);
        m.next = randIn(mv.change);
        break;
      }
    }
  }

  function bounceAxis(p, v, tv, axis, lo, hi) {
    if (p[axis] < lo) { p[axis] = lo; v[axis] = Math.abs(v[axis]); if (tv) tv[axis] = Math.abs(tv[axis]); }
    if (p[axis] > hi) { p[axis] = hi; v[axis] = -Math.abs(v[axis]); if (tv) tv[axis] = -Math.abs(tv[axis]); }
  }

  // Returns 'expire' when the target should disappear (e.g. popcorn hitting the floor).
  function updateMover(t, mv, dt) {
    const p = t.obj.position, m = t.m;
    switch (mv.type) {
      case 'strafe': {
        m.next -= dt;
        if (m.next <= 0) {
          if (mv.stopChance && rngFn() < mv.stopChance) {
            m.tvx = 0;
            m.next = rand(0.15, 0.4);
          } else {
            const flip = m.tvx === 0 || rngFn() < (mv.flip != null ? mv.flip : 0.75);
            const dir = m.tvx === 0 ? sign() : (flip ? -Math.sign(m.tvx) : Math.sign(m.tvx));
            m.tvx = dir * randIn(mv.speed);
            m.next = randIn(mv.change);
          }
          if (mv.vy) m.tvy = randIn(mv.vy);
        }
        const k = Math.min(1, dt * (mv.accel || 10));
        m.vx += (m.tvx - m.vx) * k;
        m.vy += (m.tvy - m.vy) * k;
        p.x += m.vx * dt;
        p.y += m.vy * dt;
        if (mv.x) {
          if (p.x > mv.x[1]) { p.x = mv.x[1]; m.tvx = -Math.abs(m.tvx); }
          if (p.x < mv.x[0]) { p.x = mv.x[0]; m.tvx = Math.abs(m.tvx); }
        }
        if (mv.y) {
          if (p.y > mv.y[1]) { p.y = mv.y[1]; m.tvy = -Math.abs(m.tvy); }
          if (p.y < mv.y[0]) { p.y = mv.y[0]; m.tvy = Math.abs(m.tvy); }
        }
        break;
      }
      case 'bounce': {
        m.next -= dt;
        if (m.next <= 0) {
          const a = rand(0, Math.PI * 2), s = randIn(mv.speed);
          t.vel.set(Math.cos(a) * s, Math.sin(a) * s, 0);
          m.next = randIn(mv.turn);
        }
        p.x += t.vel.x * dt;
        p.y += t.vel.y * dt;
        const r = t.radius, yc = EYE + (mv.y || 0);
        bounceAxis(p, t.vel, null, 'x', -mv.w / 2 + r, mv.w / 2 - r);
        bounceAxis(p, t.vel, null, 'y', yc - mv.h / 2 + r, yc + mv.h / 2 - r);
        break;
      }
      case 'air':
      case 'ground': {
        m.next -= dt;
        if (m.next <= 0) {
          m.tv = (mv.type === 'air' ? randomDir3(mv.dir) : randomDirXZ()).multiplyScalar(randIn(mv.speed));
          m.next = randIn(mv.turn);
        }
        t.vel.lerp(m.tv, Math.min(1, dt * (mv.accel || 4)));
        p.addScaledVector(t.vel, dt);
        const b = mv.box;
        bounceAxis(p, t.vel, m.tv, 'x', b.x[0], b.x[1]);
        bounceAxis(p, t.vel, m.tv, 'z', b.z[0], b.z[1]);
        if (b.y) bounceAxis(p, t.vel, m.tv, 'y', b.y[0], b.y[1]);
        break;
      }
      case 'peek': {
        // swing out at running speed, then hold the angle
        const left = t.peekTo - p.x;
        if (left * m.dir > 0) p.x += m.dir * Math.min(Math.abs(left), mv.speed * dt);
        break;
      }
      case 'ballistic':
        t.vel.y -= mv.gravity * dt;
        p.addScaledVector(t.vel, dt);
        if (p.y < t.radius && t.vel.y < 0) return 'expire';
        break;
      case 'orbit': {
        m.next -= dt;
        if (m.next <= 0) {
          m.twy = randIn(mv.yawSpeed) * sign();
          m.twp = randIn(mv.pitchSpeed);
          m.next = randIn(mv.change);
        }
        const k = Math.min(1, dt * 5);
        m.wy += (m.twy - m.wy) * k;
        m.wp += (m.twp - m.wp) * k;
        m.yaw += m.wy * dt;
        m.pitch += m.wp * dt;
        if (m.pitch > mv.pitch[1]) { m.pitch = mv.pitch[1]; m.twp = -Math.abs(m.twp); m.wp = -Math.abs(m.wp); }
        if (m.pitch < mv.pitch[0]) { m.pitch = mv.pitch[0]; m.twp = Math.abs(m.twp); m.wp = Math.abs(m.wp); }
        const c = camera.position, y = m.yaw * DEG, pp = m.pitch * DEG;
        p.set(c.x - Math.sin(y) * Math.cos(pp) * m.dist, c.y + Math.sin(pp) * m.dist, c.z - Math.cos(y) * Math.cos(pp) * m.dist);
        break;
      }
    }
    return null;
  }

  function updateTargets(dt) {
    const mv = run.sc.move;
    for (const t of targets.slice()) {
      if (mv && withRng(t.rng, () => updateMover(t, mv, dt)) === 'expire') { expireTarget(t); continue; }
      if (t.kind !== 'bot' && t.obj.position.y < t.radius) t.obj.position.y = t.radius;
      t.life -= dt;
      if (t.life <= 0) { expireTarget(t); continue; }
      if (t.seen === false && t.head) {
        const hp = t.head.getWorldPosition(new THREE.Vector3()), dir = hp.clone().sub(camera.position);
        const dist = dir.length();
        raycaster.set(camera.position, dir.normalize());
        const block = raycaster.intersectObjects(coverMeshes, false)[0];
        if (!block || block.distance > dist) {
          t.seen = true;
          camera.updateMatrixWorld(); // the cached view matrix can lag the latest mouse movement
          hp.applyMatrix4(camera.matrixWorldInverse);
          const ax = Math.atan2(hp.x, -hp.z) / DEG, ay = Math.atan2(hp.y, -hp.z) / DEG; // head relative to crosshair
          t.placeErr = Math.hypot(ax, ay);
          run.place.push({ x: ax, y: ay });
        }
      }
      t.flash -= dt;
      t.lit -= dt;
      if (t.kind === 'bot') t.body.material = t.flash > 0 || t.lit > 0 ? flashMat : botBodyMat;
      else t.body.material = t.lit > 0 ? litMat : t.flash > 0 ? flashMat : targetMat;
      if (t.bar) updateBar(t);
    }
  }

  // ---------------------------------------------------------------- effects
  const bursts = [];
  const burstGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
  function spawnBurst(pos, color) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true });
    const parts = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(burstGeo, mat);
      m.position.copy(pos);
      const v = new THREE.Vector3(rand(-1, 1), rand(-0.4, 1), rand(-1, 1)).normalize().multiplyScalar(rand(2, 5));
      scene.add(m);
      parts.push({ m, v });
    }
    bursts.push({ mat, parts, life: 0 });
  }
  function updateBursts(dt) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life += dt;
      const k = b.life / 0.35;
      for (const p of b.parts) {
        p.v.y -= 9 * dt;
        p.m.position.addScaledVector(p.v, dt);
        p.m.rotation.x += dt * 12;
        p.m.rotation.y += dt * 9;
      }
      b.mat.opacity = Math.max(0, 1 - k);
      if (k >= 1) {
        for (const p of b.parts) scene.remove(p.m);
        b.mat.dispose();
        bursts.splice(i, 1);
      }
    }
  }

  const decals = [];
  const decalGeo = new THREE.CircleGeometry(0.035, 10);
  const decalMat = new THREE.MeshBasicMaterial({
    color: 0x0b0f14, transparent: true, opacity: 0.85, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4,
  });
  function addDecal(hit) {
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const m = new THREE.Mesh(decalGeo, decalMat);
    m.position.copy(hit.point).addScaledVector(n, 0.003);
    m.lookAt(hit.point.clone().add(n));
    scene.add(m);
    decals.push(m);
    if (decals.length > 40) scene.remove(decals.shift());
  }
  function clearDecals() { while (decals.length) scene.remove(decals.pop()); }

  // ---------------------------------------------------------------- weapons
  const raycaster = new THREE.Raycaster();
  const CENTER = new THREE.Vector2(0, 0);
  function castRay(objects) {
    camera.updateMatrixWorld();
    raycaster.setFromCamera(CENTER, camera);
    return raycaster.intersectObjects(objects, false);
  }
  // A ray that leaves the crosshair at an angle (movement inaccuracy, recoil): ex right, ey up, radians.
  const _rd = new THREE.Vector3(), _rr = new THREE.Vector3(), _ru = new THREE.Vector3(), _ro = new THREE.Vector3();
  function castRayOffset(objects, ex, ey) {
    if (!ex && !ey) return castRay(objects);
    camera.updateMatrixWorld();
    camera.getWorldDirection(_rd);
    _rr.setFromMatrixColumn(camera.matrixWorld, 0);
    _ru.setFromMatrixColumn(camera.matrixWorld, 1);
    _rd.addScaledVector(_rr, Math.tan(ex)).addScaledVector(_ru, Math.tan(ey)).normalize();
    raycaster.set(camera.getWorldPosition(_ro), _rd);
    return raycaster.intersectObjects(objects, false);
  }

  // Cover boxes (crosshair-placement scenarios): they hide peeking bots and stop bullets.
  const coverMeshes = [];
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x6a7482, roughness: 0.85, emissive: 0x1a2028, emissiveIntensity: 0.4 });
  function buildCover(list) {
    for (const c of list) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), coverMat);
      m.position.set(c.x, c.h / 2, c.z);
      m.userData = { cover: true };
      scene.add(m);
      m.updateMatrixWorld(true);
      coverMeshes.push(m);
    }
  }
  function clearCover() {
    while (coverMeshes.length) { const m = coverMeshes.pop(); scene.remove(m); m.geometry.dispose(); }
  }

  // Bullet tracers for shots that leave the crosshair (moving or spraying), so the spread is visible.
  const tracerGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 5, 1, true);
  tracerGeo.rotateX(Math.PI / 2);
  const tracers = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(tracerGeo, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false;
    scene.add(m);
    tracers.push({ m, life: 0 });
  }
  let tracerI = 0;
  const _ts = new THREE.Vector3();
  function addTracer(end) {
    const tr = tracers[tracerI++ % tracers.length];
    _ts.set(0.3, -0.26, -1.1).applyMatrix4(camera.matrixWorld);
    tr.m.position.copy(_ts).add(end).multiplyScalar(0.5);
    tr.m.lookAt(end);
    tr.m.scale.set(1, 1, _ts.distanceTo(end));
    tr.m.visible = true;
    tr.life = 0.07;
  }
  function updateTracers(dt) {
    for (const tr of tracers) {
      if (!tr.m.visible) continue;
      tr.life -= dt;
      tr.m.material.opacity = Math.max(0, tr.life / 0.07) * 0.85;
      if (tr.life <= 0) tr.m.visible = false;
    }
  }

  // Vandal-style spray (approximate; Valorant's real horizontal drift is partly random): the first
  // three rounds stay tight, then the spray climbs for several rounds and sways sideways, starting in a
  // random direction. Pull down and against the sway. Released for 0.35 s resets the pattern.
  function recoilOffset() {
    const r = run.recoil;
    if (state.gameTime - r.last > 0.35) { r.n = 0; r.side = Math.random() < 0.5 ? -1 : 1; }
    r.last = state.gameTime;
    const n = r.n++;
    const up = n < 3 ? n * 0.12 : Math.min(3.8, 0.36 + (n - 3) * 0.55);
    const sway = n < 8 ? 0 : r.side * Math.min(2.2, 0.35 + (n - 8) * 0.22) * Math.sin(0.5 + (n - 8) * 0.42);
    return { x: (sway + (Math.random() - 0.5) * 0.3) * DEG, y: (up + (Math.random() - 0.5) * 0.2) * DEG, n };
  }

  // ---------------------------------------------------------------- aim insights
  // Where the crosshair sat relative to the closest target when a shot was fired, measured in
  // that target's own angular radius (1.0 = its edge). Bots are measured against the head.
  const _iv = new THREE.Vector3();
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function nearestAim() {
    camera.updateMatrixWorld();
    let best = null;
    for (const t of targets) {
      const part = t.head || t.body;
      part.getWorldPosition(_iv).applyMatrix4(camera.matrixWorldInverse);
      if (_iv.z > -0.2) continue; // behind the player
      const dist = _iv.length();
      const r = t.head ? 0.17 * settings.targetScale : t.radius;
      const ar = Math.atan(r / dist);
      const ox = -Math.atan2(_iv.x, -_iv.z) / ar, oy = -Math.atan2(_iv.y, -_iv.z) / ar;
      const n = Math.hypot(ox, oy);
      if (!best || n < best.n) best = { ox, oy, n, t };
    }
    return best;
  }
  function recordShot(hit, head) {
    const a = nearestAim();
    if (!a || a.n > 8) { run.ins.stray++; return; }
    const v0 = run.views[0];
    const dt = state.gameTime - (v0 ? v0.t : state.gameTime);
    // crosshair movement over the last ~0.25 s, in degrees (right / up positive)
    const mx = v0 && dt > 0.02 ? -(yaw - v0.y) / DEG : 0, my = v0 && dt > 0.02 ? (pitch - v0.p) / DEG : 0;
    if (run.ins.shots.length < 400) run.ins.shots.push({ x: a.ox, y: a.oy, hit, head });
    if (!hit) {
      if (Math.hypot(mx, my) > 0.4) {
        if (a.ox * mx + a.oy * my > 0) run.ins.over++; else run.ins.under++;
      } else {
        run.ins.still++;
      }
    }
  }
  // Tracking: when the beam is off target, is the crosshair behind the target's motion or ahead of it?
  function recordTrack(onTarget) {
    const a = nearestAim();
    if (!a) return;
    const t = a.t, p = (t.head || t.body).getWorldPosition(_iv).sub(camera.position);
    const ty = Math.atan2(-p.x, -p.z), tp = Math.atan2(p.y, Math.hypot(p.x, p.z));
    const prev = t.angPrev;
    t.angPrev = { ty, tp, t: state.gameTime };
    if (onTarget || !prev || state.gameTime - prev.t > 0.2 || state.gameTime === prev.t) return;
    const k = 1 / (state.gameTime - prev.t);
    const vx = -wrapA(ty - prev.ty) * k, vy = (tp - prev.tp) * k; // target motion on screen (rad/s, right/up)
    if (Math.hypot(vx, vy) < 2 * DEG) return;
    const rx = wrapA(ty - yaw), ry = pitch - tp; // crosshair relative to target (right/up)
    if (rx * vx + ry * vy > 0) run.ins.ahead++; else run.ins.behind++;
  }

  // Reaction time (Aim Lab "perception"): from a target appearing to the crosshair starting to move
  // toward it. Only single-target scenarios, where each new target is a fresh reaction.
  function trackReaction() {
    const sc = run.sc;
    if (sc.targets.count !== 1 || run.weapon.beam || sc.cover) return;
    for (const t of targets) {
      if (t.rt !== undefined) {
        if (t.rt !== null) continue;
      } else {
        // first frame we see this target
        if (t.born <= 0) { t.rt = -1; continue; }
        const p = (t.head || t.body).getWorldPosition(_iv).sub(camera.position);
        const ty = Math.atan2(-p.x, -p.z), tp = Math.atan2(p.y, Math.hypot(p.x, p.z));
        const dx = wrapA(ty - yaw), dy = tp - pitch;
        if (Math.hypot(dx, dy) < 2 * DEG) { t.rt = -1; continue; }   // already on it: nothing to react to
        t.rt = null; t.rt0 = { yaw, pitch, dx, dy };
        continue;
      }
      rtCheck(t);
    }
  }
  function rtCheck(t) {
    if (t.rt !== null || !t.rt0) return;
    const o = t.rt0, mx = wrapA(yaw - o.yaw), my = pitch - o.pitch;
    if (Math.hypot(mx, my) < 1.2 * DEG) return;
    if (mx * o.dx + my * o.dy > 0) {
      t.rt = state.gameTime - t.born;
      if (t.rt >= 0.08 && t.rt < 1.5) run.rts.push(t.rt);       // ignore anticipation and distraction
    } else {
      t.rt0 = { ...o, yaw, pitch, dx: o.dx - mx, dy: o.dy - my }; // moving elsewhere: keep waiting
    }
  }
  // Tracking speed match: in 50 ms windows, how closely the crosshair's angular velocity matches the
  // target's. 100% = moving exactly with it; trailing, overshooting or stuttering all lower it
  // (an error as large as the target's own speed scores 50%).
  function trackSpeedMatch(dt) {
    const sm = run.sm;
    if (!run.weapon.beam || !state.mouseDown) { sm.prev = null; sm.acc = 0; return; }
    sm.acc += dt;
    if (sm.prev && sm.acc < 0.05) return;
    const a = nearestAim();
    if (!a) { sm.prev = null; return; }
    const p = (a.t.head || a.t.body).getWorldPosition(_iv).sub(camera.position);
    const cur = { t: a.t, ty: Math.atan2(-p.x, -p.z), tp: Math.atan2(p.y, Math.hypot(p.x, p.z)), yaw, pitch };
    if (sm.prev && sm.prev.t === cur.t && a.n < 6) {
      const k = 1 / sm.acc / DEG;
      const pvx = -wrapA(yaw - sm.prev.yaw) * k, pvy = (pitch - sm.prev.pitch) * k;
      const tvx = -wrapA(cur.ty - sm.prev.ty) * k, tvy = (cur.tp - sm.prev.tp) * k;
      sm.ex += Math.abs(pvx - tvx); sm.tx += Math.abs(tvx);
      sm.ey += Math.abs(pvy - tvy); sm.ty += Math.abs(tvy);
      sm.n++;
    }
    sm.prev = cur;
    sm.acc = 0;
  }
  function speedMatch() {
    const sm = run.sm;
    if (!sm || sm.n < 20) return null;
    const m = (e, t) => (t / sm.n >= 3 ? t / (t + e) : null);   // 100% = exact; error as big as the target's speed = 50%
    const all = m(sm.ex + sm.ey, sm.tx + sm.ty);
    return all == null ? null : { all, x: m(sm.ex, sm.tx), y: m(sm.ey, sm.ty) };
  }
  // Adaptive difficulty: every 3 s, hitting ≥80% with nothing escaping makes targets smaller and
  // faster; under 60% (or targets escaping) makes them easier. Only new spawns change.
  function adaptStep(dt) {
    const A = run.adapt, sc = run.sc;
    A.t += dt;
    A.sum += A.lvl * dt; A.n += dt;
    if (A.t < 3) return;
    A.t = 0;
    const shots = stats.shots - A.s0, hits = stats.hits - A.h0, esc = stats.expired - A.e0;
    A.s0 = stats.shots; A.h0 = stats.hits; A.e0 = stats.expired;
    if (shots < 3 && !esc) return;
    const acc = shots ? hits / shots : 0;
    if (acc >= 0.8 && !esc) A.lvl = Math.min(2.5, A.lvl * 1.1);
    else if (acc < 0.4 || esc >= 3) A.lvl = Math.max(0.5, A.lvl / 1.2);
    else if (acc < 0.6 || esc >= 2) A.lvl = Math.max(0.5, A.lvl / 1.1);
    A.peak = Math.max(A.peak, A.lvl);
    const B = A.base, size = Math.pow(A.lvl, -0.6), speed = Math.pow(A.lvl, 0.8), mul = (v, f) => (Array.isArray(v) ? v.map((x) => x * f) : typeof v === 'number' ? v * f : v);
    if (B.r) sc.targets.radius = B.r * size;
    if (B.life) sc.targets.life = B.life * Math.pow(A.lvl, -0.5);
    if (sc.move) {
      if (B.speed != null) sc.move.speed = mul(B.speed, speed);
      if (B.ys) sc.move.yawSpeed = mul(B.ys, speed);
      if (B.ps) sc.move.pitchSpeed = mul(B.ps, speed);
    }
  }

  function fire() {
    const w = run.weapon;
    if (w.mag) {
      if (run.reloadT > 0) return false;   // still reloading
      run.ammo--;
      if (run.ammo <= 0) { run.reloadT = w.reload; }
    }
    stats.shots++;
    if (!w.beam) sfx.shot();
    // Where the bullet actually goes: the crosshair, plus movement inaccuracy, plus recoil.
    let ex = 0, ey = 0, spread = false, rec = null;
    const moveErr = movementError();
    if (moveErr > 0) {
      const a = Math.random() * Math.PI * 2, r = moveErr * DEG * Math.sqrt(Math.random());
      ex += Math.cos(a) * r; ey += Math.sin(a) * r;
      stats.movingShots++;
      spread = true;
    }
    if (w.unscopedErr && !scoped) {   // an unscoped Operator shot goes wide, like in Valorant
      const a = Math.random() * Math.PI * 2, r = w.unscopedErr * DEG * Math.sqrt(Math.random());
      ex += Math.cos(a) * r; ey += Math.sin(a) * r;
      stats.unscoped = (stats.unscoped || 0) + 1;
      spread = true;
    }
    if (w.recoil) { rec = recoilOffset(); ex += rec.x; ey += rec.y; spread = spread || rec.n >= 3; }
    // a clean counter-strafe: you were moving fast a moment ago and had stopped when you fired
    run.lastShotClean = moveErr === 0 && playerSpeed() <= ACCURATE_SPEED && run.moveHist.some((h) => h.s >= 3.5);
    if (run.lastShotClean) stats.cleanStops++;
    const hits = castRayOffset(coverMeshes.length ? hitMeshes().concat(coverMeshes) : hitMeshes(), ex, ey);
    const h = hits[0] && !hits[0].object.userData.cover ? hits[0] : null;
    if (spread || coverMeshes.length) addTracer(hits[0] ? hits[0].point : raycaster.ray.at(60, new THREE.Vector3()));
    if (w.beam) recordTrack(!!h); else recordShot(!!h, !!h && h.object.userData.part === 'head');
    if (rec) {
      const bucket = rec.n < 4 ? run.sprayStats.early : run.sprayStats.late;
      bucket.shots++;
      if (h) bucket.hits++;
    }
    if (h) {
      const { target, part } = h.object.userData;
      const head = part === 'head';
      stats.hits++;
      if (head) stats.heads++;
      if (!w.beam) showHitmarker(head);
      damage(target, w.damage * (head ? w.headMult : 1), head);
      return true;
    }
    stats.misses++;
    if (!w.beam) {
      sfx.miss();
      if (hits[0]) addDecal(hits[0]);   // bullet stopped by cover
      else {
        const env = castRayOffset(envMeshes, ex, ey);
        if (env.length) addDecal(env[0]);
      }
    }
    return true;
  }

  function damage(t, dmg, head) {
    const sc = run.sc, w = run.weapon;
    const dealt = Math.min(dmg, t.hp);
    stats.damage += dealt;
    if (sc.score === 'damage') stats.score += dealt;
    t.hp -= dmg;
    if (w.beam) {
      t.lit = 0.08;
      if (run.tickCd <= 0) { sfx.tick(); run.tickCd = 0.1; }
    }
    if (t.hp <= 0) { kill(t, head); return; }
    if (!w.beam) {
      t.flash = 0.07;
      if (head) sfx.head(); else sfx.body();
    }
  }

  function kill(t, head) {
    const sc = run.sc;
    // Time since this target appeared or since the previous kill, whichever is later,
    // so multi-target scenarios measure the pace of kills rather than how long targets waited.
    rtCheck(t);   // a flick and click in the same frame still counts as a reaction
    const ttk = state.gameTime - Math.max(t.born, run.lastKill);
    run.lastKill = state.gameTime;
    stats.kills++;
    stats.ttk.push(ttk);
    let pts = sc.killScore != null ? sc.killScore : (sc.score === 'damage' ? 0 : 100);
    if (sc.speedBonus) pts += Math.max(0, Math.round((1 - ttk) * 100));
    if (head && sc.headBonus) pts += sc.headBonus;
    if (sc.strafeBonus && run.lastShotClean) pts += sc.strafeBonus;
    // placement bonus: the closer the crosshair already was when the bot appeared, the more points
    if (sc.placeBonus && t.placeErr != null) pts += Math.max(0, Math.round(50 - t.placeErr * 10));
    stats.score += pts;
    if (pts > 0) popScore('+' + fmt(pts), head);
    if (head) sfx.head(); else sfx.kill();
    const pos = t.head ? t.head.getWorldPosition(new THREE.Vector3()) : t.obj.position.clone();
    spawnBurst(pos, settings.targetColor);
    if (t.kind === 'bot' && !run.weapon.beam) flashText(head ? 'HEADSHOT' : 'KILL');
    run.lastCell = t.cell;
    removeTarget(t);
    onTargetGone();
  }

  function updateWeapon(dt) {
    const w = run.weapon;
    run.tickCd -= dt;
    if (run.reloadT > 0) {
      run.reloadT -= dt;
      if (run.reloadT <= 0) { run.reloadT = 0; run.ammo = w.mag; }
    }
    const firing = w.fire === 'auto' && state.mouseDown;
    if (firing) {
      run.cd -= dt;
      while (run.cd <= 0) {
        if (fire() === false) { run.cd = 0; break; }   // empty: wait for the reload
        run.cd += 1 / w.rate;
      }
    }
    updateTracers(dt);
    updateBeam(firing && w.beam && settings.beamVisual);
  }

  const beamStart = new THREE.Vector3(), beamEnd = new THREE.Vector3();
  function updateBeam(on) {
    if (!on) { beam.visible = false; return; }
    const hits = castRay(hitMeshes().concat(envMeshes));
    if (hits.length) beamEnd.copy(hits[0].point); else raycaster.ray.at(80, beamEnd);
    beamStart.set(0.3, -0.26, -1.1).applyMatrix4(camera.matrixWorld);
    beam.position.copy(beamStart).add(beamEnd).multiplyScalar(0.5);
    beam.lookAt(beamEnd);
    beam.scale.set(1, 1, beamStart.distanceTo(beamEnd));
    beam.visible = true;
  }

  // ---------------------------------------------------------------- player movement
  function updatePlayer(dt) {
    const sc = run && run.sc, lane = sc && sc.lane;
    if (settings.movement || (sc && sc.requireMove)) {
      const f = lane ? 0 : (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
      const s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
      let wx = 0, wz = 0;
      if (f || s) {
        const len = Math.hypot(f, s), sy = Math.sin(yaw), cy = Math.cos(yaw);
        wx = ((-sy * f + cy * s) / len) * RUN_SPEED;
        wz = ((-cy * f - sy * s) / len) * RUN_SPEED;
      }
      const dvx = wx - player.vx, dvz = wz - player.vz, dl = Math.hypot(dvx, dvz);
      const rate = !wx && !wz ? FRICTION : player.vx * wx + player.vz * wz < 0 ? STOP_DECEL : ACCEL;
      const dv = rate * dt;
      if (dl <= dv) { player.vx = wx; player.vz = wz; } else { player.vx += (dvx / dl) * dv; player.vz += (dvz / dl) * dv; }
      const lim = lane || ARENA - 1;
      player.x += player.vx * dt;
      if (Math.abs(player.x) > lim) { player.x = Math.sign(player.x) * lim; player.vx = 0; }
      if (lane) { player.z = 0; player.vz = 0; } else {
        player.z += player.vz * dt;
        if (Math.abs(player.z) > ARENA - 1) { player.z = Math.sign(player.z) * (ARENA - 1); player.vz = 0; }
      }
      if (keys.has('Space') && player.y === 0) player.vy = 5.2;
      player.vy -= 16 * dt;
      player.y = Math.max(0, player.y + player.vy * dt);
      if (player.y === 0) player.vy = 0;
    } else {
      player.vx = player.vz = 0;
    }
    camera.position.set(player.x, EYE + player.y, player.z);
    if (run) {
      run.moveHist.push({ t: state.gameTime, s: playerSpeed() });
      while (run.moveHist.length > 2 && state.gameTime - run.moveHist[1].t > 0.4) run.moveHist.shift();
    }
  }
  // Valorant guns lose accuracy while moving: none at or below walking-stop speed, then a cone that
  // grows with speed (about 6° at full run), and 8° in the air. Returns degrees.
  function movementError() {
    if (!run.weapon.valorant || !settings.moveError) return 0;
    if (player.y > 0.05) return 8;
    const sp = playerSpeed();
    return sp <= ACCURATE_SPEED ? 0 : 0.8 + 5.2 * clamp((sp - ACCURATE_SPEED) / (RUN_SPEED - ACCURATE_SPEED), 0, 1);
  }

  // ---------------------------------------------------------------- HUD helpers
  // HUD effects restart through the Web Animations API: re-triggering a CSS animation with the
  // remove-class / read-offsetWidth / add-class trick forces a full layout on every hit.
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function replay(el, frames, ms) {
    if (!el.animate) return;
    if (el._anim) el._anim.cancel();
    el._anim = el.animate(frames, { duration: reduceMotion ? 1 : ms, easing: 'ease-out' });
  }
  const hm = $('hitmarker');
  function showHitmarker(head) {
    hm.classList.toggle('head', !!head);
    replay(hm, [{ opacity: 1 }, { opacity: 0 }], 180);
  }
  const flashEl = $('hudFlash');
  function flashText(text) {
    flashEl.textContent = text;
    replay(flashEl, [
      { opacity: 1, transform: 'translateX(-50%) scale(1.2)' },
      { opacity: 0, transform: 'translateX(-50%) scale(1)' },
    ], 700);
  }
  function popScore(text, head) {
    const box = $('hudPops');
    while (box.children.length > 5) box.firstChild.remove();
    const el = document.createElement('span');
    el.textContent = text;
    if (head) el.className = 'head';
    el.style.top = (-30 - box.children.length * 4) + 'px';
    el.addEventListener('animationend', () => el.remove());
    box.appendChild(el);
    replay($('hudScore'), [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 180);
  }
  let toastTimer = 0;
  function toast(msg, ms = 2600) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  const accuracy = () => (stats.shots > 0 ? stats.hits / stats.shots : null);
  const pct = (v) => (v == null ? '-' : (v * 100).toFixed(1) + '%');

  // The HUD updates every frame, but writing text (even unchanged text) makes the browser redo
  // style work, so each element is only touched when what it shows actually changes.
  const hudEls = {};
  function setHud(id, text, cls) {
    const el = hudEls[id] || (hudEls[id] = $(id));
    if (el._t !== text) { el.textContent = text; el._t = text; }
    if (cls !== undefined && el._c !== cls) { el.className = cls; el._c = cls; }
  }
  function updateHUD() {
    if (state.freeplay) {
      const t = Math.floor(state.gameTime);
      setHud('hudTime', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
      (hudEls.bar || (hudEls.bar = $('hudTimeBar'))).style.transform = 'scaleX(1)';
    } else {
      setHud('hudTime', Math.max(0, state.timeLeft).toFixed(1));
      (hudEls.bar || (hudEls.bar = $('hudTimeBar'))).style.transform = `scaleX(${clamp(state.timeLeft / run.duration, 0, 1)})`;
    }
    setHud('hudScore', fmt(stats.score));
    // Live pace against the personal best, once there's enough of the run to judge.
    if (run.pb && state.gameTime > 3) {
      const expected = run.pb * (state.gameTime / run.duration);
      const d = ((stats.score - expected) / Math.max(1, expected)) * 100;
      const even = Math.abs(d) < 0.5;
      setHud('hudPace', even ? 'On PB pace' : `${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(0)}% vs PB pace`, even ? '' : d > 0 ? 'up' : 'down');
    } else {
      setHud('hudPace', '', '');
    }
    setHud('hudAcc', pct(accuracy()));
    setHud('hudKills', run.sc.limit ? `${stats.kills}/${run.sc.limit}` : String(stats.kills));
    if (run.weapon.mag) setHud('hudAmmo', run.reloadT > 0 ? 'RELOADING' : `${run.ammo}/${run.weapon.mag}`);
    // the crosshair opens up while moving with a Valorant gun, like the in-game movement error
    const bloom = (1 + movementError() * 0.18).toFixed(2);
    const chEl = hudEls.ch || (hudEls.ch = $('crosshair'));
    if (chEl._b !== bloom) { chEl.style.transform = `translate(-50%, -50%) scale(${bloom})`; chEl._b = bloom; }
    setHud('hudKps', (stats.kills / Math.max(1, state.gameTime)).toFixed(2));
    setHud('hudDmg', fmt(stats.damage));
  }

  // ---------------------------------------------------------------- history
  // Daily Challenge runs always use the scenario's own duration and keep their own history,
  // keyed "daily~<date>~<scenario id>", so they never mix with normal personal bests.
  // Difficulty: Easy/Hard scale target size, lifetime and speed. They keep their own scores
  // ("<id>#easy") and have no ranks, so Normal PBs and ranks stay comparable.
  const DIFFS = {
    easy: { n: 'Easy', size: 1.3, life: 1.5, speed: 0.7 },
    normal: { n: 'Normal' },
    hard: { n: 'Hard', size: 0.8, life: 0.75, speed: 1.25 },
    // KovaaK's-style adaptive training: the run starts at Normal and scales size/speed live
    adaptive: { n: 'Adaptive', size: 1, life: 1, speed: 1 },
  };
  const DIFF_NOTE = {
    easy: ['Easy: bigger, slower targets that stay longer.', 'Use Easy to learn the scenario, then move up.'],
    hard: ['Hard: smaller, faster targets that vanish sooner.', 'Use Hard to push past a plateau.'],
    adaptive: ['Adaptive: targets shrink and speed up while you hit, and ease off when you miss.', 'Adaptive keeps every run at the edge of your skill.'],
  };
  function withDifficulty(sc, d = settings.difficulty) {
    if (!sc || d === 'normal' || !DIFFS[d] || sc.noHistory) return sc;
    const k = DIFFS[d], mul = (v, f) => (Array.isArray(v) ? v.map((x) => x * f) : typeof v === 'number' ? v * f : v);
    const c = { ...sc, diff: d, targets: { ...sc.targets } };
    if (c.targets.radius) c.targets.radius *= k.size;
    if (c.targets.life) c.targets.life = Math.round(c.targets.life * k.life * 100) / 100;
    if (sc.move) {
      c.move = { ...sc.move, speed: mul(sc.move.speed, k.speed) };
      if (sc.move.yawSpeed) c.move.yawSpeed = mul(sc.move.yawSpeed, k.speed);
      if (sc.move.pitchSpeed) c.move.pitchSpeed = mul(sc.move.pitchSpeed, k.speed);
    }
    return c;
  }
  const runDuration = (sc) => (state.daily || sc.noHistory ? 0 : settings.durationOverride) || sc.duration || 60;
  const histKey = (sc) => (state.daily ? `daily~${state.daily.date}~${sc.id}`
    : (runDuration(sc) === (sc.duration || 60) ? sc.id : `${sc.id}@${runDuration(sc)}`) + (sc.diff ? '#' + sc.diff : ''));
  function keyInfo(key) {
    if (key.startsWith('daily~')) { const [, date, id] = key.split('~'); return { id, date, daily: true }; }
    const [base, diff] = key.split('#');
    const [id, dur] = base.split('@');
    return { id, dur: dur ? +dur : null, diff: DIFFS[diff] ? diff : null, daily: false };
  }
  const runsFor = (sc) => history[histKey(sc)] || [];
  const pbOf = (runs) => (runs.length ? Math.max(...runs.map((r) => r.s)) : null);
  const avgOf = (runs, n = 10) => {
    const r = runs.slice(-n);
    return r.length ? r.reduce((a, b) => a + b.s, 0) / r.length : null;
  };

  function countUp(el, to) {
    el.textContent = fmt(to); // correct even if frames never run (hidden tab)
    const t0 = performance.now(), dur = 750;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && state.phase === 'results') requestAnimationFrame(step);
      else el.textContent = fmt(to);
    };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------- ranks
  // bench = estimated top-human (Radiant) score for the scenario's default duration.
  const RANKS = [
    { n: 'Iron', f: 0.15, c: '#8b939c' }, { n: 'Bronze', f: 0.25, c: '#b47a4e' }, { n: 'Silver', f: 0.35, c: '#cdd6dd' },
    { n: 'Gold', f: 0.45, c: '#e9bd4c' }, { n: 'Platinum', f: 0.55, c: '#46c3d3' }, { n: 'Diamond', f: 0.65, c: '#c48af4' },
    { n: 'Ascendant', f: 0.75, c: '#45d08a' }, { n: 'Immortal', f: 0.87, c: '#e6526d' }, { n: 'Radiant', f: 1, c: '#ffe39a' },
  ].map((r, i) => ({ ...r, i }));
  const benchFor = (sc) => (sc.bench && !sc.diff ? (sc.bench * runDuration(sc)) / (sc.duration || 60) : null);
  function rankInfo(sc, score) {
    const b = benchFor(sc);
    if (!b || score == null) return { rank: null, next: RANKS[0], prog: 0, toNext: b ? Math.ceil(RANKS[0].f * b) : 0 };
    const r = score / b;
    let idx = -1;
    for (const k of RANKS) if (r >= k.f) idx = k.i;
    const rank = idx >= 0 ? RANKS[idx] : null, next = RANKS[idx + 1] || null;
    const lo = rank ? rank.f : 0;
    return { rank, next, prog: next ? clamp((r - lo) / (next.f - lo), 0, 1) : 1, toNext: next ? Math.max(0, Math.ceil(next.f * b - score)) : 0 };
  }
  const STAR = (() => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 4.4 : 10;
      pts.push((20 + Math.cos(a) * rr).toFixed(2) + ' ' + (20 + Math.sin(a) * rr).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  })();
  let badgeSeq = 0;
  function badge(rank, size = 40) {
    const st = `width:${size}px;height:${size}px`;
    const hex = 'M20 2.5l15.2 8.75v17.5L20 37.5 4.8 28.75v-17.5z';
    if (!rank) return `<span class="badge" style="${st}" title="Unranked"><svg viewBox="0 0 40 40"><path d="${hex}" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.22)" stroke-width="1.5" stroke-dasharray="3 3"/></svg></span>`;
    const id = 'rb' + (++badgeSeq), c = rank.c;
    let inner;
    if (rank.n === 'Radiant') {
      inner = `<path d="${STAR}" fill="${c}"/>`;
    } else {
      inner = `<path d="M20 10.5l6.2 7.2-6.2 7.2-6.2-7.2z" fill="${c}"/>`;
      const chevrons = Math.floor(rank.i / 3); // Iron–Silver 0, Gold–Diamond 1, Ascendant–Immortal 2
      for (let k = 0; k < chevrons; k++) inner += `<path d="M13.5 ${27 + k * 3.6}l6.5 3.6 6.5-3.6" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
    }
    return `<span class="badge" style="${st}" title="${rank.n}"><svg viewBox="0 0 40 40"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity=".06"/></linearGradient></defs><path d="${hex}" fill="url(#${id})" stroke="${c}" stroke-width="1.6"/>${inner}</svg></span>`;
  }

  // ---------------------------------------------------------------- charts
  // Canvas charts with a hover layer. Each canvas keeps its spec and repaints on resize / hover.
  const chartRO = 'ResizeObserver' in window ? new ResizeObserver((es) => es.forEach((en) => paintChart(en.target))) : null;
  function setChart(cv, spec) {
    cv._spec = spec;
    if (chartRO && !cv._observed) { chartRO.observe(cv); cv._observed = true; }
    if (!cv._hover) {
      cv._hover = true;
      cv.addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); cv._mx = e.clientX - r.left; cv._my = e.clientY - r.top; paintChart(cv); });
      cv.addEventListener('mouseleave', () => { cv._mx = null; paintChart(cv); });
    }
    paintChart(cv);
  }
  // Trends (like Aim Lab's): the history chart can show score, accuracy, reaction time or speed match.
  const METRICS = {
    s: { label: 'Score', get: (r) => r.s, f: (v) => fmt(Math.round(v)) },
    a: { label: 'Accuracy', get: (r) => (r.a != null ? r.a * 100 : null), f: (v) => v.toFixed(1) + '%' },
    rt: { label: 'Reaction', get: (r) => (r.rt != null ? r.rt : null), f: (v) => Math.round(v) + ' ms', low: true },
    sm: { label: 'Speed match', get: (r) => (r.sm != null ? r.sm * 100 : null), f: (v) => Math.round(v) + '%' },
  };
  const metricsIn = (runs) => Object.keys(METRICS).filter((k) => k === 's' || runs.filter((r) => METRICS[k].get(r) != null).length >= 2);
  const metricFor = (runs) => (metricsIn(runs).includes(settings.trend) ? settings.trend : 's');
  function trendTabs(runs) {
    const ks = metricsIn(runs), cur = metricFor(runs);
    if (ks.length < 2) return '<span class="eyebrow">Score history</span>';
    return `<span class="trend-tabs" role="group" aria-label="Chart">${ks.map((k) =>
      `<button type="button" data-trend="${k}" aria-pressed="${k === cur}" class="${k === cur ? 'on' : ''}">${METRICS[k].label}</button>`).join('')}</span>`;
  }
  const drawChart = (cv, runs) => setChart(cv, { type: 'line', runs, metric: metricFor(runs) });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-trend]');
    if (!b) return;
    settings.trend = b.dataset.trend;
    saveSettings();
    for (const id of ['resChart', 'detailChart']) {
      const cv = $(id);
      if (cv && cv._spec && cv._spec.type === 'line') drawChart(cv, cv._spec.runs);
    }
    document.querySelectorAll('[data-trend]').forEach((x) => {
      const on = x.dataset.trend === settings.trend;
      x.classList.toggle('on', on); x.setAttribute('aria-pressed', on);
    });
  });
  const drawBars = (cv, bars) => setChart(cv, { type: 'bars', bars });

  function chartTip(cv, x, y, html) {
    const wrap = cv.parentElement;
    let tip = wrap.querySelector('.chart-tip');
    if (!html) { if (tip) tip.remove(); return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; wrap.appendChild(tip); }
    tip.innerHTML = html;
    const left = clamp(cv.offsetLeft + x, 70, wrap.clientWidth - 70);
    tip.style.left = left + 'px';
    tip.style.top = cv.offsetTop + y + 'px';
  }

  function chartCtx(cv) {
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth || 300, H = cv.clientHeight || 130;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const css = getComputedStyle(document.documentElement);
    return { g, W, H, accent: css.getPropertyValue('--accent').trim(), muted: css.getPropertyValue('--muted').trim(), ink2: css.getPropertyValue('--ink-2').trim(), good: css.getPropertyValue('--good').trim(), surf: '#0d141d' };
  }
  function emptyChart(c, msg) {
    c.g.fillStyle = c.muted; c.g.textAlign = 'center'; c.g.textBaseline = 'middle';
    c.g.font = '500 13px Inter, sans-serif';
    c.g.fillText(tr(msg), c.W / 2, c.H / 2);
  }
  function niceTicks(min, max, n = 3) {
    const raw = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((st) => st >= raw) || raw;
    const lo = Math.floor(min / step) * step, out = [];
    for (let v = lo; v <= max + step * 0.5; v += step) out.push(v);
    return out;
  }

  function paintChart(cv) {
    const spec = cv._spec;
    if (!spec || !cv.isConnected) return;
    const c = chartCtx(cv);
    if (spec.type === 'bars') paintBars(cv, c, spec.bars);
    else if (spec.type === 'shots') paintShots(cv, c, spec);
    else paintLine(cv, c, spec.runs, spec.metric);
  }

  function paintLine(cv, c, allRuns, metric) {
    const { g, W, H } = c;
    const m = METRICS[metric] || METRICS.s;
    const runs = allRuns.filter((r) => m.get(r) != null);
    if (!runs.length) { chartTip(cv); emptyChart(c, 'No runs yet — play to start your history'); return; }
    const vals = runs.map(m.get);
    const padL = 44, padR = 30, padT = 12, padB = 18;
    const lo = Math.min(...vals), hi = Math.max(...vals);
    let min = lo, max = hi;
    if (max === min) { const pad = Math.max(10, Math.abs(max) * 0.1); max += pad; min -= pad; }
    const span = max - min;
    min = Math.max(lo >= 0 ? 0 : -Infinity, min - span * 0.15);
    max += span * 0.15;
    const x = (i) => padL + (vals.length === 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (vals.length - 1));
    const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);

    g.font = '500 11px Inter, sans-serif';
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const v of niceTicks(min, max)) {
      if (v < min || v > max) continue;
      g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(padL, y(v)); g.lineTo(W - padR, y(v)); g.stroke();
      g.fillStyle = c.muted; g.fillText(m === METRICS.s ? (v >= 1000 ? +(v / 1000).toFixed(1) + 'k' : fmt(v)) : m === METRICS.rt ? String(Math.round(v)) : Math.round(v) + '%', padL - 8, y(v));
    }
    // area + line
    const grad = g.createLinearGradient(0, padT, 0, H - padB);
    grad.addColorStop(0, 'rgba(255,70,85,0.28)');
    grad.addColorStop(1, 'rgba(255,70,85,0)');
    g.beginPath();
    vals.forEach((v, i) => (i ? g.lineTo(x(i), y(v)) : g.moveTo(x(i), y(v))));
    if (vals.length > 1) {
      g.lineTo(x(vals.length - 1), H - padB); g.lineTo(x(0), H - padB); g.closePath();
      g.fillStyle = grad; g.fill();
    }
    g.strokeStyle = c.accent; g.lineWidth = 2; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();
    vals.forEach((v, i) => (i ? g.lineTo(x(i), y(v)) : g.moveTo(x(i), y(v))));
    g.stroke();
    // PB reference
    g.setLineDash([4, 4]); g.strokeStyle = c.good; g.lineWidth = 1;
    const best = m.low ? lo : hi;   // reaction time: lower is better
    g.beginPath(); g.moveTo(padL, y(best)); g.lineTo(W - padR, y(best)); g.stroke();
    g.setLineDash([]);
    g.fillStyle = c.ink2; g.textAlign = 'left'; g.font = '600 10px Inter, sans-serif';
    g.fillText('PB', W - padR + 5, y(best));
    // markers: latest run always, hovered run on demand
    const dot = (i, r) => {
      g.beginPath(); g.arc(x(i), y(vals[i]), r + 2, 0, Math.PI * 2); g.fillStyle = c.surf; g.fill();
      g.beginPath(); g.arc(x(i), y(vals[i]), r, 0, Math.PI * 2); g.fillStyle = c.accent; g.fill();
    };
    let hi_i = null;
    if (cv._mx != null) {
      const step = vals.length > 1 ? (W - padL - padR) / (vals.length - 1) : 1;
      hi_i = clamp(Math.round((cv._mx - padL) / step), 0, vals.length - 1);
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x(hi_i), padT); g.lineTo(x(hi_i), H - padB); g.stroke();
    }
    dot(vals.length - 1, 4);
    if (hi_i != null) {
      dot(hi_i, 5);
      const r = runs[hi_i];
      chartTip(cv, x(hi_i), y(vals[hi_i]), `<b>${m.f(vals[hi_i])}</b>Run ${hi_i + 1} of ${runs.length}${r.d ? ' · ' + relTime(r.d) : ''}${m === METRICS.s && r.a != null ? ' · ' + (r.a * 100).toFixed(1) + '% acc' : m !== METRICS.s ? ' · ' + fmt(r.s) : ''}`);
    } else {
      chartTip(cv);
    }
    g.fillStyle = c.muted; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '500 11px Inter, sans-serif';
    g.fillText(tr(`last ${vals.length} run${vals.length === 1 ? '' : 's'}`), padL, H - 3);
  }

  // Shot map: each shot's crosshair position relative to the nearest target, in target radii.
  function paintShots(cv, c, { shots, bot }) {
    const { g, W, H } = c;
    const cx = W / 2, cy = H / 2, R = (Math.min(W, H) / 2 - 10) / 3; // ±3 target radii fit
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1;
    for (const k of [2, 3]) { g.beginPath(); g.arc(cx, cy, k * R, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(cx - 3 * R, cy); g.lineTo(cx + 3 * R, cy); g.moveTo(cx, cy - 3 * R); g.lineTo(cx, cy + 3 * R); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.strokeStyle = 'rgba(255,255,255,0.4)';
    if (bot) { g.fillRect(cx - 1.5 * R, cy + R, 3 * R, H); g.strokeRect(cx - 1.5 * R + 0.5, cy + R + 0.5, 3 * R, H); }
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); g.stroke();
    const pts = shots.map((pt) => {
      const n = Math.hypot(pt.x, pt.y), k = n > 3 ? 3 / n : 1;
      return { ...pt, px: cx + pt.x * k * R, py: cy - pt.y * k * R, clipped: n > 3 };
    });
    for (const pt of pts) {
      g.globalAlpha = pt.clipped ? 0.45 : 0.9;
      g.beginPath(); g.arc(pt.px, pt.py, 3, 0, Math.PI * 2);
      g.fillStyle = pt.hit ? c.good : c.accent; g.fill();
    }
    g.globalAlpha = 1;
    const near = shots.filter((pt) => Math.hypot(pt.x, pt.y) < 4);
    if (near.length >= 3) {
      const ax = cx + (near.reduce((a, pt) => a + pt.x, 0) / near.length) * R;
      const ay = cy - (near.reduce((a, pt) => a + pt.y, 0) / near.length) * R;
      g.strokeStyle = '#ffffff'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ax - 6, ay); g.lineTo(ax + 6, ay); g.moveTo(ax, ay - 6); g.lineTo(ax, ay + 6); g.stroke();
    }
    let hov = null;
    if (cv._mx != null) {
      let bd = 12;
      for (const pt of pts) { const dd = Math.hypot(pt.px - cv._mx, pt.py - cv._my); if (dd < bd) { bd = dd; hov = pt; } }
    }
    if (hov) {
      g.strokeStyle = '#ffffff'; g.lineWidth = 2;
      g.beginPath(); g.arc(hov.px, hov.py, 6, 0, Math.PI * 2); g.stroke();
      const lr = `${Math.abs(hov.x).toFixed(1)}× ${hov.x >= 0 ? 'right' : 'left'}`, ud = `${Math.abs(hov.y).toFixed(1)}× ${hov.y >= 0 ? 'high' : 'low'}`;
      chartTip(cv, hov.px, hov.py, `<b>${hov.hit ? (hov.head ? 'Headshot' : 'Hit') : 'Miss'}</b>${lr}, ${ud} (target radii)`);
    } else {
      chartTip(cv);
    }
  }

  function paintBars(cv, c, bars) {
    const { g, W, H } = c;
    const maxV = Math.max(0, ...bars.map((b) => b.v));
    if (!maxV) { chartTip(cv); emptyChart(c, 'No runs in the last 14 days'); return; }
    const padL = 28, padR = 6, padT = 12, padB = 22;
    const ticks = niceTicks(0, maxV, 3).filter((v) => Number.isInteger(v));
    const top = Math.max(maxV, ticks[ticks.length - 1] || maxV);
    const y = (v) => padT + (1 - v / top) * (H - padT - padB);
    g.font = '500 11px Inter, sans-serif';
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const v of ticks) {
      g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(padL, y(v)); g.lineTo(W - padR, y(v)); g.stroke();
      g.fillStyle = c.muted; g.fillText(String(v), padL - 7, y(v));
    }
    const slot = (W - padL - padR) / bars.length, bw = Math.min(26, slot - 2);
    const hov = cv._mx != null ? clamp(Math.floor((cv._mx - padL) / slot), 0, bars.length - 1) : null;
    bars.forEach((b, i) => {
      const cx = padL + slot * i + slot / 2;
      if (b.v > 0) {
        const yt = y(b.v), x0 = cx - bw / 2, h = H - padB - yt, r = Math.min(4, bw / 2, h);
        g.fillStyle = c.accent;
        g.globalAlpha = hov == null || hov === i ? 1 : 0.55;
        g.beginPath();
        g.moveTo(x0, H - padB); g.lineTo(x0, yt + r); g.quadraticCurveTo(x0, yt, x0 + r, yt);
        g.lineTo(x0 + bw - r, yt); g.quadraticCurveTo(x0 + bw, yt, x0 + bw, yt + r); g.lineTo(x0 + bw, H - padB);
        g.closePath(); g.fill();
        g.globalAlpha = 1;
      }
      g.fillStyle = hov === i ? c.ink2 : c.muted; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(b.label, cx, H - 6);
    });
    g.strokeStyle = 'rgba(255,255,255,0.14)';
    g.beginPath(); g.moveTo(padL, H - padB + 0.5); g.lineTo(W - padR, H - padB + 0.5); g.stroke();
    if (hov != null) {
      const b = bars[hov];
      chartTip(cv, padL + slot * hov + slot / 2, y(b.v), `<b>${b.v} run${b.v === 1 ? '' : 's'}</b>${esc(b.tip)}`);
    } else {
      chartTip(cv);
    }
  }

  // ---------------------------------------------------------------- pointer lock
  let rawInput = null;
  const isLocked = () => document.pointerLockElement === canvas;
  function requestLock() {
    if (settings.inputMode === 'os') {
      // The player chose the system cursor: no raw input, Windows pointer speed is compensated instead.
      let p;
      try { p = canvas.requestPointerLock(); } catch (e) { lockFailed(); return; }
      setRaw(false);
      if (p && p.catch) p.catch(lockFailed);
      return;
    }
    let p;
    try { p = canvas.requestPointerLock({ unadjustedMovement: true }); } catch (e) { p = null; }
    if (p && typeof p.then === 'function') {
      p.then(() => setRaw(true)).catch((err) => {
        if (err && err.name === 'NotSupportedError') {
          setRaw(false);
          const p2 = canvas.requestPointerLock();
          if (p2 && p2.catch) p2.catch(lockFailed);
        } else {
          lockFailed();
        }
      });
    } else {
      // Browsers without the promise API (Firefox, Safari) don't support raw input at all,
      // and have already locked from the call above when they returned undefined.
      setRaw(false);
      if (p === null) { try { canvas.requestPointerLock(); } catch (e) { lockFailed(); } }
    }
  }
  // Without raw input the OS pointer curve ("Enhance pointer precision" on Windows) is applied,
  // which feels like acceleration. Nothing in the page can undo that, so tell the player plainly.
  function setRaw(v) {
    const changed = rawInput !== v;
    rawInput = v;
    updateRawLabel();
    save(KEY + 'raw', v);
    if (v === false && changed && settings.inputMode !== 'os') {
      toast(`Raw mouse input isn't available in this browser. Aim is corrected for Windows pointer speed ${settings.winSpeed}/11 (set yours in Settings → Mouse); turn off "Enhance pointer precision" for consistent aim.`, 9000);
    }
    renderRawStatus();
  }
  function lockFailed() {
    toast('Could not lock the mouse — wait a second and click again');
    if (state.phase === 'starting') showClickPrompt();
  }
  function updateRawLabel() {
    const el = $('hudRaw');
    el.textContent = rawInput == null ? 'raw input ?' : rawInput ? 'raw input on'
      : `${settings.inputMode === 'os' ? 'system cursor' : '⚠ raw input off'} · pointer speed ${settings.winSpeed}/11${settings.inputScale !== 1 ? ' · ×' + settings.inputScale : ''}`;
    el.classList.toggle('warn', rawInput === false && settings.inputMode !== 'os');
  }
  function renderRawStatus() {
    const last = load(KEY + 'raw', null);
    const el = $('rawStatus');
    if (!el) return;
    if (settings.inputMode === 'os') {
      el.className = 'raw-status';
      el.innerHTML = `<b>Using the system cursor</b>Movement is corrected for Windows pointer speed ${settings.winSpeed}/11 (×${WIN_SPEED[settings.winSpeed - 1]}). Turn off “Enhance pointer precision” in Windows, because its acceleration can’t be corrected.`;
      show('rawNotice', false);
      return;
    }
    el.className = 'raw-status ' + (last === true ? 'ok' : last === false ? 'bad' : '');
    el.innerHTML = last === true
      ? '<b>Raw input: on</b>Your browser passes raw mouse counts, so Windows acceleration does not affect aiming.'
      : last === false
        ? '<b>Raw input: off</b>This browser applies the Windows pointer curve, which feels like acceleration. Use Chrome or Edge on desktop, or open Windows Settings → Bluetooth &amp; devices → Mouse → Additional mouse settings → Pointer Options and untick “Enhance pointer precision”.'
        : '<b>Raw input: not checked yet</b>It is checked when you start a scenario.';
    show('rawNotice', last === false);
  }

  document.addEventListener('pointerlockchange', () => {
    if (isLocked()) {
      if (state.phase === 'starting') beginCountdown();
      else if (state.phase === 'paused') {
        state.phase = state.prevPhase;
        show('pause', false);
      }
    } else {
      state.mouseDown = false;
      keys.clear();
      setScope(false);
      if (state.phase === 'running' || state.phase === 'countdown') {
        state.prevPhase = state.phase;
        state.phase = 'paused';
        beam.visible = false;
        $('pauseTitle').textContent = run.sc.name;
        $('pauseInfo').textContent = state.freeplay ? `Freeplay · ${Math.floor(state.gameTime)}s · score ${fmt(stats.score)} · nothing is saved`
          : `${Math.max(0, state.timeLeft).toFixed(1)}s left · score ${fmt(stats.score)}`;
        renderFreeplayControls();
        show('pause', true);
      }
    }
  });

  // Without raw input the browser reports movement after Windows has scaled it by the pointer
  // speed; divide that back out (plus the player's fine-tune) so the sensitivity still matches.
  const inputGain = () => (rawInput === false ? settings.inputScale / WIN_SPEED[settings.winSpeed - 1] : 1);
  document.addEventListener('mousemove', (e) => {
    if (!isLocked()) return;
    const k = (sf.active && sf.cur ? sf.cur : settings.sens * ((run && run.sensMul) || 1)) * yawPerCount() * DEG * inputGain() * (scoped ? settings.scopedSens / scopeZoom : 1);
    yaw -= e.movementX * k;
    pitch = clamp(pitch - e.movementY * k, -89 * DEG, 89 * DEG);
    camera.rotation.set(pitch, yaw, 0);
  });

  document.addEventListener('mousedown', (e) => {
    if (!isLocked()) {
      if (state.phase === 'starting' && e.target === canvas) requestLock();
      return;
    }
    if (e.button === 2) {
      if (state.phase === 'running' && run.weapon.scope) setScope(settings.aimMode === 'hold' ? true : !scoped);
      return;
    }
    if (e.button !== 0) return;
    state.mouseDown = true;
    if (state.phase !== 'running') return;
    if (run.weapon.fire === 'single') {
      if (state.gameTime - run.lastShot < 1 / run.weapon.rate - 1e-6) return; // still cycling
      if (run.weapon.mag && run.reloadT > 0) return;
      run.lastShot = state.gameTime;
      fire();
    } else {
      run.cd = 0;
    }
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) state.mouseDown = false;
    if (e.button === 2 && settings.aimMode === 'hold') setScope(false);
  });
  document.addEventListener('contextmenu', (e) => { if (isLocked()) e.preventDefault(); });

  document.addEventListener('keydown', (e) => {
    if (isLocked()) {
      keys.add(e.code);
      if (e.code === 'Space') e.preventDefault();
      if (e.code === 'KeyR' && !e.repeat && (state.phase === 'running' || state.phase === 'countdown')) {
        setupRun();
        beginCountdown();
      }
      return;
    }
    if (modal.open) {
      if (e.code === 'Escape' && modal.dismiss) { e.preventDefault(); closeModal(); }
      return;   // everything else belongs to the dialog
    }
    const tag = e.target.tagName;
    if (e.code === 'Escape' && !$('sensFinder').classList.contains('hidden')) { toMenu(); return; }
    if (e.key === '?' && tag !== 'INPUT' && tag !== 'TEXTAREA' && (state.phase === 'menu' || state.phase === 'results')) { showShortcuts(); return; }
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.repeat) return;
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter';
    // A focused card plays its own scenario; any other focused control handles Enter natively.
    const card = enter && e.target.closest && e.target.closest('#scenarioRows [data-id]');
    if (card && state.phase === 'menu') { e.preventDefault(); playScenario(card.dataset.id); return; }
    if (enter && (tag === 'BUTTON' || tag === 'A')) return;
    if (state.phase === 'results') {
      if (e.code === 'KeyR') startGame();
      else if (e.code === 'Escape') toMenu();
      else if (enter && nextInPlaylist()) playNext();
    } else if (state.phase === 'starting' && e.code === 'Escape') {
      toMenu();
    } else if (state.phase === 'paused' && e.code === 'KeyR') {
      startGame();
    } else if (state.phase === 'menu' && enter && ui.view === 'scenarios') {
      playScenario(ui.sel);
    }
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); state.mouseDown = false; });

  // ---------------------------------------------------------------- flow
  function show(id, on) { $(id).classList.toggle('hidden', !on); }

  function setupRun() {
    clearTargets();
    clearDecals();
    resetStats();
    const fixed = state.daily || (state.playlist && state.playlist.pl.benchmark);   // comparable runs: Normal, real sens
    const sc = fixed ? byId[state.scId] : withDifficulty(byId[state.scId]);
    run = {
      sc, weapon: weaponOf(sc), duration: state.freeplay ? 3600 : runDuration(sc),
      pending: [], last: null, spider: false, lastCell: -1, cd: 0, tickCd: 0, lastKill: 0, lastShot: -Infinity,
      seed: state.daily ? state.daily.seed : null, spawnN: 0, deathN: 0,
      moveHist: [], place: [], lastShotClean: false,
      ammo: 0, reloadT: 0, recoil: { n: 0, last: -9, side: 1 }, sprayStats: { early: { shots: 0, hits: 0 }, late: { shots: 0, hits: 0 } },
      views: [], ins: { shots: [], over: 0, under: 0, still: 0, ahead: 0, behind: 0, stray: 0 },
    };
    player.x = player.z = player.y = player.vy = player.vx = player.vz = 0;
    run.ammo = run.weapon.mag || 0;
    setScope(false);
    // Sensitivity randomizer (Aim Lab-style): a small random change per run keeps practice varied.
    const sr = !fixed && !sc.noHistory ? settings.sensRandom : 0;
    run.sensMul = sr ? Math.round((1 + rand(-sr, sr) / 100) * 1000) / 1000 : 1;
    run.rts = [];                                                   // reaction times (s)
    run.sm = { acc: 0, prev: null, ex: 0, tx: 0, ey: 0, ty: 0, n: 0 }; // tracking speed match
    run.adapt = sc.diff === 'adaptive' ? {
      lvl: 1, peak: 1, t: 0, s0: 0, h0: 0, e0: 0, k0: 0, sum: 0, n: 0,
      base: { r: sc.targets.radius, life: sc.targets.life, speed: sc.move && sc.move.speed, ys: sc.move && sc.move.yawSpeed, ps: sc.move && sc.move.pitchSpeed },
    } : null;
    clearCover();
    if (sc.cover) buildCover(sc.cover);
    yaw = 0; pitch = 0;
    camera.rotation.set(0, 0, 0);
    camera.position.set(0, EYE, 0);
    camera.updateMatrixWorld();
    beam.visible = false;
    state.gameTime = 0;
    state.timeLeft = run.duration;
    state.mouseDown = false;
    for (let i = 0; i < Math.min(sc.targets.count, sc.limit || Infinity); i++) spawnTarget();

    $('hudScenario').textContent = sc.name + (sc.diff ? ` · ${DIFFS[sc.diff].n}` : '');
    show('hudAmmoRow', !!run.weapon.mag);
    const pl = state.playlist;
    $('hudPlaylist').textContent = state.freeplay ? `Freeplay · ${state.fpTime}× speed · Esc for options`
      : run.sensMul !== 1 ? `Randomized sens ${+(settings.sens * run.sensMul).toFixed(3)} (×${run.sensMul})`
      : sf.active ? `Sensitivity finder · step ${sf.step + 1}/3 · sens ${sf.cur}`
      : state.daily ? `Daily Challenge · ${prettyDay(state.daily.date)}`
      : pl ? `${pl.pl.name} · ${pl.index + 1}/${pl.pl.items.length}` : '';
    const pb = pbOf(runsFor(sc));
    run.pb = pb;
    const ri = rankInfo(sc, pb);
    $('hudPb').textContent = pb == null ? 'No PB yet' : `PB ${fmt(pb)}${ri.rank ? ' · ' + ri.rank.n : ''}`;
    setHud('hudPace', '', '');
    show('hudDmgRow', sc.score === 'damage' || run.weapon.damage > 1);
    updateHUD();
  }

  function startGame() {
    audio(); // unlock audio on the user gesture
    resize(); // in case the page was laid out while hidden
    setupRun();
    state.phase = 'starting';
    show('menu', false); show('results', false); show('pause', false); show('sensFinder', false); show('hud', true);
    setHud('countdown', '');
    if (isLocked()) beginCountdown();
    else requestLock();
    if (run.sc.tip) toast(run.sc.tip, 5000);
  }

  // Pause menu in Freeplay: slow motion, live target size, and an "end" button.
  function renderFreeplayControls() {
    const box = $('fpControls');
    show('fpControls', !!state.freeplay);
    if (!state.freeplay) return;
    box.innerHTML = `<div class="fp-row"><span>Speed</span><div class="diff-seg">${[0.25, 0.5, 0.75, 1].map((v) =>
      `<button type="button" data-fpt="${v}" class="${state.fpTime === v ? 'on' : ''}">${v}×</button>`).join('')}</div></div>
      <div class="fp-row"><span>Target size</span><input type="range" min="0.5" max="2" step="0.1" value="${state.fpSize}" id="fpSize" aria-label="Target size"><b id="fpSizeOut">${state.fpSize.toFixed(1)}×</b></div>
      <p class="hint">New targets use the new size. Freeplay is untimed and never saved.</p>
      <button type="button" class="btn small" id="fpEnd">END &amp; SEE STATS</button>`;
    box.querySelectorAll('[data-fpt]').forEach((b) => b.addEventListener('click', () => { state.fpTime = +b.dataset.fpt; renderFreeplayControls(); $('hudPlaylist').textContent = `Freeplay · ${state.fpTime}× speed · Esc for options`; }));
    $('fpSize').addEventListener('input', (e) => { state.fpSize = +e.target.value; $('fpSizeOut').textContent = state.fpSize.toFixed(1) + '×'; });
    $('fpEnd').addEventListener('click', () => { show('pause', false); endGame(); });
  }
  function playFreeplay(id) {
    state.playlist = null;
    state.daily = null;
    state.freeplay = true;
    state.scId = id;
    startGame();
  }
  function playScenario(id) {
    state.freeplay = false;
    state.playlist = null;
    state.daily = null;
    state.scId = id;
    startGame();
  }
  const myPlaylist = (id) => settings.myPlaylists.find((x) => x.id === id) && (() => {
    const pl = settings.myPlaylists.find((x) => x.id === id);
    return { ...pl, items: pl.items.filter((x) => byId[x] && !byId[x].noHistory) };
  })();
  function playPlaylist(id) {
    const pl = PLAYLISTS.find((p) => p.id === id) || myPlaylist(id);
    if (!pl || !pl.items.some((x) => byId[x])) return;
    state.freeplay = false;
    state.daily = null;
    state.playlist = { pl, index: 0, scores: [] };
    state.scId = pl.items[0];
    startGame();
  }
  function nextInPlaylist() {
    const p = state.playlist;
    return p && p.index < p.pl.items.length - 1 ? byId[p.pl.items[p.index + 1]] : null;
  }
  function playNext() {
    state.playlist.index++;
    state.scId = state.playlist.pl.items[state.playlist.index];
    startGame();
  }

  function showClickPrompt() {
    const el = $('countdown');
    el.classList.add('small');
    setHud('countdown', 'CLICK TO START');
  }

  function beginCountdown() {
    $('countdown').classList.remove('small');
    setHud('countdown', '');
    if (settings.countdown <= 0) {
      state.phase = 'running';
      sfx.go();
      return;
    }
    state.phase = 'countdown';
    state.countdown = settings.countdown;
    state.lastCount = 0;
  }

  // Short burst of confetti behind the results card for a new personal best.
  function celebrate() {
    const host = $('results');
    if (!host.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cols = ['#ff4655', '#ffe39a', '#46c3d3', '#45d08a', '#c48af4', '#fff'];
    for (let i = 0; i < 70; i++) {
      const el = document.createElement('i');
      el.className = 'confetti';
      el.style.background = cols[i % cols.length];
      el.style.left = (50 + rand(-6, 6)) + '%';
      host.appendChild(el);
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), v = rand(260, 620);
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
      el.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${rand(-360, 360)}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx * 1.3}px, ${dy + 520}px) rotate(${rand(-720, 720)}deg)`, opacity: 0 },
      ], { duration: rand(1400, 2200), easing: 'cubic-bezier(.2,.7,.3,1)', delay: rand(0, 120) }).onfinish = () => el.remove();
    }
  }

  const median = (a) => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

  // Benchmark (Voltaic-style): one rank for the whole set, plus a rank per category.
  function benchmarkSummary(scores) {
    const by = {};
    let sum = 0, n = 0;
    for (const r of scores) {
      if (!r || !byId[r.id] || !benchFor(byId[r.id])) continue;
      const f = r.score / benchFor(byId[r.id]), c = byId[r.id].cat;
      sum += f; n++;
      (by[c] = by[c] || []).push(f);
    }
    if (!n) return '';
    const overall = rankOfRatio(sum / n);
    return `<div class="bench-sum"><div class="bench-main">${badge(overall, 64)}<div><span class="eyebrow">Benchmark rank</span>
      <b style="color:${overall ? overall.c : 'var(--muted)'}">${overall ? overall.n : 'Unranked'}</b></div></div>
      <div class="bench-cats">${Object.entries(by).map(([c, v]) => {
        const rk = rankOfRatio(v.reduce((a, b) => a + b, 0) / v.length);
        return `<div style="--c:${catVar(c)}"><i></i>${c}<span>${badge(rk, 20)}${rk ? rk.n : 'Unranked'}</span></div>`;
      }).join('')}</div></div>`;
  }

  function endGame() {
    state.phase = 'results';
    sfx.end();
    clearTargets();
    beam.visible = false;
    setScope(false);
    if (isLocked()) document.exitPointerLock();
    show('hud', false);
    if (run.sc.noHistory) { sfRoundDone(); return; }
    const fp = !!state.freeplay;
    if (fp) run.duration = Math.max(1, Math.round(state.gameTime));

    const sc = run.sc, w = run.weapon;
    const key = histKey(sc);
    const prevRuns = runsFor(sc);
    const prevPb = pbOf(prevRuns);
    const score = Math.round(stats.score);
    const acc = accuracy();
    const xpBefore = xpInfo(), goalBefore = todayMinutes();
    const entry = { s: score, a: acc, k: stats.kills, d: Date.now(), t: run.duration };
    const rtMed = run.rts.length >= 5 ? median(run.rts) : null, sm = speedMatch();
    if (rtMed != null) entry.rt = Math.round(rtMed * 1000);
    if (sm) entry.sm = Math.round(sm.all * 100) / 100;
    if (run.adapt) entry.lv = Math.round((run.adapt.sum / Math.max(1e-6, run.adapt.n)) * 100) / 100;
    if (run.sensMul !== 1) entry.sr = run.sensMul;
    if (!fp) {
      history[key] = prevRuns.concat(entry).slice(-200);
      saveHistory();
    }

    const isPb = !fp && (prevPb == null || score > prevPb);
    const xpAfter = xpInfo(), gain = xpAfter.xp - xpBefore.xp, up = xpAfter.lvl > xpBefore.lvl;
    $('resXp').innerHTML = `<b>+${gain} XP</b><span class="lv${up ? ' up' : ''}">Level ${xpAfter.lvl}${up ? ' · Level up!' : ''}</span>
      <i class="xpbar"><s style="width:${((xpAfter.into / xpAfter.need) * 100).toFixed(1)}%"></s></i><small>${fmt(xpAfter.need - xpAfter.into)} XP to level ${xpAfter.lvl + 1}</small>`;
    if (fp) $('resXp').innerHTML = '';
    const goalNow = todayMinutes();
    if (up) toast(`Level up! You reached level ${xpAfter.lvl}.`, 3500);
    else if (goalBefore < settings.dailyGoal && goalNow >= settings.dailyGoal) toast(`Daily goal reached: ${Math.floor(goalNow)} minutes today. Nice work.`, 3500);
    show('resGlobal', false);
    if (!fp) {
      session.secs += run.duration;
      session.runs.push({ id: sc.id, score, avg: avgOf(prevRuns) });
      submitScore(sc, score, acc);
    }
    $('resMode').textContent = fp ? `Freeplay · ${sc.name} · ${run.duration}s · ${state.fpTime}× speed · not saved` : `${state.daily ? 'Daily Challenge · ' + prettyDay(state.daily.date) : sc.cat} · ${sc.name}${sc.diff ? ' · ' + DIFFS[sc.diff].n : ''} · ${run.duration}s`;
    countUp($('resScore'), score);
    const bestEl = $('resBest');
    bestEl.innerHTML = fp ? 'Freeplay run: practice only, not saved and not ranked'
      : prevPb == null ? 'First run recorded'
      : isPb ? `<span class="chip-pb">NEW PB</span>+${fmt(score - prevPb)} over your previous best`
        : score === prevPb ? `Matched your PB of ${fmt(prevPb)}` : `${fmt(prevPb - score)} below your PB of ${fmt(prevPb)}`;
    bestEl.classList.toggle('new', isPb && prevPb != null);
    if (isPb && prevPb != null) celebrate();
    const ri = rankInfo(sc, score);
    if (fp) $('resRank').innerHTML = `${badge(null, 76)}<div><div class="rank-name" style="color:var(--muted)">Freeplay</div><div class="rank-next">Play it timed to get a rank</div></div>`;
    else if (!sc.bench) $('resRank').innerHTML = `${badge(null, 76)}<div><div class="rank-name" style="color:var(--muted)">Custom</div><div class="rank-next">Custom scenarios have no ranks</div></div>`;
    else if (sc.diff) $('resRank').innerHTML = `${badge(null, 76)}<div><div class="rank-name" style="color:var(--muted)">${DIFFS[sc.diff].n}</div><div class="rank-next">Ranks are only given on Normal</div></div>`;
    else $('resRank').innerHTML = `${badge(ri.rank, 76)}<div>
      <div class="rank-name" style="color:${ri.rank ? ri.rank.c : 'var(--muted)'}">${ri.rank ? ri.rank.n : 'Unranked'}</div>
      <div class="rank-next">${ri.next ? `${fmt(ri.toNext)} to ${ri.next.n}` : 'Top rank reached'}</div>
      <div class="progress" style="--rc:${ri.next ? ri.next.c : ri.rank.c}"><i style="width:${(ri.prog * 100).toFixed(0)}%"></i></div></div>`;

    const avgTtk = stats.ttk.length ? (stats.ttk.reduce((a, b) => a + b, 0) / stats.ttk.length) * 1000 : null;
    const rows = [['Accuracy', pct(acc)], ['Kills', stats.kills], ['KPS', (stats.kills / run.duration).toFixed(2)]];
    if (sc.score === 'damage' || w.damage > 1) rows.push(['Damage', fmt(stats.damage)]);
    if (avgTtk != null && !(w.beam && !isFinite(sc.targets.hp))) rows.push(['Avg time/kill', Math.round(avgTtk) + ' ms']);
    if (sc.targets.kind === 'bot' && !w.beam) rows.push(['Headshot %', stats.hits ? pct(stats.heads / stats.hits) : '-']);
    if (stats.expired) rows.push(['Missed targets', stats.expired]);
    if (sc.limit) rows.unshift(['Eliminated', `${stats.kills} / ${sc.limit}`]);
    if (run.place.length) {
      const pl = placementSummary();
      rows.push(['Placement error', pl.avg.toFixed(1) + '°']);
      rows.push(['Crosshair height', Math.abs(pl.y) < 0.3 ? 'on target' : `${Math.abs(pl.y).toFixed(1)}° ${pl.y > 0 ? 'low' : 'high'}`]);
    }
    if (w.valorant && settings.moveError && (stats.movingShots || sc.requireMove)) rows.push(['Shots while moving', stats.shots ? pct(stats.movingShots / stats.shots) : '-']);
    if (sc.requireMove) rows.push(['Clean stops', stats.cleanStops]);
    if (w.recoil) {
      const sp = run.sprayStats, r = (b) => (b.shots ? pct(b.hits / b.shots) : '-');
      rows.push(['First 4 rounds', r(sp.early)], ['Later rounds', r(sp.late)]);
    }
    if (rtMed != null) rows.push(['Reaction time', Math.round(rtMed * 1000) + ' ms']);
    if (sm) {
      rows.push(['Speed match', pct(sm.all)]);
      if (sm.x != null && sm.y != null) rows.push(['Horiz / vert', `${pct(sm.x)} / ${pct(sm.y)}`]);
    }
    if (run.adapt) rows.push(['Adaptive level', `avg ×${entry.lv.toFixed(2)} · peak ×${run.adapt.peak.toFixed(2)}`]);
    if (run.sensMul !== 1) rows.push(['Sensitivity', `${+(settings.sens * run.sensMul).toFixed(3)} (×${run.sensMul})`]);
    rows.push(['Shots', `${stats.hits}/${stats.shots}`]);
    $('resStats').innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');

    const allRuns = history[key];
    const avg = avgOf(prevRuns);
    $('resTrend').textContent = avg == null ? '' : avg < 1 ? `avg (last 10) ${fmt(avg)}`
      : `avg (last 10) ${fmt(avg)} · ${score >= avg ? '+' : ''}${(((score - avg) / avg) * 100).toFixed(0)}%`;

    const pl = state.playlist, next = nextInPlaylist();
    if (pl) pl.scores[pl.index] = { id: sc.id, name: sc.name, score, pb: prevPb, avg: avgOf(prevRuns) };
    let plHtml = '';
    if (pl && next) {
      plHtml = `<span class="eyebrow">${esc(pl.pl.name)} · ${pl.index + 1} / ${pl.pl.items.length}</span>`;
    } else if (pl) {
      // Playlist finished: every scenario's score from this session against the PB it had going in.
      plHtml = (pl.pl.benchmark ? benchmarkSummary(pl.scores) : readiness(pl)) + `<span class="eyebrow">${esc(pl.pl.name)}</span> <span class="pl-done">Playlist complete ✓</span><table class="pl-summary">` +
        pl.scores.map((r) => {
          if (!r) return '';
          const d = r.pb == null ? null : r.score - r.pb;
          const cls = d == null || d > 0 ? 'up' : 'down';
          return `<tr><td>${esc(r.name)}</td><td class="num">${fmt(r.score)}</td><td class="num ${cls}">${d == null ? 'new' : (d > 0 ? '+' : '') + fmt(d)}</td></tr>`;
        }).join('') + '</table>';
    }
    $('resPlaylist').innerHTML = plHtml;
    const nextBtn = $('nextBtn');
    nextBtn.classList.toggle('hidden', !next);
    if (next) nextBtn.innerHTML = `NEXT: ${esc(next.name)} <kbd>Enter</kbd>`;
    $('againBtn').classList.toggle('primary', !next);

    lastResultText = `🎯 ${state.daily ? 'Daily Challenge ' + state.daily.date + ' · ' : ''}${sc.name} (${sc.limit ? stats.kills + '/' + sc.limit : run.duration + 's'}): ${fmt(score)}`
      + `${sc.bench ? ' · ' + (ri.rank ? ri.rank.n : 'Unranked') : ''} · ${acc == null ? 'no shots fired' : pct(acc) + ' accuracy'}`
      + (isPb && prevPb != null ? ' · NEW PB' : '') + ' — Valo Aim Trainer';
    $('copyText').value = lastResultText;
    lastRunData = {
      sc, w, score, acc, prevPb, prevRuns, avgTtk, duration: run.duration,
      rank: ri.rank ? ri.rank.n : sc.bench ? 'Unranked' : 'Custom',
      stats: { ...stats }, ins: run.ins,
    };
    $('aiRunOut').innerHTML = '';
    show('copyText', false);
    show('results', true);
    renderInsights(sc, w);
    $('resTabs').innerHTML = trendTabs(allRuns.slice(-40));
    drawChart($('resChart'), allRuns.slice(-40));
  }

  // ---------------------------------------------------------------- aim insights (results)
  function aimInsights(sc, w) {
    const I = run.ins, out = [], acc = accuracy();
    const pc = (v) => Math.round(v * 100) + '%';
    if (w.beam) {
      const off = I.ahead + I.behind;
      if (off >= 15) {
        const behind = I.behind / off;
        if (behind >= 0.6) out.push({ kind: 'warn', title: 'Trailing behind', text: `When you were off target you were behind it ${pc(behind)} of the time. React to direction changes sooner and match its speed.` });
        else if (behind <= 0.4) out.push({ kind: 'warn', title: 'Running ahead', text: `When you were off target you had overtaken it ${pc(1 - behind)} of the time. Ease off after it changes direction instead of over-correcting.` });
        else out.push({ kind: 'info', title: 'Balanced errors', text: 'Your off-target time was split evenly between trailing and overtaking, so work on smoothness rather than speed.' });
      }
      const sm = speedMatch();
      if (sm && sm.x != null && sm.y != null && Math.min(sm.x, sm.y) < 0.6 && Math.abs(sm.x - sm.y) >= 0.15) {
        const weak = sm.x < sm.y ? 'horizontal' : 'vertical';
        out.push({ kind: 'warn', title: `Weaker ${weak} tracking`, text: `Your ${weak} speed match was ${pct(Math.min(sm.x, sm.y))} against ${pct(Math.max(sm.x, sm.y))} the other way. Pick scenarios that move ${weak === 'vertical' ? 'up and down (Vertical Strafes, Air)' : 'side to side (Smoothbot, Close Long Strafes)'}.` });
      } else if (sm && sm.all < 0.6) {
        out.push({ kind: 'warn', title: 'Match the target’s speed', text: `Your crosshair speed matched the target only ${pct(sm.all)} of the way. Move at the target’s pace instead of catching up in bursts; smooth beats fast.` });
      } else if (sm && sm.all >= 0.85) {
        out.push({ kind: 'good', title: 'Smooth speed matching', text: `Your crosshair moved with the target (${pct(sm.all)} speed match).` });
      }
      if (acc != null && acc >= 0.85) out.push({ kind: 'good', title: 'Locked on', text: `${pct(acc)} of beam ticks hit. Try a harder tracking scenario.` });
      else if (acc != null && stats.shots >= 40 && acc < 0.5) out.push({ kind: 'warn', title: 'Low time on target', text: `Only ${pct(acc)} of beam ticks hit. Slow down and follow the centre of the target.` });
    } else {
      const moving = I.over + I.under, misses = moving + I.still;
      if (moving >= 5) {
        const over = I.over / moving;
        if (over >= 0.6) out.push({ kind: 'warn', title: 'Overflicking', text: `${pc(over)} of the misses you made mid-flick went past the target. Slow the end of each flick and let the crosshair settle.` });
        else if (over <= 0.4) out.push({ kind: 'warn', title: 'Underflicking', text: `${pc(1 - over)} of the misses you made mid-flick stopped short. Commit to the full flick, then micro-adjust.` });
      }
      if (misses >= 6 && I.still / misses >= 0.5) out.push({ kind: 'info', title: 'Misses while still', text: `${pc(I.still / misses)} of misses came with the crosshair almost still, so the click came just before or after you were on target. Work on click timing.` });
      const near = I.shots.filter((pt) => Math.hypot(pt.x, pt.y) < 4);
      if (near.length >= 10) {
        const mx = near.reduce((a, pt) => a + pt.x, 0) / near.length, my = near.reduce((a, pt) => a + pt.y, 0) / near.length;
        const dirs = [];
        if (my <= -0.3) dirs.push('low'); else if (my >= 0.3) dirs.push('high');
        if (mx <= -0.3) dirs.push('to the left'); else if (mx >= 0.3) dirs.push('to the right');
        if (dirs.length) out.push({ kind: 'warn', title: 'Consistent offset', text: `On average your shots land ${dirs.join(' and ')} of the ${sc.targets.kind === 'bot' ? 'head' : 'target centre'}. If it happens every run, check your crosshair placement and grip.` });
      }
      if (run.rts.length >= 5) {
        const rt = median(run.rts) * 1000;
        if (rt >= 340) out.push({ kind: 'warn', title: 'Slow first move', text: `You took ${Math.round(rt)} ms on average to start moving toward a new target. Relax your grip and keep your eyes on the whole screen, not on the crosshair.` });
        else if (rt <= 230) out.push({ kind: 'good', title: 'Fast reactions', text: `You started moving toward new targets in ${Math.round(rt)} ms on average.` });
      }
      if (sc.targets.kind === 'bot' && stats.hits >= 8) {
        const hs = stats.heads / stats.hits;
        if (hs < 0.5) out.push({ kind: 'warn', title: 'Aim higher', text: `Only ${pc(hs)} of hits were headshots. Keep your crosshair at head height so the first shot is a one-tap.` });
        else if (hs >= 0.8) out.push({ kind: 'good', title: 'Headshot discipline', text: `${pc(hs)} of your hits were headshots.` });
      }
      if (acc != null && stats.shots >= 10) {
        if (acc < 0.65) out.push({ kind: 'warn', title: 'Clicking too early', text: `Accuracy was ${pct(acc)}. Confirm you are on target before clicking; a miss costs more time than a short pause.` });
        else if (acc >= 0.92) out.push({ kind: 'good', title: 'Very accurate', text: `${pct(acc)} accuracy. You can afford to push for more speed.` });
      }
    }
    if (run.place.length >= 4) {
      const pl = placementSummary();
      if (pl.y >= 0.6) out.push({ kind: 'warn', title: 'Crosshair too low', text: `When enemies appeared, your crosshair sat ${pl.y.toFixed(1)}° below their heads on average. Keep it at head height so a peek becomes a one-tap.` });
      else if (pl.y <= -0.6) out.push({ kind: 'warn', title: 'Crosshair too high', text: `When enemies appeared, your crosshair sat ${Math.abs(pl.y).toFixed(1)}° above their heads on average. Lower it to head height.` });
      if (pl.ax >= 4) out.push({ kind: 'warn', title: 'Hold the angle', text: `Enemies appeared ${pl.ax.toFixed(1)}° to the side of your crosshair on average. Pre-aim the edge they peek from, not the middle of the wall.` });
      if (pl.avg < 2.5) out.push({ kind: 'good', title: 'Strong crosshair placement', text: `Enemies appeared only ${pl.avg.toFixed(1)}° from your crosshair on average, so most fights needed almost no flick.` });
    }
    if (w.valorant && settings.moveError && stats.shots >= 8) {
      const mv = stats.movingShots / stats.shots;
      if (mv >= 0.25) out.push({ kind: 'warn', title: 'Shooting on the move', text: `${pc(mv)} of your shots were fired while moving, and moving shots go wide with Valorant guns. Stop first: tap the opposite key (counter-strafe), then shoot.` });
      else if (run.sc.requireMove && stats.cleanStops >= 5) out.push({ kind: 'good', title: 'Clean counter-strafes', text: `${stats.cleanStops} shots came from a clean stop right after moving. That is exactly the habit that wins peeks.` });
    }
    if (w.recoil && run.sprayStats.late.shots >= 10) {
      const e = run.sprayStats.early, l = run.sprayStats.late;
      const er = e.shots ? e.hits / e.shots : 0, lr = l.hits / l.shots;
      if (lr < er - 0.2) out.push({ kind: 'warn', title: 'Losing the spray', text: `Your first four rounds hit ${pc(er)} but later rounds only ${pc(lr)}. Pull down harder as the spray climbs, and counter the sideways drift.` });
      else if (lr >= 0.6) out.push({ kind: 'good', title: 'Spray under control', text: `${pc(lr)} of your later rounds still landed. Your recoil control holds up through the magazine.` });
    }
    if (run.adapt && run.adapt.peak >= 1.3) out.push({ kind: 'good', title: 'Pushed the difficulty', text: `Adaptive mode got up to ×${run.adapt.peak.toFixed(2)} difficulty. Normal is ×1.00.` });
    else if (run.adapt && run.adapt.peak <= 1 && stats.shots >= 20) out.push({ kind: 'info', title: 'Adaptive stayed easy', text: 'The difficulty never went above Normal. Aim for 80% accuracy with no targets escaping to make it level up.' });
    if (stats.expired >= 3 && stats.expired > stats.kills * 0.3) out.push({ kind: 'warn', title: 'Targets got away', text: `${stats.expired} targets vanished before you hit them. Start moving sooner and refine on the way.` });
    if (!out.length) out.push({ kind: 'info', title: 'No clear weakness', text: stats.shots < 10 ? 'Not enough shots this run to spot a pattern.' : 'Nothing stood out this run. Stay consistent and push the score.' });
    return out.sort((a, b) => (a.kind === 'warn' ? 0 : 1) - (b.kind === 'warn' ? 0 : 1)).slice(0, 3);
  }
  function placementSummary() {
    const P = run.place, n = P.length;
    return {
      avg: P.reduce((a, q) => a + Math.hypot(q.x, q.y), 0) / n,   // total distance from the head
      y: P.reduce((a, q) => a + q.y, 0) / n,                      // + means the head was above the crosshair
      ax: P.reduce((a, q) => a + Math.abs(q.x), 0) / n,           // sideways distance
    };
  }
  // Warm-up check: guides suggest a short warm-up before ranked, so after a playlist compare each score
  // with that scenario's usual (last-10 average) and say whether you're at your normal level yet.
  function readiness(pl) {
    const rs = pl.scores.filter((r) => r && r.avg > 0);
    if (rs.length < 3) return '';
    const ratios = rs.map((r) => r.score / r.avg), form = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    const worst = rs[ratios.indexOf(Math.min(...ratios))];
    const p = Math.round(form * 100);
    const [cls, verdict] = form >= 0.97 ? ['good', 'Warmed up. You’re at your normal level: queue ranked.']
      : form >= 0.9 ? ['mid', `Almost there. Play one more round of ${worst.name} first.`]
      : ['cold', 'Still cold. Run the playlist again, or keep your first ranked game calm.'];
    return `<div class="ready ${cls}"><div class="ready-num"><b>${p}%</b><span>of your usual</span></div>
      <div><span class="eyebrow">${pl.pl.id === 'valwarm' ? 'Warm-up check' : 'Today’s form'}</span><p>${esc(verdict)}</p></div></div>`;
  }
  // Plateau check (Aim Lab's advice: a plateau usually means one weak sub-skill, so train that for a
  // few days): the last 10 runs are no better than the 10 before and the PB is more than 10 runs old.
  function plateauInsight(sc) {
    if (!sc.bench) return null;
    const runs = history[histKey(sc)] || [];
    if (runs.length < 20) return null;
    const mean = (a) => a.reduce((x, r) => x + r.s, 0) / a.length;
    const a = mean(runs.slice(-10)), b = mean(runs.slice(-20, -10));
    let pbAt = 0;
    runs.forEach((r, i) => { if (r.s >= runs[pbAt].s) pbAt = i; });
    const age = runs.length - 1 - pbAt;
    if (age < 10 || a > b * 1.02) return null;
    let focus = 'another';
    try { const r = buildRoutine(); focus = r.weak === sc.cat ? r.next : r.weak; } catch (e) { /* no stats yet */ }
    return { kind: 'info', title: 'Plateau', text: `Your last 10 runs average ${fmt(Math.round(a))}, about the same as the 10 before (${fmt(Math.round(b))}), and your PB is ${age} runs old. A plateau usually means one weak skill is holding you back: spend a few days on ${focus} scenarios or play this one on Hard, then come back.` };
  }
  // Session coach: aim training works best in short daily sessions, and scores that keep falling
  // within a session usually mean fatigue rather than a skill problem.
  const session = { secs: 0, runs: [] };
  function sessionInsight() {
    const mins = Math.round(session.secs / 60);
    const recent = session.runs.slice(-3);
    if (recent.length === 3 && session.secs >= 8 * 60 && recent.every((r) => r.avg != null && r.score < r.avg * 0.92)) {
      return { kind: 'warn', title: 'Signs of fatigue', text: `Your last 3 runs were all below your usual average. Take a 10-minute break or stop for today, because tired practice builds sloppy habits.` };
    }
    if (session.secs >= 20 * 60) {
      return { kind: 'info', title: `${mins} minutes this session`, text: 'Short daily sessions (about 15–20 minutes) improve aim more than long ones. Consider finishing while you’re still sharp.' };
    }
    return null;
  }
  function renderInsights(sc, w) {
    const LABEL = { good: 'Strength', warn: 'Fix', info: 'Note' };
    const list = aimInsights(sc, w), coach = sessionInsight() || plateauInsight(sc);
    if (coach) { list.unshift(coach); list.length = Math.min(list.length, 3); }
    $('insightList').innerHTML = list.map((it) =>
      `<li class="ins ${it.kind}"><span class="ins-tag">${LABEL[it.kind]}</span><b>${esc(it.title)}</b><p>${esc(it.text)}</p></li>`).join('');
    const showMap = !w.beam && run.ins.shots.length > 0;
    show('shotMapBox', showMap);
    $('resInsights').classList.toggle('no-map', !showMap);
    if (showMap) {
      const bot = sc.targets.kind === 'bot';
      $('shotMapCap').textContent = bot ? 'Your crosshair at each shot, relative to the head (circle). The box below is the body.'
        : 'Your crosshair at each shot, relative to the target. The circle is its edge.';
      setChart($('shotMap'), { type: 'shots', shots: run.ins.shots, bot });
    }
  }

  function toMenu() {
    clearCover();
    sf.active = false;
    show('sensFinder', false);
    state.phase = 'menu';
    setScope(false);
    state.playlist = null;
    state.daily = null;
    clearTargets();
    clearDecals();
    beam.visible = false;
    if (isLocked()) document.exitPointerLock();
    show('hud', false); show('pause', false); show('results', false); show('menu', true);
    camera.position.set(0, EYE, 0);
    renderMenu();
  }

  // ---------------------------------------------------------------- main loop
  let last = performance.now(), fpsAcc = 0, fpsFrames = 0;
  function frame(now) {
    const realDt = Math.max(0, (now - last) / 1000);
    last = now;
    const dt = Math.min(0.05, realDt);

    fpsAcc += realDt; fpsFrames++;
    if (fpsAcc >= 0.5) { $('hudFps').textContent = Math.round(fpsFrames / fpsAcc) + ' FPS'; fpsAcc = 0; fpsFrames = 0; }

    update(dt, now);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function update(dt, now) {
    if (state.phase === 'countdown') {
      state.countdown -= dt;
      const n = Math.ceil(state.countdown);
      if (n !== state.lastCount && n > 0) {
        sfx.count();
        state.lastCount = n;
        replay($('countdown'), [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.6)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 0.25 },
          { opacity: 0.2, transform: 'translate(-50%, -50%) scale(.92)' },
        ], 900);
      }
      setHud('countdown', n > 0 ? String(n) : '');
      if (state.countdown <= 0) { state.phase = 'running'; sfx.go(); }
    } else if (state.phase === 'running') {
      if (state.freeplay) dt *= state.fpTime;   // slow motion: the world slows, your mouse doesn't
      state.gameTime += dt;
      state.timeLeft -= dt;
      updatePlayer(dt);
      run.views.push({ t: state.gameTime, y: yaw, p: pitch }); // short view history for flick analysis
      while (run.views.length > 2 && state.gameTime - run.views[1].t > 0.3) run.views.shift();
      updatePending(dt);
      updateTargets(dt);
      for (const t of targets) t.obj.updateMatrixWorld(true); // hit tests this step use the new positions
      updateWeapon(dt);
      trackReaction();
      trackSpeedMatch(dt);
      if (run.adapt) adaptStep(dt);
      updateHUD();
      const lim = run.sc.limit;
      if (state.timeLeft <= 0 || (lim && run.spawnN >= lim && !targets.length && !run.pending.length)) endGame();
    } else if (state.phase === 'menu') {
      menu3d.update(dt);
    }
    menu3d.setOn(state.phase === 'menu');
    updateBursts(dt);
  }

  // Test hook: open index.html?debug to drive the game from the console / automated tests.
  if (DEBUG) {
    window.__vat = {
      state, targets, camera, scene, renderer, update, SCENARIOS,
      get run() { return run; },
      get stats() { return stats; },
      get settings() { return settings; },
      get player() { return player; },
      get customs() { return customs; },
      get sf() { return sf; },
      get session() { return session; }, buildRoutine, withDifficulty, histKey, speedMatch, setLanguage, readiness, plateauInsight, get history() { return history; }, setScope, get scoped() { return scoped; }, get scopeZoom() { return scopeZoom; }, metricsIn, trendTabs, get loadCommunity() { return loadCommunity; }, get publishScenario() { return publishScenario; }, get comm() { return comm; }, get showSignIn() { return showSignIn; }, playFreeplay, toggleFav, editPlaylist, packSound, get boardOf() { return boardOf; }, get sbOn() { return !!SB; }, xpInfo, todayMinutes, showOnboarding, showShortcuts, showWhatsNew, closeModal, get modal() { return modal; }, VERSION, initCloud, cloudFlush, cloud, backupCode, restoreBackup, playerSpeed, movementError,
      initAI, coachRunPrompt, coachPlanData,
      encodeCode, decodeCode, dailyScenario, todayKey, sanitizeParams, buildCustom, registerCustom,
      unregisterCustom(id) { const i = SCENARIOS.findIndex((x) => x.id === id); if (i >= 0) SCENARIOS.splice(i, 1); delete byId[id]; },
    };
  }

  // ---------------------------------------------------------------- sensitivity finder
  // Plays a pair of short rounds below and above the current sensitivity, three times with a
  // narrowing gap, and moves toward whichever the player prefers (scores suggest one).
  const roundSens = (v) => Math.round(v * 1000) / 1000;
  const cmAt = (sens) => (360 / (settings.dpi * sens * yawPerCount())) * 2.54;
  function sfOpen() {
    Object.assign(sf, { active: true, base: settings.sens, center: settings.sens, step: 0, idx: 0, cur: null, res: [], log: [] });
    sfPair();
    sfRender('intro');
    show('sensFinder', true);
  }
  function sfPair() {
    const d = SF_STEPS[sf.step];
    sf.pair = [roundSens(sf.center * (1 - d)), roundSens(sf.center * (1 + d))];
    sf.idx = 0;
    sf.res = [];
  }
  function sfPlay() {
    sf.cur = sf.pair[sf.idx];
    state.playlist = null;
    state.daily = null;
    state.scId = SENS_TEST.id;
    show('sensFinder', false);
    startGame();
  }
  function sfRoundDone() {
    const acc = accuracy() || 0, score = Math.round(stats.score);
    // rating rewards speed but discounts spraying: a 60%-accurate round keeps 84% of its score
    sf.res[sf.idx] = { sens: sf.cur, score, acc, rating: Math.round(score * (0.6 + 0.4 * acc)) };
    if (sf.idx === 0) { sf.idx = 1; sfRender('between'); } else sfRender('compare');
    show('sensFinder', true);
  }
  function sfSuggest() {
    const [lo, hi] = sf.res;
    if (hi.rating > lo.rating * 1.08) return 'high';
    if (lo.rating > hi.rating * 1.08) return 'low';
    return 'same';
  }
  function sfChoose(which) {
    const [lo, hi] = sf.res;
    sf.log.push({ step: sf.step + 1, lo, hi, pick: which });
    if (which === 'low') sf.center = lo.sens; else if (which === 'high') sf.center = hi.sens;
    sf.step++;
    if (sf.step < SF_STEPS.length) { sfPair(); sfRender('intro'); } else sfRender('done');
  }
  function sfApply(v) {
    settings.sens = v;
    saveSettings();
    syncInputs();
    toMenu();
    toast(`Sensitivity set to ${v} (${cmAt(v).toFixed(1)} cm/360°)`);
  }
  function sfRender(view) {
    const pctTxt = (v) => `${v > sf.center ? '+' : '−'}${Math.round(Math.abs(v / sf.center - 1) * 100)}%`;
    const card = $('sfCard');
    const head = (sub) => `<p class="eyebrow">Sensitivity finder · ${sub}</p>`;
    const steps = `<div class="sf-steps">${SF_STEPS.map((d, i) => `<span class="${i < sf.step ? 'done' : i === sf.step && view !== 'done' ? 'now' : ''}">Step ${i + 1} · ±${Math.round(d * 100)}%</span>`).join('')}</div>`;
    let html = '';
    if (view === 'intro') {
      const [a, b] = sf.pair;
      html = `${head(`step ${sf.step + 1} of 3`)}<h2>${sf.step === 0 ? 'Find your sensitivity' : 'Narrowing it down'}</h2>${steps}
        <p class="sf-text">${sf.step === 0
          ? `You’ll play six 15-second rounds of flicks: out to a wide target, back to the centre. Each step plays one round slower and one faster than ${sf.center}, then you pick the one that felt better. The gap shrinks each step.`
          : `Next pair, centred on ${sf.center}.`}</p>
        <div class="sf-pair"><div><span class="eyebrow">Round A · lower</span><b>${a}</b><small>${pctTxt(a)} · ${cmAt(a).toFixed(1)} cm/360°</small></div>
          <div><span class="eyebrow">Round B · higher</span><b>${b}</b><small>${pctTxt(b)} · ${cmAt(b).toFixed(1)} cm/360°</small></div></div>
        <div class="btn-row"><button class="btn ghost" data-sf="cancel">CANCEL</button><button class="btn primary" data-sf="play">PLAY ROUND A</button></div>`;
    } else if (view === 'between') {
      const r = sf.res[0];
      html = `${head(`step ${sf.step + 1} of 3`)}<h2>Round A done</h2>${steps}
        <p class="sf-text">At ${r.sens}: score <b>${fmt(r.score)}</b>, accuracy <b>${pct(r.acc)}</b>. Now the same drill at <b>${sf.pair[1]}</b>.</p>
        <div class="btn-row"><button class="btn ghost" data-sf="cancel">CANCEL</button><button class="btn primary" data-sf="play">PLAY ROUND B</button></div>`;
    } else if (view === 'compare') {
      const [lo, hi] = sf.res, sug = sfSuggest();
      const box = (r, label, key) => `<div class="${sug === key ? 'sug' : ''}"><span class="eyebrow">${label}</span><b>${r.sens}</b>
        <small>score ${fmt(r.score)} · ${pct(r.acc)} accuracy</small></div>`;
      const sugTxt = { low: 'the lower one', high: 'the higher one', same: 'no clear winner' }[sug];
      html = `${head(`step ${sf.step + 1} of 3`)}<h2>Which felt better?</h2>${steps}
        <div class="sf-pair">${box(lo, 'Round A · lower', 'low')}${box(hi, 'Round B · higher', 'high')}</div>
        <p class="sf-text">Your scores point to <b>${sugTxt}</b>. Go with how it felt if that differs. Control matters more than one round’s score.</p>
        <div class="btn-row sf-choice">
          <button class="btn ${sug === 'low' ? 'primary' : ''}" data-sf="low">LOWER</button>
          <button class="btn ${sug === 'same' ? 'primary' : ''}" data-sf="same">SAME</button>
          <button class="btn ${sug === 'high' ? 'primary' : ''}" data-sf="high">HIGHER</button></div>`;
    } else {
      const rec = roundSens(sf.center), changed = rec !== sf.base;
      html = `${head('result')}<h2>${changed ? 'Try ' + rec : 'Your sensitivity fits'}</h2>${steps}
        <div class="sf-pair"><div class="sug"><span class="eyebrow">Recommended</span><b>${rec}</b><small>${cmAt(rec).toFixed(1)} cm/360° · eDPI ${Math.round(rec * settings.dpi)}</small></div>
          <div><span class="eyebrow">Current</span><b>${sf.base}</b><small>${cmAt(sf.base).toFixed(1)} cm/360° · eDPI ${Math.round(sf.base * settings.dpi)}</small></div></div>
        <table class="pl-summary sf-log">${sf.log.map((l) => `<tr><td>Step ${l.step}</td><td class="num">${l.lo.sens}: ${fmt(l.lo.score)}</td><td class="num">${l.hi.sens}: ${fmt(l.hi.score)}</td><td class="num">${{ low: 'lower', high: 'higher', same: 'same' }[l.pick]}</td></tr>`).join('')}</table>
        <p class="sf-text">${changed ? `Use it for a few sessions before judging, since muscle memory takes time. In Valorant set the same value (${SENS_SCALES[settings.sensGame].name} scale).` : 'Your current sensitivity held up against both slower and faster options.'}</p>
        <div class="btn-row"><button class="btn ghost" data-sf="again">RUN AGAIN</button><button class="btn ghost" data-sf="keep">KEEP ${sf.base}</button>${changed ? `<button class="btn primary" data-sf="apply">USE ${rec}</button>` : ''}</div>`;
    }
    card.innerHTML = html;
    const primary = card.querySelector('.btn.primary');
    if (primary) primary.focus();
  }

  // ---------------------------------------------------------------- AI coach (Claude, when hosted)
  // Only runs when the page is opened inside a Claude viewer that grants the `sample` capability,
  // using the viewer's own Claude account. Everywhere else these panels stay hidden and the
  // built-in insights still work.
  let aiSample = null;
  let lastRunData = null;
  function initAI(fn) {
    aiSample = fn || null;
    document.querySelectorAll('.ai-only').forEach((el) => el.classList.toggle('hidden', !aiSample));
  }
  const AI_ERRORS = {
    rate_limited: 'Too many requests right now. Try again in a minute.',
    session_expired: 'Sign in to Claude again, then retry.',
    refused: 'The coach couldn’t answer this one.',
    empty_completion: 'The coach returned nothing. Try again.',
    invalid_json: 'Couldn’t read the coach’s answer. Try again.',
    prompt_too_large: 'Too much data to send at once.',
    upstream_error: 'Connection problem. Try again.',
  };
  const AI_GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
  const COACH_RULES = `You are a friendly, direct aim coach for Valorant players using a browser aim trainer with KovaaK's-style scenarios. Use only the numbers given and never invent data. Use plain words a gamer would use.
Glossary: flickMisses.over = misses made mid-flick that went past the target; flickMisses.under = misses that stopped short; stillMisses = misses with the crosshair nearly still (click timing); trackingOffTarget.ahead / behind = beam ticks off target while ahead of / behind the target's movement; meanShotOffset = average shot position relative to the target centre in target radii (x: + is right, y: + is up; for bots it is relative to the head); accuracy and headshotPct are percentages; ranks run Iron to Radiant and are estimates.`;
  const catalog = () => SCENARIOS.filter((x) => !x.custom).map((x) => ({ id: x.id, name: x.name, category: x.cat, focus: x.desc.slice(0, 110) }));
  const setupData = () => ({
    sensitivity: settings.sens, scale: SENS_SCALES[settings.sensGame].name, dpi: settings.dpi,
    cm360: +cm360().toFixed(1), rawInput, fov: settings.fov,
  });
  function coachRunPrompt() {
    const d = lastRunData, sc = d.sc, I = d.ins, st = d.stats;
    const near = I.shots.filter((pt) => Math.hypot(pt.x, pt.y) < 4);
    const avgOf2 = (k) => +(near.reduce((a, pt) => a + pt[k], 0) / near.length).toFixed(2);
    const data = {
      scenario: { id: sc.id, name: sc.name, category: sc.cat, weapon: d.w.label, description: sc.desc, seconds: d.duration },
      run: {
        score: d.score, accuracy: d.acc == null ? null : +(d.acc * 100).toFixed(1), kills: st.kills,
        killsPerSecond: +(st.kills / d.duration).toFixed(2), avgMsPerKill: d.avgTtk == null ? null : Math.round(d.avgTtk),
        headshotPct: sc.targets.kind === 'bot' && st.hits ? +((st.heads / st.hits) * 100).toFixed(1) : null,
        missedTargets: st.expired, shots: st.shots, hits: st.hits,
        flickMisses: { over: I.over, under: I.under }, stillMisses: I.still,
        trackingOffTarget: { ahead: I.ahead, behind: I.behind },
        meanShotOffset: near.length >= 5 ? { x: avgOf2('x'), y: avgOf2('y') } : null,
        rank: d.rank, personalBestBefore: d.prevPb,
      },
      recentRuns: d.prevRuns.slice(-10).map((r) => ({ score: r.s, accuracy: r.a == null ? null : +(r.a * 100).toFixed(1), daysAgo: +((Date.now() - r.d) / 864e5).toFixed(1) })),
      setup: setupData(),
    };
    return `${COACH_RULES}

Analyse this ONE run together with the player's recent runs of the same scenario.
Reply with only JSON shaped like:
{"headline": "...", "diagnosis": "...", "evidence": ["..."], "drills": [{"id": "...", "why": "..."}], "settings": null}
- headline: the main problem (or main strength) in at most 12 words
- diagnosis: 2-3 sentences on what is going wrong and exactly how to fix it
- evidence: 2-4 short facts that quote the numbers you relied on
- drills: 2-3 scenarios from SCENARIOS (use the exact id) that train this problem, one sentence each
- settings: one sentence about sensitivity or setup ONLY if the data clearly supports it, otherwise null

DATA: ${JSON.stringify(data)}

SCENARIOS: ${JSON.stringify(catalog())}`;
  }
  function coachPlanData() {
    const rows = [];
    const avgS = (a) => a.reduce((x, y) => x + y.s, 0) / a.length;
    for (const sc of SCENARIOS) {
      const r = history[sc.id];
      if (!r || !r.length) continue;
      const last5 = r.slice(-5), prev5 = r.slice(-10, -5), accs = last5.filter((x) => x.a != null);
      rows.push({
        id: sc.id, name: sc.name, category: sc.cat, plays: r.length, best: pbOf(r),
        rank: sc.bench ? ((rankInfo(sc, pbOf(r)).rank || {}).n || 'Unranked') : 'Custom',
        recentAvg: Math.round(avgS(last5)), trendPct: prev5.length ? Math.round((avgS(last5) / avgS(prev5) - 1) * 100) : null,
        recentAccuracy: accs.length ? +((accs.reduce((x, y) => x + y.a, 0) / accs.length) * 100).toFixed(1) : null,
        lastPlayedDaysAgo: +((Date.now() - r[r.length - 1].d) / 864e5).toFixed(1),
      });
    }
    return rows;
  }
  function coachPlanPrompt(rows) {
    return `${COACH_RULES}

Here is the player's training history: one row per scenario they have played (default duration only).
Find their strengths and weak spots (compare ranks, accuracy and trends across categories) and build a short training routine.
Reply with only JSON shaped like:
{"headline": "...", "diagnosis": "...", "evidence": ["..."], "drills": [{"id": "...", "why": "..."}], "settings": null}
- headline: the most important thing to work on, at most 12 words
- diagnosis: 2-4 sentences: strengths, weak spots, and the plan's idea
- evidence: 2-4 short facts quoting the numbers
- drills: a routine of 4-5 scenarios from SCENARIOS (exact id) in the order to play them, mixing a warm-up, the weak spots and one strength; one sentence each
- settings: one sentence about sensitivity or setup ONLY if the data clearly supports it, otherwise null

HISTORY: ${JSON.stringify(rows)}

SETUP: ${JSON.stringify(setupData())}

SCENARIOS: ${JSON.stringify(catalog())}`;
  }
  // The model's reply is untrusted data: only known scenario ids become buttons, all text is escaped.
  function renderCoach(out, data, kind) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw { code: 'invalid_json' };
    const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
    const evidence = Array.isArray(data.evidence) ? data.evidence.filter((x) => typeof x === 'string').slice(0, 4) : [];
    const seen = new Set();
    const drills = (Array.isArray(data.drills) ? data.drills : [])
      .filter((x) => x && typeof x === 'object' && byId[String(x.id)] && !byId[String(x.id)].noHistory && !seen.has(String(x.id)) && seen.add(String(x.id)))
      .slice(0, kind === 'plan' ? 5 : 3);
    const headline = str(data.headline, 120), diagnosis = str(data.diagnosis, 900), setting = str(data.settings, 300);
    if (!headline && !diagnosis) throw { code: 'invalid_json' };
    out.innerHTML = `
      ${headline ? `<h4 class="ai-headline">${esc(headline)}</h4>` : ''}
      ${diagnosis ? `<p>${esc(diagnosis)}</p>` : ''}
      ${evidence.length ? `<ul class="ai-evidence">${evidence.map((e) => `<li>${esc(e.slice(0, 200))}</li>`).join('')}</ul>` : ''}
      ${drills.length ? `<div class="ai-drills">${drills.map((x) => {
        const sc = byId[String(x.id)];
        return `<div class="ai-drill" style="--c:${catVar(sc.cat)}"><div><b>${esc(sc.name)}</b><span>${esc(str(x.why, 220))}</span></div>
          <button class="btn small primary" data-aiplay="${esc(sc.id)}">Play</button></div>`;
      }).join('')}</div>` : ''}
      ${kind === 'plan' && drills.length > 1 ? `<button class="btn primary" data-aiplan="${esc(drills.map((x) => String(x.id)).join(','))}"><svg><use href="#i-play"/></svg>PLAY THIS ROUTINE</button>` : ''}
      ${setting ? `<p class="ai-setting"><b>Setup:</b> ${esc(setting)}</p>` : ''}
      <p class="ai-note">AI suggestions can be wrong. They’re based only on the numbers above.</p>`;
  }
  async function askCoach(kind) {
    const out = $(kind === 'plan' ? 'aiPlanOut' : 'aiRunOut');
    const btn = $(kind === 'plan' ? 'aiPlanBtn' : 'aiRunBtn');
    const stop = $(kind === 'plan' ? 'aiPlanStop' : 'aiRunStop');
    if (!aiSample) return;
    let prompt;
    if (kind === 'plan') {
      const rows = coachPlanData();
      if (rows.length < 2) { out.innerHTML = '<p class="hint">Play at least two different scenarios first, so the coach has something to compare.</p>'; return; }
      prompt = coachPlanPrompt(rows);
    } else {
      if (!lastRunData) return;
      prompt = coachRunPrompt();
    }
    const ctl = new AbortController();
    btn.disabled = true;
    show(stop.id, true);
    stop.onclick = () => ctl.abort();
    out.innerHTML = '<p class="ai-thinking">Thinking… this can take up to a minute.</p>';
    try {
      const data = await aiSample.json(prompt, { signal: ctl.signal });
      renderCoach(out, data, kind);
    } catch (e) {
      const code = e && e.code;
      if (code === 'cancelled') out.innerHTML = '';
      else if (AI_GONE.includes(code)) {
        out.innerHTML = '<p class="hint">The AI coach isn’t available for this account. The built-in insights still work.</p>';
        aiSample = null;
        document.querySelectorAll('.ai-ask').forEach((b) => b.classList.add('hidden'));
      } else out.innerHTML = `<p class="hint">${esc(AI_ERRORS[code] || AI_ERRORS.upstream_error)}</p>`;
    } finally {
      btn.disabled = false;
      show(stop.id, false);
    }
  }
  function playRoutine(ids, name = 'AI training routine') {
    const items = ids.filter((id) => byId[id] && !byId[id].noHistory);
    if (!items.length) return;
    state.daily = null;
    state.freeplay = false;
    state.playlist = { pl: { id: 'routine', name, items }, index: 0, scores: [] };
    state.scId = items[0];
    startGame();
  }

  // ---------------------------------------------------------------- daily challenge
  function todayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function prettyDay(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  }
  // Built-in scenarios only, in file order, so everyone on the same version gets the same pick.
  function dailyScenario(key) {
    const pool = SCENARIOS.filter((x) => !x.custom);
    return pool[hashStr('daily:' + key) % pool.length];
  }
  function playDaily() {
    state.freeplay = false;
    const key = todayKey();
    state.playlist = null;
    state.daily = { date: key, seed: 'daily:' + key };
    state.scId = dailyScenario(key).id;
    startGame();
  }
  function renderDaily() {
    const key = todayKey(), sc = dailyScenario(key);
    const runs = history[`daily~${key}~${sc.id}`] || [];
    const best = pbOf(runs);
    const prevDaily = state.daily;
    state.daily = { date: key, seed: '' }; // judge the rank at the daily's fixed duration
    const ri = rankInfo(sc, best);
    state.daily = prevDaily;
    const days = new Set(Object.keys(history).filter((k) => k.startsWith('daily~') && history[k].length).map((k) => k.split('~')[1]));
    const d = new Date();
    if (!days.has(todayKey(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(todayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    const now = new Date(), mid = new Date(now);
    mid.setHours(24, 0, 0, 0);
    const mins = Math.max(1, Math.round((mid - now) / 60000));
    const card = $('dailyCard');
    card.style.setProperty('--c', catVar(sc.cat));
    card.innerHTML = `
      <div class="daily-ic"><svg><use href="#i-cal"/></svg></div>
      <div class="daily-main">
        <p class="eyebrow">Daily Challenge · ${prettyDay(key)}</p>
        <h3>${esc(sc.name)}</h3>
        <p>Same targets for everyone today, so scores are directly comparable. New challenge in ${Math.floor(mins / 60)}h ${mins % 60}m.</p>
      </div>
      <div class="daily-stats">
        <div><span class="eyebrow">Today's best</span><b>${best == null ? '—' : fmt(best)}</b><small>${best == null ? 'not played yet' : ri.rank ? ri.rank.n : 'Unranked'}</small></div>
        <div><span class="eyebrow">Attempts</span><b>${runs.length}</b><small>today</small></div>
        <div><span class="eyebrow">Daily streak</span><b>${n}</b><small>day${n === 1 ? '' : 's'}</small></div>
      </div>
      <button class="btn primary" id="playDaily"><svg><use href="#i-play"/></svg>${runs.length ? 'TRY AGAIN' : 'PLAY DAILY'}</button>`;
    $('playDaily').addEventListener('click', playDaily);
  }

  // ---------------------------------------------------------------- menu: shell
  const ui = { view: 'scenarios', cat: 'All', q: '', sel: SCENARIOS[0].id, sort: 'default' };
  const catVar = (cat) => `var(--cat-${cat})`;
  const lastRun = (sc) => { const r = runsFor(sc); return r.length ? r[r.length - 1].d : 0; };

  function setView(v) {
    ui.view = v;
    $('menu').classList.toggle('dim', v !== 'scenarios');   // the 3D stage is the home page's backdrop; calmer elsewhere
    document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
    for (const name of ['scenarios', 'playlists', 'create', 'stats', 'settings', 'leaderboard']) show('view-' + name, name === v);
    $('menu').querySelector('.content').scrollTop = 0;
    renderMenu();
  }
  $('nav').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-view]');
    if (b) setView(b.dataset.view);
  });

  // ---------------------------------------------------------------- menu: scenarios
  // Favorites: a star on every card and on the scenario panel, plus a "Favorites" filter.
  const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.3L12 17.1l-5.7 3.1 1.2-6.3-4.7-4.4 6.4-.8z"/></svg>';
  const isFav = (id) => settings.favorites.includes(id);
  function toggleFav(id) {
    settings.favorites = isFav(id) ? settings.favorites.filter((x) => x !== id) : settings.favorites.concat(id);
    saveSettings();
    if (ui.cat === 'Favorites' && !settings.favorites.length) ui.cat = 'All';
    renderChips(); renderScenarioList(); renderDetail();
    toast(isFav(id) ? `Added ${byId[id].name} to favorites` : `Removed ${byId[id].name} from favorites`, 1800);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-fav]');
    if (!b || state.phase !== 'menu') return;
    e.preventDefault(); e.stopPropagation();
    toggleFav(b.dataset.fav);
  }, true);
  document.addEventListener('keydown', (e) => {
    const pb = e.target.closest && e.target.closest('[data-play]');
    if (pb && (e.key === 'Enter' || e.key === ' ') && state.phase === 'menu') { e.preventDefault(); e.stopPropagation(); playScenario(pb.dataset.play); return; }
    const b = e.target.closest && e.target.closest('[data-fav]');
    if (b && (e.key === 'Enter' || e.key === ' ') && state.phase === 'menu') { e.preventDefault(); e.stopPropagation(); toggleFav(b.dataset.fav); }
  }, true);
  function renderChips() {
    const counts = {};
    for (const s of SCENARIOS) counts[s.cat] = (counts[s.cat] || 0) + 1;
    const favN = settings.favorites.filter((id) => byId[id]).length;
    $('catChips').innerHTML = CATS.map((c) => {
      const dot = c === 'All' ? '' : `<i style="--c:${catVar(c)}"></i>`;
      return `<button class="chip${c === ui.cat ? ' active' : ''}" data-cat="${c}">${dot}${c} <small>${c === 'All' ? SCENARIOS.length : counts[c] || 0}</small></button>`;
    }).join('') + `<button class="chip fav-chip${ui.cat === 'Favorites' ? ' active' : ''}" data-cat="Favorites">${STAR_SVG}Favorites <small>${favN}</small></button>`;
  }
  $('catChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    ui.cat = b.dataset.cat;
    renderChips();
    renderScenarioList();
  });
  $('search').addEventListener('input', (e) => { ui.q = e.target.value.trim().toLowerCase(); renderScenarioList(); });
  $('sortSel').addEventListener('change', (e) => { ui.sort = e.target.value; renderScenarioList(); });

  function filteredScenarios() {
    const list = SCENARIOS.filter((s) => (ui.cat === 'All' || s.cat === ui.cat || (ui.cat === 'Favorites' && isFav(s.id)))
      && (!ui.q || s.name.toLowerCase().includes(ui.q) || s.cat.toLowerCase().includes(ui.q) || s.desc.toLowerCase().includes(ui.q)));
    const pb = (s) => { const v = pbOf(runsFor(s)); return v == null ? -1 : v / (benchFor(s) || 1); };
    if (ui.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (ui.sort === 'pb') list.sort((a, b) => pb(b) - pb(a));
    else if (ui.sort === 'plays') list.sort((a, b) => runsFor(b).length - runsFor(a).length);
    else if (ui.sort === 'recent') list.sort((a, b) => lastRun(b) - lastRun(a));
    return list;
  }

  // Small picture for each scenario card: the target layout, bots, cover and how things move.
  function thumbSVG(s) {
    let h = 2166136261;
    for (const ch of s.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rnd = mulberry32(h >>> 0), rr = (a, b) => a + rnd() * (b - a);
    const sp = (s.spawn && s.spawn.type) || 'wall', mv = (s.move && s.move.type) || 'none';
    const bot = s.targets.kind === 'bot', beam = weaponOf(s).beam;
    const n = Math.max(1, Math.min(s.targets.count || 1, bot ? 4 : 6));
    const r = clamp((s.targets.radius || 0.4) * 13, 2.4, 6.5);
    const C = 'style="fill:var(--c)"', S = 'style="stroke:var(--c)"';
    let out = '';
    // floor perspective
    for (const x of [-140, -40, 60, 140, 240, 340]) out += `<line x1="100" y1="44" x2="${x}" y2="72" class="tf"/>`;
    out += '<line x1="0" y1="44" x2="200" y2="44" class="th"/>';
    const pts = [];
    for (let i = 0; i < n; i++) {
      let x, y;
      if (bot || sp === 'ground' || sp === 'peek') { x = rr(28, 172); y = rr(46, 54); }
      else if (sp === 'grid') { x = 60 + Math.floor(rr(0, 5)) * 20; y = 10 + Math.floor(rr(0, 4)) * 8; }
      else if (sp === 'near') { x = rr(80, 120); y = rr(16, 34); }
      else if (sp === 'angle' || sp === 'around') { x = rr(14, 186); y = rr(12, 38); }
      else if (sp === 'spider') { x = i ? rr(30, 170) : 100; y = i ? rr(12, 36) : 26; }
      else if (sp === 'popcorn') { x = rr(60, 140); y = rr(12, 30); }
      else { x = rr(36, 164); y = rr(10, 38); }
      for (const q of pts) if (Math.abs(q.x - x) < 16 && Math.abs(q.y - y) < 10) x = (x + 34) % 170 + 15;
      pts.push({ x, y });
    }
    if (s.cover) for (const c of s.cover.slice(0, 5)) {
      const cx = 100 + c.x * 7, w = Math.max(10, c.w * 7);
      out += `<rect x="${(cx - w / 2).toFixed(1)}" y="${44 - c.h * 4.5}" width="${w.toFixed(1)}" height="${(c.h * 4.5 + 8).toFixed(1)}" class="tc"/>`;
    }
    pts.forEach((q, i) => {
      const { x, y } = q;
      // motion hints
      if (mv === 'strafe' || mv === 'peek') {
        out += `<path d="M${x - 16} ${bot ? y - 8 : y}h32m-4 -3l4 3-4 3M${x - 12} ${bot ? y - 11 : y - 3}l-4 3 4 3" class="tm" ${S}/>`;
      } else if (mv === 'bounce' || mv === 'air' || mv === 'ground' || mv === 'orbit') {
        const dx = rr(-30, 30), dy = mv === 'ground' ? 0 : rr(-10, 10);
        out += `<path d="M${x} ${bot ? y - 8 : y}q${(dx / 2 + dy).toFixed(1)} ${(-dx / 3).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}" class="tm dash" ${S}/>`;
      } else if (mv === 'ballistic' || sp === 'popcorn') {
        out += `<path d="M${x - 24} 56Q${x - 8} ${y - 18} ${x} ${y}" class="tm dash" ${S}/>`;
      }
      if (bot) {
        const hidden = sp === 'peek' && i > 0;
        out += `<g opacity="${hidden ? 0.35 : 1}"><rect x="${(x - 5).toFixed(1)}" y="${(y - 18).toFixed(1)}" width="10" height="18" rx="2.5" class="tb"/><circle cx="${x.toFixed(1)}" cy="${(y - 23).toFixed(1)}" r="4.2" ${C}/></g>`;
      } else {
        out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" ${C}/>`;
      }
    });
    const aim = pts[0];
    if (beam) out += `<circle cx="${aim.x.toFixed(1)}" cy="${(bot ? aim.y - 23 : aim.y).toFixed(1)}" r="${(bot ? 7.5 : r + 4).toFixed(1)}" class="tr"/>`;
    out += '<path d="M100 26v-3M100 30v3M98 28h-3M102 28h3" class="tx"/>';
    return `<svg class="thumb" viewBox="-22 -2 244 66" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${out}</svg>`;
  }
  function renderScenarioList() {
    const list = filteredScenarios();
    $('scenarioRows').innerHTML = list.length ? list.map((s) => {
      const runs = runsFor(s), pb = pbOf(runs), ri = rankInfo(s, pb);
      const prog = s.bench ? `<div class="cprog" title="${ri.next ? 'Progress to ' + ri.next.n : 'Top rank'}"><i style="width:${(ri.prog * 100).toFixed(0)}%;background:${ri.next ? ri.next.c : ri.rank.c}"></i></div>` : '';
      return `<button class="scard${s.id === ui.sel ? ' sel' : ''}" data-id="${s.id}" style="--c:${catVar(s.cat)}">
        <div class="thumb-wrap">${thumbSVG(s)}<span class="weapon">${weaponOf(s).label}</span><span class="fav-btn card${isFav(s.id) ? ' on' : ''}" data-fav="${s.id}" role="button" tabindex="0" aria-label="Favorite" aria-pressed="${isFav(s.id)}">${STAR_SVG}</span><span class="card-play" data-play="${s.id}" role="button" tabindex="0" aria-label="Play ${esc(s.name)}"><svg><use href="#i-play"/></svg>PLAY</span></div>
        <span class="cat-chip"><svg><use href="#i-cat-${s.cat}"/></svg>${s.cat}</span>
        <h4>${esc(s.name)}</h4>
        <div class="foot">${badge(ri.rank, 34)}
          <div class="pb"><b>${pb == null ? '—' : fmt(pb)}</b><span>${!s.bench ? 'Custom' : ri.rank ? ri.rank.n : 'Unranked'}</span></div>
          <span class="plays">${runs.length ? runs.length + ' play' + (runs.length === 1 ? '' : 's') : 'New'}</span></div>
        ${prog}
      </button>`;
    }).join('') + (ui.cat === 'Custom' || ui.cat === 'All' ? `<button class="scard create-card" type="button" data-create="1"><span class="plus">+</span><b>Create your own</b><span>Build a scenario in the editor${SB ? ' or play ones the community made' : ''}.</span></button>` : '')
      : (ui.cat === 'Custom' ? `<button class="scard create-card" type="button" data-create="1"><span class="plus">+</span><b>Create your first scenario</b><span>Pick targets, movement and a weapon, then play it.</span></button>` : '<div class="empty">No scenarios match your search.</div>');
  }
  $('scenarioRows').addEventListener('click', (e) => {
    if (e.target.closest('[data-fav]')) return;   // the star handles itself
    if (e.target.closest('[data-create]')) { setView('create'); return; }
    const play = e.target.closest('[data-play]');
    if (play) { playScenario(play.dataset.play); return; }
    const card = e.target.closest('[data-id]');
    if (!card) return;
    ui.sel = card.dataset.id;
    renderScenarioList();
    renderDetail();
    // The panel this updates is above the grid; when it's scrolled away, take the player to it.
    const top = $('detail').getBoundingClientRect().top - document.querySelector('.content').getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.querySelector('.content').scrollBy({ top: top - 16, behavior: smooth ? 'smooth' : 'auto' });
    }
  });
  $('scenarioRows').addEventListener('dblclick', (e) => {
    if (e.target.closest('[data-fav], [data-play]')) return;
    const card = e.target.closest('[data-id]');
    if (card) playScenario(card.dataset.id);
  });

  const CAT_TIPS = {
    Clicking: 'Prioritise accuracy first, then speed. Let your eyes lead to the next target before your hand moves.',
    Dynamic: 'Read the target’s direction before you click. Shoot where it is going, not where it was.',
    Reactive: 'Keep your crosshair centred and relaxed. React to the target, don’t pre-guess its spot.',
    Tracking: 'Smooth beats fast. Match the target’s speed and correct gently instead of over-flicking.',
    Switching: 'Finish the kill, then snap to the next nearest target. Plan the path while you’re still firing.',
    Custom: 'Play it a few times to set a baseline, then change one setting at a time in the editor.',
  };
  const MOVE_LABEL = { none: 'Static', strafe: 'Strafing', bounce: 'Bouncing', air: '3D movement', ground: 'Ground movement', ballistic: 'Ballistic', orbit: 'Orbiting' };
  function renderDetail() {
    const sc = withDifficulty(byId[ui.sel]), w = weaponOf(sc), runs = runsFor(sc);
    const pb = pbOf(runs), avg = avgOf(runs), ri = rankInfo(sc, pb);
    const tc = sc.targets;
    const tags = [
      `${runDuration(sc)}s`, w.label,
      `${tc.count} ${tc.kind === 'bot' ? 'bot' : 'target'}${tc.count > 1 ? 's' : ''}`,
      MOVE_LABEL[(sc.move && sc.move.type) || 'none'],
    ];
    if (tc.hp != null && isFinite(tc.hp) && tc.hp > w.damage) tags.push(`${tc.hp} HP`);
    if (tc.life) tags.push(`${tc.life}s lifetime`);
    if (sc.respawn === 'wave') tags.push('Waves');
    const old = $('detailChart');
    if (old && chartRO) chartRO.unobserve(old);
    const hero = $('detail');
    hero.style.setProperty('--c', catVar(sc.cat));
    const rankSub = ri.rank
      ? (ri.next ? `${fmt(ri.toNext)} more to ${ri.next.n}` : 'Top rank reached')
      : (pb == null ? `Score ${fmt(ri.toNext)} to reach ${ri.next.n}` : `${fmt(ri.toNext)} more to ${ri.next.n}`);
    hero.innerHTML = `
      <div class="hero-info">
        <span class="cat-chip" style="--c:${catVar(sc.cat)}"><svg><use href="#i-cat-${sc.cat}"/></svg>${sc.cat}</span>
        <h2>${esc(sc.name)} <button type="button" class="fav-btn${isFav(sc.id) ? ' on' : ''}" data-fav="${sc.id}" aria-pressed="${isFav(sc.id)}" title="${isFav(sc.id) ? 'Remove from favorites' : 'Add to favorites'}" aria-label="Favorite">${STAR_SVG}</button></h2>
        <p class="desc">${esc(sc.desc)}</p>
        <div class="tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="hero-kpis">
          <div><span class="eyebrow">High score</span><b>${pb == null ? '—' : fmt(pb)}</b></div>
          <div><span class="eyebrow">Avg (10)</span><b>${avg == null ? '—' : fmt(avg)}</b></div>
          <div><span class="eyebrow">Plays</span><b>${runs.length}</b></div>
        </div>
        ${!runs.length && benchFor(sc) ? `<div class="hero-chart ladder"><span class="eyebrow">Rank targets · ${runDuration(sc)}s</span>
          <div class="ladder-row">${RANKS.map((k) => `<div class="rung" title="${k.n}: ${fmt(Math.ceil(k.f * benchFor(sc)))}">${badge(k, 30)}<b>${k.n}</b><span>${fmt(Math.ceil(k.f * benchFor(sc)))}</span></div>`).join('')}</div>
          <canvas id="detailChart" hidden></canvas></div>`
        : `<div class="hero-chart chart-wrap">${trendTabs(runs.slice(-40))}<canvas id="detailChart"></canvas></div>`}
        <div class="hero-actions">
          <button class="btn primary big" id="playSel"><svg><use href="#i-play"/></svg>PLAY <kbd>Enter</kbd></button>
          <button class="btn outline" id="freeSel" type="button" title="Untimed practice with slow motion. Nothing is saved.">FREEPLAY</button>
          ${sc.bench || sc.diff ? `<div class="diff-seg" role="group" aria-label="Difficulty">${Object.entries(DIFFS).map(([k, d]) =>
            `<button type="button" data-diff="${k}" aria-pressed="${settings.difficulty === k}" class="${settings.difficulty === k ? 'on' : ''}">${d.n}</button>`).join('')}</div>` : ''}
          <span class="rank-est">${sc.diff ? DIFF_NOTE[sc.diff][0] + ' Separate scores, no ranks.' : 'Ranks are estimates against top human scores.'}</span>
        </div>
      </div>
      <div class="hero-side">
        <div class="preview"><canvas id="previewCanvas"></canvas><span class="eyebrow">Preview</span></div>
        ${sc.diff ? `<div class="rank-row"><div class="meta"><div class="rank-name">${DIFFS[sc.diff].n} mode</div>
          <div class="rank-sub">Ranks are only given on Normal. ${DIFF_NOTE[sc.diff][1]}</div></div></div>`
        : sc.bench ? `<div class="rank-row">${badge(ri.rank, 54)}
          <div class="meta">
            <div class="rank-name" style="color:${ri.rank ? ri.rank.c : 'var(--muted)'}">${ri.rank ? ri.rank.n : 'Unranked'}</div>
            <div class="rank-sub">${rankSub}</div>
            <div class="progress" style="--rc:${ri.next ? ri.next.c : ri.rank.c}"><i style="width:${(ri.prog * 100).toFixed(0)}%"></i></div>
          </div>
        </div>` : `<div class="rank-row"><div class="meta"><div class="rank-name">Custom scenario</div>
          <div class="rank-sub">Made in the editor. Custom scenarios have no ranks.</div></div>
          <button class="btn small" id="editSel">EDIT</button></div>`}
        ${SB && sc.bench && !sc.diff ? '<button type="button" class="global-chip" id="globalChip"><span class="eyebrow">Loading world ranking…</span></button>' : ''}
        <div class="tip"><span class="eyebrow">Coach tip</span><p>${CAT_TIPS[sc.cat]}</p></div>
      </div>`;
    $('playSel').addEventListener('click', () => playScenario(sc.id));
    $('freeSel').addEventListener('click', () => playFreeplay(sc.id));
    hero.querySelectorAll('[data-diff]').forEach((b) => b.addEventListener('click', () => {
      settings.difficulty = b.dataset.diff;
      saveSettings();
      renderDetail();
    }));
    if (!byId[sc.id].bench && $('editSel')) $('editSel').addEventListener('click', () => editCustom(sc.id));
    if (runs.length || !benchFor(sc)) drawChart($('detailChart'), runs.slice(-40));
    startPreview($('previewCanvas'), sc);
    if (SB) renderGlobalChip(sc);
  }

  // ---------------------------------------------------------------- menu: animated scenario preview
  // A small 2D re-enactment of the scenario: targets move the same way, a ghost crosshair plays it.
  const pv = { cv: null, sc: null, raf: 0, last: 0, tg: [], fx: [], pending: [], aim: { x: 0.5, y: 0.45 } };
  const FEET = 0.8;
  function startPreview(cv, sc) {
    Object.assign(pv, { cv, sc, tg: [], fx: [], pending: [], aim: { x: 0.5, y: 0.45 }, lastPos: null, spider: false, cd: 0 });
    for (let i = 0; i < Math.min(sc.targets.count, 6); i++) pvSpawn();
    if (!pv.raf) { pv.last = performance.now(); pv.raf = requestAnimationFrame(pvLoop); }
  }
  function pvSpawn() {
    const sc = pv.sc, sp = sc.spawn.type, mv = (sc.move && sc.move.type) || 'none', tc = sc.targets;
    const t = {
      x: rand(0.16, 0.84), y: rand(0.2, 0.55), vx: 0, vy: 0, bot: tc.kind === 'bot', age: 0, next: rand(0.3, 1),
      life: tc.life || Infinity, r: clamp((tc.radius || 0.4) * 34, 5, 17), hp: 1, maxHp: 1,
    };
    if (sp === 'grid') {
      const used = new Set(pv.tg.map((o) => o.cell));
      let cell;
      do { cell = (Math.random() * 25) | 0; } while (used.has(cell));
      t.cell = cell; t.x = 0.34 + (cell % 5) * 0.08; t.y = 0.18 + Math.floor(cell / 5) * 0.09;
    }
    if (sp === 'near' && pv.lastPos) { t.x = clamp(pv.lastPos.x + rand(-0.12, 0.12), 0.2, 0.8); t.y = clamp(pv.lastPos.y + rand(-0.08, 0.08), 0.2, 0.55); }
    if (sp === 'spider') { pv.spider = !pv.spider; if (pv.spider) { t.x = 0.5; t.y = 0.4; } }
    if (sp === 'fixed') { t.x = 0.5; t.y = 0.4; }
    if (t.bot) t.y = FEET;
    if (sp === 'popcorn') { t.y = 0.86; t.vy = -rand(0.85, 1.05); t.vx = rand(-0.12, 0.12); }
    if (mv === 'strafe' || mv === 'ground') t.vx = rand(0.18, 0.36) * sign();
    if (mv === 'bounce' || mv === 'air') { const a = rand(0, Math.PI * 2); t.vx = Math.cos(a) * 0.18; t.vy = Math.sin(a) * 0.12; }
    if (mv === 'orbit') { t.ang = rand(0, Math.PI * 2); t.w = 1.1 * sign(); }
    if (sc.spawn.edge) { t.x = Math.random() < 0.5 ? 0.12 : 0.88; t.vx = (t.x < 0.5 ? 1 : -1) * 0.45; t.next = 9; }
    const hp = tc.hp != null ? tc.hp : (weaponOf(sc).beam ? Infinity : 1);
    if (!isFinite(hp) || hp > weaponOf(sc).damage) t.hp = t.maxHp = hp;
    pv.lastPos = { x: t.x, y: t.y };
    pv.tg.push(t);
  }
  const pvAimPt = (t, w) => (t.bot ? { x: t.x, y: t.y - (w.beam ? 0.17 : 0.285) } : { x: t.x, y: t.y });
  function pvRemove(t, killed) {
    pv.tg.splice(pv.tg.indexOf(t), 1);
    if (killed) { const p = pvAimPt(t, weaponOf(pv.sc)); pv.fx.push({ x: p.x, y: p.y, t: 0 }); }
    const sc = pv.sc;
    if (sc.respawn === 'wave') {
      if (!pv.tg.length && !pv.pending.length) for (let i = 0; i < Math.min(sc.targets.count, 6); i++) pv.pending.push(0.25);
    } else {
      pv.pending.push(Math.max(0.12, randIn(sc.respawnDelay)));
    }
  }
  function pvUpdate(dt) {
    const sc = pv.sc, mv = (sc.move && sc.move.type) || 'none', w = weaponOf(sc);
    for (const t of pv.tg) {
      t.age += dt; t.next -= dt; t.on = false;
      if ((mv === 'strafe' || mv === 'ground') && t.next <= 0) {
        t.vx = (Math.random() < 0.75 ? -1 : 1) * Math.sign(t.vx || 1) * rand(0.15, 0.38);
        t.next = rand(0.3, 1.1);
        if (sc.move.vy) t.vy = rand(-0.08, 0.08);
      }
      if ((mv === 'air' || mv === 'bounce') && t.next <= 0) { const a = rand(0, Math.PI * 2); t.vx = Math.cos(a) * 0.2; t.vy = Math.sin(a) * 0.13; t.next = rand(0.5, 1.4); }
      if (mv === 'ballistic') t.vy += 1.5 * dt;
      if (mv === 'orbit') {
        t.ang += t.w * dt;
        if (t.next <= 0) { t.w = rand(0.6, 1.8) * sign(); t.next = rand(0.4, 1); }
        t.x = 0.5 + Math.cos(t.ang) * 0.3; t.y = 0.4 + Math.sin(t.ang * 1.7) * 0.1;
      } else {
        t.x += t.vx * dt; t.y += t.vy * dt;
      }
      if (t.x < 0.1 || t.x > 0.9) { t.x = clamp(t.x, 0.1, 0.9); t.vx = -t.vx; }
      if (!t.bot && mv !== 'ballistic' && (t.y < 0.15 || t.y > 0.6)) { t.y = clamp(t.y, 0.15, 0.6); t.vy = -t.vy; }
    }
    for (const t of pv.tg.slice()) if (t.age > t.life || (mv === 'ballistic' && t.y > 0.92 && t.vy > 0)) pvRemove(t, false);

    const W = pv.cv.clientWidth || 400, H = pv.cv.clientHeight || 200;
    let best = null, bd = Infinity;
    for (const t of pv.tg) {
      const p = pvAimPt(t, w), d = Math.hypot((p.x - pv.aim.x) * W, (p.y - pv.aim.y) * H);
      if (d < bd) { bd = d; best = t; }
    }
    pv.firing = false;
    if (best) {
      const p = pvAimPt(best, w);
      if (best.age > 0.2) {
        const k = Math.min(1, dt * (w.beam ? 7 : 8));
        pv.aim.x += (p.x - pv.aim.x) * k; pv.aim.y += (p.y - pv.aim.y) * k;
      }
      const dist = Math.hypot((p.x - pv.aim.x) * W, (p.y - pv.aim.y) * H);
      best.on = dist < (best.bot ? (w.beam ? 9 : 4) : best.r * 0.6);
      if (w.beam) {
        pv.firing = best.age > 0.2;
        if (best.on && isFinite(best.hp)) { best.hp -= 200 * dt; if (best.hp <= 0) pvRemove(best, true); }
      } else if (best.on) {
        pv.cd -= dt;
        if (pv.cd <= 0) {
          pv.cd = 0.14;
          best.hp -= best.bot ? 160 : w.damage;
          if (best.hp <= 0) pvRemove(best, true); else pv.fx.push({ x: p.x, y: p.y, t: 0.2 });
        }
      }
    }
    for (let i = pv.pending.length - 1; i >= 0; i--) {
      pv.pending[i] -= dt;
      if (pv.pending[i] <= 0) { pv.pending.splice(i, 1); pvSpawn(); }
    }
    for (const f of pv.fx) f.t += dt;
    pv.fx = pv.fx.filter((f) => f.t < 0.4);
  }
  function pvDraw() {
    const cv = pv.cv, dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const th = THEMES[settings.theme], w = weaponOf(pv.sc), hz = H * 0.66;
    // back wall + grid
    g.fillStyle = th.wall[0]; g.fillRect(0, 0, W, hz);
    g.strokeStyle = th.wall[1]; g.lineWidth = 1; g.globalAlpha = 0.5;
    for (let x = (W / 2) % 26; x < W; x += 26) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, hz); g.stroke(); }
    for (let y = hz % 26; y < hz; y += 26) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
    g.globalAlpha = 1;
    g.fillStyle = th.accent; g.fillRect(0, hz * 0.6, W, 2);
    // floor in perspective
    g.fillStyle = th.floor[0]; g.fillRect(0, hz, W, H - hz);
    g.strokeStyle = th.floor[1]; g.globalAlpha = 0.7;
    for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * 0.03, hz); g.lineTo(W / 2 + i * W * 0.2, H); g.stroke(); }
    for (let k = 1; k <= 6; k++) { const y = hz + (H - hz) * Math.pow(k / 6, 1.8); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.globalAlpha = 1;
    const shade = g.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, 'rgba(0,0,0,.45)'); shade.addColorStop(0.5, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.35)');
    g.fillStyle = shade; g.fillRect(0, 0, W, H);

    const tcol = settings.targetColor;
    for (const t of pv.tg) {
      const px = t.x * W, py = t.y * H;
      const fadeIn = Math.min(1, t.age / 0.12);
      g.globalAlpha = fadeIn * (isFinite(t.life) ? Math.min(1, (t.life - t.age) / 0.15 + 0.2) : 1);
      let barY, barX = px;
      if (t.bot) {
        const bh = H * 0.25, bw = H * 0.075;
        g.fillStyle = (t.on && w.beam) ? '#e8eef5' : '#3d5a73';
        g.beginPath(); g.moveTo(px - bw / 2, py); g.lineTo(px - bw / 2, py - bh + bw / 2);
        g.arc(px, py - bh + bw / 2, bw / 2, Math.PI, 0); g.lineTo(px + bw / 2, py); g.closePath(); g.fill();
        g.fillStyle = tcol;
        g.beginPath(); g.arc(px, py - H * 0.285, H * 0.034, 0, Math.PI * 2); g.fill();
        barY = py - H * 0.35;
      } else {
        const r = t.r;
        const rg = g.createRadialGradient(px - r * 0.35, py - r * 0.35, r * 0.1, px, py, r);
        rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.25, tcol); rg.addColorStop(1, tcol);
        g.shadowColor = tcol; g.shadowBlur = t.on && w.beam ? 18 : 8;
        g.fillStyle = rg; g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
        g.shadowBlur = 0;
        barY = py - r - 7;
      }
      if (isFinite(t.maxHp) && t.maxHp > 1) {
        const bw = 26, f = clamp(t.hp / t.maxHp, 0, 1);
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(barX - bw / 2 - 1, barY - 1, bw + 2, 5);
        g.fillStyle = '#3ddc84'; g.fillRect(barX - bw / 2, barY, bw * f, 3);
      }
      g.globalAlpha = 1;
    }
    for (const f of pv.fx) {
      const k = f.t / 0.4;
      g.strokeStyle = tcol; g.globalAlpha = 1 - k; g.lineWidth = 2;
      g.beginPath(); g.arc(f.x * W, f.y * H, 5 + k * 26, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
    }
    const ax = pv.aim.x * W, ay = pv.aim.y * H;
    if (pv.firing && settings.beamVisual) {
      g.strokeStyle = 'rgba(159,232,255,.85)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(W * 0.8, H + 2); g.lineTo(ax, ay); g.stroke();
    }
    // ghost crosshair in the player's colour
    const ch = settings.ch;
    const arms = [[-9, -1, 6, 2], [3, -1, 6, 2], [-1, -9, 2, 6], [-1, 3, 2, 6]];
    g.fillStyle = 'rgba(0,0,0,.7)';
    for (const [x, y, ww, hh] of arms) g.fillRect(ax + x - 1, ay + y - 1, ww + 2, hh + 2);
    g.fillStyle = ch.color;
    for (const [x, y, ww, hh] of arms) g.fillRect(ax + x, ay + y, ww, hh);
  }
  function pvLoop(now) {
    const dt = Math.min(0.05, (now - pv.last) / 1000);
    pv.last = now;
    if (!pv.cv || !pv.cv.isConnected || state.phase !== 'menu' || (ui.view !== 'scenarios' && ui.view !== 'create')) { pv.raf = 0; return; }
    pvUpdate(dt);
    pvDraw();
    pv.raf = requestAnimationFrame(pvLoop);
  }

  // ---------------------------------------------------------------- menu: playlists
  // Today's routine: about 10 minutes, built from your own stats. Warm up on an easy click drill,
  // train crosshair placement (the skill that matters most in Valorant), spend most of the time on
  // your weakest category, and finish with a peek-and-shoot drill.
  function buildRoutine() {
    const cats = ['Clicking', 'Dynamic', 'Reactive', 'Tracking', 'Switching'];
    const level = {};
    for (const c of cats) {
      const vals = SCENARIOS.filter((x) => x.cat === c && x.bench && runsFor(x).length).map((x) => pbOf(runsFor(x)) / benchFor(x));
      level[c] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : -1;   // -1 = not trained yet
    }
    const order = cats.slice().sort((a, b) => level[a] - level[b]);
    const weak = order[0], next = order[1];
    const used = new Set(['spidershot', 'placement', 'counterstrafe']);
    // within a category, practise what you have played least and ranked lowest first
    const pick = (cat, n) => SCENARIOS.filter((x) => x.cat === cat && x.bench && !used.has(x.id))
      .sort((a, b) => (runsFor(a).length - runsFor(b).length) || ((pbOf(runsFor(a)) || 0) / a.bench - (pbOf(runsFor(b)) || 0) / b.bench))
      .slice(0, n).map((x) => { used.add(x.id); return x.id; });
    const items = ['spidershot', 'placement', ...pick(weak, 2), ...pick(next, 1), 'counterstrafe'].filter((id) => byId[id]);
    return { items, weak, next, untested: level[weak] < 0 };
  }
  function renderRoutineCard() {
    const r = buildRoutine();
    const mins = Math.round(r.items.reduce((a, id) => a + runDuration(byId[id]), 0) / 60);
    $('routineCard').innerHTML = `
      <div class="rt-text"><p class="eyebrow">Today’s routine · about ${mins + 2} min</p>
        <h3>Focus: ${esc(r.weak)}${r.untested ? ' (not trained yet)' : ''}</h3>
        <p>Built from your stats: an easy warm-up, crosshair placement, extra time on your weakest categories (${esc(r.weak)} and ${esc(r.next)}), then a counter-strafe finisher. Short daily sessions beat long ones.</p></div>
      <ol class="rt-list">${r.items.map((id) => `<li style="--c:${catVar(byId[id].cat)}"><span class="dot"></span>${esc(byId[id].name)}</li>`).join('')}</ol>
      <button class="btn primary" id="playRoutine"><svg><use href="#i-play"/></svg>START ROUTINE</button>`;
    $('playRoutine').addEventListener('click', () => playRoutine(r.items, 'Today’s routine'));
  }
  function renderMyPlaylists() {
    const mine = settings.myPlaylists;
    $('myPlaylists').innerHTML = `<div class="my-pl-head"><div><p class="eyebrow">Your playlists</p>
        <p class="hint">${mine.length ? 'Build your own routine from any scenarios, custom ones included.' : 'Build your own routine from any scenarios, in any order. It syncs with your account.'}</p></div>
        <button class="btn small primary" id="newPlaylist" type="button">+ NEW PLAYLIST</button></div>
      ${mine.length ? `<div class="pl-grid">${mine.map((pl) => {
        const items = pl.items.filter((id) => byId[id]);
        const mins = items.reduce((a, id) => a + runDuration(byId[id]), 0) / 60;
        return `<div class="pl mine"><div class="pl-head"><span class="dur"><svg><use href="#i-clock"/></svg>${mins % 1 ? mins.toFixed(1) : mins} min</span>
          <p class="eyebrow">${items.length} scenario${items.length === 1 ? '' : 's'}</p><h3></h3></div>
          <ol>${items.map((id) => `<li style="--c:${catVar(byId[id].cat)}"><span class="dot"></span><span class="nm">${esc(byId[id].name)}</span></li>`).join('')}</ol>
          <div class="pl-actions"><button class="btn small ghost" data-pledit="${pl.id}" type="button">EDIT</button>
          <button class="btn outline" data-pl="${pl.id}" type="button"${items.length ? '' : ' disabled'}><svg><use href="#i-play"/></svg>PLAY</button></div></div>`;
      }).join('')}</div>` : ''}`;
    $('myPlaylists').querySelectorAll('.pl.mine h3').forEach((h, i) => { h.textContent = mine[i].name; });
    $('newPlaylist').addEventListener('click', () => editPlaylist(null));
    $('myPlaylists').querySelectorAll('[data-pledit]').forEach((b) => b.addEventListener('click', () => editPlaylist(b.dataset.pledit)));
    $('myPlaylists').querySelectorAll('[data-pl]').forEach((b) => b.addEventListener('click', () => playPlaylist(b.dataset.pl)));
  }
  const ple = { id: null, name: '', items: [], q: '' };
  function editPlaylist(id) {
    const pl = id && settings.myPlaylists.find((x) => x.id === id);
    Object.assign(ple, { id: pl ? pl.id : null, name: pl ? pl.name : '', items: pl ? pl.items.filter((x) => byId[x]) : [], q: '' });
    openModal('', { label: pl ? 'Edit playlist' : 'New playlist' });
    $('modalCard').classList.add('wide');
    modal.onClose = () => $('modalCard').classList.remove('wide');
    renderPlaylistEditor(true);
  }
  function renderPlaylistEditor(first) {
    const q = ple.q.toLowerCase();
    const pool = SCENARIOS.filter((x) => !x.noHistory && (!q || x.name.toLowerCase().includes(q) || x.cat.toLowerCase().includes(q)));
    const card = $('modalCard');
    card.innerHTML = `<p class="eyebrow">${ple.id ? 'Edit playlist' : 'New playlist'}</p>
      <label class="ple-name"><span>Name</span><input id="pleName" maxlength="40" placeholder="My warm-up" autocomplete="off"></label>
      <div class="ple-cols">
        <div><h3>Add scenarios</h3><input id="pleSearch" type="search" placeholder="Search…" autocomplete="off" aria-label="Search scenarios">
          <div class="ple-pool">${pool.map((x) => `<button type="button" class="ple-item" data-add="${x.id}" style="--c:${catVar(x.cat)}"${ple.items.length >= 20 ? ' disabled' : ''}><i></i><span>${esc(x.name)}</span><b>+</b></button>`).join('') || '<p class="hint">No matches.</p>'}</div></div>
        <div><h3>In this playlist <small>${ple.items.length}/20</small></h3>
          <ol class="ple-list">${ple.items.map((id, i) => `<li style="--c:${catVar(byId[id].cat)}"><i></i><span>${esc(byId[id].name)}</span>
            <button type="button" data-up="${i}" aria-label="Move up"${i ? '' : ' disabled'}>↑</button><button type="button" data-down="${i}" aria-label="Move down"${i < ple.items.length - 1 ? '' : ' disabled'}>↓</button><button type="button" data-rm="${i}" aria-label="Remove">✕</button></li>`).join('') || '<p class="hint">Add scenarios from the left. The same one can appear more than once.</p>'}</ol></div>
      </div>
      <div class="ob-actions">${ple.id ? '<button class="btn small ghost danger" data-ple="delete" type="button">DELETE</button>' : ''}<span class="grow"></span>
        <button class="btn small ghost" data-close type="button">CANCEL</button><button class="btn small primary" data-ple="save" type="button">SAVE PLAYLIST</button></div>`;
    $('pleName').value = ple.name;
    $('pleSearch').value = ple.q;
    if (first) $('pleName').focus();
  }
  $('modalCard').addEventListener('input', (e) => {
    if (e.target.id === 'pleName') ple.name = e.target.value;
    if (e.target.id === 'pleSearch') { ple.q = e.target.value; const pos = e.target.selectionStart; renderPlaylistEditor(); $('pleSearch').focus(); $('pleSearch').setSelectionRange(pos, pos); }
  });
  let pleDeleteArmed = 0;
  $('modalCard').addEventListener('click', (e) => {
    const t = e.target.closest('[data-add],[data-up],[data-down],[data-rm],[data-ple]');
    if (!t || !$('pleName')) return;
    const d = t.dataset;
    if (d.add && ple.items.length < 20) ple.items.push(d.add);
    else if (d.up) { const i = +d.up; [ple.items[i - 1], ple.items[i]] = [ple.items[i], ple.items[i - 1]]; }
    else if (d.down) { const i = +d.down; [ple.items[i + 1], ple.items[i]] = [ple.items[i], ple.items[i + 1]]; }
    else if (d.rm) ple.items.splice(+d.rm, 1);
    else if (d.ple === 'save') {
      const name = ple.name.trim() || 'My playlist';
      if (!ple.items.length) { toast('Add at least one scenario first.'); return; }
      if (ple.id) Object.assign(settings.myPlaylists.find((x) => x.id === ple.id), { name, items: ple.items.slice() });
      else if (settings.myPlaylists.length >= 30) { toast('You can keep up to 30 playlists.'); return; }
      else settings.myPlaylists.push({ id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), name, items: ple.items.slice() });
      saveSettings(); closeModal(); renderPlaylists(); toast(`Saved “${name}”`);
      return;
    } else if (d.ple === 'delete') {
      if (Date.now() - pleDeleteArmed > 3000) { pleDeleteArmed = Date.now(); t.textContent = 'CLICK AGAIN TO DELETE'; return; }
      settings.myPlaylists = settings.myPlaylists.filter((x) => x.id !== ple.id);
      saveSettings(); closeModal(); renderPlaylists(); toast('Playlist deleted');
      return;
    }
    const sc = $('modalCard').querySelector('.ple-pool') ? $('modalCard').querySelector('.ple-pool').scrollTop : 0;
    renderPlaylistEditor();
    const pool = $('modalCard').querySelector('.ple-pool'); if (pool) pool.scrollTop = sc;
  });
  function renderPlaylists() {
    renderRoutineCard();
    renderMyPlaylists();
    $('playlistList').innerHTML = PLAYLISTS.map((pl) => {
      const mins = pl.items.reduce((a, id) => a + runDuration(byId[id]), 0) / 60;
      return `<div class="pl${pl.benchmark ? ' bench' : ''}">
        <div class="pl-head">${pl.benchmark ? '<span class="bench-tag">Benchmark</span>' : ''}
          <span class="dur"><svg><use href="#i-clock"/></svg>${mins % 1 ? mins.toFixed(1) : mins} min</span>
          <p class="eyebrow">${pl.items.length} scenarios</p>
          <h3>${esc(pl.name)}</h3>
          <p>${esc(pl.desc)}</p>
        </div>
        <ol>${pl.items.map((id) => {
          const s = byId[id], pb = pbOf(runsFor(s)), ri = rankInfo(s, pb);
          return `<li style="--c:${catVar(s.cat)}"><span class="dot"></span><span class="nm">${esc(s.name)}</span>${badge(ri.rank, 22)}<span class="pb">${pb == null ? '—' : fmt(pb)}</span></li>`;
        }).join('')}</ol>
        <button class="btn outline" data-pl="${pl.id}"><svg><use href="#i-play"/></svg>PLAY PLAYLIST</button>
      </div>`;
    }).join('');
  }
  $('playlistList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pl]');
    if (b) playPlaylist(b.dataset.pl);
  });

  // ---------------------------------------------------------------- menu: stats
  function relTime(ts) {
    const sec = (Date.now() - ts) / 1000;
    if (sec < 60) return 'just now';
    if (sec < 3600) return Math.floor(sec / 60) + 'm ago';
    if (sec < 86400) return Math.floor(sec / 3600) + 'h ago';
    return Math.floor(sec / 86400) + 'd ago';
  }
  const dayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  // Levels: XP comes only from your run history (10 per run + 1 per 6 s trained + 25 per new
  // personal best), so it is the same on every device your scores sync to.
  function xpInfo() {
    let xp = 0;
    for (const runs of Object.values(history)) {
      let best = null;
      for (const r of runs) {
        xp += 10 + Math.round((r.t || 60) / 6);
        if (best != null && r.s > best) xp += 25;
        best = best == null ? r.s : Math.max(best, r.s);
      }
    }
    let lvl = 1, need = 100, into = xp;
    while (into >= need) { into -= need; lvl++; need = 100 + 25 * (lvl - 1); }
    return { xp, lvl, into, need };
  }
  function todayMinutes() {
    const k = dayKey(Date.now());
    let sec = 0;
    for (const runs of Object.values(history)) for (const r of runs) if (dayKey(r.d) === k) sec += r.t || 60;
    return sec / 60;
  }

  function allRuns() {
    const out = [];
    for (const [key, runs] of Object.entries(history)) {
      const sc = byId[keyInfo(key).id];
      for (const r of runs) out.push({ ...r, sc });
    }
    return out;
  }
  function streak() {
    const days = new Set(allRuns().map((r) => dayKey(r.d)));
    const d = new Date();
    const today = days.has(dayKey(d.getTime()));
    if (!today) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(dayKey(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
    return { n, today };
  }

  // Skill profile: average PB / Radiant line per category, drawn as a pentagon radar.
  const RADAR_CATS = ['Clicking', 'Dynamic', 'Reactive', 'Tracking', 'Switching'];
  function categoryLevels() {
    const out = {};
    for (const c of RADAR_CATS) {
      const vals = SCENARIOS.filter((x) => x.cat === c && x.bench && runsFor(x).length).map((x) => pbOf(runsFor(x)) / benchFor(x));
      out[c] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    }
    return out;
  }
  const rankOfRatio = (r) => { let k = null; for (const x of RANKS) if (r >= x.f) k = x; return k; };
  function radarSVG(levels) {
    const cx = 150, cy = 128, R = 92, n = RADAR_CATS.length;
    const pt = (i, f) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
    const poly = (f) => RADAR_CATS.map((_, i) => pt(i, typeof f === 'function' ? f(i) : f).map((v) => v.toFixed(1)).join(',')).join(' ');
    const any = RADAR_CATS.some((c) => levels[c] != null);
    let g = '';
    for (const f of [0.25, 0.5, 0.75, 1]) g += `<polygon points="${poly(f)}" class="rg${f === 1 ? ' outer' : ''}"/>`;
    RADAR_CATS.forEach((c, i) => { const [x, y] = pt(i, 1); g += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rg"/>`; });
    if (any) {
      const f = (i) => Math.max(0.06, clamp(levels[RADAR_CATS[i]] || 0, 0, 1));
      g += `<polygon points="${poly(f)}" class="rv"/>`;
      RADAR_CATS.forEach((c, i) => {
        if (levels[c] == null) return;
        const [x, y] = pt(i, f(i));
        g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" style="fill:var(--cat-${c})" class="rd"/>`;
      });
    }
    RADAR_CATS.forEach((c, i) => {
      const [x, y] = pt(i, 1.2), rk = levels[c] == null ? null : rankOfRatio(levels[c]);
      const anchor = Math.abs(x - cx) < 8 ? 'middle' : x < cx ? 'end' : 'start';
      g += `<text x="${x.toFixed(1)}" y="${(y - 2).toFixed(1)}" text-anchor="${anchor}" class="rl" style="fill:var(--cat-${c})">${c}</text>`;
      g += `<text x="${x.toFixed(1)}" y="${(y + 12).toFixed(1)}" text-anchor="${anchor}" class="rs"${rk ? ` style="fill:${rk.c}"` : ''}>${levels[c] == null ? 'not played' : rk ? rk.n : 'Unranked'}</text>`;
    });
    if (!any) g += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" class="rs">Play scenarios to build your profile</text>`;
    return `<svg viewBox="4 10 292 232" class="radar" role="img" aria-label="Skill profile by category">${g}</svg>`;
  }

  function renderStats() {
    $('skillRadar').innerHTML = radarSVG(categoryLevels());
    const runs = allRuns();
    const entries = Object.entries(history).filter(([, r]) => r.length);
    const totalSec = runs.reduce((a, r) => a + (r.t || 60), 0);
    const accRuns = runs.filter((r) => r.a != null).sort((a, b) => a.d - b.d).slice(-50);
    const avgAcc = accRuns.length ? accRuns.reduce((a, r) => a + r.a, 0) / accRuns.length : null;
    const st = streak();
    let bestRank = null;
    for (const s of SCENARIOS) { const ri = rankInfo(s, pbOf(runsFor(s))); if (ri.rank && (!bestRank || ri.rank.i > bestRank.i)) bestRank = ri.rank; }
    $('statsSummary').innerHTML = `
      <div class="tile"><svg><use href="#i-target"/></svg><span class="eyebrow">Runs</span><b>${runs.length}</b><small>${entries.length} scenario${entries.length === 1 ? '' : 's'} played</small></div>
      <div class="tile"><svg><use href="#i-clock"/></svg><span class="eyebrow">Time trained</span><b>${Math.round(totalSec / 60)}<small> min</small></b><small>${(totalSec / 3600).toFixed(1)} hours total</small></div>
      <div class="tile"><svg><use href="#i-fire"/></svg><span class="eyebrow">Day streak</span><b>${st.n}</b><small>${st.today ? 'trained today' : st.n ? 'play today to keep it' : 'start one today'}</small></div>
      <div class="tile"><svg><use href="#i-chart"/></svg><span class="eyebrow">Avg accuracy</span><b>${avgAcc == null ? '—' : (avgAcc * 100).toFixed(1) + '%'}</b><small>last ${accRuns.length} runs</small></div>
      <div class="tile"><span class="eyebrow">Best rank</span><b style="display:flex;align-items:center;gap:10px">${badge(bestRank, 34)}${bestRank ? bestRank.n : '—'}</b><small>highest across scenarios</small></div>`;

    // runs per day, last 14 days
    const counts = {};
    for (const r of runs) { const k = dayKey(r.d); counts[k] = (counts[k] || 0) + 1; }
    const bars = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
      bars.push({
        v: counts[dayKey(d.getTime())] || 0,
        label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        tip: d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }),
      });
    }
    drawBars($('activityChart'), bars);

    // time by category: direct-labeled horizontal bars
    const catSec = {};
    for (const r of runs) if (r.sc) catSec[r.sc.cat] = (catSec[r.sc.cat] || 0) + (r.t || 60);
    const maxSec = Math.max(1, ...Object.values(catSec));
    $('catBars').innerHTML = CATS.slice(1).map((c) => {
      const sec = catSec[c] || 0;
      return `<div class="hbar" style="--c:${catVar(c)}" title="${c}: ${(sec / 60).toFixed(1)} min">
        <div class="top"><span><i></i>${c}</span><b>${(sec / 60).toFixed(sec && sec < 600 ? 1 : 0)} min</b></div>
        <div class="track"><div class="fill" style="width:${(sec / maxSec) * 100}%"></div></div></div>`;
    }).join('');

    const nameOf = (key) => {
      const k = keyInfo(key), sc = byId[k.id];
      const name = sc ? sc.name : 'Deleted scenario';
      return k.daily ? `Daily ${prettyDay(k.date)} · ${name}` : name + (k.dur ? ` (${k.dur}s)` : '') + (k.diff ? ` · ${DIFFS[k.diff].n}` : '');
    };
    entries.sort((a, b) => b[1][b[1].length - 1].d - a[1][a[1].length - 1].d);
    $('statsRows').innerHTML = entries.length ? entries.map(([key, r]) => {
      const sc = byId[keyInfo(key).id];
      const pb = pbOf(r);
      // ranks are judged at the duration the run was played at
      const b = sc && sc.bench && !keyInfo(key).diff ? sc.bench * ((r[r.length - 1].t || sc.duration || 60) / (sc.duration || 60)) : null;
      let rank = null;
      if (b) for (const k of RANKS) if (pb / b >= k.f) rank = k;
      return `<tr data-id="${esc(keyInfo(key).id)}">
        <td class="name"><i style="--c:${sc ? catVar(sc.cat) : 'var(--muted)'}"></i>${esc(nameOf(key))}</td>
        <td><span class="rk">${badge(rank, 22)}${rank ? rank.n : 'Unranked'}</span></td>
        <td class="num">${r.length}</td>
        <td class="num">${fmt(pb)}</td>
        <td class="num">${fmt(avgOf(r))}</td>
        <td class="num">${relTime(r[r.length - 1].d)}</td></tr>`;
    }).join('') : '<tr><td colspan="6" class="empty">No runs yet. Play a scenario and your stats show up here.</td></tr>';
  }
  $('statsRows').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (!tr || !byId[tr.dataset.id]) return;
    ui.sel = tr.dataset.id;
    ui.cat = 'All';
    setView('scenarios');
  });
  // Two-click confirm in the page itself (browser confirm() dialogs are blocked when embedded).
  let clearArmedAt = 0;
  $('clearHistory').addEventListener('click', () => {
    const btn = $('clearHistory');
    if (Date.now() - clearArmedAt > 4000) {
      clearArmedAt = Date.now();
      btn.textContent = 'Click again to delete all stats';
      setTimeout(() => { if (Date.now() - clearArmedAt >= 4000) btn.textContent = 'Clear all stats'; }, 4100);
      return;
    }
    clearArmedAt = 0;
    btn.textContent = 'Clear all stats';
    history = {};
    saveHistory();
    renderMenu();
    toast('All stats cleared');
  });

  function renderSideSens() {
    const cm = cm360(), st = streak();
    $('sideSens').innerHTML = `<span title="${esc(SENS_SCALES[settings.sensGame].name)} sensitivity"><b>${settings.sens}</b> sens</span>
      <span><b>${settings.dpi}</b> DPI</span><span><b>${isFinite(cm) ? cm.toFixed(1) : '-'}</b> cm/360</span>`;
    $('sideSens').title = 'Change in Settings → Mouse';
    const el = $('sideStreak');
    const goal = settings.dailyGoal, mins = todayMinutes(), f = Math.min(1, mins / goal), C = 2 * Math.PI * 15;
    el.classList.toggle('off', !st.n);
    el.classList.toggle('done', f >= 1);
    el.innerHTML = `<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="bg"/><circle cx="18" cy="18" r="15" class="fg" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}"/></svg>
      <div><b>${Math.floor(mins)} / ${goal} min</b><span>${f >= 1 ? 'daily goal done' : 'daily goal'} · ${st.n ? `${st.n}-day streak` : 'no streak yet'}</span></div>`;
    el.title = `Daily goal: ${goal} minutes. Change it in Settings → Game.`;
    renderAccount();
  }

  // The scenario filter bar sticks to the top while you scroll the cards; mark it so it gets a divider.
  const contentEl = document.querySelector('.content');
  contentEl.addEventListener('scroll', () => {
    const tb = document.querySelector('#view-scenarios .toolbar');
    if (tb) tb.classList.toggle('stuck', tb.getBoundingClientRect().top <= contentEl.getBoundingClientRect().top + 1);
  }, { passive: true });

  // 3D tilt: cards lean toward the mouse.
  function tilt(e) {
    const el = e.target.closest && e.target.closest('.scard, .pl, .tile, .daily');
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    const k = el.classList.contains('scard') || el.classList.contains('tile') ? 10 : 3;
    el.style.transform = `perspective(800px) rotateX(${(-y * k).toFixed(2)}deg) rotateY(${(x * k).toFixed(2)}deg) translateY(-3px)`;
    el.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
    el.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
    el.classList.add('tilting');
  }
  document.addEventListener('mousemove', (e) => { if (state.phase === 'menu') tilt(e); });
  document.addEventListener('mouseout', (e) => {
    const el = e.target.closest && e.target.closest('.scard, .pl, .tile, .daily');
    if (el && !el.contains(e.relatedTarget)) { el.style.transform = ''; el.classList.remove('tilting'); }
  });
  $('stagePlay').addEventListener('click', () => playScenario(ui.sel));
  $('stageRoutine').addEventListener('click', () => { const r = buildRoutine(); playRoutine(r.items, 'Today’s routine'); });

  function renderMenu() {
    renderSideSens();
    if (!byId[ui.sel]) ui.sel = SCENARIOS[0].id;
    if (ui.view === 'scenarios') { renderDaily(); renderChips(); renderScenarioList(); renderDetail(); }
    else if (ui.view === 'create') {
      fillEditor(); renderEditor();
      if (SB) { show('communitySec', true); show('cPublish', true); if (!comm.rows.length && !comm.loading) loadCommunity(); else renderCommunity(); }
    }
    else if (ui.view === 'playlists') renderPlaylists();
    else if (ui.view === 'stats') renderStats();
    else if (ui.view === 'leaderboard') renderBoard();
  }

  // ---------------------------------------------------------------- menu: scenario editor
  const ed = { id: null, P: { ...CUSTOM_DEFAULTS } };
  const COUT = {
    size: (v) => v.toFixed(2) + ' m', dist: (v) => v + ' m', speed: (v) => v.toFixed(1) + ' m/s', change: (v) => v.toFixed(1) + ' s',
    life: (v) => (v ? v.toFixed(1) + ' s' : 'off'), delay: (v) => (v ? v.toFixed(1) + ' s' : 'none'), duration: (v) => v + ' s',
    count: (v) => v, spread: (v) => v,
    tough: (v, P) => (P.weapon === 'beam' ? (v ? v * 100 + ' HP' : 'endless') : `${Math.max(1, v)} hit${Math.max(1, v) > 1 ? 's' : ''}`),
  };
  function readEditor() {
    const raw = {};
    document.querySelectorAll('[data-c]').forEach((el) => { raw[el.dataset.c] = el.value; });
    ed.P = sanitizeParams(raw);
  }
  function fillEditor() {
    document.querySelectorAll('[data-c]').forEach((el) => {
      el.value = ed.P[el.dataset.c];
      if (el.type === 'range') rangeFill(el);
    });
  }
  function renderEditor() {
    const P = ed.P;
    document.querySelectorAll('[data-cout]').forEach((o) => { o.textContent = COUT[o.dataset.cout](P[o.dataset.cout], P); });
    const row = (k, on) => document.querySelector(`[data-crow="${k}"]`).classList.toggle('hidden', !on);
    const peek = P.spawn === 'peek';
    row('size', P.kind !== 'bot' && !peek);
    row('kind', !peek);
    row('count', !peek);
    row('move', !peek);
    row('tough', !isGun(P.weapon));
    row('spread', P.spawn !== 'around');
    row('speed', P.move !== 'none' || peek);
    row('change', P.move !== 'none' && !peek);
    $('peekNote').classList.toggle('hidden', !peek);
    const sc = buildCustom(P, ed.id || 'draft');
    $('createTitle').textContent = ed.id ? 'Editing saved scenario' : 'New scenario (not saved yet)';
    if (SB) {
      const isPub = ed.id && published()[ed.id];
      $('cPublish').textContent = isPub ? 'PUBLISHED ✓' : 'PUBLISH TO COMMUNITY';
      $('cPublish').disabled = !!isPub;
    }
    $('createDesc').textContent = sc.desc;
    show('cDelete', !!ed.id);
    startPreview($('createPreview'), sc);
    renderCustomList();
  }
  function renderCustomList() {
    $('customList').innerHTML = customs.length ? customs.map((c) => {
      const sc = byId[c.id], pb = pbOf(runsFor(sc));
      return `<div class="citem${c.id === ed.id ? ' sel' : ''}">
        <div class="cmeta"><b>${esc(sc.name)}</b><span>${pb == null ? 'Not played yet' : 'High score ' + fmt(pb)}</span></div>
        <button class="btn small ghost" data-cedit="${c.id}">Edit</button>
        <button class="btn small primary" data-cplay="${c.id}">Play</button></div>`;
    }).join('') : '<p class="hint">No custom scenarios yet. Build one, then press Save.</p>';
  }
  function editCustom(id) {
    const c = customs.find((x) => x.id === id);
    if (!c) return;
    ed.id = id;
    ed.P = sanitizeParams(c.p);
    setView('create');
  }
  function saveEditor() {
    readEditor();
    if (!ed.id) {
      ed.id = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
      customs.push({ id: ed.id, p: ed.P });
    } else {
      const c = customs.find((x) => x.id === ed.id);
      if (c) c.p = ed.P; else customs.push({ id: ed.id, p: ed.P });
    }
    registerCustom({ id: ed.id, p: ed.P });
    saveCustoms();
    renderEditor();
  }
  $('createForm').addEventListener('input', (e) => {
    if (e.target.type === 'range') rangeFill(e.target);
    readEditor();
    renderEditor();
  });
  $('cPublish').addEventListener('click', () => publishScenario());
  $('commSort').addEventListener('change', (e) => { comm.sort = e.target.value; loadCommunity(); });
  $('commSearch').addEventListener('input', (e) => { comm.q = e.target.value; renderCommunity(); });
  $('commRefresh').addEventListener('click', () => loadCommunity());
  $('cSave').addEventListener('click', () => { saveEditor(); toast('Saved. It is listed under Custom in Scenarios.'); });
  $('cPlay').addEventListener('click', () => { saveEditor(); playScenario(ed.id); });
  $('cNew').addEventListener('click', () => { ed.id = null; ed.P = { ...CUSTOM_DEFAULTS }; fillEditor(); renderEditor(); });
  $('cShare').addEventListener('click', () => {
    readEditor();
    const code = encodeCode(ed.P);
    const fallback = () => { const box = $('cCode'); box.value = code; box.focus(); box.select(); toast('Press Ctrl+C to copy the code'); };
    try { navigator.clipboard.writeText(code).then(() => toast('Scenario code copied. Send it to a friend to import.'), fallback); } catch (e) { fallback(); }
  });
  $('cImport').addEventListener('click', () => {
    try {
      ed.P = decodeCode($('cCode').value);
    } catch (e) {
      toast('That isn’t a valid scenario code. Codes start with VAIM1.');
      return;
    }
    ed.id = null;
    $('cCode').value = '';
    fillEditor();
    renderEditor();
    toast('Scenario imported. Press Save to keep it.');
  });
  let delArmedAt = 0;
  $('cDelete').addEventListener('click', () => {
    if (!ed.id) return;
    if (Date.now() - delArmedAt > 4000) {
      delArmedAt = Date.now();
      $('cDelete').textContent = 'Click again to delete';
      setTimeout(() => { if (Date.now() - delArmedAt >= 4000) $('cDelete').textContent = 'Delete'; }, 4100);
      return;
    }
    delArmedAt = 0;
    $('cDelete').textContent = 'Delete';
    const id = ed.id;
    customs = customs.filter((c) => c.id !== id);
    const i = SCENARIOS.findIndex((x) => x.id === id);
    if (i >= 0) SCENARIOS.splice(i, 1);
    delete byId[id];
    for (const k of Object.keys(history)) if (keyInfo(k).id === id) delete history[k];
    saveCustoms();
    saveHistory();
    ed.id = null;
    ed.P = { ...CUSTOM_DEFAULTS };
    fillEditor();
    renderEditor();
    toast('Scenario deleted');
  });
  $('customList').addEventListener('click', (e) => {
    const ebtn = e.target.closest('[data-cedit]'), pbtn = e.target.closest('[data-cplay]');
    if (ebtn) editCustom(ebtn.dataset.cedit);
    else if (pbtn) playScenario(pbtn.dataset.cplay);
  });

  // ---------------------------------------------------------------- finder + coach wiring
  $('sfOpen').addEventListener('click', sfOpen);
  $('sfCard').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sf]');
    if (!b) return;
    const a = b.dataset.sf;
    if (a === 'play') sfPlay();
    else if (a === 'low' || a === 'high' || a === 'same') sfChoose(a);
    else if (a === 'apply') sfApply(roundSens(sf.center));
    else if (a === 'again') sfOpen();
    else toMenu(); // cancel / keep
  });
  $('aiRunBtn').addEventListener('click', () => askCoach('run'));
  $('aiPlanBtn').addEventListener('click', () => askCoach('plan'));
  for (const box of ['aiRunOut', 'aiPlanOut']) {
    $(box).addEventListener('click', (e) => {
      const one = e.target.closest('[data-aiplay]'), all = e.target.closest('[data-aiplan]');
      if (one) playScenario(one.dataset.aiplay);
      else if (all) playRoutine(all.dataset.aiplan.split(','));
    });
  }
  if (window.claude && typeof window.claude.use === 'function') {
    Promise.resolve(window.claude.use('sample')).then((fn) => { if (fn) initAI(fn); }).catch(() => {});
  }

  // ---------------------------------------------------------------- menu: settings
  $('sensGame').innerHTML = Object.entries(SENS_SCALES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  $('themeSelect').innerHTML = Object.entries(THEMES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');

  const getPath = (obj, path) => path.split('.').reduce((o, k) => o[k], obj);
  function setPath(obj, path, v) {
    const ks = path.split('.');
    const lastKey = ks.pop();
    ks.reduce((o, k) => o[k], obj)[lastKey] = v;
  }

  function updateDerived() {
    const cm = cm360();
    $('cm360').textContent = isFinite(cm) ? cm.toFixed(1) : '-';
    $('edpi').textContent = Math.round(settings.sens * settings.dpi);
    const yawNow = yawPerCount();
    $('sensEquiv').innerHTML = 'Same feel in: ' + Object.entries(SENS_SCALES)
      .filter(([k]) => k !== settings.sensGame)
      .map(([, v]) => `${v.name} <b>${((settings.sens * yawNow) / v.yaw).toFixed(3)}</b>`).join(' · ');
    document.querySelectorAll('[data-out]').forEach((o) => {
      const v = getPath(settings, o.dataset.out);
      o.textContent = o.dataset.out === 'fov' ? v + '°'
        : o.dataset.out === 'winSpeed' ? `${v}/11 (×${WIN_SPEED[v - 1]})`
          : o.dataset.out === 'inputScale' ? '×' + Number(v).toFixed(2) : v;
    });
    renderSideSens();
  }

  function rangeFill(el) {
    const p = ((parseFloat(el.value) - parseFloat(el.min)) / (parseFloat(el.max) - parseFloat(el.min))) * 100;
    el.style.setProperty('--p', clamp(p, 0, 100) + '%');
  }
  function syncInputs() {
    document.querySelectorAll('[data-set]').forEach((el) => {
      const v = getPath(settings, el.dataset.set);
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = v;
      if (el.type === 'range') rangeFill(el);
    });
    updateDerived();
  }

  function onSettingChanged(path) {
    if (path.startsWith('ch.')) refreshCrosshair();
    if (path === 'fov') applyFov();
    if (path === 'targetColor') applyTargetColor();
    if (path === 'theme') applyTheme();
    if (path === 'quality') resize();
    if (path === 'inputMode' || path === 'winSpeed' || path === 'inputScale') { renderRawStatus(); updateRawLabel(); }
    if (path === 'volume' && master) master.gain.value = settings.volume;
    if (path === 'durationOverride') renderMenu();
    if (path === 'lang') applyLang();
    updateDerived();
    saveSettings();
  }

  document.querySelectorAll('[data-set]').forEach((el) => {
    const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      const path = el.dataset.set;
      if (el.type === 'range') rangeFill(el);
      let v;
      if (el.type === 'checkbox') v = el.checked;
      else if (el.type === 'number' || el.type === 'range' || 'num' in el.dataset) {
        v = parseFloat(el.value);
        if (!isFinite(v) || (v <= 0 && (path === 'sens' || path === 'dpi'))) return;
      } else v = el.value;
      if (path === 'sensGame') {
        // Keep the same cm/360 when switching scales, like converting your sens.
        settings.sens = +((settings.sens * yawPerCount()) / SENS_SCALES[v].yaw).toFixed(4);
        setPath(settings, path, v);
        syncInputs();
      } else {
        setPath(settings, path, v);
      }
      onSettingChanged(path);
    });
  });

  $('stabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-stab]');
    if (!b) return;
    document.querySelectorAll('#stabs button').forEach((x) => x.classList.toggle('active', x === b));
    document.querySelectorAll('[data-spanel]').forEach((pnl) => pnl.classList.toggle('hidden', pnl.dataset.spanel !== b.dataset.stab));
  });

  function importCrosshair() {
    const code = $('chCode').value;
    if (!code.trim()) { toast('Paste a crosshair code first'); return; }
    try {
      settings.ch = { ...settings.ch, ...parseValorantCrosshair(code) };
    } catch (e) {
      toast('That doesn\'t look like a Valorant crosshair code');
      return;
    }
    saveSettings();
    syncInputs();
    refreshCrosshair();
    toast('Crosshair imported');
  }
  $('chImport').addEventListener('click', importCrosshair);
  $('chCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') importCrosshair(); });

  function applyLang() {
    if (window.vatI18n) window.vatI18n.setLang(settings.lang);
    $('langBtn').textContent = settings.lang === 'th' ? 'English' : 'ไทย';
    $('langBtn').title = settings.lang === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย';
  }
  function setLanguage(l) {
    settings.lang = l;
    saveSettings();
    syncInputs();
    applyLang();
  }
  $('langBtn').addEventListener('click', () => setLanguage(settings.lang === 'th' ? 'en' : 'th'));
  function applyAllSettings() {
    applyLang();
    syncInputs();
    refreshCrosshair();
    applyQuality();
    applyFov();
    applyTargetColor();
    applyTheme();
    renderMenu();
  }
  $('hitPackTest').addEventListener('click', () => { audio(); packSound('body'); setTimeout(() => packSound('head'), 220); setTimeout(() => packSound('kill'), 520); });
  $('resetSettings').addEventListener('click', () => {
    settings = clone(DEFAULTS);
    saveSettings();
    applyAllSettings();
  });

  // ---------------------------------------------------------------- modal dialogs
  const modal = { open: false, dismiss: true, onClose: null, last: null };
  function openModal(html, opts = {}) {
    modal.last = document.activeElement;
    modal.open = true; modal.dismiss = opts.dismiss !== false; modal.onClose = opts.onClose || null;
    $('modalCard').innerHTML = html;
    $('modalCard').setAttribute('aria-label', opts.label || 'Dialog');
    show('modal', true);
    const f = $('modalCard').querySelector('[autofocus], .btn.primary, button');
    if (f) f.focus();
  }
  function closeModal() {
    if (!modal.open) return;
    modal.open = false;
    show('modal', false);
    const cb = modal.onClose; modal.onClose = null;
    if (cb) cb();
    if (modal.last && modal.last.focus) modal.last.focus();
  }
  $('modal').addEventListener('mousedown', (e) => { if (e.target === $('modal') && modal.dismiss) closeModal(); });
  $('modalCard').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });

  // First run: three short steps — welcome, match your in-game sensitivity, pick a starting point.
  const ob = { step: 0, game: 'valorant', sens: 0.4, dpi: 800, level: 'ranked' };
  const OB_LEVELS = {
    new: { t: 'New to aim training', d: 'Bigger, slower targets (Easy) and a short guided routine.', diff: 'easy', go: 'routine' },
    ranked: { t: 'I play ranked', d: 'Normal difficulty and today’s routine, built around your weak spots.', diff: 'normal', go: 'routine' },
    vet: { t: 'Aim training veteran', d: 'Normal difficulty. Start with the Aim Benchmark to get your rank.', diff: 'normal', go: 'benchmark' },
  };
  function showOnboarding() {
    Object.assign(ob, { step: 0, game: settings.sensGame, sens: settings.sens, dpi: settings.dpi, level: 'ranked' });
    openModal('', { dismiss: false, label: 'Welcome' });
    renderOnboarding();
  }
  function renderOnboarding() {
    const dots = `<div class="ob-dots">${[0, 1, 2].map((i) => `<i class="${i === ob.step ? 'on' : i < ob.step ? 'done' : ''}"></i>`).join('')}</div>`;
    let body = '';
    if (ob.step === 0) {
      body = `<div class="ob-lang" role="group" aria-label="Language"><button type="button" data-oblang="en" class="${settings.lang === 'en' ? 'on' : ''}">English</button><button type="button" data-oblang="th" class="${settings.lang === 'th' ? 'on' : ''}">ไทย</button></div>
        <p class="eyebrow">Welcome</p><h2>Train your Valorant aim</h2>
        <p class="lead">Short daily drills with Valorant movement, guns and ranks. Setup takes under a minute.</p>
        <ul class="ob-feats">
          <li><svg><use href="#i-target"/></svg><div><b>40+ scenarios</b><span>Clicking, tracking, switching, crosshair placement, spray and counter-strafing.</span></div></li>
          <li><svg><use href="#i-chart"/></svg><div><b>Ranks from Iron to Radiant</b><span>Every scenario is ranked against top human scores.</span></div></li>
          <li><svg><use href="#i-spark"/></svg><div><b>A coach after every run</b><span>Spots overflicks, slow reactions and shaky tracking, then tells you what to fix.</span></div></li>
        </ul>
        <div class="ob-actions"><button class="btn ghost small" data-ob="skip">Skip setup</button><button class="btn primary" data-ob="next">GET STARTED</button></div>`;
    } else if (ob.step === 1) {
      const cm = (360 / (ob.dpi * ob.sens * SENS_SCALES[ob.game].yaw)) * 2.54;
      body = `<p class="eyebrow">Step 2 of 3</p><h2>Match your in-game feel</h2>
        <p class="lead">Use your exact in-game sensitivity and mouse DPI so the aim you build here carries over.</p>
        <div class="ob-form">
          <label><span>Game</span><select data-obf="game">${Object.entries(SENS_SCALES).map(([k, v]) => `<option value="${k}"${k === ob.game ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
          <label><span>In-game sensitivity</span><input type="number" data-obf="sens" step="0.001" min="0.001" value="${ob.sens}"></label>
          <label><span>Mouse DPI</span><input type="number" data-obf="dpi" step="50" min="100" max="32000" value="${ob.dpi}"></label>
        </div>
        <div class="ob-cm"><span>That’s</span><b id="obCm">${isFinite(cm) ? cm.toFixed(1) : '–'} cm</b><span>per 360° turn · eDPI ${Math.round(ob.dpi * ob.sens)}</span></div>
        <p class="hint">Not sure? Use the Sensitivity Finder later in Settings → Mouse.</p>
        <div class="ob-actions"><button class="btn ghost small" data-ob="back">Back</button><button class="btn primary" data-ob="next">NEXT</button></div>`;
    } else {
      body = `<p class="eyebrow">Step 3 of 3</p><h2>Where are you starting?</h2>
        <div class="ob-levels" role="radiogroup" aria-label="Experience">${Object.entries(OB_LEVELS).map(([k, v]) => `
          <button type="button" role="radio" aria-checked="${ob.level === k}" class="ob-level${ob.level === k ? ' on' : ''}" data-oblevel="${k}"><b>${v.t}</b><span>${v.d}</span></button>`).join('')}</div>
        <div class="ob-actions"><button class="btn ghost small" data-ob="back">Back</button><span class="grow"></span>
          <button class="btn ghost small" data-ob="explore">Explore first</button><button class="btn primary" data-ob="play"><svg><use href="#i-play"/></svg>START TRAINING</button></div>`;
    }
    $('modalCard').innerHTML = `<div class="ob">${dots}${body}</div>`;
    const f = $('modalCard').querySelector('.btn.primary'); if (f) f.focus();
  }
  function finishOnboarding(go) {
    settings.sensGame = SENS_SCALES[ob.game] ? ob.game : 'valorant';
    if (ob.sens > 0) settings.sens = ob.sens;
    if (ob.dpi >= 100) settings.dpi = clamp(Math.round(ob.dpi), 100, 32000);
    settings.difficulty = OB_LEVELS[ob.level].diff;
    saveSettings();
    save(KEY + 'onboarded', VERSION);
    save(KEY + 'seenVersion', VERSION);
    closeModal();
    applyAllSettings();
    if (go === 'routine') { const r = buildRoutine(); playRoutine(r.items, 'Today’s routine'); }
    else if (go === 'benchmark') playPlaylist('benchmark');
    else toast('You can rerun setup any time from Settings → Account.');
  }
  $('modalCard').addEventListener('click', (e) => {
    const lb = e.target.closest('[data-oblang]');
    if (lb) { setLanguage(lb.dataset.oblang); renderOnboarding(); return; }
    const b = e.target.closest('[data-ob], [data-oblevel]');
    if (!b) return;
    if (b.dataset.oblevel) { ob.level = b.dataset.oblevel; renderOnboarding(); return; }
    const a = b.dataset.ob;
    if (a === 'next') { ob.step++; renderOnboarding(); }
    else if (a === 'back') { ob.step--; renderOnboarding(); }
    else if (a === 'skip') finishOnboarding(null);
    else if (a === 'explore') finishOnboarding(null);
    else if (a === 'play') finishOnboarding(OB_LEVELS[ob.level].go);
  });
  $('modalCard').addEventListener('input', (e) => {
    const k = e.target.dataset.obf;
    if (!k) return;
    ob[k] = k === 'game' ? e.target.value : Number(e.target.value);
    const cm = (360 / (ob.dpi * ob.sens * SENS_SCALES[ob.game].yaw)) * 2.54;
    const el = $('obCm');
    if (el) {
      el.textContent = isFinite(cm) && cm > 0 ? cm.toFixed(1) + ' cm' : '–';
      el.nextElementSibling.textContent = `per 360° turn · eDPI ${Math.round(ob.dpi * ob.sens) || 0}`;
    }
  });

  const SHORTCUTS = [
    ['Menu', [['Enter', 'Play the selected scenario'], ['?', 'Show this list'], ['Esc', 'Close a dialog']]],
    ['In a run', [['Mouse', 'Aim and shoot'], ['W A S D', 'Move'], ['Space', 'Jump'], ['R', 'Restart the run'], ['Esc', 'Pause']]],
    ['Results', [['R', 'Play again'], ['Enter', 'Next scenario in a playlist'], ['Esc', 'Back to the menu']]],
  ];
  function showShortcuts() {
    openModal(`<p class="eyebrow">Help</p><h2>Keyboard shortcuts</h2><div class="kb-groups">${SHORTCUTS.map(([g, rows]) => `
      <div><h3>${g}</h3>${rows.map(([k, d]) => `<div class="kb-row"><span>${d}</span><span>${k.split(' ').map((x) => `<kbd>${x}</kbd>`).join(' ')}</span></div>`).join('')}</div>`).join('')}</div>
      <div class="ob-actions"><span class="grow"></span><button class="btn primary small" data-close>GOT IT</button></div>`, { label: 'Keyboard shortcuts' });
  }
  const CHANGELOG = [
    { v: '2.0', title: 'Accounts, levels and smarter training', items: [
      'Sign in with your Claude account: settings, scores and custom scenarios save to the cloud and follow you to any device.',
      'Levels and a daily goal: earn XP every run, set a daily target in Settings → Game.',
      'Adaptive difficulty that keeps every run at the edge of your skill.',
      'Aim Benchmark: one overall rank plus a rank per category.',
      'New stats: reaction time for clicking and speed match for tracking.',
      'Sensitivity randomizer, a live 3D menu, and a guided first-time setup.',
    ] },
    { v: '1.x', title: 'Valorant fundamentals', items: [
      'Crosshair placement, counter-strafing, spray control and the Shooting Test.',
      'Easy / Normal / Hard, skill profile radar, rank ladder and today’s routine.',
    ] },
  ];
  function showWhatsNew() {
    save(KEY + 'seenVersion', VERSION);
    openModal(`<p class="eyebrow">What’s new · version ${VERSION}</p><h2>${esc(CHANGELOG[0].title)}</h2>${CHANGELOG.map((c, i) => `
      ${i ? `<h3 class="cl-old">Version ${c.v}: ${esc(c.title)}</h3>` : ''}<ul class="cl">${c.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}
      <div class="ob-actions"><span class="grow"></span><button class="btn primary small" data-close>LET’S GO</button></div>`, { label: 'What’s new' });
  }
  $('helpBtn').addEventListener('click', showShortcuts);
  $('newsBtn').addEventListener('click', showWhatsNew);
  $('setupAgain').addEventListener('click', showOnboarding);
  $('appVersion').textContent = 'v' + VERSION;

  // ---------------------------------------------------------------- account: cloud save + backup codes
  // Two ways to "log in", picked by where the trainer runs:
  //  - its own website (e.g. Vercel) with config.js filled in: Supabase Auth (an email sign-in
  //    link, no password) and Supabase tables, which also hold the public leaderboards;
  //  - a claude.ai artifact: the viewer's Claude account and the artifact's private db folder.
  // Each is wrapped as a small "backend" so the sync logic below is shared.
  const CFG = window.VAT_CONFIG || {};
  // (?debug&sbfake: the self-test swaps in an in-memory stand-in so it never touches a real project)
  const SB = DEBUG ? (/[?&]sbfake\b/.test(location.search) && window.parent !== window && window.parent.__vatFakeSupabase) || null
    : CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase && window.supabase.createClient
      ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey) : null;
  const hDoc = (k) => 'h.' + k.replace(/#/g, '+');
  const hDocOk = (id) => /^[A-Za-z0-9_\-.~:@+]{1,200}$/.test(id);
  function claudeBackend(db, uid) {
    const col = db.collection('data/users/' + uid);
    return {
      kind: 'claude',
      async pull() {
        const snap = await col.limit(1000).get();
        let prof = null;
        const history = {};
        for (const d of snap.docs) {
          const x = d.data();
          if (!x) continue;
          if (d.id === 'profile') prof = x;
          else if (d.id.startsWith('h.') && typeof x.key === 'string') history[x.key] = x.runs;
        }
        return { profile: prof && { t: prof.t, settings: prof.settings, customs: prof.customs }, history };
      },
      saveProfile: (pr) => col.doc('profile').set({ v: 1, ...pr }),
      saveRuns: (k, runs) => (hDocOk(hDoc(k)) ? col.doc(hDoc(k)).set({ key: k, runs }) : Promise.resolve()),
      deleteRuns: (k) => col.doc(hDoc(k)).delete(),
    };
  }
  function supabaseBackend(uid) {
    const ok = (r) => { if (r.error) throw r.error; return r.data; };
    return {
      kind: 'supabase',
      async pull() {
        const prof = ok(await SB.from('profiles').select('settings, customs, settings_t, display_name').eq('id', uid).maybeSingle());
        const rows = ok(await SB.from('run_history').select('key, runs').eq('user_id', uid).limit(5000));
        cloud.displayName = (prof && prof.display_name) || '';
        const history = {};
        for (const r of rows || []) history[r.key] = r.runs;
        return { profile: prof && { t: prof.settings_t, settings: prof.settings, customs: prof.customs }, history };
      },
      saveProfile: async (pr) => ok(await SB.from('profiles').upsert({ id: uid, settings: pr.settings, customs: pr.customs, settings_t: pr.t, updated_at: new Date().toISOString() })),
      saveRuns: async (k, runs) => ok(await SB.from('run_history').upsert({ user_id: uid, key: k, runs, updated_at: new Date().toISOString() })),
      deleteRuns: async (k) => ok(await SB.from('run_history').delete().eq('user_id', uid).eq('key', k)),
    };
  }

  async function initCloud(api) {
    renderAccount();
    if (SB) { initSupabase(); return; }
    if (!api || typeof api.use !== 'function') return;
    let db = null, user = null;
    try { [db, user] = await Promise.all([api.use('db'), api.use('user')]); } catch (e) { /* not available */ }
    const me = user ? await user.me() : null;
    cloud.me = me;
    if (!db || !me || !me.id) { cloud.state = 'local'; renderAccount(); return; }
    cloud.uid = me.id;
    await startSync(claudeBackend(db, me.id));
  }
  async function startSync(backend) {
    cloud.backend = backend;
    cloud.state = 'syncing';
    renderAccount();
    try {
      mergePulled(await backend.pull());
      cloud.state = 'on';
      cloud.dirty.add('profile'); cloud.dirty.add('history');
      await cloudFlush();
    } catch (e) {
      cloud.state = e && e.code === 'invalid_argument' ? 'readonly' : 'error';
    }
    renderAccount();
  }
  // Merge what the account holds into this device: newest settings win, scores and custom
  // scenarios are combined (never overwritten).
  function mergePulled({ profile: prof, history: remote }) {
    if (prof && prof.settings && (Number(prof.t) || 0) > (syncMeta.t || 0)) {
      settings = normalizeSettings(prof.settings);
      save(KEY + 'settings', settings);
      syncMeta.t = Number(prof.t);
      save(KEY + 'sync', syncMeta);
      applyAllSettings();
    }
    if (prof && Array.isArray(prof.customs)) {
      let added = 0;
      for (const c of prof.customs) {
        if (!c || typeof c.id !== 'string' || !/^c[a-z0-9]{4,16}$/.test(c.id) || customs.some((x) => x.id === c.id)) continue;
        customs.push({ id: c.id, p: sanitizeParams(c.p || {}) });
        registerCustom(customs[customs.length - 1]);
        added++;
      }
      if (added) save(KEY + 'custom', customs);
    }
    for (const [k, runs] of Object.entries(remote || {})) {
      if (typeof k !== 'string' || k.length > 120) continue;
      const okRuns = validRuns(runs);
      cloud.sent[k] = JSON.stringify(okRuns);
      const m = mergeRuns(history[k] || [], okRuns);
      if (m.length) history[k] = m;
    }
    save(KEY + 'history', history);
    renderMenu();
  }
  async function cloudFlush() {
    if (cloud.state !== 'on' || !cloud.backend) return;
    if (cloud.busy) { clearTimeout(cloud.timer); cloud.timer = setTimeout(cloudFlush, 800); return; }
    cloud.busy = true;
    const kinds = [...cloud.dirty];
    cloud.dirty.clear();
    renderAccount('saving');
    const B = cloud.backend;
    try {
      if (kinds.includes('profile')) await B.saveProfile({ t: syncMeta.t || Date.now(), settings: clone(settings), customs: clone(customs) });
      if (kinds.includes('history')) {
        for (const [k, runs] of Object.entries(history)) {
          const body = JSON.stringify(runs);
          if (cloud.sent[k] === body) continue;
          await B.saveRuns(k, clone(runs));
          cloud.sent[k] = body;
        }
        for (const k of Object.keys(cloud.sent)) {
          if (history[k]) continue;
          await B.deleteRuns(k);
          delete cloud.sent[k];
        }
      }
      cloud.savedAt = Date.now();
    } catch (e) {
      kinds.forEach((k) => cloud.dirty.add(k));
      if (e && e.code === 'invalid_argument') cloud.state = 'readonly';   // this viewer can't write here
      else if (e && (e.code === 'revoked' || e.code === 'not_granted')) cloud.state = 'error';
      else { clearTimeout(cloud.timer); cloud.timer = setTimeout(cloudFlush, 15000); }   // transient: try again later
    }
    cloud.busy = false;
    renderAccount();
  }

  // ---- Supabase sign-in (email link)
  // One-click providers. Buttons only appear for the ones switched on in Supabase (Authentication →
  // Sign In / Providers), so turning Google on in the dashboard is all it takes.
  const OAUTH = {
    google: { n: 'Google', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg>' },
    discord: { n: 'Discord', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M19.6 5.3A16.4 16.4 0 0 0 15.5 4l-.5 1a15 15 0 0 0-6 0l-.5-1a16.4 16.4 0 0 0-4.1 1.3C1.8 9.2 1.1 13 1.4 16.8a16.6 16.6 0 0 0 5 2.5l1.1-1.7c-.6-.2-1.2-.5-1.7-.9l.4-.3a11.8 11.8 0 0 0 11.6 0l.4.3c-.5.4-1.1.7-1.7.9l1.1 1.7a16.5 16.5 0 0 0 5-2.5c.4-4.4-.7-8.2-2.9-11.5zM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>' },
    github: { n: 'GitHub', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 1.8a10.2 10.2 0 0 0-3.2 19.9c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.6 1 1.6 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.7-1.4-2.3-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .9-.3 2.8 1a9.6 9.6 0 0 1 5.1 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10.2 10.2 0 0 0 12 1.8z"/></svg>' },
    twitch: { n: 'Twitch', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M4.3 2 3 5.4v13.8h4.6V22h2.6l2.7-2.8h3.8l5.3-5.3V2H4.3zm15.4 11-3 3h-4.8l-2.6 2.6V16H5.4V3.8h14.3V13zM16.2 6.7v5.3h-1.8V6.7h1.8zm-4.8 0v5.3H9.6V6.7h1.8z"/></svg>' },
  };
  async function loadProviders() {
    if (DEBUG) { cloud.providers = SB.__providers || {}; return; }
    try {
      const r = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/auth/v1/settings', { headers: { apikey: CFG.supabaseAnonKey } });
      const ext = (await r.json()).external || {};
      cloud.providers = Object.fromEntries(Object.keys(OAUTH).map((k) => [k, !!ext[k]]));
    } catch (e) { cloud.providers = {}; }
  }
  async function signInWith(provider) {
    const { error } = await SB.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } });
    if (error) toast(`Couldn’t start ${OAUTH[provider].n} sign-in. Try again.`);
  }
  // The sign-in block, shared by the pop-up and Settings → Account.
  function signInHtml() {
    const on = Object.keys(OAUTH).filter((k) => cloud.providers && cloud.providers[k]);
    return `<div class="si">
      ${on.length ? `<div class="si-oauth">${on.map((k) => `<button type="button" class="si-btn si-${k}" data-oauth="${k}">${OAUTH[k].icon}<span>Continue with ${OAUTH[k].n}</span></button>`).join('')}</div>
        <div class="si-or"><span>or use email</span></div>` : ''}
      ${cloud.sentTo ? `<p class="notice-ok">Check your inbox: we sent a sign-in link to <b class="si-sent"></b>. Open it on this device.</p>` : ''}
      <form class="acct-form si-email"><input type="email" required placeholder="you@example.com" autocomplete="email" aria-label="Email address">
        <button class="btn small ${on.length ? 'ghost' : 'primary'}" type="submit">Email me a sign-in link</button></form>
      <p class="hint si-fine">No password needed. Your email is never shown to other players.</p></div>`;
  }
  function wireSignIn(root) {
    const sent = root.querySelector('.si-sent'); if (sent) sent.textContent = cloud.sentTo;
    root.querySelectorAll('[data-oauth]').forEach((b) => b.addEventListener('click', () => { b.disabled = true; signInWith(b.dataset.oauth); }));
    const form = root.querySelector('.si-email');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = form.querySelector('input').value.trim(), btn = form.querySelector('button');
      btn.disabled = true;
      try { await sendSignInLink(email); toast('Sign-in link sent. Check your inbox.'); if (modal.open && $('modalCard').querySelector('.si')) showSignIn(); }
      catch (err) { toast(/rate/i.test(err.message || '') ? 'Too many sign-in emails. Wait a few minutes and try again.' : 'Couldn’t send the link. Check the address and try again.'); btn.disabled = false; }
    });
  }
  function showSignIn() {
    openModal(`<p class="eyebrow">Account</p><h2>Sign in</h2>
      <p class="lead">Save your settings and scores to any device and join the leaderboards.</p>${signInHtml()}
      <div class="ob-actions"><span class="grow"></span><button class="btn small ghost" data-close type="button">NOT NOW</button></div>`, { label: 'Sign in' });
    wireSignIn($('modalCard'));
  }

  async function initSupabase() {
    cloud.provider = 'supabase';
    show('navBoard', true);
    await loadProviders();
    SB.auth.onAuthStateChange((ev, session) => {
      // run outside the auth callback (Supabase warns against awaiting its own calls inside it)
      setTimeout(() => {
        if (session && session.user && session.user.id !== cloud.uid) onSignedIn(session.user);
        else if (!session && cloud.uid) onSignedOut();
      }, 0);
    });
    const { data } = await SB.auth.getSession();
    if (data && data.session) await onSignedIn(data.session.user);
    else { cloud.state = 'signedout'; renderAccount(); }
  }
  async function onSignedIn(u) {
    if (cloud.uid === u.id && cloud.state !== 'signedout') return;
    cloud.uid = u.id;
    cloud.email = u.email || '';
    const md = u.user_metadata || {};
    cloud.me = { id: u.id, name: String(md.full_name || md.name || md.user_name || '').slice(0, 40), avatarUrl: /^https:\/\//.test(md.avatar_url || md.picture || '') ? (md.avatar_url || md.picture) : null };
    if (modal.open && $('modalCard').querySelector('.si')) closeModal();
    cloud.sentTo = '';
    if (/[?#&](access_token|code)=/.test(location.href)) window.history.replaceState(null, '', location.pathname);   // drop the one-time sign-in token from the address bar
    await startSync(supabaseBackend(u.id));
    if (cloud.state === 'on') backfillScores();
    if (ui.view === 'leaderboard') renderBoard();
  }
  function onSignedOut() {
    Object.assign(cloud, { state: 'signedout', uid: null, me: null, backend: null, sent: {}, displayName: '', email: '' });
    cloud.dirty.clear();
    renderAccount();
    if (ui.view === 'leaderboard') renderBoard();
  }
  async function sendSignInLink(email) {
    const { error } = await SB.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error;
    cloud.sentTo = email;
    renderAccount();
  }
  async function saveDisplayName(name) {
    const { error } = await SB.from('profiles').upsert({ id: cloud.uid, display_name: name });
    if (error) throw error;
    cloud.displayName = name;
    renderAccount();
  }

  function renderAccount(phase) {
    const sbMode = cloud.provider === 'supabase';
    const me = cloud.me, name = sbMode ? (cloud.displayName || (me && me.name) || cloud.email) : (me && me.name) || '';
    const label = {
      on: phase === 'saving' ? 'Saving…' : 'Cloud save on',
      syncing: 'Syncing…',
      local: 'Saved on this device',
      readonly: 'Saved on this device',
      error: 'Saved on this device',
      signedout: 'Sign in to save',
    }[cloud.state];
    const box = $('account');
    box.className = 'account ' + (cloud.state === 'on' ? 'on' : cloud.state === 'syncing' ? 'syncing' : 'off');
    const L = xpInfo();
    box.innerHTML = `<img alt="" class="av"><div class="who"><b></b><span><i class="dot"></i>${label}</span></div>
      <div class="lvl" title="${fmt(L.into)} / ${fmt(L.need)} XP to level ${L.lvl + 1}"><em>Lv ${L.lvl}</em><i><s style="width:${((L.into / L.need) * 100).toFixed(1)}%"></s></i></div>`;
    const img = box.querySelector('img');
    if (me && me.avatarUrl && me.id) img.src = me.avatarUrl; else img.remove();
    box.querySelector('b').textContent = me && me.id ? (name || 'Your Claude account') : sbMode ? 'Sign in' : 'Not signed in';
    box.title = cloud.state === 'on' ? 'Settings, stats and custom scenarios sync to your account.' : 'Open Settings → Account to sign in or back up your progress.';
    renderAccountPanel(label);
  }
  // The Settings → Account panel only rebuilds when what it shows changes, so typing in its
  // fields isn't interrupted by the frequent sidebar refreshes.
  function renderAccountPanel(label) {
    const st = $('accountStatus');
    if (!st) return;
    const sbMode = cloud.provider === 'supabase';
    const key = [cloud.provider, cloud.state, cloud.uid, cloud.displayName, cloud.sentTo, cloud.email, JSON.stringify(cloud.providers || {})].join('|');
    const saved = cloud.savedAt ? 'Last saved ' + new Date(cloud.savedAt).toLocaleTimeString() : '';
    if (st.dataset.key === key) { const sv = st.querySelector('.saved'); if (sv) sv.textContent = saved; return; }
    st.dataset.key = key;
    if (sbMode && cloud.state === 'signedout') {
      st.innerHTML = `<div class="acct-row"><div><b>Sign in to save your progress</b>
        <p class="hint">Your settings, scores and custom scenarios follow you to any device, and your best scores go on the leaderboards.</p></div></div>${signInHtml()}`;
      wireSignIn(st);
      return;
    }
    if (sbMode && cloud.uid) {
      st.innerHTML = `<div class="acct-row"><div><b></b><p class="hint">Settings, scores and custom scenarios save to your account automatically.</p><p class="hint saved"></p></div></div>
        <form class="acct-form" id="nameForm"><label><span>Leaderboard name</span><input id="displayName" maxlength="20" placeholder="Pick a name" autocomplete="nickname"></label>
          <button class="btn small primary" type="submit">Save name</button></form>
        <p class="hint">2–20 letters, numbers, spaces, dots, dashes or underscores. Until you pick one you show as “Anonymous”.</p>
        <button class="btn small ghost" id="signOut" type="button">Sign out</button>`;
      st.querySelector('b').textContent = `${cloud.email || 'Signed in'} · ${label}`;
      st.querySelector('.saved').textContent = saved;
      $('displayName').value = cloud.displayName || '';
      if (!cloud.displayName && cloud.me && cloud.me.name) $('displayName').placeholder = cloud.me.name.replace(/[^A-Za-z0-9 _.\-]/g, '').slice(0, 20) || 'Pick a name';
      $('nameForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = $('displayName').value.trim();
        if (!/^[A-Za-z0-9 _.\-]{2,20}$/.test(v)) { toast('Use 2–20 letters, numbers, spaces, dots, dashes or underscores.'); return; }
        try { await saveDisplayName(v); toast('Name saved.'); } catch (err) { toast('Couldn’t save that name. Try again.'); }
      });
      $('signOut').addEventListener('click', () => SB.auth.signOut());
      return;
    }
    const me = cloud.me, name = (me && me.name) || '';
    const msg = {
      on: 'You’re signed in with your Claude account. Settings, scores and custom scenarios save to your account automatically and follow you to any device where you open this trainer while signed in.',
      syncing: 'Connecting to your account…',
      local: 'Not signed in to an account that can save here, so progress is kept in this browser only. Move your progress with a backup code below.',
      readonly: 'You’re signed in, but this link only lets you view, not save, so progress is kept in this browser. Ask the owner for Contributor access, or move your progress with a backup code below.',
      error: 'Cloud save isn’t available right now, so progress is kept in this browser. It will reconnect next time you open the trainer.',
    }[cloud.state] || '';
    st.innerHTML = `<div class="acct-row">${me && me.id && me.avatarUrl ? '<img alt="" class="av big">' : ''}<div><b></b><p class="hint msg"></p><p class="hint saved"></p></div></div>`;
    const bi = st.querySelector('img'); if (bi) bi.src = me.avatarUrl;
    st.querySelector('b').textContent = me && me.id ? (name || 'Your account') + ' · ' + label : label;
    st.querySelector('.msg').textContent = msg;
    st.querySelector('.saved').textContent = saved;
  }
  $('sideSens').addEventListener('click', () => { setView('settings'); const t = document.querySelector('[data-stab=mouse]'); if (t) t.click(); });
  $('account').addEventListener('click', () => {
    if (SB && cloud.state === 'signedout') { showSignIn(); return; }
    setView('settings'); const t = document.querySelector('[data-stab=account]'); if (t) t.click();
  });

  // ---------------------------------------------------------------- community scenarios (Supabase only)
  // Players publish editor scenarios; everyone can browse, play and keep them. Published rows
  // hold only the editor parameters, re-checked by sanitizeParams() on the way in.
  const comm = { sort: 'new', q: '', rows: [], loading: false };
  const commId = (uuid) => 'cw' + String(uuid).replace(/[^a-f0-9]/gi, '').toLowerCase().slice(0, 14);
  const published = () => load(KEY + 'published', {});
  async function loadCommunity() {
    if (!SB) return;
    comm.loading = true; renderCommunity();
    let q = SB.from('community').select('id, name, params, plays, created_at, author_name, is_mine');
    q = comm.sort === 'popular' ? q.order('plays', { ascending: false }) : q.order('created_at', { ascending: false });
    const { data, error } = await q.limit(60);
    comm.loading = false;
    comm.error = !!error;
    comm.missing = !!error && (error.code === 'PGRST205' || error.code === '42P01');   // database script not run yet
    comm.rows = (data || []).map((r) => ({ ...r, p: sanitizeParams(r.params) }));
    renderCommunity();
  }
  function installCommunity(row) {
    const id = commId(row.id);
    if (!customs.some((c) => c.id === id)) {
      customs.push({ id, p: row.p });
      registerCustom(customs[customs.length - 1]);
      saveCustoms();
    }
    return id;
  }
  function renderCommunity() {
    const box = $('communityList');
    if (!box) return;
    const q = comm.q.toLowerCase();
    const rows = comm.rows.filter((r) => !q || r.p.name.toLowerCase().includes(q) || String(r.author_name).toLowerCase().includes(q));
    if (comm.loading && !comm.rows.length) { box.innerHTML = '<p class="hint">Loading community scenarios…</p>'; return; }
    if (comm.missing) { box.innerHTML = '<p class="hint">The community workshop isn’t switched on for this site yet. Check back soon.</p>'; return; }
    if (comm.error) { box.innerHTML = '<p class="hint">Couldn’t load community scenarios. Try Refresh.</p>'; return; }
    if (!rows.length) { box.innerHTML = `<p class="hint">${comm.rows.length ? 'No matches.' : 'No community scenarios yet. Build one above and press “Publish”.'}</p>`; return; }
    box.innerHTML = rows.map((r, i) => {
      const sc = buildCustom(r.p, 'preview'), have = customs.some((c) => c.id === commId(r.id));
      return `<div class="cm-card" style="--c:var(--cat-Custom)">
        <div class="thumb-wrap">${thumbSVG({ ...sc, id: String(r.id) })}<span class="weapon">${WEAPONS[r.p.weapon].label}</span></div>
        <h4 class="cm-name"></h4><p class="cm-by"><span class="cm-author"></span> · ${fmt(r.plays)} play${r.plays === 1 ? '' : 's'} · ${relTime(new Date(r.created_at).getTime())}</p>
        <p class="cm-desc">${esc(autoDesc(r.p))}</p>
        <div class="cm-actions"><button class="btn small primary" data-cmplay="${i}" type="button"><svg><use href="#i-play"/></svg>PLAY</button>
          <button class="btn small ghost" data-cmadd="${i}" type="button"${have ? ' disabled' : ''}>${have ? 'IN YOUR LIST' : 'ADD TO MINE'}</button>
          ${r.is_mine ? `<button class="btn small ghost danger" data-cmdel="${i}" type="button">UNPUBLISH</button>` : ''}</div></div>`;
    }).join('');
    box.querySelectorAll('.cm-card').forEach((el, i) => {   // names are other players' text
      el.querySelector('.cm-name').textContent = rows[i].p.name;
      el.querySelector('.cm-author').textContent = 'by ' + rows[i].author_name;
    });
    box.querySelectorAll('[data-cmplay]').forEach((b) => b.addEventListener('click', () => {
      const r = rows[+b.dataset.cmplay];
      const id = installCommunity(r);
      SB.rpc('count_play', { p_id: r.id }).then(() => {}, () => {});
      playScenario(id);
    }));
    box.querySelectorAll('[data-cmadd]').forEach((b) => b.addEventListener('click', () => {
      installCommunity(rows[+b.dataset.cmadd]);
      toast('Added to your scenarios. Find it under Custom.');
      renderCommunity(); renderCustomList();
    }));
    let armed = -1;
    box.querySelectorAll('[data-cmdel]').forEach((b) => b.addEventListener('click', async () => {
      const i = +b.dataset.cmdel;
      if (armed !== i) { armed = i; b.textContent = 'CLICK AGAIN'; return; }
      const r = rows[i];
      const { error } = await SB.from('community_scenarios').delete().eq('id', r.id);
      if (error) { toast('Couldn’t unpublish it. Try again.'); return; }
      const pub = published();
      for (const k of Object.keys(pub)) if (pub[k] === r.id) delete pub[k];
      save(KEY + 'published', pub);
      toast('Unpublished.');
      loadCommunity(); renderEditor();
    }));
  }
  async function publishScenario() {
    if (!SB) return;
    if (cloud.state !== 'on') { showSignIn(); return; }
    saveEditor();
    const pub = published();
    if (pub[ed.id]) { toast('Already published. Unpublish it below to publish a new version.'); return; }
    const { data, error } = await SB.from('community_scenarios').insert({ name: ed.P.name, params: ed.P }).select('id').single();
    if (error) { toast(/policy|limit|row-level/i.test(error.message || '') ? 'You’ve reached the publishing limit (50).' : 'Couldn’t publish. Try again.'); return; }
    pub[ed.id] = data.id;
    save(KEY + 'published', pub);
    toast(`Published “${ed.P.name}” to the community.`);
    renderEditor();
    loadCommunity();
  }

  // ---------------------------------------------------------------- leaderboards (Supabase only)
  // One board per ranked scenario (Normal, default length, real sensitivity) and one per
  // Daily Challenge. The server keeps each player's best and works out their rank.
  const boardOf = (sc) => {
    if (!sc || !sc.bench || sc.diff || sc.noHistory || !/^[a-z0-9]{1,24}$/.test(sc.id)) return null;
    if (state.daily) return `daily:${state.daily.date}:${sc.id}`;
    return runDuration(sc) === (sc.duration || 60) ? sc.id : null;
  };
  async function submitScore(sc, score, acc) {
    if (!SB || run.sensMul !== 1) return;
    const board = boardOf(sc);
    if (!board) return;
    const el = $('resGlobal');
    if (cloud.state !== 'on') {
      if (cloud.state !== 'signedout') return;
      el.innerHTML = 'Sign in to put this score on the global leaderboard. <button type="button" class="linkbtn" id="resSignIn">Sign in</button>';
      show('resGlobal', true);
      $('resSignIn').addEventListener('click', () => { toMenu(); showSignIn(); });
      return;
    }
    el.textContent = 'Submitting to the leaderboard…';
    show('resGlobal', true);
    const { data, error } = await SB.rpc('submit_score', { p_board: board, p_score: Math.round(score), p_accuracy: acc == null ? null : Math.round(acc * 1000) / 1000 });
    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row) { el.textContent = 'Couldn’t reach the leaderboard. Your score is still saved.'; return; }
    globalCache.delete(board);
    el.innerHTML = `<b>Global rank #${fmt(row.rank)}</b> of ${fmt(row.total)} · best ${fmt(row.best)} <button type="button" class="linkbtn" id="resBoardBtn">View leaderboard</button>`;
    $('resBoardBtn').addEventListener('click', () => { ui.board = board; toMenu(); setView('leaderboard'); });
  }
  const lb = { board: null };
  function boardOptions() {
    return SCENARIOS.filter((x) => x.bench && /^[a-z0-9]{1,24}$/.test(x.id));
  }
  function renderBoardControls() {
    const today = todayKey(), dsc = dailyScenario(today);
    const sel = $('boardSelect');
    if (!sel.options.length) {
      sel.innerHTML = `<option value="daily:${today}:${dsc.id}">Today’s Daily Challenge · ${esc(dsc.name)}</option>` +
        CATS.slice(1).map((c) => {
          const items = boardOptions().filter((x) => x.cat === c);
          return items.length ? `<optgroup label="${c}">${items.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</optgroup>` : '';
        }).join('');
    }
    if (ui.board && [...sel.options].some((o) => o.value === ui.board)) sel.value = ui.board;
    else if (!ui.board) sel.value = byId[ui.sel] && byId[ui.sel].bench ? ui.sel : sel.options[0].value;
    ui.board = sel.value;
  }
  async function renderBoard() {
    if (!SB) return;
    renderBoardControls();
    const board = ui.board, body = $('boardRows');
    $('boardNote').textContent = cloud.state === 'on'
      ? (cloud.displayName ? `You appear as “${cloud.displayName}”.` : 'You appear as “Anonymous”. Pick a name in Settings → Account.')
      : 'Sign in (Settings → Account) to put your scores on the board.';
    body.innerHTML = '<tr><td colspan="5" class="empty">Loading…</td></tr>';
    const { data, error } = await SB.from('leaderboard').select('name, score, accuracy, created_at, is_me').eq('board', board).order('score', { ascending: false }).limit(50);
    if (board !== ui.board) return;   // the selection changed while loading
    if (error) { body.innerHTML = '<tr><td colspan="5" class="empty">Couldn’t load the leaderboard. Try again in a moment.</td></tr>'; return; }
    if (!data.length) { body.innerHTML = '<tr><td colspan="5" class="empty">No scores yet. Be the first.</td></tr>'; return; }
    body.innerHTML = data.map((r, i) => `<tr class="${r.is_me ? 'me' : ''}"><td class="num rk">${i + 1}</td><td class="pname"></td>
      <td class="num">${fmt(r.score)}</td><td class="num">${r.accuracy == null ? '—' : pct(r.accuracy)}</td><td class="num">${relTime(new Date(r.created_at).getTime())}</td></tr>`).join('');
    body.querySelectorAll('.pname').forEach((td, i) => { td.textContent = data[i].name; });   // names are other people's text
    renderBoardMe(board, data);
  }
  // Below the table: where you stand on this board, even outside the top 50.
  async function renderBoardMe(board, top) {
    const el = $('boardMe');
    el.innerHTML = '';
    if (cloud.state !== 'on') return;
    const { data } = await SB.rpc('my_rank', { p_board: board });
    if (board !== ui.board) return;
    const me = Array.isArray(data) ? data[0] : data;
    el.innerHTML = me
      ? `<b>Your best: #${fmt(me.rank)}</b> of ${fmt(me.total)} · ${fmt(me.best)}${top.length && !top.some((r) => r.is_me) ? ' · outside the top 50' : ''}`
      : 'You don’t have a score on this board yet.';
  }
  // First sign-in on a device: put the personal bests you already have on the boards. Only runs
  // that would have counted live (Normal, default length, real sensitivity) are sent, best first
  // per board, and the server keeps whichever is higher.
  async function backfillScores() {
    const sent = load(KEY + 'boardSent', {});
    let n = 0;
    for (const [key, runs] of Object.entries(history)) {
      const k = keyInfo(key), sc = byId[k.id];
      if (!sc || !sc.bench || k.diff || k.dur || !/^[a-z0-9]{1,24}$/.test(sc.id)) continue;
      const board = k.daily ? `daily:${k.date}:${sc.id}` : sc.id;
      const ok = runs.filter((r) => !r.sr && (k.daily || (r.t || 60) === (sc.duration || 60)));
      if (!ok.length) continue;
      const best = ok.reduce((a, b) => (b.s > a.s ? b : a));
      if (sent[board] >= best.s) continue;
      const { error } = await SB.rpc('submit_score', { p_board: board, p_score: Math.round(best.s), p_accuracy: best.a == null ? null : Math.round(best.a * 1000) / 1000 });
      if (error) break;   // offline or refused: try again next sign-in
      sent[board] = best.s;
      globalCache.delete(board);
      n++;
    }
    save(KEY + 'boardSent', sent);
    if (n) { toast(`Added your best scores to ${n} leaderboard${n === 1 ? '' : 's'}.`); if (ui.view === 'leaderboard') renderBoard(); }
  }
  // Which scenario a board belongs to, so "Play" can start it.
  function boardTarget(board) {
    const m = /^daily:([0-9-]+):(.+)$/.exec(board);
    return m ? { daily: m[1] === todayKey(), id: m[2] } : { id: board };
  }
  // The scenario panel's "world record" line: the board's top score and your rank, cached a minute.
  const globalCache = new Map();
  async function globalSummary(board) {
    const hit = globalCache.get(board);
    if (hit && Date.now() - hit.t < 60000) return hit.v;
    const [top, mine] = await Promise.all([
      SB.from('leaderboard').select('name, score').eq('board', board).order('score', { ascending: false }).limit(1),
      cloud.state === 'on' ? SB.rpc('my_rank', { p_board: board }) : Promise.resolve({ data: null }),
    ]);
    if (top.error) return null;
    const v = { top: top.data[0] || null, me: (Array.isArray(mine.data) ? mine.data[0] : mine.data) || null };
    globalCache.set(board, { t: Date.now(), v });
    return v;
  }
  async function renderGlobalChip(sc) {
    const el = $('globalChip');
    if (!el) return;
    const board = SB && sc.bench && !sc.diff && runDuration(sc) === (sc.duration || 60) && /^[a-z0-9]{1,24}$/.test(sc.id) ? sc.id : null;
    if (!board) { el.remove(); return; }
    const v = await globalSummary(board);
    if (!el.isConnected) return;
    if (!v) { el.remove(); return; }
    el.innerHTML = `<svg><use href="#i-trophy"/></svg><div><span class="eyebrow">World #1</span><b></b></div>${v.me ? `<div class="mine"><span class="eyebrow">You</span><b>#${fmt(v.me.rank)}</b></div>` : ''}`;
    el.querySelector('div b').textContent = v.top ? `${fmt(v.top.score)} · ${v.top.name}` : 'No scores yet';
    el.onclick = () => { ui.board = board; setView('leaderboard'); };
  }
  $('boardSelect').addEventListener('change', (e) => { ui.board = e.target.value; renderBoard(); });
  $('boardPlay').addEventListener('click', () => {
    const t = boardTarget(ui.board);
    if (!byId[t.id]) return;
    if (t.daily) playDaily();
    else { settings.difficulty = 'normal'; saveSettings(); playScenario(t.id); }
  });
  $('boardRefresh').addEventListener('click', renderBoard);

  // Backup code: everything (settings, stats, custom scenarios) as one text code, for moving
  // progress between browsers without an account.
  function backupCode() {
    const json = JSON.stringify({ v: 1, settings, history, customs });
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return 'VATBK1:' + btoa(bin);
  }
  function restoreBackup(code) {
    const m = /^\s*VATBK1:([A-Za-z0-9+/=\s]+)$/.exec(code || '');
    if (!m) throw new Error('That isn’t a backup code from this trainer.');
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/\s+/g, '')), (c) => c.charCodeAt(0))));
    if (!raw || typeof raw !== 'object') throw new Error('The code is damaged.');
    settings = normalizeSettings(raw.settings);
    saveSettings();
    let runs = 0;
    if (raw.history && typeof raw.history === 'object' && !Array.isArray(raw.history)) {
      for (const [k, list] of Object.entries(raw.history)) {
        if (typeof k !== 'string' || k.length > 120) continue;
        const merged = mergeRuns(history[k] || [], list);
        runs += merged.length - (history[k] || []).length;
        if (merged.length) history[k] = merged;
      }
      saveHistory();
    }
    if (Array.isArray(raw.customs)) {
      for (const c of raw.customs) {
        if (!c || typeof c.id !== 'string' || !/^c[a-z0-9]{4,16}$/.test(c.id) || customs.some((x) => x.id === c.id)) continue;
        customs.push({ id: c.id, p: sanitizeParams(c.p || {}) });
        registerCustom(customs[customs.length - 1]);
      }
      saveCustoms();
    }
    applyAllSettings();
    return runs;
  }
  $('backupCopy').addEventListener('click', () => {
    const code = backupCode(), box = $('backupText');
    box.value = code;
    const done = () => toast('Backup code copied. Paste it into the trainer on your other browser.');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, () => { box.select(); toast('Select the code and copy it (Ctrl+C).'); });
    else { box.select(); toast('Select the code and copy it (Ctrl+C).'); }
  });
  $('backupRestore').addEventListener('click', () => {
    try {
      const n = restoreBackup($('backupText').value);
      $('backupText').value = '';
      toast(`Backup restored: settings applied${n ? `, ${n} new runs added` : ''}.`);
    } catch (e) {
      toast(e.message && e.message.length < 80 ? e.message : 'That backup code could not be read.');
    }
  });

  // ---------------------------------------------------------------- buttons
  $('resumeBtn').addEventListener('click', requestLock);
  $('restartBtn').addEventListener('click', startGame);
  $('pauseMenuBtn').addEventListener('click', toMenu);
  $('againBtn').addEventListener('click', startGame);
  $('nextBtn').addEventListener('click', playNext);
  let lastResultText = '';
  $('copyBtn').addEventListener('click', () => {
    const fallback = () => {
      // Clipboard refused (some embedded views): show the text selected so the player can copy it.
      const box = $('copyText');
      show('copyText', true);
      box.focus();
      box.select();
      toast('Press Ctrl+C to copy your result');
    };
    try {
      navigator.clipboard.writeText(lastResultText).then(() => toast('Result copied — paste it anywhere'), fallback);
    } catch (e) {
      fallback();
    }
  });
  $('resMenuBtn').addEventListener('click', toMenu);

  const noLock = !('requestPointerLock' in canvas);
  const touchOnly = window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
  if (noLock || touchOnly) {
    $('notice').textContent = 'This trainer needs a desktop browser with a mouse — it locks the cursor to aim, which phones and tablets do not support.';
    show('notice', true);
  }

  // Settings and editor rows show their name in a <span>; give each control that name too, so a
  // screen reader announces "Sensitivity" instead of an unnamed slider.
  document.querySelectorAll('.field').forEach((f) => {
    const ctl = f.querySelector('input, select'), name = f.querySelector(':scope > span');
    if (ctl && name && name.firstChild && !ctl.hasAttribute('aria-label')) ctl.setAttribute('aria-label', name.firstChild.textContent.trim());
  });

  syncInputs();
  refreshCrosshair();
  renderMenu();
  renderRawStatus();
  if (!DEBUG || SB) initCloud(window.claude);
  else renderAccount();

  applyLang();
  window.__vatBooted = true;
  const boot = $('boot');
  if (boot) { boot.classList.add('done'); setTimeout(() => boot.remove(), 500); }
  if (!DEBUG) {
    const returning = Object.keys(history).length > 0;
    // new players land straight on the home page; setup stays available in Settings → "Run setup again"
    if (!returning) save(KEY + 'seenVersion', VERSION);
    else if (load(KEY + 'seenVersion', null) !== VERSION) { if (returning) showWhatsNew(); else save(KEY + 'seenVersion', VERSION); }
  }
})();
