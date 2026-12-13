// TIDELEDGER — a five-day fishing season in a living lagoon.
// Hook: the tide, weather and hour keep rewriting which of 24 species bite, where, and what
// the market pays — so every cast is a read of the water, not a coin flip.
// Systems: power/angle casting, a jigged lure worked through four depth zones, a five-bait
// counter wheel against species diets, a tension-and-surge reel fight, tide/weather/hour
// cycles that move fish and prices, market contracts, a sell-and-upgrade shop, a 24-species
// catch ledger, combo streaks, and a five-day season with a coin goal and final rank.
// Keyboard + mouse, offline, no assets: every fish, wave and coin is drawn in code.

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const statusEl = document.getElementById('status');
const W = 1280, H = 720;
const WATER_Y = 252;            // surface line
const FLOOR_Y = 688;            // seabed
const PIER_X = 292;             // angler stands here, clear of the left HUD rail
const ROD_TIP = { x: 372, y: 148 };
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

// ---------- deterministic rng (seeded so screenshots stage identically) ----------
let seed = (parseInt(params.get('seed') || '7', 10) || 7) >>> 0;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }
function ri(a, b) { return Math.floor(rr(a, b + 1)); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

// ---------- the 24 species: zone, diet (bait index), rarity, price, colours, behaviour ----------
const BAITS = [
  { name: 'Worm', icon: '🪱', col: '#e58e7a', desc: 'shallows staple' },
  { name: 'Shrimp', icon: '🦐', col: '#f2a65a', desc: 'kelp & reef' },
  { name: 'Crab', icon: '🦀', col: '#e4572e', desc: 'bottom feeders' },
  { name: 'Squid', icon: '🦑', col: '#c77dbb', desc: 'deep hunters' },
  { name: 'Glowfly', icon: '✨', col: '#ffe66d', desc: 'night & abyss' },
];
const ZONES = [
  { name: 'Shallows', y0: 268, y1: 356, col: 'rgba(64,190,205,0.16)' },
  { name: 'Kelp Beds', y0: 356, y1: 468, col: 'rgba(38,150,140,0.16)' },
  { name: 'Coral Reef', y0: 468, y1: 584, col: 'rgba(24,96,140,0.20)' },
  { name: 'The Abyss', y0: 584, y1: 684, col: 'rgba(8,34,72,0.34)' },
];
// [name, zone, bait, rarity(0 common..3 legendary), base price, kg range, body, belly, pattern, behaviour]
const SPECIES = [
  ['Silver Sprat', 0, 0, 0, 6, [0.1, 0.4], '#b8d4de', '#eef7f9', 'stripe', 'school'],
  ['Sun Perch', 0, 0, 0, 9, [0.2, 0.7], '#f2b544', '#ffe3a3', 'bars', 'curious'],
  ['Glass Minnow', 0, 4, 1, 16, [0.1, 0.3], '#a8e6e0', '#ffffff', 'plain', 'shy'],
  ['Reed Pike', 0, 1, 1, 22, [0.8, 2.2], '#5d8a4a', '#cfe3b0', 'spots', 'ambush'],
  ['Dawn Koi', 0, 0, 2, 55, [1.0, 3.0], '#f6f0e6', '#e8705a', 'patch', 'curious'],
  ['Brass Bream', 0, 2, 1, 19, [0.5, 1.4], '#c98f3d', '#f0d9a0', 'bars', 'school'],
  ['Kelp Cod', 1, 2, 0, 14, [0.6, 1.8], '#4a7a5c', '#b9d6ae', 'spots', 'bottom'],
  ['Emerald Wrasse', 1, 1, 1, 26, [0.4, 1.1], '#1fae8a', '#a9f0d4', 'stripe', 'curious'],
  ['Thornback Ray', 1, 2, 2, 68, [2.0, 5.5], '#7a6a8a', '#cbb8dd', 'spots', 'bottom'],
  ['Lantern Eel', 1, 4, 2, 74, [0.7, 1.9], '#3d5a80', '#ffe66d', 'glow', 'shy'],
  ['Mossback Turtlefish', 1, 0, 1, 30, [1.2, 3.4], '#6a8a4f', '#d9e6b8', 'patch', 'bottom'],
  ['Violet Grouper', 1, 3, 2, 82, [1.8, 4.6], '#7b4a9e', '#d3a6e8', 'spots', 'ambush'],
  ['Coral Trout', 2, 1, 1, 34, [0.9, 2.6], '#e4572e', '#ffb59a', 'spots', 'ambush'],
  ['Parrotfish', 2, 0, 1, 32, [0.8, 2.0], '#2ec4b6', '#ffe66d', 'bars', 'curious'],
  ['Crown Angelfish', 2, 4, 2, 96, [0.5, 1.3], '#f2c14e', '#3d5a80', 'bars', 'shy'],
  ['Reef Shark Pup', 2, 3, 2, 110, [3.0, 7.0], '#8aa5b5', '#e8f2f6', 'plain', 'hunter'],
  ['Amberjack', 2, 3, 1, 48, [2.2, 5.0], '#d98e4a', '#f6e3c2', 'stripe', 'hunter'],
  ['Moon Jellyfish', 2, 4, 2, 88, [0.3, 0.9], '#e8b4e0', '#ffffff', 'glow', 'drift'],
  ['Abyssal Gulper', 3, 3, 2, 130, [2.5, 6.5], '#2e3a5c', '#7a8ab5', 'plain', 'ambush'],
  ['Ghost Octopus', 3, 2, 2, 145, [1.5, 4.0], '#d8dee9', '#ffffff', 'spots', 'shy'],
  ['Viperfish', 3, 4, 2, 160, [0.6, 1.6], '#2e4a72', '#9ad1ff', 'glow', 'hunter'],
  ['Golden Arowana', 3, 4, 3, 320, [1.8, 4.2], '#e8b93d', '#fff0b3', 'stripe', 'shy'],
  ['Leviathan Fry', 3, 3, 3, 420, [6.0, 12.0], '#1d7a9e', '#a8e6d8', 'patch', 'hunter'],
  ['The Tidekeeper', 3, 4, 3, 650, [4.0, 9.0], '#0e4d64', '#ffe66d', 'glow', 'hunter'],
].map((s, i) => ({ id: i, name: s[0], zone: s[1], bait: s[2], rarity: s[3], price: s[4], kg: s[5], body: s[6], belly: s[7], pattern: s[8], behaviour: s[9] }));
const RARITY = ['Common', 'Uncommon', 'Rare', 'Legendary'];
const RARITY_COL = ['#b8d4de', '#7fd4a8', '#c77dbb', '#ffe66d'];
const WEATHERS = [
  { name: 'Calm', icon: '☀', bite: 1.0, price: 1.0, note: 'steady bites' },
  { name: 'Breeze', icon: '🍃', bite: 1.15, price: 1.05, note: 'surface fish stir' },
  { name: 'Rain', icon: '🌧', bite: 1.3, price: 0.95, note: 'rain wakes the shallows' },
  { name: 'Storm', icon: '⛈', bite: 0.75, price: 1.35, note: 'few bites, fat prices' },
  { name: 'Fog', icon: '🌫', bite: 1.1, price: 1.15, note: 'shy fish grow bold' },
];
const PHASES = ['Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk', 'Night'];
const UPGRADES = [
  { key: 'rod', name: 'Rod', icon: '🎣', tiers: ['Bamboo', 'Glassfibre', 'Carbon', 'Tidewood', 'Leviathan'], desc: 'cast further, hook surer' },
  { key: 'line', name: 'Line', icon: '🧵', tiers: ['Twine', 'Nylon', 'Braided', 'Spider-silk', 'Moonthread'], desc: 'tension forgives more' },
  { key: 'reel', name: 'Reel', icon: '⚙', tiers: ['Hand-crank', 'Brass', 'Ball-bearing', 'Storm-gear', 'Clockwork'], desc: 'reel faster, tire fish' },
  { key: 'luck', name: 'Charm', icon: '🍀', tiers: ['Shell', 'Pearl', 'Coral', 'Star-pearl', 'Tidekeeper'], desc: 'rare fish notice you' },
];

// ---------- game state ----------
const G = {
  mode: 'title',            // title | aim | cast | lure | fight | shop | log | dayend | seasonend
  day: 1, dayTime: 0, dayLen: 180, coins: 40, earned: 0, goal: 1500,
  caught: 0, combo: 0, bestCombo: 0, escaped: 0, snapped: 0,
  bait: 0, baitCount: [14, 8, 6, 4, 3],
  gear: { rod: 0, line: 0, reel: 0, luck: 0 },
  hold: [],                 // fish in the hold, unsold: {sp, kg, value}
  ledger: new Array(24).fill(0), ledgerBest: new Array(24).fill(0),
  contracts: [], weather: WEATHERS[0], weatherT: 0, tide: 0.5,
  angle: -0.62, power: 0.55, charging: 0, chargeDir: 1,
  lure: null, fish: [], particles: [], floaters: [], bubbles: [],
  fight: null, biteT: 0, biteFish: null, banner: null, bannerT: 0,
  msg: '', msgT: 0, paused: false, muted: false, t: 0, shake: 0,
  lastCatch: null, dayEarned: 0, dayCaught: 0,
};
const keys = {};
let mouse = { x: 700, y: 300, down: false };

function phaseIdx() { return clamp(Math.floor((G.dayTime / G.dayLen) * 6), 0, 5); }
function phaseName() { return PHASES[phaseIdx()]; }
function isNight() { const p = phaseIdx(); return p === 5 || p === 0; }
function holdValue() { return G.hold.reduce((s, f) => s + f.value, 0); }
function say(m, t = 3) { G.msg = m; G.msgT = t; statusEl.textContent = m; }
function floater(x, y, text, col = '#ffe66d', size = 20) { G.floaters.push({ x, y, text, col, size, t: 0 }); }
function splash(x, y, n = 16, col = '#cfeef5') {
  for (let i = 0; i < n; i++) G.particles.push({ x, y, vx: rr(-90, 90), vy: rr(-170, -30), g: 420, t: 0, life: rr(0.35, 0.8), r: rr(1.5, 3.6), col });
}
function newContracts() {
  G.contracts = [];
  const used = new Set();
  for (let i = 0; i < 3; i++) {
    let sp; do { sp = pick(SPECIES.filter(s => s.rarity <= 2)); } while (used.has(sp.id));
    used.add(sp.id);
    const need = ri(1, 3);
    G.contracts.push({ sp: sp.id, need, got: 0, pay: Math.round(sp.price * need * rr(1.6, 2.2)), done: false });
  }
}
function spawnFish() {
  // keep ~26 fish alive, weighted by zone, hour, weather and tide
  while (G.fish.length < 26) {
    const night = isNight();
    let pool = SPECIES.filter(s => {
      if (s.rarity === 3 && rnd() > 0.05 + G.gear.luck * 0.03) return false;
      if (night && s.bait === 4) return rnd() < 0.9;
      if (!night && s.zone === 3) return rnd() < 0.75;
      return true;
    });
    if (!pool.length) pool = SPECIES;
    const sp = pick(pool);
    const z = ZONES[sp.zone];
    const dir = rnd() < 0.5 ? 1 : -1;
    G.fish.push({
      sp, x: rr(462, 1220), y: rr(z.y0 + 16, z.y1 - 14), dir,
      speed: rr(14, 34) * (sp.behaviour === 'hunter' ? 1.5 : 1),
      size: rr(0.75, 1.25) * (0.8 + sp.rarity * 0.16), phase: rr(0, 6.28),
      interest: 0, state: 'swim', vy: 0,
    });
  }
}
function resetDay() {
  G.dayTime = 0; G.dayEarned = 0; G.dayCaught = 0; G.fish = []; G.lure = null; G.fight = null;
  G.weather = pick(WEATHERS); G.weatherT = rr(38, 55); G.tide = rr(0.15, 0.85);
  newContracts(); spawnFish();
}
function resetSeason() {
  G.day = 1; G.coins = 40; G.earned = 0; G.caught = 0; G.combo = 0; G.bestCombo = 0;
  G.escaped = 0; G.snapped = 0; G.hold = []; G.bait = 0; G.baitCount = [14, 8, 6, 4, 3];
  G.gear = { rod: 0, line: 0, reel: 0, luck: 0 };
  G.ledger = new Array(24).fill(0); G.ledgerBest = new Array(24).fill(0);
  resetDay();
}

// ---------- audio: tiny synthesized blips, no files ----------
let AC = null, audioArmed = false;
addEventListener('pointerdown', () => { audioArmed = true; }, { once: true });
addEventListener('keydown', () => { audioArmed = true; }, { once: true });
function beep(f, d = 0.09, type = 'sine', v = 0.05) {
  if (G.muted || !audioArmed) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { /* audio is decoration */ }
}

// ---------- casting, lure, fight ----------
function castLure() {
  if (G.baitCount[G.bait] <= 0) { say(`Out of ${BAITS[G.bait].name}! Buy more in the market (B).`); beep(160, 0.15, 'square'); return; }
  G.baitCount[G.bait]--;
  const sp = 380 + G.power * 560 + G.gear.rod * 45;
  G.lure = { x: ROD_TIP.x, y: ROD_TIP.y, vx: Math.cos(G.angle) * sp, vy: Math.sin(G.angle) * sp, state: 'fly', jig: 0, sinkT: 0 };
  G.mode = 'cast'; beep(520, 0.08, 'triangle');
}
function startFight(f) {
  const sp = f.sp;
  G.fight = {
    fish: f, dist: clamp((f.x - PIER_X) / 8, 30, 92), tension: 34,
    stamina: 46 + sp.rarity * 30 + f.size * 22, maxStamina: 46 + sp.rarity * 30 + f.size * 22,
    surgeT: rr(1.6, 2.8), surging: 0, warn: 0, dir: f.dir,
  };
  f.state = 'hooked';
  G.mode = 'fight'; G.biteFish = null; G.shake = 5;
  say(`Hooked: ${sp.name}! Hold SPACE / mouse to reel — ease off when it surges!`, 3.4);
  beep(880, 0.12, 'triangle', 0.07); setTimeout(() => beep(1174, 0.14, 'triangle', 0.07), 110);
}
function landFish() {
  const f = G.fight.fish, sp = f.sp;
  const kg = +(rr(sp.kg[0], sp.kg[1]) * f.size).toFixed(2);
  const sizeBonus = 0.75 + (kg - sp.kg[0]) / Math.max(0.01, (sp.kg[1] - sp.kg[0])) * 0.7;
  const value = Math.max(2, Math.round(sp.price * sizeBonus * G.weather.price * (1 + G.combo * 0.04)));
  G.hold.push({ sp: sp.id, kg, value });
  G.caught++; G.dayCaught++; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  G.ledger[sp.id]++; G.ledgerBest[sp.id] = Math.max(G.ledgerBest[sp.id], kg);
  G.lastCatch = { sp, kg, value };
  G.banner = { title: `${sp.name} landed!`, sub: `${kg} kg · ${RARITY[sp.rarity]} · worth ${value} coins · combo x${G.combo}`, col: RARITY_COL[sp.rarity] };
  G.bannerT = 3.2;
  for (const c of G.contracts) {
    if (!c.done && c.sp === sp.id) {
      c.got++;
      if (c.got >= c.need) { c.done = true; G.coins += c.pay; G.earned += c.pay; G.dayEarned += c.pay; floater(640, 150, `Contract paid +${c.pay} coins`, '#7fd4a8', 24); }
    }
  }
  splash(PIER_X + 60, WATER_Y, 26);
  floater(PIER_X + 90, WATER_Y - 46, `+${value}c in hold`, '#ffe66d', 22);
  G.fish = G.fish.filter(x => x !== f);
  G.fight = null; G.lure = null; G.mode = 'aim';
  say(`${sp.name} (${kg} kg) in the hold. Sell at the market (B) before the day ends.`);
  beep(784, 0.12, 'triangle', 0.07); setTimeout(() => beep(1046, 0.16, 'triangle', 0.07), 120);
  spawnFish();
}
function loseFish(why) {
  if (G.fight) { G.fight.fish.state = 'swim'; G.fight.fish.interest = 0; }
  G.combo = 0; G.fight = null; G.lure = null; G.mode = 'aim';
  if (why === 'snap') { G.snapped++; say('The line snapped! Reel in bursts and rest through surges.'); }
  else { G.escaped++; say('It shook the hook and vanished into the kelp.'); }
  beep(196, 0.25, 'sawtooth', 0.04);
}
function sellAll() {
  const v = holdValue(); if (!v) { say('Hold is empty — catch something first.'); return 0; }
  G.coins += v; G.earned += v; G.dayEarned += v; G.hold = [];
  floater(640, 150, `Sold the hold for ${v} coins`, '#ffe66d', 26);
  say(`Sold everything for ${v} coins. Season earnings ${G.earned} / ${G.goal}.`);
  beep(988, 0.12, 'triangle', 0.06); setTimeout(() => beep(1318, 0.18, 'triangle', 0.06), 110);
  return v;
}
function upgradeCost(key) { const lvl = G.gear[key]; return lvl >= 4 ? null : [60, 140, 300, 560][lvl]; }
function buyUpgrade(key) {
  const c = upgradeCost(key);
  if (c === null) { say('Already the finest tier.'); return; }
  if (G.coins < c) { say(`Need ${c} coins — sell the hold or fill a contract.`); beep(160, 0.12, 'square'); return; }
  G.coins -= c; G.gear[key]++;
  const u = UPGRADES.find(x => x.key === key);
  say(`${u.name} upgraded: ${u.tiers[G.gear[key]]}.`);
  beep(1174, 0.14, 'triangle', 0.07);
}
function buyBait(i) {
  const cost = [4, 7, 10, 14, 18][i] * 5;
  if (G.coins < cost) { say(`Need ${cost} coins for 5 ${BAITS[i].name}.`); return; }
  G.coins -= cost; G.baitCount[i] += 5; say(`+5 ${BAITS[i].name} bait.`);
  beep(988, 0.1, 'triangle', 0.06);
}

function update(dt) {
  G.t += dt;
  if (G.bannerT > 0) G.bannerT -= dt;
  if (G.msgT > 0) G.msgT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
  for (const p of G.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  G.particles = G.particles.filter(p => p.t < p.life);
  for (const f of G.floaters) { f.t += dt; f.y -= 34 * dt; }
  G.floaters = G.floaters.filter(f => f.t < 1.9);
  if (rnd() < dt * 6) G.bubbles.push({ x: rr(280, 1240), y: FLOOR_Y - rr(0, 30), r: rr(1.5, 4), t: 0 });
  for (const b of G.bubbles) { b.t += dt; b.y -= (16 + b.r * 5) * dt; b.x += Math.sin(G.t * 3 + b.r * 9) * 8 * dt; }
  G.bubbles = G.bubbles.filter(b => b.y > WATER_Y + 6);
  if (G.paused || G.mode === 'title' || G.mode === 'shop' || G.mode === 'log' || G.mode === 'dayend' || G.mode === 'seasonend') {
    updateFish(dt, true); return;
  }
  // the day clock, weather and tide
  G.dayTime += dt;
  G.tide = 0.5 + 0.5 * Math.sin((G.dayTime / G.dayLen) * Math.PI * 2 - 1.2);
  G.weatherT -= dt;
  if (G.weatherT <= 0) {
    G.weather = pick(WEATHERS); G.weatherT = rr(38, 55);
    say(`${G.weather.icon} Weather turns: ${G.weather.name} — ${G.weather.note}. Prices x${G.weather.price}.`, 4);
  }
  if (G.dayTime >= G.dayLen) { endDay(); return; }
  updateFish(dt, false);

  if (G.mode === 'aim') {
    if (keys.ArrowUp) G.angle = clamp(G.angle - dt * 0.9, -1.25, -0.12);
    if (keys.ArrowDown) G.angle = clamp(G.angle + dt * 0.9, -1.25, -0.12);
    if (keys.ArrowLeft) G.power = clamp(G.power - dt * 0.7, 0.12, 1);
    if (keys.ArrowRight) G.power = clamp(G.power + dt * 0.7, 0.12, 1);
    if (G.charging) {
      G.power += G.chargeDir * dt * 1.15;
      if (G.power >= 1) { G.power = 1; G.chargeDir = -1; }
      if (G.power <= 0.12) { G.power = 0.12; G.chargeDir = 1; }
    }
  }
  if (G.mode === 'cast' && G.lure) {
    const L = G.lure;
    L.vy += 640 * dt; L.x += L.vx * dt; L.y += L.vy * dt;
    if (L.y >= WATER_Y && L.vy > 0) {
      L.y = WATER_Y + 4; L.state = 'sink'; G.mode = 'lure';
      splash(L.x, WATER_Y, 18); beep(392, 0.09, 'sine', 0.05);
      say('Lure in the water. W/S work the depth, tap SPACE to jig, A/D nudge.');
    }
    if (L.x > 1260) { G.lure = null; G.mode = 'aim'; say('Cast sailed past the lagoon. Ease the power.'); }
  }
  if (G.mode === 'lure' && G.lure) updateLure(dt);
  if (G.mode === 'fight' && G.fight) updateFight(dt);
}
function endDay() {
  const sold = holdValue();
  if (sold) { G.coins += sold; G.earned += sold; G.dayEarned += sold; G.hold = []; }
  G.lure = null; G.fight = null;
  G.mode = G.day >= 5 ? 'seasonend' : 'dayend';
  say(G.mode === 'seasonend' ? 'The season closes.' : `Day ${G.day} ends — the market bought the hold for ${sold} coins.`);
}
function updateFish(dt, idle) {
  for (const f of G.fish) {
    f.phase += dt * (2.2 + f.speed * 0.05);
    if (f.state === 'hooked') continue;
    const z = ZONES[f.sp.zone];
    let vx = f.dir * f.speed;
    // behaviour flavours
    if (f.sp.behaviour === 'school') f.y += Math.sin(f.phase * 0.7) * 9 * dt;
    if (f.sp.behaviour === 'drift') { vx *= 0.35; f.y += Math.sin(f.phase * 0.5) * 14 * dt; }
    if (f.sp.behaviour === 'bottom') f.y = lerp(f.y, z.y1 - 18, dt * 0.5);
    // interest in the lure: right zone, right bait, jigging, hour and weather
    if (!idle && G.mode === 'lure' && G.lure && !G.biteFish) {
      const dx = G.lure.x - f.x, dy = G.lure.y - f.y, d = Math.hypot(dx, dy);
      const baitMatch = f.sp.bait === G.bait;
      const sense = (baitMatch ? 190 : 78) + G.gear.luck * 14 + (G.lure.jig > 0 ? 55 : 0);
      if (d < sense) {
        const appetite = (baitMatch ? 1 : 0.16) * G.weather.bite * (isNight() && f.sp.bait === 4 ? 1.5 : 1)
          * (f.sp.behaviour === 'shy' ? 0.55 : f.sp.behaviour === 'hunter' || f.sp.behaviour === 'ambush' ? 1.35 : 1)
          * (1 - f.sp.rarity * 0.16);
        f.interest += dt * appetite * (1.25 - d / sense);
        vx = (dx / Math.max(1, d)) * f.speed * 2.1;
        f.y += clamp(dy, -1, 1) * f.speed * 1.15 * dt;
        f.dir = dx >= 0 ? 1 : -1;
        if (f.interest > 1 && d < 46) {
          G.biteFish = f; G.biteT = 0.95 - f.sp.rarity * 0.1;
          say('❗ BITE — press SPACE or click NOW to set the hook!', 1.2);
          beep(1568, 0.1, 'square', 0.05); splash(G.lure.x, WATER_Y, 8);
        }
      } else f.interest = Math.max(0, f.interest - dt * 0.25);
    } else f.interest = Math.max(0, f.interest - dt * 0.4);
    f.x += vx * dt;
    f.y = clamp(f.y, z.y0 + 12, z.y1 - 10);
    if (f.x < 438) { f.x = 438; f.dir = 1; }
    if (f.x > 1246) { f.x = 1246; f.dir = -1; }
  }
  if (G.biteFish && G.mode === 'lure') {
    G.biteT -= dt;
    if (G.biteT <= 0) { G.biteFish.interest = 0; G.biteFish = null; G.combo = 0; say('Too slow — it spat the bait. Combo lost.'); }
  }
}
function updateLure(dt) {
  const L = G.lure;
  if (L.jig > 0) L.jig -= dt;
  const sink = 46 - G.tide * 14;
  L.y += sink * dt;
  if (keys.KeyW || keys.ArrowUp) L.y -= 150 * dt;
  if (keys.KeyS || keys.ArrowDown) L.y += 130 * dt;
  if (keys.KeyA || keys.ArrowLeft) L.x -= 105 * dt;
  if (keys.KeyD || keys.ArrowRight) L.x += 105 * dt;
  L.x += Math.sin(G.t * 1.7) * 7 * dt;
  L.x = clamp(L.x, 420, 1252); L.y = clamp(L.y, WATER_Y + 14, FLOOR_Y - 8);
  L.sinkT += dt;
  if (L.sinkT > 26) { G.lure = null; G.mode = 'aim'; say('The bait went soggy. Cast again.'); }
}
function updateFight(dt) {
  const F = G.fight, f = F.fish, sp = f.sp;
  const reeling = keys.Space || mouse.down;
  F.surgeT -= dt;
  if (F.surgeT <= 0 && F.surging <= 0 && F.warn <= 0) { F.warn = 0.65; }
  if (F.warn > 0) { F.warn -= dt; if (F.warn <= 0) { F.surging = rr(0.8, 1.4); F.surgeT = rr(1.7, 3.0) - sp.rarity * 0.25; G.shake = 4; splash(f.x, WATER_Y, 12); } }
  if (F.surging > 0) F.surging -= dt;
  const strength = 0.55 + sp.rarity * 0.34 + f.size * 0.3;
  if (reeling) {
    const reelRate = (7.5 + G.gear.reel * 1.7) * (F.surging > 0 ? 0.34 : 1);
    F.dist -= reelRate * dt;
    F.tension += (F.surging > 0 ? 46 : 17) * strength * dt * (1 - G.gear.line * 0.09);
    F.stamina -= (5.5 + G.gear.reel * 1.5) * dt;
  } else {
    F.tension -= 30 * dt;
    F.dist += (F.surging > 0 ? 6.5 : 1.6) * strength * dt;
    F.stamina -= 1.1 * dt;
  }
  if (F.surging > 0) F.tension += 13 * strength * dt;
  F.tension = clamp(F.tension, 0, 112);
  F.dist = clamp(F.dist, 0, 110);
  // the hooked fish thrashes at the end of the line
  const targetX = PIER_X + 80 + F.dist * 7.4;
  f.x = lerp(f.x, clamp(targetX, 460, 1230), dt * 3.2);
  f.y = lerp(f.y, clamp(ZONES[sp.zone].y0 + 44 + Math.sin(G.t * 5) * 26, WATER_Y + 30, FLOOR_Y - 26), dt * 2.4);
  f.dir = F.surging > 0 ? 1 : -1;
  if (G.lure) { G.lure.x = f.x + 30 * f.size * f.dir; G.lure.y = f.y + 3; } // hook in the mouth
  if (rnd() < dt * 9) splash(f.x, WATER_Y, 4);
  if (F.tension >= 100) { loseFish('snap'); return; }
  if (F.dist <= 0 || F.stamina <= 0) { landFish(); return; }
  if (F.dist >= 108) { loseFish('escape'); return; }
}

// ---------- drawing helpers ----------
function rr2(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(x, y, w, h, fill = 'rgba(6,34,46,0.95)', stroke = 'rgba(127,212,193,0.55)') {
  rr2(x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(s, x, y, size = 15, col = '#eaf6f8', align = 'left', bold = false) {
  ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = col;
  ctx.fillText(s, x, y);
}
function bar(x, y, w, h, frac, col, back = 'rgba(255,255,255,0.16)') {
  rr2(x, y, w, h, h / 2); ctx.fillStyle = back; ctx.fill();
  if (frac > 0) { rr2(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fillStyle = col; ctx.fill(); }
}
const SKIES = [
  ['#2e4a7a', '#e8907a', '#ffd9a0'], ['#3d7ab5', '#8ec9e8', '#dff3f9'], ['#2f7fc4', '#7ec8ee', '#eaf8fd'],
  ['#3d84b8', '#a8d4e8', '#fdf0d5'], ['#4a3a72', '#e8705a', '#ffc98a'], ['#0b1d3a', '#16324f', '#2e5a72'],
];
function drawScene() {
  const ph = phaseIdx(), sky = SKIES[ph];
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, sky[0]); g.addColorStop(0.62, sky[1]); g.addColorStop(1, sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);
  // sun / moon travelling the day arc
  const sunT = (G.dayTime / G.dayLen);
  const sx = 180 + sunT * 920, sy = 196 - Math.sin(sunT * Math.PI) * 138;
  if (ph === 5) {
    ctx.fillStyle = '#f4f1de'; ctx.beginPath(); ctx.arc(1080, 66, 25, 0, 6.29); ctx.fill();
    ctx.fillStyle = sky[0]; ctx.beginPath(); ctx.arc(1093, 58, 21, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) { const x = (i * 173) % W, y = (i * 67) % 190; ctx.fillRect(x, y, 2, 2); }
  } else {
    const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 74);
    sg.addColorStop(0, 'rgba(255,240,190,0.95)'); sg.addColorStop(0.35, 'rgba(255,214,140,0.55)'); sg.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 74, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sx, sy, 24, 0, 6.29); ctx.fill();
  }
  // clouds + birds
  ctx.fillStyle = ph === 5 ? 'rgba(30,50,80,0.8)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + G.t * (5 + i)) % 1420) - 90, cy = 34 + (i % 3) * 34;
    for (const [dx, dy, r] of [[0, 0, 26], [30, 5, 20], [-30, 6, 18], [8, -10, 18]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, 6.29); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(20,40,60,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 311 + G.t * 26) % 1400) - 60, by = 58 + (i % 3) * 26 + Math.sin(G.t * 2 + i) * 5;
    const flap = Math.sin(G.t * 7 + i * 2) * 5;
    ctx.beginPath(); ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx + 1, by);
    ctx.quadraticCurveTo(bx + 3, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  // far headlands + lighthouse
  ctx.fillStyle = ph === 5 ? '#12283f' : '#4a7a8a';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 196); ctx.lineTo(190, 150); ctx.lineTo(430, 204); ctx.lineTo(640, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ph === 5 ? '#0d2036' : '#3a6a7d';
  ctx.beginPath(); ctx.moveTo(W, WATER_Y); ctx.lineTo(W, 176); ctx.lineTo(1090, 138); ctx.lineTo(880, 198); ctx.lineTo(760, WATER_Y); ctx.closePath(); ctx.fill();
  // lighthouse on the right rocks
  ctx.fillStyle = '#5a4a42'; ctx.beginPath(); ctx.moveTo(1136, WATER_Y); ctx.lineTo(1164, 214); ctx.lineTo(1218, 214); ctx.lineTo(1246, WATER_Y); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e4572e' : '#f6f0e6'; ctx.fillRect(1176, 138 + i * 20, 30, 20); }
  ctx.fillStyle = '#243447'; ctx.fillRect(1171, 124, 40, 15);
  const lampOn = ph >= 4 || ph === 0;
  ctx.fillStyle = lampOn ? '#ffe66d' : '#b8d4de'; ctx.fillRect(1182, 127, 18, 9);
  if (lampOn) {
    const sweep = Math.sin(G.t * 0.7) * 0.5;
    ctx.fillStyle = 'rgba(255,230,109,0.16)';
    ctx.beginPath(); ctx.moveTo(1191, 131); ctx.lineTo(1191 - 330, 131 + 90 + sweep * 120); ctx.lineTo(1191 - 330, 131 + 170 + sweep * 120); ctx.closePath(); ctx.fill();
  }
  drawWater();
  drawPier();
}
function drawWater() {
  const ph = phaseIdx();
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  const tops = ['#2e8aa8', '#35a8c4', '#2fa8d8', '#2e9ac4', '#2a6a96', '#123a56'];
  g.addColorStop(0, tops[ph]); g.addColorStop(0.45, '#14607e'); g.addColorStop(1, '#07263e');
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  for (const z of ZONES) { ctx.fillStyle = z.col; ctx.fillRect(386, z.y0, W - 386, z.y1 - z.y0); }
  // god rays
  ctx.fillStyle = 'rgba(255,246,200,0.07)';
  for (let i = 0; i < 7; i++) {
    const x = 330 + i * 138 + Math.sin(G.t * 0.4 + i) * 16;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 34, WATER_Y); ctx.lineTo(x + 96, 620); ctx.lineTo(x + 30, 620); ctx.closePath(); ctx.fill();
  }
  // depth ruler lines (labels are drawn over the fish in draw())
  for (const z of ZONES) {
    ctx.strokeStyle = 'rgba(220,244,248,0.20)'; ctx.setLineDash([5, 7]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(392, z.y1); ctx.lineTo(1258, z.y1); ctx.stroke(); ctx.setLineDash([]);
  }
  // seabed, coral, kelp, rocks
  ctx.fillStyle = '#8a7a5a'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, FLOOR_Y + Math.sin(x * 0.02) * 7);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a08a64';
  for (let i = 0; i < 26; i++) { const x = 260 + (i * 41) % 990; ctx.beginPath(); ctx.ellipse(x, FLOOR_Y + 12 + (i % 3) * 6, 15, 5, 0, 0, 6.29); ctx.fill(); }
  for (let i = 0; i < 12; i++) { // kelp
    const x = 330 + i * 82 + (i % 3) * 17, sway = Math.sin(G.t * 1.3 + i * 1.7) * 13;
    ctx.strokeStyle = i % 2 ? '#1f8a5c' : '#27ae7a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y + 6);
    ctx.quadraticCurveTo(x + sway, FLOOR_Y - 74, x + sway * 1.7, FLOOR_Y - 138 - (i % 4) * 22); ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(x + 9, FLOOR_Y + 6);
    ctx.quadraticCurveTo(x + 9 - sway, FLOOR_Y - 52, x + 9 - sway * 1.4, FLOOR_Y - 96 - (i % 3) * 18); ctx.stroke();
  }
  const coralCols = ['#e4572e', '#f2a65a', '#c77dbb', '#e86a92'];
  for (let i = 0; i < 9; i++) { // coral fans
    const x = 390 + i * 104, y = FLOOR_Y + 4, c = coralCols[i % 4];
    ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const a of [-0.65, -0.3, 0, 0.32, 0.66]) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * 34, y - Math.cos(a) * (30 + (i % 3) * 9)); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + Math.sin(a) * 34, y - Math.cos(a) * (30 + (i % 3) * 9), 4.4, 0, 6.29); ctx.fill();
    }
  }
  for (const b of G.bubbles) {
    ctx.strokeStyle = 'rgba(220,244,248,0.65)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.stroke();
  }
  // surface waves + sparkle
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4; ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.045 + G.t * 2.6) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 30; i++) {
    const x = (i * 149 + Math.sin(G.t * 2 + i) * 9 + W) % W;
    ctx.fillRect(x, WATER_Y + 5 + (i % 4) * 6, 9, 1.8);
  }
  if (G.weather.name === 'Rain' || G.weather.name === 'Storm') {
    ctx.strokeStyle = 'rgba(200,230,245,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 97 + G.t * 620) % (W + 60) - 30, y = (i * 61 + G.t * 900) % (WATER_Y + 40);
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
  }
  if (G.weather.name === 'Fog') { ctx.fillStyle = 'rgba(230,242,246,0.30)'; ctx.fillRect(0, 150, W, 130); }
}
function drawFish(f) {
  const sp = f.sp, s = f.size * (f.state === 'hooked' ? 1.18 : 1);
  const len = 44 * s, hgt = 19 * s;
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.dir, 1);
  // unmistakable silhouettes for the non-fish and the shark
  if (/Octopus|Jellyfish|Turtlefish|Ray|Eel|Shark/.test(sp.name)) {
    const wagS = Math.sin(f.phase * 2.4);
    if (sp.name.includes('Octopus')) {
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.ellipse(0, -hgt * 0.28, len * 0.3, hgt * 0.62, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = sp.body; ctx.lineWidth = 4.6 * s; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * len * 0.11, -hgt * 0.1);
        ctx.quadraticCurveTo(i * len * 0.16 + wagS * 4, hgt * 0.5, i * len * 0.2 + wagS * 7, hgt * 0.78); ctx.stroke();
      }
      ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len * 0.13, -hgt * 0.34, 2.4 * s, 0, 6.29); ctx.fill();
    } else if (sp.name.includes('Jellyfish')) {
      ctx.fillStyle = sp.body; ctx.globalAlpha = 0.88;
      ctx.beginPath(); ctx.ellipse(0, -hgt * 0.2, len * 0.34, hgt * 0.58, 0, Math.PI, 0); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = sp.body; ctx.lineWidth = 2.6 * s;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(i * len * 0.09, -hgt * 0.12);
        ctx.quadraticCurveTo(i * len * 0.11 + wagS * 5, hgt * 0.55, i * len * 0.08 - wagS * 4, hgt * 1.05); ctx.stroke();
      }
      ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(0, -hgt * 0.42, 3 * s, 0, 6.29); ctx.fill();
    } else if (sp.name.includes('Turtlefish')) {
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.ellipse(-len * 0.04, 0, len * 0.36, hgt * 0.52, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(10,40,25,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-len * 0.04, 0, len * 0.24, hgt * 0.34, 0, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-len * 0.28, 0); ctx.lineTo(len * 0.2, 0); ctx.stroke();
      ctx.fillStyle = sp.belly;
      ctx.beginPath(); ctx.arc(len * 0.42, -hgt * 0.08, hgt * 0.3, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(len * 0.16, hgt * 0.52, len * 0.16, hgt * 0.18, 0.7 + wagS * 0.2, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-len * 0.3, hgt * 0.5, len * 0.14, hgt * 0.16, -0.7 - wagS * 0.2, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len * 0.48, -hgt * 0.16, 2 * s, 0, 6.29); ctx.fill();
    } else if (sp.name.includes('Ray')) {
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.moveTo(len * 0.52, 0);
      ctx.quadraticCurveTo(0, -hgt * (0.95 + wagS * 0.18), -len * 0.4, 0);
      ctx.quadraticCurveTo(0, hgt * (0.95 - wagS * 0.18), len * 0.52, 0); ctx.fill();
      ctx.strokeStyle = sp.body; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(-len * 0.4, 0); ctx.quadraticCurveTo(-len * 0.75, wagS * 6, -len * 0.95, wagS * 10); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-len * 0.2 + i * len * 0.13, Math.sin(i * 2.1) * hgt * 0.3, 2.4, 0, 6.29); ctx.fill(); }
      ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, 2.2 * s, 0, 6.29); ctx.fill();
    } else if (sp.name.includes('Eel')) {
      ctx.strokeStyle = sp.body; ctx.lineWidth = hgt * 0.52; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-len * 0.62, wagS * 7);
      ctx.quadraticCurveTo(-len * 0.2, -wagS * 9, len * 0.18, wagS * 5);
      ctx.quadraticCurveTo(len * 0.4, -wagS * 4, len * 0.56, 0); ctx.stroke();
      ctx.fillStyle = '#ffe66d';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-len * 0.42 + i * len * 0.2, Math.sin(i * 1.8 + wagS) * 4, 2.6, 0, 6.29); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.5, -hgt * 0.16, 3 * s, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len * 0.52, -hgt * 0.16, 1.7 * s, 0, 6.29); ctx.fill();
    } else { // shark: pointed snout, tall dorsal, heterocercal tail, white belly
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.moveTo(-len * 0.4, 0);
      ctx.lineTo(-len * 0.74, -hgt * 0.95 + wagS * 6); ctx.lineTo(-len * 0.58, -hgt * 0.1);
      ctx.lineTo(-len * 0.68, hgt * 0.5 + wagS * 6); ctx.closePath(); ctx.fill();
      const sg2 = ctx.createLinearGradient(0, -hgt, 0, hgt);
      sg2.addColorStop(0, '#6a8a9e'); sg2.addColorStop(0.55, sp.body); sg2.addColorStop(0.78, sp.belly); sg2.addColorStop(1, sp.belly);
      ctx.fillStyle = sg2;
      ctx.beginPath(); ctx.moveTo(-len * 0.46, 0);
      ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.34, -hgt * 0.3);
      ctx.quadraticCurveTo(len * 0.56, -hgt * 0.08, len * 0.58, 0);
      ctx.quadraticCurveTo(len * 0.4, hgt * 0.42, -len * 0.05, hgt * 0.5);
      ctx.quadraticCurveTo(-len * 0.36, hgt * 0.34, -len * 0.46, 0); ctx.fill();
      ctx.fillStyle = '#5a7a8e';
      ctx.beginPath(); ctx.moveTo(-len * 0.08, -hgt * 0.48); ctx.quadraticCurveTo(len * 0.02, -hgt * 1.25, len * 0.16, -hgt * 0.42); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(len * 0.14, hgt * 0.3); ctx.quadraticCurveTo(len * 0.3, hgt * 0.95, len * 0.38, hgt * 0.28); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(10,30,45,0.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(len * (0.2 + i * 0.07), 0, hgt * 0.32, -1, 1); ctx.stroke(); }
      ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len * 0.42, -hgt * 0.16, 2.6 * s, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(10,30,45,0.7)';
      ctx.beginPath(); ctx.arc(len * 0.5, hgt * 0.14, 4.4 * s, 0.3, 2.4); ctx.stroke();
    }
    ctx.restore();
    if (f.interest > 0.35 && f.state !== 'hooked') text('?', f.x, f.y - 26, 17, '#ffe66d', 'center', true);
    return;
  }
  const wag = Math.sin(f.phase * 2.4) * 0.32;
  // tail
  ctx.fillStyle = sp.body;
  ctx.beginPath(); ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -hgt * 0.72 + wag * 9); ctx.lineTo(-len * 0.64, 0);
  ctx.lineTo(-len * 0.72, hgt * 0.72 + wag * 9); ctx.closePath(); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -hgt, 0, hgt);
  g.addColorStop(0, sp.body); g.addColorStop(0.62, sp.body); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, 6.29); ctx.fill();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.body; ctx.globalAlpha = 0.82;
  ctx.beginPath(); ctx.moveTo(-len * 0.16, -hgt * 0.42); ctx.quadraticCurveTo(len * 0.04, -hgt * 0.95, len * 0.2, -hgt * 0.4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(len * 0.08, hgt * 0.18); ctx.quadraticCurveTo(len * 0.24, hgt * 0.62, len * 0.3, hgt * 0.16); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  // pattern, clipped to the body
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, 6.29); ctx.clip();
  if (sp.pattern === 'bars') { ctx.fillStyle = 'rgba(10,30,45,0.42)'; for (let i = -1; i < 3; i++) ctx.fillRect(i * len * 0.2 - 3, -hgt / 2, 6.5, hgt); }
  if (sp.pattern === 'stripe') { ctx.fillStyle = sp.belly; ctx.fillRect(-len / 2, -2.4, len, 4.8); }
  if (sp.pattern === 'spots') { ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-len * 0.32 + i * len * 0.11, Math.sin(i * 2.3 + sp.id) * hgt * 0.26, 2.6, 0, 6.29); ctx.fill(); } }
  if (sp.pattern === 'patch') { ctx.fillStyle = sp.belly; ctx.beginPath(); ctx.ellipse(-len * 0.14, -hgt * 0.14, len * 0.2, hgt * 0.3, 0.4, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.ellipse(len * 0.2, hgt * 0.16, len * 0.15, hgt * 0.26, -0.3, 0, 6.29); ctx.fill(); }
  if (sp.pattern === 'glow') {
    ctx.fillStyle = '#ffe66d';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-len * 0.3 + i * len * 0.15, hgt * 0.18, 2.7, 0, 6.29); ctx.fill(); }
    ctx.strokeStyle = sp.body; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(len * 0.34, -hgt * 0.4); ctx.quadraticCurveTo(len * 0.52, -hgt * 0.95, len * 0.62, -hgt * 0.55); ctx.stroke();
    const lg = ctx.createRadialGradient(len * 0.62, -hgt * 0.55, 1, len * 0.62, -hgt * 0.55, 17);
    lg.addColorStop(0, 'rgba(255,230,109,0.9)'); lg.addColorStop(1, 'rgba(255,230,109,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(len * 0.62, -hgt * 0.55, 17, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(10,30,45,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.26, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, 3.6 * s, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, 1.9 * s, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,45,0.55)'; ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.1, 3.4 * s, 0.4, 2.2); ctx.stroke();
  ctx.restore();
  if (f.interest > 0.35 && f.state !== 'hooked') text('?', f.x, f.y - 26, 17, '#ffe66d', 'center', true);
}
function drawPier() {
  // pier deck + posts (deck runs out past the HUD rail so the angler is always visible)
  ctx.fillStyle = '#7a5a3d'; ctx.fillRect(0, 232, 372, 15);
  ctx.fillStyle = '#8f6c48';
  for (let x = 4; x < 372; x += 30) ctx.fillRect(x, 232, 26, 5);
  ctx.fillStyle = '#5f4630';
  for (const x of [26, 104, 182, 262, 344]) ctx.fillRect(x, 247, 13, 190);
  ctx.strokeStyle = '#5f4630'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(188, 340); ctx.lineTo(266, 268); ctx.moveTo(268, 344); ctx.lineTo(348, 270); ctx.stroke();
  // bucket of bait, crate with the latest catch, coiled rope
  ctx.fillStyle = '#c94f38'; ctx.beginPath(); ctx.moveTo(232, 232); ctx.lineTo(238, 206); ctx.lineTo(264, 206); ctx.lineTo(270, 232); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e58e7a'; ctx.beginPath(); ctx.ellipse(251, 206, 13, 4.5, 0, 0, 6.29); ctx.fill();
  text(BAITS[G.bait].icon, 251, 191, 19, '#fff', 'center');
  ctx.fillStyle = '#9a7648'; ctx.fillRect(330, 206, 40, 26);
  ctx.strokeStyle = '#6e5433'; ctx.lineWidth = 2.4; ctx.strokeRect(330, 206, 40, 26);
  ctx.beginPath(); ctx.moveTo(330, 206); ctx.lineTo(370, 232); ctx.moveTo(370, 206); ctx.lineTo(330, 232); ctx.stroke();
  if (G.hold.length) { const sp = SPECIES[G.hold[G.hold.length - 1].sp]; drawFish({ sp, x: 350, y: 201, dir: 1, size: 0.58, phase: G.t * 3, state: 'swim', interest: 0 }); }
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(272, 228, 15, 5.6, 0, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(272, 224, 10.5, 4.2, 0, 0, 6.29); ctx.stroke();
  // angler
  const ax = PIER_X, ay = 232, bob = Math.sin(G.t * 1.8) * 1.6;
  const fighting = G.mode === 'fight';
  const lean = fighting ? -7 : G.charging ? -4 : 0;
  ctx.strokeStyle = '#2e4a62'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 44 + bob); ctx.lineTo(ax - 13, ay); ctx.moveTo(ax, ay - 44 + bob); ctx.lineTo(ax + 15, ay); ctx.stroke();
  ctx.fillStyle = '#243447'; ctx.fillRect(ax - 21, ay - 4, 17, 6); ctx.fillRect(ax + 7, ay - 4, 18, 6); // boots
  ctx.fillStyle = '#e8a13d'; rr2(ax - 14 + lean * 0.4, ay - 88 + bob, 29, 48, 9); ctx.fill();       // oilskin coat
  ctx.fillStyle = '#c9842e'; ctx.fillRect(ax - 14 + lean * 0.4, ay - 56 + bob, 29, 7);
  ctx.fillStyle = '#f0c297'; ctx.beginPath(); ctx.arc(ax + 3 + lean * 0.5, ay - 100 + bob, 13, 0, 6.29); ctx.fill(); // head
  ctx.fillStyle = '#31556e'; ctx.beginPath(); ctx.ellipse(ax + 3 + lean * 0.5, ay - 110 + bob, 19, 6, 0, 0, 6.29); ctx.fill(); // sou'wester
  ctx.beginPath(); ctx.arc(ax + 3 + lean * 0.5, ay - 111 + bob, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#243447'; ctx.beginPath(); ctx.arc(ax + 11 + lean * 0.5, ay - 100 + bob, 2.1, 0, 6.29); ctx.fill();
  // arms to the rod grip; rod bends with tension / charge
  const grip = { x: ax + 26 + lean, y: ay - 66 + bob };
  const bend = fighting ? G.fight.tension / 100 * 34 : G.charging ? G.power * 16 : 4;
  const tip = { x: ROD_TIP.x + (fighting ? -bend * 0.4 : 0), y: ROD_TIP.y + bend };
  ctx.strokeStyle = '#e8a13d'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(ax + 10 + lean * 0.4, ay - 80 + bob); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#f0c297'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(grip.x - 6, grip.y + 3); ctx.lineTo(grip.x + 4, grip.y - 2); ctx.stroke();
  ctx.strokeStyle = '#5f4630'; ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(grip.x - 14, grip.y + 9);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 12 + bend * 0.4, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 8, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a6d14'; ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 8, 3, 0, 6.29); ctx.fill();
  return tip;
}
function drawLine(tip) {
  if (!G.lure) {
    if (G.mode === 'aim') { // dangling hook + cast preview arc
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + 4, tip.y + 44 + Math.sin(G.t * 2.2) * 3); ctx.stroke();
      drawLure(tip.x + 4, tip.y + 50 + Math.sin(G.t * 2.2) * 3);
      const sp = 380 + G.power * 560 + G.gear.rod * 45;
      let x = ROD_TIP.x, y = ROD_TIP.y, vx = Math.cos(G.angle) * sp, vy = Math.sin(G.angle) * sp;
      ctx.fillStyle = 'rgba(255,230,109,0.85)';
      for (let i = 0; i < 42; i++) {
        vy += 640 * 0.055; x += vx * 0.055; y += vy * 0.055;
        if (y > WATER_Y) { ctx.beginPath(); ctx.arc(x, WATER_Y, 9 + Math.sin(G.t * 5) * 2.4, 0, 6.29); ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 2.2; ctx.stroke(); break; }
        if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.29); ctx.fill(); }
      }
    }
    return;
  }
  const L = G.lure;
  ctx.strokeStyle = G.mode === 'fight' && G.fight.tension > 78 ? 'rgba(255,120,110,0.95)' : 'rgba(255,255,255,0.82)';
  ctx.lineWidth = G.mode === 'fight' ? 1.9 : 1.4;
  const sag = G.mode === 'fight' ? 4 : clamp((L.x - tip.x) * 0.06, 6, 46);
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + L.x) / 2, Math.max(tip.y, L.y) + sag, L.x, L.y); ctx.stroke();
  drawLure(L.x, L.y);
  if (G.biteFish && G.mode === 'lure') {
    text('❗', L.x, L.y - 34 + Math.sin(G.t * 16) * 3, 34, '#ffe66d', 'center', true);
    ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(L.x, WATER_Y, 16 + Math.sin(G.t * 14) * 4, 0, 6.29); ctx.stroke();
  }
}
function drawLure(x, y) {
  const b = BAITS[G.bait];
  ctx.fillStyle = b.col; ctx.beginPath(); ctx.ellipse(x, y, 7, 4.6, 0.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#dfe9ee'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x + 5, y + 6, 4.6, 0.2, 4.4); ctx.stroke();
  if (G.bait === 4) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 26);
    g.addColorStop(0, 'rgba(255,230,109,0.75)'); g.addColorStop(1, 'rgba(255,230,109,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.29); ctx.fill();
  }
}

// ---------- HUD + overlays ----------
function drawHUD() {
  const modal = ['title', 'shop', 'log', 'dayend', 'seasonend'].includes(G.mode);
  // top bar: day clock, phase, weather, tide, coins, hold, counted catch
  panel(10, 8, 1260, 46, 'rgba(6,34,46,0.985)');
  text(`DAY ${G.day} / 5`, 26, 31, 19, '#ffe66d', 'left', true);
  const clockFrac = G.dayTime / G.dayLen;
  bar(128, 25, 190, 13, clockFrac, '#f2a65a');
  text(`${phaseName()} · ${Math.max(0, Math.ceil(G.dayLen - G.dayTime))}s left`, 128, 47, 11.5, '#bfe0ea');
  text(`${G.weather.icon} ${G.weather.name}  prices x${G.weather.price}`, 338, 31, 16, '#eaf6f8', 'left', true);
  text('TIDE', 560, 22, 11, '#9fd4e2', 'left', true);
  bar(560, 30, 96, 11, G.tide, '#35b6d8');
  text(G.tide > 0.66 ? 'high — deep fish rise' : G.tide < 0.34 ? 'low — shallows crowd' : 'turning', 664, 36, 13, '#d8f0f8', 'left', true);
  text(`🪙 ${G.coins} coins`, 856, 31, 18, '#ffe66d', 'left', true);
  text(`season earnings ${G.earned} / ${G.goal} goal`, 856, 47, 11.5, '#d8f0f8');
  text(`🧺 hold ${G.hold.length} fish · ${holdValue()}c unsold`, 1032, 31, 15, '#eaf6f8', 'left', true);
  text(`🎣 caught ${G.caught} · combo x${G.combo} (+${G.combo * 4}% value)`, 1032, 47, 12, G.combo >= 3 ? '#ffe66d' : '#d8f0f8');
  if (modal) return; // modals own the screen: no half-cut HUD text behind them
  // left rail: bait wheel + contracts
  panel(10, 62, 216, 158);
  text('BAIT WHEEL  (1–5)', 22, 80, 13, '#9fd4e2', 'left', true);
  BAITS.forEach((b, i) => {
    const y = 104 + i * 23;
    if (i === G.bait) { rr2(16, y - 10, 204, 21, 7); ctx.fillStyle = 'rgba(255,230,109,0.20)'; ctx.fill(); ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 1.4; ctx.stroke(); }
    text(`${i + 1} ${b.icon} ${b.name}`, 24, y, 14.5, i === G.bait ? '#ffe66d' : '#eaf6f8', 'left', i === G.bait);
    text(`x${G.baitCount[i]}`, 212, y, 14, G.baitCount[i] ? '#bfe0ea' : '#ff8a7a', 'right', true);
  });
  panel(10, 228, 216, 116);
  text('📜 MARKET CONTRACTS', 22, 246, 13, '#9fd4e2', 'left', true);
  G.contracts.forEach((c, i) => {
    const sp = SPECIES[c.sp], y = 270 + i * 25;
    text(c.done ? '✅' : '▢', 24, y, 14, '#7fd4a8');
    text(`${sp.name} ${Math.min(c.got, c.need)}/${c.need}`, 46, y, 13.5, c.done ? '#7fd4a8' : '#eaf6f8');
    text(`${c.pay}c`, 214, y, 13.5, '#ffe66d', 'right', true);
  });
  // gear strip bottom-left
  panel(10, 656, 430, 54);
  UPGRADES.forEach((u, i) => {
    const x = 24 + i * 106;
    text(`${u.icon} ${u.name}`, x, 674, 12.5, '#9fd4e2', 'left', true);
    text(u.tiers[G.gear[u.key]], x, 694, 13, '#eaf6f8', 'left', true);
  });
  // controls hint bottom-right
  panel(838, 656, 432, 54);
  text('Mouse aim · hold+release cast · W/S depth · tap jig', 1054, 674, 13, '#eaf6f8', 'center');
  text('Hold reel, rest on surges · B market · L ledger · P pause', 1054, 694, 13, '#bfe0ea', 'center');
  // aim power meter
  if (G.mode === 'aim') {
    panel(452, 656, 372, 54);
    text('CAST POWER', 466, 674, 12, '#9fd4e2', 'left', true);
    bar(466, 686, 250, 13, G.power, G.power > 0.85 ? '#ff8a7a' : '#7fd4a8');
    text(`${Math.round(G.power * 100)}%`, 812, 693, 16, '#ffe66d', 'right', true);
    text(G.charging ? 'release to cast!' : 'hold SPACE / mouse to charge', 466, 662 + 4, 11.5, '#bfe0ea');
  }
  if (G.mode === 'lure' && G.lure) {
    const z = ZONES.findIndex(zz => G.lure.y >= zz.y0 && G.lure.y < zz.y1);
    panel(452, 656, 372, 54);
    text(`LURE DEPTH — ${z >= 0 ? ZONES[z].name : 'surface'}`, 466, 674, 13, '#9fd4e2', 'left', true);
    bar(466, 688, 250, 11, (G.lure.y - WATER_Y) / (FLOOR_Y - WATER_Y), '#35b6d8');
    text(`${Math.max(0, Math.ceil(26 - G.lure.sinkT))}s bait`, 812, 693, 14, '#ffe66d', 'right', true);
  }
  if (G.mode === 'fight' && G.fight) drawFightHUD();
  if (G.banner && G.bannerT > 0) {
    const a = clamp(G.bannerT / 0.5, 0, 1);
    ctx.globalAlpha = a;
    panel(390, 66, 500, 66, 'rgba(6,34,46,0.92)', G.banner.col);
    text(`🏆 ${G.banner.title}`, 640, 90, 25, G.banner.col, 'center', true);
    text(G.banner.sub, 640, 117, 15, '#eaf6f8', 'center');
    ctx.globalAlpha = 1;
  }
  if (G.msg && G.msgT > 0 && G.mode !== 'title' && G.mode !== 'fight') {
    panel(300, 606, 680, 38, 'rgba(6,34,46,0.86)');
    text(G.msg, 640, 625, 15.5, '#fdf6d8', 'center', true);
  }
  if (G.paused) { panel(490, 320, 300, 74); text('⏸ PAUSED — P to resume', 640, 357, 21, '#ffe66d', 'center', true); }
}
function drawFightHUD() {
  const F = G.fight, sp = F.fish.sp;
  panel(372, 544, 536, 104, 'rgba(6,34,46,0.96)', F.warn > 0 || F.surging > 0 ? '#ff8a7a' : 'rgba(127,212,193,0.6)');
  text(`🎣 ${sp.name} — ${RARITY[sp.rarity]}`, 392, 564, 16.5, RARITY_COL[sp.rarity], 'left', true);
  text(F.warn > 0 ? '⚠ SURGE INCOMING — ease off!' : F.surging > 0 ? '💥 SURGING — do not reel!' : (keys.Space || mouse.down) ? 'reeling…' : 'hold SPACE / mouse to reel', 888, 564, 14, F.warn > 0 || F.surging > 0 ? '#ff8a7a' : '#bfe0ea', 'right', true);
  text('TENSION', 392, 590, 11.5, '#9fd4e2', 'left', true);
  bar(462, 583, 300, 14, F.tension / 100, F.tension > 78 ? '#ff5a4a' : F.tension > 55 ? '#f2a65a' : '#7fd4a8');
  text(`${Math.round(F.tension)}%`, 888, 590, 15, F.tension > 78 ? '#ff8a7a' : '#eaf6f8', 'right', true);
  ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(462 + 300 * 0.86, 580); ctx.lineTo(462 + 300 * 0.86, 600); ctx.stroke();
  text('snap!', 462 + 300 * 0.86 + 5, 590, 11, '#ff8a7a', 'left', true);
  text('DISTANCE', 392, 614, 11.5, '#9fd4e2', 'left', true);
  bar(462, 607, 300, 12, F.dist / 110, '#35b6d8');
  text(`${Math.ceil(F.dist)}m`, 888, 614, 15, '#eaf6f8', 'right', true);
  text('STAMINA', 392, 636, 11.5, '#9fd4e2', 'left', true);
  bar(462, 630, 300, 10, F.stamina / F.maxStamina, '#c77dbb');
}
function drawTitle() {
  ctx.fillStyle = 'rgba(4,26,38,0.42)'; ctx.fillRect(0, 0, W, H);
  panel(238, 84, 804, 470, 'rgba(6,34,46,0.94)', '#ffe66d');
  text('🎣 TIDELEDGER', 640, 138, 58, '#ffe66d', 'center', true);
  text('a five-day fishing season in a living lagoon', 640, 178, 19, '#bfe0ea', 'center');
  text('The tide, weather and hour keep rewriting which fish bite — and what they pay.', 640, 206, 16.5, '#eaf6f8', 'center');
  const feats = [
    ['🌀 4 depth zones', 'shallows → kelp → reef → abyss'],
    ['🐟 24 species', 'diets, rarities, behaviours'],
    ['🪱 5-bait wheel', 'match the bait to the diet'],
    ['🧵 Tension fights', 'reel, rest, survive the surge'],
    ['🌦 Tide · weather · hour', 'move the fish and the prices'],
    ['📜 Contracts + market', 'sell, upgrade rod/line/reel/charm'],
  ];
  feats.forEach((f, i) => {
    const x = 300 + (i % 3) * 258, y = 252 + Math.floor(i / 3) * 74;
    panel(x - 8, y - 26, 242, 62, 'rgba(16,66,88,0.85)');
    text(f[0], x + 4, y - 8, 16.5, '#ffe66d', 'left', true);
    text(f[1], x + 4, y + 15, 12.5, '#bfe0ea');
  });
  // species parade
  [4, 7, 12, 14, 17, 21].forEach((id, i) => {
    drawFish({ sp: SPECIES[id], x: 356 + i * 114, y: 430 + Math.sin(G.t * 2 + i) * 5, dir: 1, size: 1.05, phase: G.t * 3 + i, state: 'swim', interest: 0 });
  });
  text(`Goal: earn ${G.goal} coins in 5 days. Fill the ledger, land a legend.`, 640, 472, 17, '#eaf6f8', 'center', true);
  const pulse = 0.75 + Math.sin(G.t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text('▶  CLICK or press ENTER to cast off', 640, 516, 23, '#7fd4a8', 'center', true);
  ctx.globalAlpha = 1;
}
function drawShop() {
  ctx.fillStyle = 'rgba(4,26,38,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(150, 66, 980, 588, 'rgba(6,34,46,0.97)', '#ffe66d');
  text('⚓ THE TIDE MARKET', 640, 102, 34, '#ffe66d', 'center', true);
  text(`${G.weather.icon} ${G.weather.name} — prices x${G.weather.price} · ${phaseName()}, Day ${G.day} · 🪙 ${G.coins} coins`, 640, 134, 16, '#bfe0ea', 'center');
  // hold / sell column
  panel(178, 156, 430, 300, 'rgba(16,66,88,0.8)');
  text(`🧺 HOLD — ${G.hold.length} fish, counted & weighed`, 198, 182, 16.5, '#9fd4e2', 'left', true);
  if (!G.hold.length) text('Empty. The lagoon is waiting.', 198, 216, 15, '#bfe0ea');
  G.hold.slice(-9).forEach((h, i) => {
    const sp = SPECIES[h.sp], y = 212 + i * 26;
    drawFish({ sp, x: 224, y, dir: 1, size: 0.52, phase: i * 2, state: 'swim', interest: 0 });
    text(`${sp.name}`, 262, y, 14.5, RARITY_COL[sp.rarity], 'left', true);
    text(`${h.kg} kg`, 452, y, 14, '#bfe0ea', 'right');
    text(`${h.value}c`, 588, y, 15, '#ffe66d', 'right', true);
  });
  rr2(198, 470 - 64, 390, 40, 10); ctx.fillStyle = G.hold.length ? '#2e8a5c' : 'rgba(255,255,255,0.12)'; ctx.fill();
  text(`SELL ALL — ${holdValue()} coins  [S]`, 393, 426, 18, '#ffffff', 'center', true);
  // contracts column
  panel(632, 156, 470, 128, 'rgba(16,66,88,0.8)');
  text('📜 CONTRACTS — bonus pay on completion', 652, 182, 16.5, '#9fd4e2', 'left', true);
  G.contracts.forEach((c, i) => {
    const sp = SPECIES[c.sp], y = 212 + i * 25;
    text(c.done ? '✅ paid' : `${Math.min(c.got, c.need)}/${c.need}`, 652, y, 14.5, c.done ? '#7fd4a8' : '#ffe66d', 'left', true);
    text(sp.name, 736, y, 15, '#eaf6f8', 'left', true);
    text(`+${c.pay}c`, 1082, y, 15, '#ffe66d', 'right', true);
  });
  // upgrades
  text('UPGRADES  [Q/W/E/R]', 652, 302, 15, '#9fd4e2', 'left', true);
  UPGRADES.forEach((u, i) => {
    const y = 328 + i * 34, c = upgradeCost(u.key);
    text(`${['Q', 'W', 'E', 'R'][i]} ${u.icon} ${u.name}: ${u.tiers[G.gear[u.key]]}`, 652, y, 15.5, '#eaf6f8', 'left', true);
    text(u.desc, 652, y + 16, 12.5, '#b8d8e4');
    text(c === null ? 'MAX' : `${c}c`, 1082, y, 16, c !== null && G.coins >= c ? '#7fd4a8' : '#ff8a7a', 'right', true);
    for (let p = 0; p < 5; p++) { ctx.fillStyle = p <= G.gear[u.key] ? '#ffe66d' : 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(1010 + p * 15, y + 15, 4.6, 0, 6.29); ctx.fill(); }
  });
  // bait shelf
  panel(178, 466, 924, 118, 'rgba(16,66,88,0.8)');
  text('BAIT SHELF — packs of 5  [1–5]', 198, 490, 15.5, '#9fd4e2', 'left', true);
  BAITS.forEach((b, i) => {
    const x = 198 + i * 182;
    panel(x, 506, 168, 62, 'rgba(6,34,46,0.75)', i === G.bait ? '#ffe66d' : 'rgba(127,212,193,0.4)');
    text(`${i + 1} ${b.icon} ${b.name}`, x + 12, 526, 15.5, '#eaf6f8', 'left', true);
    text(`${b.desc} · have x${G.baitCount[i]}`, x + 12, 547, 11.5, '#8fb8c8');
    text(`${[4, 7, 10, 14, 18][i] * 5}c`, x + 156, 526, 15, '#ffe66d', 'right', true);
  });
  text(`Day ${G.day} so far: ${G.dayCaught} fish caught · ${G.dayEarned}c banked today · hold worth ${holdValue()}c · season earnings ${G.earned} / ${G.goal}`, 640, 606, 15, '#fdf6d8', 'center', true);
  text('B / ESC — back to the pier', 640, 634, 16, '#bfe0ea', 'center', true);
}
function drawLog() {
  ctx.fillStyle = 'rgba(4,26,38,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(110, 54, 1060, 612, 'rgba(6,34,46,0.97)', '#7fd4c1');
  const found = G.ledger.filter(n => n > 0).length;
  text('📖 THE CATCH LEDGER', 640, 92, 32, '#7fd4c1', 'center', true);
  text(`${found} / 24 species recorded · ${G.caught} fish counted this season · best combo x${G.bestCombo} · ${G.escaped} escaped · ${G.snapped} lines snapped`, 640, 124, 15.5, '#bfe0ea', 'center');
  bar(390, 140, 500, 12, found / 24, '#7fd4c1');
  SPECIES.forEach((sp, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 138 + col * 172, y = 168 + row * 112;
    const known = G.ledger[i] > 0;
    panel(x, y, 160, 100, known ? 'rgba(16,66,88,0.88)' : 'rgba(10,30,42,0.85)', known ? RARITY_COL[sp.rarity] : 'rgba(140,170,185,0.35)');
    if (known) drawFish({ sp, x: x + 80, y: y + 32, dir: 1, size: 0.95, phase: i * 1.7, state: 'swim', interest: 0 });
    else text('? ? ?', x + 80, y + 32, 21, '#5a7a8a', 'center', true);
    text(known ? sp.name : 'Undiscovered', x + 80, y + 62, 13, known ? '#eaf6f8' : '#5a7a8a', 'center', true);
    text(known ? `${ZONES[sp.zone].name} · ${BAITS[sp.bait].icon} · x${G.ledger[i]} · best ${G.ledgerBest[i]}kg` : `${ZONES[sp.zone].name} · loves ${BAITS[sp.bait].icon}`, x + 80, y + 82, 11.5, '#c4e2ee', 'center');
    text(RARITY[sp.rarity], x + 152, y + 14, 10.5, RARITY_COL[sp.rarity], 'right', true);
  });
  text('L / ESC — back to the pier', 640, 640, 16, '#bfe0ea', 'center', true);
}
function drawDayEnd() {
  ctx.fillStyle = 'rgba(4,26,38,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(340, 150, 600, 400, 'rgba(6,34,46,0.97)', '#ffe66d');
  if (G.mode === 'seasonend') {
    const won = G.earned >= G.goal;
    const rank = G.earned >= 2600 ? '🏆 Tidekeeper of the Lagoon' : G.earned >= G.goal ? '🥇 Master Angler' : G.earned >= 900 ? '🥈 Lagoon Regular' : G.earned >= 450 ? '🥉 Pier Hand' : '🪣 Bait Boy';
    text(won ? '🌅 SEASON COMPLETE!' : '🌇 SEASON OVER', 640, 212, 36, '#ffe66d', 'center', true);
    text(rank, 640, 258, 25, '#7fd4a8', 'center', true);
    text(`Earned ${G.earned} / ${G.goal} coins · ${G.caught} fish · ${G.ledger.filter(n => n > 0).length}/24 species`, 640, 306, 17, '#eaf6f8', 'center');
    text(`Best combo x${G.bestCombo} · ${G.escaped} escaped · ${G.snapped} snapped lines`, 640, 336, 15.5, '#bfe0ea', 'center');
    text('ENTER — fish a new season', 640, 420, 20, '#ffe66d', 'center', true);
  } else {
    text(`🌙 DAY ${G.day} DONE`, 640, 216, 36, '#ffe66d', 'center', true);
    text(`Caught today: ${G.dayCaught} fish · earned ${G.dayEarned} coins`, 640, 272, 18, '#eaf6f8', 'center');
    text(`Season: ${G.earned} / ${G.goal} coins · purse ${G.coins} · ledger ${G.ledger.filter(n => n > 0).length}/24`, 640, 306, 16, '#bfe0ea', 'center');
    bar(440, 336, 400, 15, G.earned / G.goal, '#f2a65a');
    text('New contracts are pinned at dawn. Restock bait, mend the line.', 640, 392, 15.5, '#bfe0ea', 'center');
    text(`ENTER — begin Day ${G.day + 1}`, 640, 442, 21, '#7fd4a8', 'center', true);
  }
}
function draw() {
  ctx.save();
  if (G.shake > 0) ctx.translate(rr(-G.shake, G.shake), rr(-G.shake, G.shake));
  drawScene();
  for (const f of G.fish) if (f.state !== 'hooked') drawFish(f);
  if (G.fight) drawFish(G.fight.fish);
  for (const z of ['title', 'shop', 'log', 'dayend', 'seasonend'].includes(G.mode) ? [] : ZONES) { // zone pills, hidden under modals
    const label = z.name.toUpperCase(), w = label.length * 7.6 + 18;
    rr2(1266 - w, (z.y0 + z.y1) / 2 - 11, w, 22, 11);
    ctx.fillStyle = 'rgba(6,34,46,0.72)'; ctx.fill();
    text(label, 1257, (z.y0 + z.y1) / 2, 11.5, 'rgba(220,244,248,0.92)', 'right', true);
  }
  const tip = drawPier();
  drawLine(tip);
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = clamp(1.6 - f.t, 0, 1);
    text(f.text, f.x, f.y, f.size, f.col, 'center', true);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (G.mode === 'title') { drawHUD(); drawTitle(); }
  else if (G.mode === 'shop') { drawHUD(); drawShop(); }
  else if (G.mode === 'log') { drawHUD(); drawLog(); }
  else if (G.mode === 'dayend' || G.mode === 'seasonend') { drawHUD(); drawDayEnd(); }
  else drawHUD();
}

// ---------- input ----------
function pressAction() {
  if (G.mode === 'title') { G.mode = 'aim'; say('Aim with the mouse, hold to charge the cast, release to throw. Match bait to diet!'); return; }
  if (G.mode === 'dayend') { G.day++; resetDay(); G.mode = 'aim'; say(`Day ${G.day} dawns — ${G.weather.icon} ${G.weather.name}. New contracts pinned.`); return; }
  if (G.mode === 'seasonend') { resetSeason(); G.mode = 'aim'; say('A new season. Earn 1500 coins in five days.'); return; }
  if (G.mode === 'aim' && !G.charging) { G.charging = 1; G.chargeDir = 1; }
  if (G.mode === 'lure') {
    if (G.biteFish) { startFight(G.biteFish); return; }
    if (G.lure) { G.lure.jig = 0.9; G.lure.y -= 14; beep(660, 0.06, 'sine', 0.04); }
  }
}
function releaseAction() {
  if (G.mode === 'aim' && G.charging) { G.charging = 0; castLure(); }
}
addEventListener('keydown', e => {
  if (e.repeat) { keys[e.code] = true; return; }
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM') { G.muted = !G.muted; say(G.muted ? 'Sound off.' : 'Sound on.'); }
  if (e.code === 'KeyP' && (G.mode === 'aim' || G.mode === 'lure' || G.mode === 'fight' || G.mode === 'cast')) G.paused = !G.paused;
  if (e.code === 'Enter' && (G.mode === 'title' || G.mode === 'dayend' || G.mode === 'seasonend')) pressAction();
  if (e.code === 'Space') pressAction();
  if (e.code.startsWith('Digit')) {
    const i = +e.code.slice(5) - 1;
    if (i >= 0 && i < 5) {
      if (G.mode === 'shop') buyBait(i);
      else if (G.mode === 'aim') { G.bait = i; say(`Bait: ${BAITS[i].icon} ${BAITS[i].name} — ${BAITS[i].desc}.`); }
    }
  }
  if (e.code === 'KeyB' || e.code === 'Escape') {
    if (G.mode === 'shop' || G.mode === 'log') G.mode = G.lure ? 'lure' : 'aim';
    else if (e.code === 'KeyB' && (G.mode === 'aim' || G.mode === 'lure')) G.mode = 'shop';
  }
  if (e.code === 'KeyL') {
    if (G.mode === 'log') G.mode = G.lure ? 'lure' : 'aim';
    else if (G.mode === 'aim' || G.mode === 'lure') G.mode = 'log';
  }
  if (G.mode === 'shop') {
    if (e.code === 'KeyS') sellAll();
    if (e.code === 'KeyQ') buyUpgrade('rod');
    if (e.code === 'KeyW') buyUpgrade('line');
    if (e.code === 'KeyE') buyUpgrade('reel');
    if (e.code === 'KeyR') buyUpgrade('luck');
  }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') releaseAction(); });
function toGame(e) {
  const r = cv.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2, oy = (r.height - H * scale) / 2;
  return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
}
cv.addEventListener('pointermove', e => {
  mouse = { ...mouse, ...toGame(e) };
  if (G.mode === 'aim' && !G.charging) {
    const dx = mouse.x - ROD_TIP.x, dy = mouse.y - ROD_TIP.y;
    if (dx > 30) G.angle = clamp(Math.atan2(dy, dx), -1.25, -0.12);
  }
});
cv.addEventListener('pointerdown', e => { mouse.down = true; mouse = { ...mouse, ...toGame(e) }; pressAction(); });
addEventListener('pointerup', () => { mouse.down = false; releaseAction(); });
function fit() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
}
addEventListener('resize', fit); fit();

// ---------- screenshot staging: real game state, posed ----------
function stage(shot) {
  resetSeason();
  G.day = 3; G.dayTime = 96; G.coins = 486; G.earned = 912; G.caught = 37; G.combo = 4; G.bestCombo = 7;
  G.dayCaught = 11; G.dayEarned = 264;
  G.gear = { rod: 2, line: 2, reel: 1, luck: 2 };
  G.baitCount = [11, 9, 7, 6, 5]; G.bait = 3;
  G.weather = WEATHERS[1];
  for (let i = 0; i < 24; i++) if (i % 3 !== 2 || i > 17) { G.ledger[i] = ri(1, 6); G.ledgerBest[i] = +(rr(SPECIES[i].kg[0], SPECIES[i].kg[1])).toFixed(2); }
  G.hold = [
    { sp: 12, kg: 1.84, value: 41 }, { sp: 7, kg: 0.92, value: 31 }, { sp: 15, kg: 4.6, value: 128 },
    { sp: 4, kg: 2.3, value: 72 }, { sp: 10, kg: 2.7, value: 38 }, { sp: 17, kg: 0.61, value: 104 },
    { sp: 13, kg: 1.5, value: 39 }, { sp: 11, kg: 3.4, value: 97 },
  ];
  G.contracts = [
    { sp: 12, need: 2, got: 1, pay: 118, done: false },
    { sp: 7, need: 3, got: 3, pay: 142, done: true },
    { sp: 17, need: 1, got: 0, pay: 168, done: false },
  ];
  spawnFish();
  if (shot === 'title') { G.mode = 'title'; G.dayTime = 128; }
  if (shot === 'fight') {
    G.mode = 'aim'; G.dayTime = 140; G.weather = WEATHERS[2]; // Rain: visible streaks, prices x0.95
    const f = { sp: SPECIES[15], x: 848, y: 448, dir: 1, size: 1.5, phase: 1.2, interest: 0, state: 'swim', vy: 0 };
    G.fish.push(f);
    G.lure = { x: 893, y: 451, vx: 0, vy: 0, state: 'sink', jig: 0, sinkT: 4 };
    startFight(f);
    G.fight.dist = 58; G.fight.tension = 63; G.fight.warn = 0.6; G.fight.stamina = G.fight.maxStamina * 0.58;
    G.banner = { title: 'Reef Shark Pup hooked!', sub: 'Rare · surges telegraphed · hold to reel, rest to save the line', col: '#c77dbb' };
    G.bannerT = 3;
    splash(848, WATER_Y, 22);
  }
  if (shot === 'ledger') { G.mode = 'log'; }
  if (shot === 'market') { G.mode = 'shop'; G.weather = WEATHERS[3]; }
  G.msg = ''; G.msgT = 0;
}
if (SHOT) stage(SHOT); else resetSeason();

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  const scale = Math.min(cv.width / W, cv.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#06222e'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, (cv.width - W * scale) / 2, (cv.height - H * scale) / 2);
  if (!SHOT) update(dt); else { G.t += dt; updateFish(dt, true); }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
