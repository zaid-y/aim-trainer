'use strict';

// Scenario definitions. The engine in main.js reads these; add your own by copying an entry.
//
//   weapon   'click' (1 dmg hitscan, max 15 shots/s) | 'beam' (20 ticks/s, 10 dmg/tick)
//            Valorant damage: 'vandal' (40/160, 9.75/s) | 'sheriff' (55/159, 4/s) | 'operator' (150/255, 0.66/s) | 'phantom' (39/156, auto 11/s)
//   targets  { count, radius, kind: 'sphere'|'bot', hp, life (seconds before it vanishes) }
//   spawn    wall | grid | angle | near | spider | around | ground (edge: [min,max] spawns at the sides) | popcorn | fixed
//   move     none | strafe (inward: run toward the centre) | bounce | air (dir: [x,y,z] weights) | ground | ballistic | orbit
//   respawn  'instant' (default) or 'wave' (new set only once all are dead)
//   cover    [{x, z, w, h, d}] boxes that hide targets and stop bullets; use with spawn/move type 'peek'
//   limit    end the run after this many targets (Shooting Test); requireMove / lane: force a strafe lane
//   tip      short instruction shown when the run starts
//   score    'kills' (default, killScore per kill) or 'damage' (score = damage dealt + killScore)
//   bench    estimated top-human score at the default duration — the Radiant line for ranks

window.SCENARIOS = [
  // ------------------------------------------------------------ static clicking
  {
    id: '1w6ts', bench: 19000, name: '1wall 6targets small', cat: 'Clicking',
    desc: 'Six small targets on one wall. Click them as fast and accurately as you can — the classic static-clicking benchmark.',
    weapon: 'click', targets: { count: 6, radius: 0.28 },
    spawn: { type: 'wall', dist: 12, w: 9, h: 4.5, y: 0.6 },
  },
  {
    id: 'tilefrenzy', bench: 21000, name: 'Tile Frenzy', cat: 'Clicking',
    desc: 'Three targets on a 5×5 grid. Pure speed: find the rhythm and never stop clicking.',
    weapon: 'click', targets: { count: 3, radius: 0.36 },
    spawn: { type: 'grid', dist: 10, cols: 5, rows: 5, sx: 1.05, sy: 0.8, y: 0.5 },
  },
  {
    id: 'sixshot', bench: 20000, name: 'Sixshot', cat: 'Clicking',
    desc: 'Six targets appear at once. Clear the whole wave and a new one spawns. Plan your path.',
    weapon: 'click', targets: { count: 6, radius: 0.32 }, respawn: 'wave',
    spawn: { type: 'wall', dist: 12, w: 12, h: 5, y: 0.8 },
  },
  {
    id: 'wide3', bench: 14000, name: 'Wide Wall 3targets', cat: 'Clicking',
    desc: 'Three targets spread across a very wide wall. Big flicks with full control on the stop.',
    weapon: 'click', targets: { count: 3, radius: 0.4 },
    spawn: { type: 'angle', dist: 12, yaw: [-60, 60], pitch: [-2, 16], minSep: 20 },
  },
  {
    id: 'spidershot', bench: 16000, name: 'Spidershot', cat: 'Clicking',
    desc: 'Alternates between a center target and a random one. Flick out, flick back.',
    weapon: 'click', targets: { count: 1, radius: 0.42 }, speedBonus: true,
    spawn: { type: 'spider', dist: 12, yaw: [-42, 42], pitch: [-2, 20], centerPitch: 4 },
  },
  {
    id: 'microshot', bench: 18000, name: 'Microshot Precision', cat: 'Clicking',
    desc: 'Tiny targets that spawn close to the last one. Small, controlled micro-adjustments — think head-level corrections.',
    weapon: 'click', targets: { count: 1, radius: 0.15 }, speedBonus: true,
    spawn: { type: 'near', dist: 14, step: [3, 9], yaw: [-28, 28], pitch: [-2, 15] },
  },

  {
    id: 'floatheads', bench: 24000, name: 'Floating Heads', cat: 'Clicking',
    desc: 'Head-sized targets that only spawn at head height across a wide arc. Flick sideways with your crosshair already at the right height.',
    weapon: 'click', targets: { count: 2, radius: 0.2 }, speedBonus: true,
    spawn: { type: 'angle', dist: 14, yaw: [-45, 45], pitch: [-0.6, 0.6], minSep: 14 },
  },
  {
    id: 'microflex', bench: 15000, name: 'Microflex', cat: 'Clicking',
    desc: 'Two tiny targets close together near the centre. Fast, small corrections between them.',
    weapon: 'click', targets: { count: 2, radius: 0.13 },
    spawn: { type: 'wall', dist: 13, w: 3, h: 1.6, y: 0.2 },
  },
  {
    id: 'longtaps', bench: 15000, name: 'Long Range Taps', cat: 'Clicking',
    desc: 'Two still bots far down the range with tiny heads. Slow down, settle, and tap the head.',
    weapon: 'vandal', targets: { count: 2, kind: 'bot', hp: 150 }, respawnDelay: 0.2, headBonus: 50,
    spawn: { type: 'ground', dist: [24, 29], x: [-9, 9] },
  },

  // ------------------------------------------------------------ dynamic clicking
  {
    id: 'pasu', bench: 15000, name: '1wall 5targets Pasu', cat: 'Dynamic',
    desc: 'Five small targets drift across a wall and bounce off its edges. Read the motion, then click.',
    weapon: 'click', targets: { count: 5, radius: 0.3 },
    spawn: { type: 'wall', dist: 12, w: 10, h: 5, y: 1.0 },
    move: { type: 'bounce', speed: [1.5, 3], w: 10, h: 5, y: 1.0, turn: [0.6, 1.6] },
  },
  {
    id: 'pasumicro', bench: 11000, name: 'Pasu Micro', cat: 'Dynamic',
    desc: 'Four tiny, faster bouncing targets. Precision on the move.',
    weapon: 'click', targets: { count: 4, radius: 0.18 },
    spawn: { type: 'wall', dist: 12, w: 8, h: 4, y: 0.7 },
    move: { type: 'bounce', speed: [2.5, 4.2], w: 8, h: 4, y: 0.7, turn: [0.4, 1.2] },
  },
  {
    id: 'popcorn', bench: 13000, name: 'Popcorn', cat: 'Dynamic',
    desc: 'Targets launch off the floor and arc through the air. Hit them before they land.',
    weapon: 'click', targets: { count: 3, radius: 0.35 }, respawnDelay: [0.1, 0.4],
    spawn: { type: 'popcorn', dist: [9, 15], x: [-6, 6] },
    move: { type: 'ballistic', gravity: 9, vy: [7, 10], vx: [-2.5, 2.5] },
  },
  {
    id: 'bounce180', bench: 11000, name: 'Bounce 180', cat: 'Dynamic',
    desc: 'Targets float around the whole room, behind you included. Turn, find, click.',
    weapon: 'click', targets: { count: 3, radius: 0.5 },
    spawn: { type: 'around', dist: [8, 14], pitch: [0, 22] },
    move: { type: 'air', speed: [2.5, 4.5], turn: [0.8, 2], accel: 3, box: { x: [-20, 20], y: [0.8, 8], z: [-20, 20] } },
  },
  {
    id: 'valbots', bench: 11000, name: 'Strafe Bots (Valorant)', cat: 'Dynamic',
    desc: 'Humanoid bots strafing A-D at Valorant run speed. Vandal damage: headshot one-taps, four body shots to kill. Keep your crosshair at head level.',
    weapon: 'vandal', targets: { count: 1, kind: 'bot', hp: 150 }, respawnDelay: 0.3, headBonus: 50,
    spawn: { type: 'ground', dist: [14, 24], x: [-7, 7] },
    move: { type: 'strafe', speed: [3.5, 5.4], change: [0.2, 0.8], stopChance: 0.18, x: [-10, 10], accel: 14 },
  },

  {
    id: 'sheriff', bench: 9000, name: 'Sheriff Duels', cat: 'Dynamic',
    desc: 'Strafing bots and a Sheriff: 159 to the head, 55 to the body, four shots a second. Only headshots kill fast.',
    weapon: 'sheriff', targets: { count: 1, kind: 'bot', hp: 150 }, respawnDelay: 0.35, headBonus: 50,
    spawn: { type: 'ground', dist: [12, 20], x: [-7, 7] },
    move: { type: 'strafe', speed: [3.5, 5.4], change: [0.25, 0.8], stopChance: 0.2, x: [-10, 10], accel: 14 },
  },
  {
    id: 'operator', bench: 3400, name: 'Operator Flicks', cat: 'Dynamic',
    desc: 'Two bots spread wide across the range. The Operator kills with any hit but fires only every 1.5 seconds, so make every shot count.',
    weapon: 'operator', targets: { count: 2, kind: 'bot', hp: 150 }, respawnDelay: 0.3,
    spawn: { type: 'ground', dist: [16, 26], x: [-14, 14] },
    move: { type: 'strafe', speed: [1.5, 3.5], change: [0.5, 1.4], stopChance: 0.3, x: [-15, 15], accel: 10 },
  },
  {
    id: 'opangles', bench: 6500, name: 'Operator Angles', cat: 'Reactive',
    desc: 'Hold long angles with the Operator. Right-click to scope in (2.5× zoom): unscoped shots go wide. Keep the scope on the edge of a box and one-tap the bot as it peeks.',
    tip: 'Scope in with right-click and park your crosshair on the edge of a box at head height. Let the peek walk into it.',
    weapon: 'operatorScoped', targets: { count: 1, kind: 'bot', hp: 150, life: 1.5 }, respawnDelay: [0.6, 1.4], headBonus: 50, placeBonus: true,
    cover: [
      { x: -8, z: -20, w: 3, h: 2.4, d: 1.6 },
      { x: 1, z: -27, w: 3.4, h: 2.4, d: 1.6 },
      { x: 9, z: -23, w: 3, h: 2.4, d: 1.6 },
    ],
    spawn: { type: 'peek' },
    move: { type: 'peek', speed: 5.4 },
  },
  {
    id: 'closerush', bench: 11000, name: 'Close Range Rush', cat: 'Dynamic',
    desc: 'Bots strafe hard at close range, like a rushing duelist. Fast tracking into one-taps.',
    weapon: 'vandal', targets: { count: 1, kind: 'bot', hp: 150 }, respawnDelay: 0.25, headBonus: 50,
    spawn: { type: 'ground', dist: [5, 9], x: [-4, 4] },
    move: { type: 'strafe', speed: [5, 6.75], change: [0.15, 0.5], stopChance: 0.1, x: [-7, 7], accel: 18 },
  },

  {
    id: 'counterstrafe', bench: 9000, name: 'Counter-Strafe Duels', cat: 'Dynamic',
    desc: 'Strafe left and right with A and D while bots appear. Stop by tapping the opposite key, then shoot: shots fired on the move go wide, and clean stop-then-shoot kills earn a bonus.',
    tip: 'Keep strafing with A and D. To shoot, tap the opposite key to stop, then click.',
    weapon: 'vandal', requireMove: true, lane: 4, strafeBonus: 50, headBonus: 50,
    targets: { count: 1, kind: 'bot', hp: 150, life: 1.4 }, respawnDelay: [0.4, 1.0],
    spawn: { type: 'ground', dist: [10, 18], x: [-7, 7] },
  },

  // ------------------------------------------------------------ reactive
  {
    id: 'reflex', bench: 11000, name: 'Reflex Flick', cat: 'Reactive',
    desc: 'One target at a time that vanishes after 0.8 s. React, flick, click.',
    weapon: 'click', targets: { count: 1, radius: 0.4, life: 0.8 }, respawnDelay: [0.25, 0.8], speedBonus: true,
    spawn: { type: 'angle', dist: 12, yaw: [-35, 35], pitch: [-2, 16], minSep: 10 },
  },
  {
    id: 'peek', bench: 8000, name: 'Angle Peek', cat: 'Reactive',
    desc: 'Bots peek out briefly at head height. Hold your crosshair placement and tap the head before they hide.',
    weapon: 'vandal', targets: { count: 1, kind: 'bot', hp: 150, life: 0.9 }, respawnDelay: [0.3, 1.0], headBonus: 50,
    spawn: { type: 'ground', dist: [12, 22], x: [-9, 9] },
    move: { type: 'strafe', speed: [4.5, 5.4], change: [0.9, 0.9], x: [-12, 12], accel: 20 },
  },

  {
    id: 'wideswing', bench: 7000, name: 'Wide Swing', cat: 'Reactive',
    desc: 'Bots sprint in from the edge of the range and vanish after 1.3 seconds. Catch the swing before it gets away.',
    weapon: 'vandal', targets: { count: 1, kind: 'bot', hp: 150, life: 1.3 }, respawnDelay: [0.3, 0.9], headBonus: 50,
    spawn: { type: 'ground', dist: [12, 20], edge: [9, 11] },
    move: { type: 'strafe', speed: [6, 6.75], change: [5, 5], inward: true, x: [-12, 12], accel: 30 },
  },
  {
    id: 'jiggle', bench: 6000, name: 'Jiggle Peek', cat: 'Reactive',
    desc: 'Bots show for under half a second, like someone jiggle-peeking an angle. Hold head height and react.',
    weapon: 'vandal', targets: { count: 1, kind: 'bot', hp: 150, life: 0.45 }, respawnDelay: [0.35, 1.0], headBonus: 50,
    spawn: { type: 'ground', dist: [10, 18], x: [-8, 8] },
    move: { type: 'strafe', speed: [5, 6], change: [0.22, 0.22], flip: 1, x: [-12, 12], accel: 30 },
  },
  {
    id: 'detection', bench: 6000, name: 'Detection', cat: 'Reactive',
    desc: 'Tiny far-away targets pop up one at a time and vanish after 1.6 seconds. Spot them, then flick.',
    weapon: 'click', targets: { count: 1, radius: 0.13, life: 1.6 }, respawnDelay: [0.5, 1.4], speedBonus: true,
    spawn: { type: 'angle', dist: 24, yaw: [-30, 30], pitch: [-1, 9], minSep: 8 },
  },

  {
    id: 'placement', bench: 9500, name: 'Crosshair Placement', cat: 'Reactive',
    desc: 'Bots swing out from behind cover at head height. Hold your crosshair on the edge they peek from: you score more the closer it already was when they appeared.',
    tip: 'Hold your crosshair on the edge of a box at head height. Bots peek from behind cover.',
    weapon: 'vandal', targets: { count: 1, kind: 'bot', hp: 150, life: 1.6 }, respawnDelay: [0.6, 1.5], headBonus: 50, placeBonus: true,
    cover: [
      { x: -5.5, z: -9, w: 2.6, h: 2.4, d: 1.4 },
      { x: 2.5, z: -14, w: 3, h: 2.4, d: 1.4 },
      { x: 8.5, z: -20, w: 3, h: 2.4, d: 1.6 },
    ],
    spawn: { type: 'peek' },
    move: { type: 'peek', speed: 5.4 },
  },
  {
    id: 'offangles', bench: 7500, name: 'Off-Angles', cat: 'Reactive',
    desc: 'Five covers at different depths, including close off-angles. Check each angle with your crosshair; bots only stay out for 1.2 seconds.',
    tip: 'Five covers this time, some of them close. Keep your crosshair at head height and check the angles.',
    weapon: 'vandal', targets: { count: 1, kind: 'bot', hp: 150, life: 1.2 }, respawnDelay: [0.5, 1.3], headBonus: 50, placeBonus: true,
    cover: [
      { x: -9, z: -7, w: 2, h: 2.4, d: 1.2 },
      { x: -3, z: -16, w: 2.8, h: 2.4, d: 1.4 },
      { x: 3.5, z: -9, w: 2.2, h: 2.4, d: 1.2 },
      { x: 9, z: -15, w: 2.6, h: 2.4, d: 1.4 },
      { x: 1, z: -24, w: 3.2, h: 2.4, d: 1.6 },
    ],
    spawn: { type: 'peek' },
    move: { type: 'peek', speed: 5.4 },
  },
  {
    id: 'shootingtest', bench: 4000, name: 'Shooting Test (30 bots)', cat: 'Reactive', duration: 90,
    desc: 'Like Valorant’s range test: 30 bots appear one at a time at different distances and vanish after 1 second. Your result is how many you eliminate out of 30: 20+ is good, 25+ is pro level.',
    weapon: 'vandal', limit: 30, targets: { count: 1, kind: 'bot', hp: 150, life: 1.0 }, respawnDelay: [0.35, 0.8], headBonus: 50,
    spawn: { type: 'ground', dist: [8, 28], x: [-11, 11] },
  },

  // ------------------------------------------------------------ tracking
  {
    id: 'smoothbot', bench: 9000, name: 'Smoothbot', cat: 'Tracking',
    desc: 'A sphere strafes smoothly with gentle vertical drift. Hold fire and stay glued to it.',
    weapon: 'beam', score: 'damage', targets: { count: 1, radius: 0.5, hp: Infinity },
    spawn: { type: 'fixed', pos: [0, 1.9, -12] },
    move: { type: 'strafe', speed: [1.5, 6], change: [0.3, 1.1], vy: [-1.2, 1.2], x: [-8, 8], y: [0.8, 3.8], accel: 8 },
  },
  {
    id: 'cls', bench: 8500, name: 'Close Long Strafes', cat: 'Tracking',
    desc: 'A bot strafes long distances at close range. Fast horizontal tracking with clean direction changes.',
    weapon: 'beam', score: 'damage', targets: { count: 1, kind: 'bot', hp: Infinity },
    spawn: { type: 'ground', dist: [7, 7], x: [0, 0] },
    move: { type: 'strafe', speed: [3, 5], change: [0.8, 2.0], x: [-6, 6], accel: 10 },
  },
  {
    id: 'air', bench: 8500, name: 'Air', cat: 'Tracking',
    desc: 'A target floats through the air, changing direction in all three dimensions.',
    weapon: 'beam', score: 'damage', targets: { count: 1, radius: 0.5, hp: Infinity },
    spawn: { type: 'fixed', pos: [0, 3, -11] },
    move: { type: 'air', speed: [2.5, 5], turn: [0.4, 1.2], accel: 5, box: { x: [-8, 8], y: [1.5, 7], z: [-14, -8] } },
  },
  {
    id: 'groundplaza', bench: 9000, name: 'Ground Plaza', cat: 'Tracking',
    desc: 'A bot runs around the floor in front of you, closing and opening distance.',
    weapon: 'beam', score: 'damage', targets: { count: 1, kind: 'bot', hp: Infinity },
    spawn: { type: 'ground', dist: [11, 11], x: [0, 0] },
    move: { type: 'ground', speed: [2, 5], turn: [0.4, 1.3], accel: 6, box: { x: [-8, 8], z: [-18, -5] } },
  },
  {
    id: 'whisphere', bench: 7500, name: 'Whisphere', cat: 'Tracking',
    desc: 'A small sphere orbits around you at close range with erratic speed changes. Reactive tracking.',
    weapon: 'beam', score: 'damage', targets: { count: 1, radius: 0.35, hp: Infinity },
    spawn: { type: 'fixed', pos: [0, 2.2, -6] },
    move: { type: 'orbit', dist: 6, yawSpeed: [25, 75], pitchSpeed: [-15, 15], pitch: [-8, 30], change: [0.3, 1.0] },
  },

  {
    id: 'vstrafe', bench: 8500, name: 'Vertical Strafes', cat: 'Tracking',
    desc: 'A sphere that mostly moves up and down. Vertical tracking is the weak spot for most players.',
    weapon: 'beam', score: 'damage', targets: { count: 1, radius: 0.5, hp: Infinity },
    spawn: { type: 'fixed', pos: [0, 3, -11] },
    move: { type: 'air', speed: [2, 4.5], turn: [0.35, 1.0], accel: 6, dir: [0.25, 1, 0], box: { x: [-1.5, 1.5], y: [0.8, 6.5], z: [-11, -11] } },
  },
  {
    id: 'smoothsphere', bench: 7000, name: 'Smoothsphere', cat: 'Tracking',
    desc: 'A small sphere orbits close around you, faster than Whisphere but with smoother turns. Keep the beam on it.',
    weapon: 'beam', score: 'damage', targets: { count: 1, radius: 0.3, hp: Infinity },
    spawn: { type: 'fixed', pos: [0, 2.2, -5] },
    move: { type: 'orbit', dist: 5, yawSpeed: [40, 95], pitchSpeed: [-10, 10], pitch: [-5, 25], change: [0.6, 1.4] },
  },

  {
    id: 'spraywall', bench: 14000, name: 'Spray Control', cat: 'Tracking',
    desc: 'Hold fire on a bot 12 m away with a Vandal-style spray (25 rounds, then a 2.5 s reload). The spray climbs, then drifts sideways: pull down and against the drift to keep bullets on the head.',
    tip: 'Hold fire and pull your mouse down as the spray climbs. The pattern is Vandal-style, not an exact copy.',
    weapon: 'vandalSpray', score: 'damage', targets: { count: 1, kind: 'bot', hp: Infinity },
    spawn: { type: 'fixed', pos: [0, 0, -12] },
  },

  // ------------------------------------------------------------ target switching
  {
    id: 'targetswitch', bench: 12000, name: 'Target Switch', cat: 'Switching',
    desc: 'Three strafing targets with health. Melt one, snap to the next — beam weapon.',
    weapon: 'beam', score: 'damage', killScore: 100, targets: { count: 3, radius: 0.45, hp: 300 },
    spawn: { type: 'wall', dist: 12, w: 14, h: 4, y: 0.6 },
    move: { type: 'strafe', speed: [1.5, 4], change: [0.4, 1.2], vy: [-0.6, 0.6], x: [-8, 8], y: [0.6, 3.6], accel: 8 },
  },
  {
    id: 'switchbots', bench: 11000, name: 'Switch Bots', cat: 'Switching',
    desc: 'Three bots strafing at different distances. Track each one down, then switch.',
    weapon: 'beam', score: 'damage', killScore: 100, targets: { count: 3, kind: 'bot', hp: 400 },
    spawn: { type: 'ground', dist: [9, 18], x: [-8, 8] },
    move: { type: 'strafe', speed: [2.5, 5], change: [0.4, 1.2], x: [-10, 10], accel: 10 },
  },
  {
    id: 'clickswitch', bench: 9000, name: 'Click Switch', cat: 'Switching',
    desc: 'Moving targets that take three clicks each. Stay on target for the follow-up shots, then switch.',
    weapon: 'click', targets: { count: 3, radius: 0.4, hp: 3 },
    spawn: { type: 'wall', dist: 12, w: 12, h: 4, y: 0.6 },
    move: { type: 'bounce', speed: [1.2, 2.6], w: 12, h: 4, y: 0.6, turn: [0.6, 1.6] },
  },
  {
    id: 'phantom', bench: 12000, name: 'Phantom Spray', cat: 'Switching',
    desc: 'Three bots strafing at mid range. Hold fire with a Phantom-rate spray (11 rounds a second) and keep it on the heads as you switch.',
    weapon: 'phantom', targets: { count: 3, kind: 'bot', hp: 150 }, respawnDelay: 0.4, headBonus: 25,
    spawn: { type: 'ground', dist: [10, 16], x: [-8, 8] },
    move: { type: 'strafe', speed: [2.5, 4.5], change: [0.3, 1.0], x: [-10, 10], accel: 12 },
  },
  {
    id: 'squad', bench: 20000, name: 'Bot Squad', cat: 'Switching',
    desc: 'Five bots spread across the range at different depths. One-tap the whole squad before the next wave spawns.',
    weapon: 'vandal', targets: { count: 5, kind: 'bot', hp: 150 }, respawn: 'wave', respawnDelay: 0.3, headBonus: 50,
    spawn: { type: 'ground', dist: [9, 24], x: [-12, 12] },
    move: { type: 'strafe', speed: [0.8, 2], change: [0.6, 1.5], x: [-14, 14], accel: 8 },
  },
  {
    id: 'spraytransfer', bench: 8000, name: 'Spray Transfer', cat: 'Switching',
    desc: 'Three bots strafing slowly. Spray one down, then drag the spray onto the next without letting go; the recoil keeps climbing as you transfer.',
    tip: 'Keep holding fire between bots, and keep pulling down while you move to the next one.',
    weapon: 'vandalSpray', targets: { count: 3, kind: 'bot', hp: 150 }, respawnDelay: 0.5, headBonus: 25,
    spawn: { type: 'ground', dist: [9, 15], x: [-6, 6] },
    move: { type: 'strafe', speed: [1, 2.2], change: [0.6, 1.4], x: [-8, 8], accel: 8 },
  },
];

window.PLAYLISTS = [
  { id: 'benchmark', benchmark: true, name: 'Aim Benchmark', desc: 'Seven scenarios across every skill, always on Normal at your real sensitivity. Finish it for one overall rank plus a rank per category — retake it every week or two to measure progress.', items: ['1w6ts', 'microshot', 'pasu', 'reflex', 'smoothbot', 'whisphere', 'targetswitch'] },
  { id: 'valwarm', name: 'Valorant Warmup', desc: 'Five minutes before ranked: micro corrections, clicking, one-taps, reaction and tracking.', items: ['microshot', '1w6ts', 'valbots', 'reflex', 'smoothbot'] },
  { id: 'clicking', name: 'Clicking Fundamentals', desc: 'Static clicking from speed to precision.', items: ['tilefrenzy', '1w6ts', 'sixshot', 'wide3', 'microshot'] },
  { id: 'dynamic', name: 'Dynamic Clicking', desc: 'Moving targets you have to read before you click.', items: ['pasu', 'pasumicro', 'popcorn', 'bounce180', 'valbots'] },
  { id: 'tracking', name: 'Tracking Fundamentals', desc: 'Smooth, reactive and 3D tracking.', items: ['smoothbot', 'cls', 'air', 'groundplaza', 'whisphere'] },
  { id: 'switching', name: 'Target Switching', desc: 'Kill, switch, repeat.', items: ['targetswitch', 'switchbots', 'clickswitch'] },
  { id: 'headshot', name: 'Headshot Discipline', desc: 'Crosshair placement and one-taps — the Valorant essentials.', items: ['floatheads', 'microshot', 'valbots', 'peek', 'jiggle'] },
  { id: 'duels', name: 'Valorant Duels', desc: 'Gunfight practice with real Valorant damage: Sheriff, Vandal, Operator and Phantom.', items: ['sheriff', 'closerush', 'wideswing', 'operator', 'phantom'] },
  { id: 'fundamentals', name: 'Valorant Fundamentals', desc: 'The skills guides rank highest: crosshair placement, counter-strafing, first-shot accuracy and spray control.', items: ['placement', 'counterstrafe', 'shootingtest', 'spraywall', 'offangles'] },
];
