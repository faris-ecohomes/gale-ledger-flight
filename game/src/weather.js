// Storm fronts drift, gust, and — the heart of the game — READ your plan.
// stormReadsYou() inspects the plane's actual heading, fuel, altitude and
// the nearest front, states the intercept it predicts, and computes a
// concrete COUNTER (bearing / altitude / action) from that same state.
import { currentObjective } from './state.js';

export const DEG = 180 / Math.PI;
export function bearingDeg(fromX, fromY, toX, toY) {
  const d = Math.atan2(toX - fromX, -(toY - fromY)) * DEG;
  return ((d % 360) + 360) % 360;
}
export function headingDeg(heading) {
  return ((heading * DEG) % 360 + 360) % 360;
}
export function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function updateStorms(state, dt) {
  for (const storm of state.storms) {
    storm.phase += dt * 0.05 * storm.spin;
    storm.x += Math.sin(storm.phase) * storm.drift * dt;
    storm.y += Math.cos(storm.phase * 0.8) * storm.drift * dt * 0.7;
  }
}

// 0 calm .. 1 inside the core of the nearest front.
export function storminessAt(state, x, y) {
  let worst = 0, nearest = null, nearestDist = Infinity;
  for (const storm of state.storms) {
    const d = Math.hypot(storm.x - x, storm.y - y);
    if (d < nearestDist) { nearestDist = d; nearest = storm; }
    const inside = Math.max(0, 1 - d / storm.radius);
    if (inside > worst) worst = inside;
  }
  return { level: worst, nearest, distance: nearestDist };
}

// Wind vector at the plane: fronts push tangentially, harder near the core.
export function windAt(state) {
  const p = state.plane;
  let wx = 6, wy = -4; // prevailing trade wind
  for (const storm of state.storms) {
    const dx = p.x - storm.x, dy = p.y - storm.y;
    const d = Math.max(60, Math.hypot(dx, dy));
    if (d < storm.radius * 1.6) {
      const strength = (1 - d / (storm.radius * 1.6)) * 46 * storm.spin;
      wx += (-dy / d) * strength;
      wy += (dx / d) * strength;
    }
  }
  return { wx, wy };
}

export function stormReadsYou(state) {
  const p = state.plane;
  const { level, nearest, distance } = storminessAt(state, p.x, p.y);
  const objective = currentObjective(state);
  const lines = [];
  let counter = '';
  let threat = 'low';

  if (!nearest) return { lines: ['No front on the chart.'], counter: 'Hold course.', threat, level };

  const stormBearing = bearingDeg(p.x, p.y, nearest.x, nearest.y);
  const myHeading = headingDeg(p.heading);
  const headingErr = Math.abs(((stormBearing - myHeading + 540) % 360) - 180);
  const closing = Math.max(0, (p.speed * 0.9) * Math.cos((180 - headingErr) * Math.PI / 180) + nearest.drift);
  const eta = closing > 4 ? Math.round(Math.max(0, distance - nearest.radius * 0.55) / closing) : null;

  // Read 1: the intercept prediction.
  if (level > 0.55) {
    threat = 'critical';
    lines.push(`${nearest.name} has you in its core — hull and lift both bleeding.`);
  } else if (eta !== null && eta < 45 && headingErr < 55) {
    threat = eta < 18 ? 'high' : 'medium';
    lines.push(`Your straight line is read: ${nearest.name} intercepts in ~${eta}s on bearing ${String(Math.round(stormBearing)).padStart(3, '0')}°.`);
  } else {
    lines.push(`${nearest.name} watches from ${Math.round(distance / 10) * 10} m, bearing ${String(Math.round(stormBearing)).padStart(3, '0')}° — not yet committed.`);
  }

  // Read 2: fuel / altitude accounting against the wind.
  const wind = windAt(state);
  const headwind = -(wind.wx * Math.sin(p.heading) + wind.wy * -Math.cos(p.heading));
  const dest = objective;
  const distToDest = dest ? Math.hypot(dest.x - p.x, dest.y - p.y) : 0;
  const fuelNeeded = distToDest / Math.max(40, p.speed - Math.max(0, headwind)) * 0.55;
  if (p.fuel < fuelNeeded + 12) {
    if (threat === 'low') threat = 'medium';
    lines.push(`It counts your fuel: ${Math.round(p.fuel)}% against a ${Math.round(Math.max(0, headwind))} kt headwind — the ledger does not balance.`);
  } else if (p.alt > 780) {
    lines.push(`You ride high at ${Math.round(p.alt)} ft; the anvil top is hungry up there.`);
  } else if (p.speed < 82) {
    lines.push(`It hears your engine labour at ${Math.round(p.speed)} kt — a stall is being written.`);
    if (threat === 'low') threat = 'medium';
  } else {
    lines.push(`Fuel ${Math.round(p.fuel)}% balances. Altitude ${Math.round(p.alt)} ft. It waits for a mistake.`);
  }

  // COUNTER: computed from the same numbers, always actionable.
  if (level > 0.55) {
    const escape = Math.round((stormBearing + 150) % 360);
    counter = `COUNTER: turn to ${String(escape).padStart(3, '0')}°, descend below 350 ft, full throttle out of the core.`;
  } else if (eta !== null && eta < 45 && headingErr < 55) {
    const side = ((stormBearing - myHeading + 540) % 360) - 180 > 0 ? -1 : 1;
    const dodge = Math.round((myHeading + side * 48 + 360) % 360);
    const altTarget = p.alt > 520 ? 320 : 640;
    counter = `COUNTER: break ${side > 0 ? 'right' : 'left'} to ${String(dodge).padStart(3, '0')}° through the island gap, ${p.alt > 520 ? 'drop' : 'climb'} to ${altTarget} ft, then rejoin the ring line.`;
  } else if (p.fuel < fuelNeeded + 12) {
    counter = 'COUNTER: throttle back to 55%, ride the tailwind low at 300 ft, skip the flare — save the ledger.';
  } else if (p.speed < 82) {
    counter = 'COUNTER: nose down, throttle up — buy airspeed before the wing quits.';
  } else if (dest) {
    const b = Math.round(bearingDeg(p.x, p.y, dest.x, dest.y));
    counter = `COUNTER: hold ${String(b).padStart(3, '0')}° to the objective; keep the front on your ${headingErr > 90 ? 'tail' : 'beam'} and the combo alive.`;
  } else {
    counter = 'COUNTER: hold course and keep the chart inked.';
  }
  return { lines, counter, threat, level, nearest, distance, eta };
}
