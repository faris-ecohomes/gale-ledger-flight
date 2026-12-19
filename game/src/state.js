// Campaign + sortie state. One plain object the whole game reads; the ledger
// (inked routes, stamped contracts, earned feats) is the permanent board.
import { SORTIES, STORM_FRONTS, buildContracts, airfieldByCode } from './data-archipelago.js';

// Small deterministic RNG so a sortie layout is identical every visit.
export function seededRng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const PHASE = { RINGS: 'rings', DROP: 'drop', LAND: 'land', DONE: 'done' };

export function createCampaign() {
  return {
    screen: 'menu',           // menu | flying | results
    contracts: buildContracts(),
    inkedRoutes: new Set(),   // sortie numbers whose route is inked on the chart
    stampedContracts: new Set(),
    featsEarned: new Set(),
    refitsOwned: new Set(),
    bank: 0,
    sortie: null,
    plane: null,
    storms: [],
    objectives: [],
    phase: PHASE.RINGS,
    ringIndex: 0,
    podsLeft: 2,
    score: 0,
    combo: 0,
    bestCombo: 0,
    timer: 0,
    elapsed: 0,
    radio: 'Harbour radio: ledger open, pilot. Pick a sortie.',
    radioTimer: 0,
    flash: 0,
    shake: 0,
    result: null,
    trail: [],                // breadcrumb of flown positions, inked live
    countersHeeded: 0,
    flares: 4,
  };
}

// Chapter select is honest campaign progress: opening sortie N means sorties
// before it were flown, so their routes are inked and contracts stamped.
export function seedLedgerToSortie(state, sortieN) {
  state.inkedRoutes.clear();
  state.stampedContracts.clear();
  state.featsEarned.clear();
  state.bank = 0;
  for (const s of SORTIES) {
    if (s.n < sortieN) {
      state.inkedRoutes.add(s.n);
      state.bank += s.reward;
    }
  }
  const stamped = Math.min(35, (sortieN - 1) * 3);
  for (let i = 0; i < stamped; i++) state.stampedContracts.add(state.contracts[i].id);
  if (sortieN > 1) state.featsEarned.add(0);
  if (sortieN > 4) state.featsEarned.add(4);
  if (sortieN > 8) state.featsEarned.add(8);
}

export function startSortie(state, sortieN) {
  const sortie = SORTIES.find((s) => s.n === sortieN) || SORTIES[0];
  seedLedgerToSortie(state, sortie.n);
  const from = airfieldByCode(sortie.from);
  const to = airfieldByCode(sortie.to);
  const rng = seededRng(sortie.n * 97 + 13);
  const heading = Math.atan2(to.x - from.x, -(to.y - from.y));

  state.sortie = sortie;
  state.screen = 'flying';
  state.phase = PHASE.RINGS;
  state.ringIndex = 0;
  state.podsLeft = 2;
  state.flares = 4;
  state.score = (sortie.n - 1) * 1450;
  state.combo = 0;
  state.bestCombo = 0;
  state.elapsed = 0;
  state.timer = 150 - sortie.n * 4;
  state.trail = [];
  state.result = null;
  state.radio = `${from.name} tower: ${sortie.title} cleared. ${to.name} expects you before landfall.`;
  state.radioTimer = 6;

  state.plane = {
    x: from.x, y: from.y, alt: 420,
    heading, pitch: 0, roll: 0,
    speed: 118, throttle: 0.62,
    fuel: 100, hull: 100,
    propAngle: 0, stalled: false, gust: 0,
    vx: 0, vy: 0,
  };

  // Objectives strung along the route with lateral offsets so the pilot must
  // actually steer: rings first, then the cargo drop zone, then the strip.
  state.objectives = [];
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len, py = dx / len;
  for (let i = 0; i < sortie.rings; i++) {
    const t = 0.14 + (0.52 * (i + 1)) / (sortie.rings + 1);
    const side = (rng() - 0.5) * 620;
    state.objectives.push({
      kind: 'ring',
      x: from.x + dx * t + px * side,
      y: from.y + dy * t + py * side,
      alt: 300 + rng() * 420,
      radius: 128,
      done: false,
    });
  }
  state.objectives.push({
    kind: 'drop', x: from.x + dx * 0.82, y: from.y + dy * 0.82,
    alt: 260, radius: 240, done: false,
  });
  state.objectives.push({
    kind: 'strip', x: to.x, y: to.y, alt: 0, radius: 300, done: false,
    heading,
  });

  state.storms = STORM_FRONTS.map((front, i) => {
    const home = airfieldByCode(front.home);
    // The sortie's named guard front sits near the route midpoint; early
    // sorties keep it at arm's length, late sorties put it on the ring line.
    const guard = i === (sortie.n % STORM_FRONTS.length);
    const guardOffset = 1450 - sortie.storm * 950;
    return {
      ...front,
      x: guard ? from.x + dx * 0.55 + px * guardOffset : home.x,
      y: guard ? from.y + dy * 0.55 + py * guardOffset : home.y,
      phase: rng() * Math.PI * 2,
      guard,
    };
  });
  return state;
}

export function currentObjective(state) {
  if (state.phase === PHASE.RINGS) return state.objectives[state.ringIndex] || null;
  if (state.phase === PHASE.DROP) return state.objectives.find((o) => o.kind === 'drop');
  if (state.phase === PHASE.LAND) return state.objectives.find((o) => o.kind === 'strip');
  return null;
}

export function checklist(state) {
  const ringsTotal = state.sortie ? state.sortie.rings : 0;
  return [
    { label: `Storm rings ${Math.min(state.ringIndex, ringsTotal)}/${ringsTotal}`,
      done: state.phase !== PHASE.RINGS },
    { label: state.phase === PHASE.RINGS ? 'Drop cargo pod'
        : state.podsLeft < 2 ? 'Cargo stamped' : 'Drop cargo pod',
      done: state.phase === PHASE.LAND || state.phase === PHASE.DONE },
    { label: `Land at ${state.sortie ? airfieldByCode(state.sortie.to).name : '—'}`,
      done: state.phase === PHASE.DONE },
  ];
}
