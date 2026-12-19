// Mission logic: ring sequence with combo, cargo pod drop, water landing.
// Every success stamps the ledger — score, contracts, feats, inked route.
import { PHASE, currentObjective } from './state.js';
import { airfieldByCode } from './data-archipelago.js';
import { angleDiff } from './weather.js';

export function updateMissions(state, dt, events) {
  const p = state.plane;
  state.elapsed += dt;
  state.timer = Math.max(0, state.timer - dt);
  if (state.radioTimer > 0) state.radioTimer -= dt;
  if (state.flash > 0) state.flash -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 14);

  // Ink the flown trail onto the chart.
  const last = state.trail[state.trail.length - 1];
  if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 90) {
    state.trail.push({ x: p.x, y: p.y });
    if (state.trail.length > 220) state.trail.shift();
  }

  const objective = currentObjective(state);
  if (!objective) return;
  const dist = Math.hypot(objective.x - p.x, objective.y - p.y);

  if (state.phase === PHASE.RINGS) {
    const altErr = Math.abs(p.alt - objective.alt);
    if (dist < objective.radius && altErr < 150) {
      objective.done = true;
      state.ringIndex += 1;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      const gained = 150 + state.combo * 60 + Math.max(0, 90 - Math.round(altErr));
      state.score += gained;
      state.flash = 0.35;
      events.push({ type: 'ring', combo: state.combo, gained });
      if (state.combo >= 3) state.featsEarned.add(1);
      if (state.combo >= 5) state.featsEarned.add(15);
      if (state.ringIndex >= state.sortie.rings) {
        state.phase = PHASE.DROP;
        say(state, `${airfieldByCode(state.sortie.to).name} radio: ring line complete. Bring the pod over the lit zone, low and slow.`);
        events.push({ type: 'phase', phase: 'drop' });
      } else {
        say(state, `Ring ${state.ringIndex}/${state.sortie.rings} inked. Combo x${state.combo} — the front is recalculating.`);
      }
    } else if (dist < objective.radius * 0.55 && altErr >= 150) {
      // Threaded the ring plane at the wrong height: combo breaks, ring stays.
      if (state.combo > 0) { state.combo = 0; say(state, 'Off-height through the ring — combo torn out of the ledger.'); }
    }
  }

  if (state.phase === PHASE.LAND) {
    const strip = objective;
    const alignErr = Math.abs(angleDiff(p.heading, strip.heading));
    if (dist < strip.radius && p.alt <= 30) {
      if (p.speed <= 122 && alignErr < 0.65) {
        finishSortie(state, events, p.speed <= 90);
      } else if (p.speed > 140) {
        p.hull = Math.max(0, p.hull - 18);
        p.alt = 90; p.speed = 118;
        state.shake = 8;
        say(state, 'Too hot! The pontoons bounced — go around, slower this time.');
        events.push({ type: 'bounce' });
      }
    }
  }

  if (p.hull <= 0 && state.phase !== PHASE.DONE) {
    state.phase = PHASE.DONE;
    state.result = { success: false, title: 'The ledger closes wet', lines: ['Hull gone in the storm. The chart keeps your ink; fly it again.'] };
    state.screen = 'results';
    events.push({ type: 'crashed' });
  }
  if (state.timer <= 0 && state.phase !== PHASE.DONE) {
    say(state, 'Landfall light gone — finish in the dark for pride, not pay.');
    state.timer = 0.001;
  }
}

export function dropPodOrFlare(state, events) {
  const p = state.plane;
  if (state.phase === PHASE.DROP && state.podsLeft > 0) {
    const zone = currentObjective(state);
    const dist = Math.hypot(zone.x - p.x, zone.y - p.y);
    state.podsLeft -= 1;
    events.push({ type: 'pod', dist });
    if (dist < zone.radius && p.alt < 620) {
      zone.done = true;
      const inner = dist < zone.radius * 0.42;
      if (inner) state.featsEarned.add(6);
      const gained = inner ? 520 : 340;
      state.score += gained;
      state.phase = PHASE.LAND;
      const contract = state.contracts[(state.sortie.n - 1) * 3 % state.contracts.length];
      state.stampedContracts.add(contract.id);
      say(state, `Pod away — ${inner ? 'inner ring, beautiful' : 'inside the zone'}. Contract ${contract.id} stamped. Now land her.`);
      events.push({ type: 'stamp' });
    } else if (state.podsLeft > 0) {
      say(state, `Pod missed by ${Math.round(dist)} m. One pod left — circle back, lower.`);
    } else {
      state.phase = PHASE.LAND;
      say(state, 'Both pods gone to the sea. Land anyway; the chart forgives, the pay does not.');
    }
    return;
  }
  if (state.flares > 0) {
    state.flares -= 1;
    state.score += 25;
    events.push({ type: 'flare' });
    say(state, `Signal flare away (${state.flares} left). The lantern keepers answer.`);
  }
}

function finishSortie(state, events, soft) {
  const p = state.plane;
  state.phase = PHASE.DONE;
  state.inkedRoutes.add(state.sortie.n);
  const timeBonus = Math.round(state.timer) * 4;
  const hullBonus = Math.round(p.hull) * 3;
  const fuelBonus = Math.round(p.fuel) * 2;
  const total = state.sortie.reward + timeBonus + hullBonus + fuelBonus;
  state.score += total;
  state.bank += total;
  if (soft) state.featsEarned.add(3);
  if (p.fuel >= 40) state.featsEarned.add(7);
  if (p.hull >= 99) state.featsEarned.add(14);
  if (state.sortie.n === 12) { state.featsEarned.add(18); state.featsEarned.add(5); }
  const to = airfieldByCode(state.sortie.to);
  state.result = {
    success: true,
    title: `${state.sortie.title} — stamped`,
    lines: [
      `Splashed down at ${to.name} with ${Math.round(p.hull)}% hull, ${Math.round(p.fuel)}% fuel.`,
      `Sortie pay ${state.sortie.reward} · time bonus ${timeBonus} · hull ${hullBonus} · fuel ${fuelBonus}`,
      `Best ring combo x${state.bestCombo} · ledger bank ${state.bank} marks`,
      state.sortie.n < 12 ? 'Press ENTER for the next sortie, M for the chart room.' : 'The Final Lantern is lit. The Gale Ledger is complete.',
    ],
  };
  state.screen = 'results';
  events.push({ type: 'stamp' });
}

export function say(state, text) {
  state.radio = text;
  state.radioTimer = 6;
}
