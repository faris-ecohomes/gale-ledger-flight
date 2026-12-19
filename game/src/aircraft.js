// Flying-boat flight model: pitch/roll/throttle, banked turns, stall,
// fuel burn, storm damage, water contact. Arcade-honest, fully readable.
import { windAt, storminessAt, angleDiff } from './weather.js';

export const STALL_SPEED = 74;
export const MAX_SPEED = 196;

export function updateAircraft(state, input, dt, events) {
  const p = state.plane;
  const { level } = storminessAt(state, p.x, p.y);
  const wind = windAt(state);

  // Throttle lever.
  p.throttle = clamp(p.throttle + input.throttleAxis * dt * 0.55, 0, 1);
  if (p.fuel <= 0) p.throttle = Math.max(0, p.throttle - dt * 0.4);

  // Roll banks the wing; bank is what turns the heading.
  const targetRoll = input.rollAxis * 0.95;
  p.roll += (targetRoll - p.roll) * Math.min(1, dt * 3.2);
  const turnRate = Math.sin(p.roll) * 0.62 * (110 / Math.max(60, p.speed));
  p.heading += turnRate * dt;

  // Pitch trades airspeed for altitude.
  const targetPitch = input.pitchAxis * 0.42;
  p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 2.6);

  const thrustSpeed = 52 + p.throttle * 128;
  const pitchDrag = Math.sin(p.pitch) * 58;
  p.speed += ((thrustSpeed - pitchDrag) - p.speed) * Math.min(1, dt * 0.55);
  p.speed = clamp(p.speed, 38, MAX_SPEED);

  // Stall: too slow and the nose drops whether you like it or not.
  p.stalled = p.speed < STALL_SPEED;
  let climb = Math.sin(p.pitch) * p.speed * 1.55;
  if (p.stalled) {
    climb -= (STALL_SPEED - p.speed) * 3.4;
    p.pitch += (-0.3 - p.pitch) * dt * 1.6;
    p.roll += Math.sin(state.elapsed * 9) * dt * 0.35;
  }
  // Storm lift/sink and gusts.
  p.gust = Math.sin(state.elapsed * 2.7) * level * 26 + Math.sin(state.elapsed * 7.3) * level * 12;
  climb += p.gust * 0.55;
  p.alt += climb * dt;

  // Ground effect over the water, then water contact.
  if (p.alt < 26) {
    p.alt = Math.max(0, p.alt);
    if (p.speed > 128) {
      p.hull = Math.max(0, p.hull - dt * 16);
      events.push({ type: 'skim-damage' });
    } else if (state.phase !== 'land') {
      p.alt = 26; // porpoising on the step; the sortie wants you airborne
    }
  }
  p.alt = Math.min(p.alt, 1150);

  // Move through the world, wind included.
  const groundSpeed = p.speed * 1.9;
  p.vx = Math.sin(p.heading) * groundSpeed + wind.wx * 0.55;
  p.vy = -Math.cos(p.heading) * groundSpeed + wind.wy * 0.55;
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Fuel and storm wear.
  p.fuel = Math.max(0, p.fuel - dt * (0.34 + p.throttle * 0.85));
  if (level > 0.45) {
    p.hull = Math.max(0, p.hull - dt * (level - 0.45) * 7);
    state.shake = Math.max(state.shake, level * 5);
    if (Math.random() < dt * level * 0.7) events.push({ type: 'storm-hit' });
  }
  p.propAngle += dt * (6 + p.throttle * 46);
  return { stormLevel: level, wind };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export { angleDiff };
