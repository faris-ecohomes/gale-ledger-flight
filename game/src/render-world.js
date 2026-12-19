// Chase-view world rendering on canvas 2D: sky, sea, the named archipelago,
// storm cells with rain, glowing objective rings, the lit water strip, and
// the flying boat herself — big in frame, banking, prop spinning.
import { AIRFIELDS } from './data-archipelago.js';
import { seededRng, PHASE } from './state.js';
import { storminessAt } from './weather.js';

export const W = 1280, H = 720;
const FOCAL = 640;

const PALETTES = {
  dawn:  { skyTop: '#2b3a6e', skyMid: '#c65d7b', skyLow: '#f2a65a', sea: '#1d4e63', seaHi: '#2e7d96', sun: '#ffd9a0', cloud: 'rgba(255,205,190,0.75)' },
  day:   { skyTop: '#2f6fb4', skyMid: '#7db8dd', skyLow: '#cfe8ef', sea: '#17617e', seaHi: '#2b93ad', sun: '#fff3c4', cloud: 'rgba(255,255,255,0.85)' },
  dusk:  { skyTop: '#252a5e', skyMid: '#8e4a72', skyLow: '#f08a4b', sea: '#173f5c', seaHi: '#27657f', sun: '#ffb37a', cloud: 'rgba(240,180,190,0.7)' },
  storm: { skyTop: '#1b2338', skyMid: '#46506e', skyLow: '#8a7a68', sea: '#14384e', seaHi: '#22607a', sun: '#e8c9a0', cloud: 'rgba(120,128,150,0.8)' },
};

// Decorative islets scattered deterministically between the named airfields.
const ISLETS = (() => {
  const rng = seededRng(4242);
  const list = [];
  for (let i = 0; i < 110; i++) {
    list.push({ x: -3400 + rng() * 6800, y: -3000 + rng() * 5800, r: 60 + rng() * 190, peak: rng() });
  }
  return list;
})();

export function createWorldRenderer() {
  const particles = [];
  return {
    handleEvents(events, state) {
      for (const e of events) {
        if (e.type === 'ring') burst(particles, W / 2, 300, 42, '#ffd76a');
        if (e.type === 'pod') particles.push({ kind: 'pod', x: W / 2, y: 500, vx: 0, vy: 60, life: 1.6 });
        if (e.type === 'flare') particles.push({ kind: 'flare', x: W / 2 - 120, y: 470, vx: -70, vy: -190, life: 2.2 });
        if (e.type === 'storm-hit') burst(particles, W / 2, 460, 16, '#cfe6ff');
      }
    },
    draw(ctx, state, dt) {
      drawWorld(ctx, state, dt, particles);
    },
  };
}

function burst(particles, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * (60 + (i % 5) * 26), vy: Math.sin(a) * (60 + (i % 5) * 26), life: 0.8, color });
  }
}

export function project(state, x, y, alt = 0) {
  const p = state.plane;
  const dx = x - p.x, dy = y - p.y;
  const sin = Math.sin(p.heading), cos = Math.cos(p.heading);
  const forward = dx * sin - dy * cos;
  const side = dx * cos + dy * sin;
  if (forward < 30) return null;
  const scale = FOCAL / forward;
  const horizon = 318 - p.pitch * 260;
  return {
    x: W / 2 + side * scale,
    y: horizon + (p.alt - alt) * scale * 0.52,
    scale, forward, side,
  };
}

function drawWorld(ctx, state, dt, particles) {
  const p = state.plane;
  const pal = PALETTES[state.sortie.sky] || PALETTES.dusk;
  const { level } = storminessAt(state, p.x, p.y);
  const horizon = 318 - p.pitch * 260;

  // Sky gradient + sun glow.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 90);
  sky.addColorStop(0, pal.skyTop); sky.addColorStop(0.62, pal.skyMid); sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const sunX = W * 0.72 - Math.sin(p.heading) * 160;
  const glow = ctx.createRadialGradient(sunX, horizon - 70, 8, sunX, horizon - 70, 300);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.18, 'rgba(255,190,120,0.55)'); glow.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, horizon + 120);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, horizon - 70, 30, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-p.roll * 0.5);
  ctx.translate(-W / 2, -H / 2);

  drawCloudLayer(ctx, state, pal, horizon);
  drawSea(ctx, state, pal, horizon);
  drawIslands(ctx, state, pal);
  drawStormCells(ctx, state);
  drawObjectives(ctx, state);
  ctx.restore();

  if (level > 0.12) drawRain(ctx, state, level);
  drawPlane(ctx, state);
  updateParticles(ctx, particles, dt);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,215,106,${state.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
  // Vignette to seat the HUD.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(4,8,18,0.42)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

function drawCloudLayer(ctx, state, pal, horizon) {
  const p = state.plane;
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 26; i++) {
    const rng = seededRng(i * 31 + 7);
    const wx = p.x + ((i * 733) % 5200) - 2600;
    const wy = p.y + ((i * 1049) % 5200) - 2600;
    const pr = project(state, wx, wy, 760 + rng() * 260);
    if (!pr || pr.forward > 4200 || pr.forward < 650) continue;
    const w = Math.min(300, 210 * pr.scale + 24);
    cloudPuff(ctx, pr.x, pr.y, w, w * 0.24);
  }
  // High streak clouds glued to the sky for speed feel.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 7; i++) {
    const y = 40 + i * 34;
    const off = ((state.elapsed * (14 + i * 5) + i * 260) % 1600) - 200;
    ctx.beginPath(); ctx.ellipse(W - off, y, 190, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  void horizon;
}

function cloudPuff(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, h, 0, 0, Math.PI * 2);
  ctx.ellipse(x - w * 0.28, y + h * 0.25, w * 0.32, h * 0.75, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.3, y + h * 0.2, w * 0.34, h * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSea(ctx, state, pal, horizon) {
  const p = state.plane;
  const sea = ctx.createLinearGradient(0, horizon, 0, H + 160);
  sea.addColorStop(0, pal.skyLow); sea.addColorStop(0.14, pal.seaHi); sea.addColorStop(0.5, pal.sea); sea.addColorStop(1, '#0a2a3e');
  ctx.fillStyle = sea;
  ctx.fillRect(-260, horizon, W + 520, H - horizon + 260);
  // Wave sparkle grid projected from the world so it streams past honestly.
  ctx.fillStyle = 'rgba(255,230,190,0.5)';
  const step = 170;
  const gx = Math.floor(p.x / step), gy = Math.floor(p.y / step);
  for (let i = -14; i <= 14; i++) {
    for (let j = -14; j <= 14; j++) {
      const wx = (gx + i) * step + ((i * j * 37) % 60);
      const wy = (gy + j) * step + ((i * 53 + j * 29) % 60);
      const pr = project(state, wx, wy, 0);
      if (!pr || pr.forward > 3400 || pr.y > H + 40) continue;
      const w = Math.max(1.5, 26 * pr.scale);
      ctx.globalAlpha = Math.min(0.75, 900 / pr.forward);
      ctx.fillRect(pr.x - w / 2, pr.y, w, Math.max(1, 2.4 * pr.scale));
    }
  }
  ctx.globalAlpha = 1;
}

function drawIslands(ctx, state, pal) {
  const drawables = [];
  for (const isle of ISLETS) {
    const pr = project(state, isle.x, isle.y, 0);
    if (pr && pr.forward < 4600) drawables.push({ pr, isle, named: null });
  }
  for (const field of AIRFIELDS) {
    const pr = project(state, field.x, field.y, 0);
    if (pr && pr.forward < 5200) drawables.push({ pr, isle: { r: 238, peak: 0.62 }, named: field });
  }
  drawables.sort((a, b) => b.pr.forward - a.pr.forward);
  for (const d of drawables) {
    const { pr } = d;
    const r = d.isle.r * pr.scale;
    if (r < 2 || pr.x < -r * 2 || pr.x > W + r * 2) continue;
    // Sand rim, green body, shaded slope, peak.
    ctx.fillStyle = '#d9b878';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y, r, r * 0.30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.named ? '#2e6b4f' : '#35684c';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y - r * 0.07, r * 0.86, r * 0.27, 0, 0, Math.PI * 2); ctx.fill();
    if (d.isle.peak > 0.45) {
      const peakH = r * (0.22 + d.isle.peak * 0.2);
      ctx.fillStyle = '#274d43';
      ctx.beginPath();
      ctx.moveTo(pr.x - r * 0.52, pr.y - r * 0.08);
      ctx.lineTo(pr.x - r * 0.08, pr.y - peakH);
      ctx.lineTo(pr.x + r * 0.42, pr.y - r * 0.08);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,190,0.5)';
      ctx.beginPath();
      ctx.moveTo(pr.x - r * 0.08, pr.y - peakH);
      ctx.lineTo(pr.x + r * 0.42, pr.y - r * 0.08);
      ctx.lineTo(pr.x + r * 0.05, pr.y - r * 0.08);
      ctx.closePath(); ctx.fill();
    }
    if (d.named) drawAirfieldDetail(ctx, state, d.named, pr, r, pal);
  }
}

function drawAirfieldDetail(ctx, state, field, pr, r, pal) {
  const rng = seededRng(field.code.charCodeAt(0) * 131 + field.code.charCodeAt(1) * 17);
  // Town buildings with lit windows.
  const houses = Math.min(26, Math.round(field.lights / 3));
  for (let i = 0; i < houses; i++) {
    const hx = pr.x + (rng() - 0.5) * r * 1.25;
    const hy = pr.y - r * 0.06 - rng() * r * 0.16;
    const hw = Math.max(2, r * (0.05 + rng() * 0.05));
    const hh = hw * (0.8 + rng() * 1.3);
    ctx.fillStyle = '#3a3f55';
    ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(hx - hw * 0.22, hy - hh * 0.72, Math.max(1, hw * 0.2), Math.max(1, hh * 0.18));
    if (hw > 7) ctx.fillRect(hx + hw * 0.08, hy - hh * 0.4, Math.max(1, hw * 0.2), Math.max(1, hh * 0.18));
  }
  if (field.kind === 'lighthouse' || field.kind === 'tower') {
    const tx = pr.x + r * 0.42, ty = pr.y - r * 0.1;
    const th = r * 0.52;
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath();
    ctx.moveTo(tx - r * 0.045, ty); ctx.lineTo(tx - r * 0.028, ty - th);
    ctx.lineTo(tx + r * 0.028, ty - th); ctx.lineTo(tx + r * 0.045, ty);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8433a';
    ctx.fillRect(tx - r * 0.038, ty - th * 0.62, r * 0.076, th * 0.16);
    ctx.fillRect(tx - r * 0.033, ty - th * 0.3, r * 0.066, th * 0.16);
    // Rotating beam.
    const beamA = state.elapsed * 0.7 + field.x * 0.001;
    ctx.fillStyle = 'rgba(255,240,180,0.20)';
    ctx.beginPath();
    ctx.moveTo(tx, ty - th);
    ctx.lineTo(tx + Math.cos(beamA) * r * 2.4, ty - th + Math.sin(beamA) * r * 0.35 - r * 0.16);
    ctx.lineTo(tx + Math.cos(beamA) * r * 2.4, ty - th + Math.sin(beamA) * r * 0.35 + r * 0.16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffeeb0';
    ctx.beginPath(); ctx.arc(tx, ty - th, Math.max(2, r * 0.035), 0, Math.PI * 2); ctx.fill();
  }
  // Name plate for near airfields.
  if (pr.forward < 2600 && r > 26) {
    ctx.font = `700 ${Math.max(10, Math.min(15, r * 0.09))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,14,26,0.55)';
    const label = `${field.code} · ${field.name}`;
    const wdt = ctx.measureText(label).width + 14;
    ctx.beginPath(); ctx.roundRect(pr.x - wdt / 2, pr.y - r * 0.62 - 12, wdt, 20, 6); ctx.fill();
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(label, pr.x, pr.y - r * 0.62 + 3);
  }
  void pal;
}

function drawStormCells(ctx, state) {
  const cells = [];
  for (const storm of state.storms) {
    const pr = project(state, storm.x, storm.y, 0);
    if (pr && pr.forward < 5200) cells.push({ storm, pr });
  }
  cells.sort((a, b) => b.pr.forward - a.pr.forward);
  for (const { storm, pr } of cells) {
    const r = storm.radius * pr.scale;
    if (r < 8) continue;
    const topY = pr.y - r * 1.15;
    // Rain shaft.
    const shaft = ctx.createLinearGradient(0, topY, 0, pr.y);
    shaft.addColorStop(0, 'rgba(70,84,112,0.10)');
    shaft.addColorStop(1, 'rgba(70,84,112,0.42)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(pr.x - r * 0.72, pr.y);
    ctx.lineTo(pr.x - r * 0.5, topY + r * 0.3);
    ctx.lineTo(pr.x + r * 0.5, topY + r * 0.3);
    ctx.lineTo(pr.x + r * 0.72, pr.y);
    ctx.closePath(); ctx.fill();
    // Anvil cloud mass.
    ctx.fillStyle = storm.guard ? 'rgba(38,44,66,0.88)' : 'rgba(52,60,84,0.78)';
    cloudPuff(ctx, pr.x, topY + r * 0.22, r * 1.35, r * 0.27);
    ctx.fillStyle = 'rgba(28,34,52,0.85)';
    cloudPuff(ctx, pr.x - r * 0.16, topY + r * 0.36, r * 1.0, r * 0.22);
    ctx.fillStyle = 'rgba(255,205,170,0.20)';
    cloudPuff(ctx, pr.x + r * 0.18, topY + r * 0.1, r * 0.9, r * 0.13);
    // Lightning flicker, deterministic per front.
    const flicker = Math.sin(state.elapsed * 13 + storm.phase * 40) > 0.965;
    if (flicker) {
      ctx.strokeStyle = 'rgba(255,244,190,0.95)';
      ctx.lineWidth = Math.max(1.5, r * 0.012);
      ctx.beginPath();
      let lx = pr.x + r * 0.1, ly = topY + r * 0.4;
      ctx.moveTo(lx, ly);
      for (let i = 0; i < 5; i++) { lx += (i % 2 ? -1 : 1) * r * 0.07; ly += r * 0.13; ctx.lineTo(lx, ly); }
      ctx.stroke();
    }
    if (pr.forward < 3000) {
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(8,14,26,0.6)';
      const label = `⚠ ${storm.name}`;
      const wdt = ctx.measureText(label).width + 16;
      ctx.beginPath(); ctx.roundRect(pr.x - wdt / 2, topY - r * 0.18 - 12, wdt, 22, 6); ctx.fill();
      ctx.fillStyle = '#ffb37a';
      ctx.fillText(label, pr.x, topY - r * 0.18 + 4);
    }
  }
}

function drawObjectives(ctx, state) {
  // Future rings first (dim), current ring last (bright, pulsing).
  state.objectives.forEach((obj, idx) => {
    if (obj.done) return;
    const isCurrent = (state.phase === PHASE.RINGS && idx === state.ringIndex)
      || (state.phase === PHASE.DROP && obj.kind === 'drop')
      || (state.phase === PHASE.LAND && obj.kind === 'strip');
    if (obj.kind === 'ring') drawRing(ctx, state, obj, idx, isCurrent);
    else if (obj.kind === 'drop') drawDropZone(ctx, state, obj, isCurrent);
    else if (obj.kind === 'strip') drawStrip(ctx, state, obj, isCurrent);
  });
}

function drawRing(ctx, state, obj, idx, isCurrent) {
  const pr = project(state, obj.x, obj.y, obj.alt);
  if (!pr) return;
  const r = Math.max(6, obj.radius * pr.scale);
  const pulse = isCurrent ? 1 + Math.sin(state.elapsed * 5) * 0.05 : 1;
  ctx.save();
  ctx.translate(pr.x, pr.y);
  ctx.scale(1, 0.94);
  ctx.strokeStyle = isCurrent ? '#ffd76a' : 'rgba(160,220,255,0.55)';
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.shadowColor = isCurrent ? '#ffb340' : 'transparent';
  ctx.shadowBlur = isCurrent ? 26 : 0;
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = isCurrent ? 'rgba(255,240,200,0.9)' : 'rgba(160,220,255,0.35)';
  ctx.lineWidth = Math.max(1, r * 0.025);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.82 * pulse, 0, Math.PI * 2); ctx.stroke();
  // Chevrons pointing through.
  if (isCurrent) {
    ctx.fillStyle = '#ffd76a';
    for (let i = 0; i < 4; i++) {
      const a = state.elapsed * 1.6 + (i * Math.PI) / 2;
      const cx = Math.cos(a) * r * 1.14, cy = Math.sin(a) * r * 1.14;
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(2.5, r * 0.05), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  if (isCurrent) {
    const dist = Math.round(Math.hypot(obj.x - state.plane.x, obj.y - state.plane.y));
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,14,26,0.6)';
    const label = `RING ${idx + 1} · ${dist} m · ${Math.round(obj.alt)} ft`;
    const wdt = ctx.measureText(label).width + 18;
    ctx.beginPath(); ctx.roundRect(pr.x - wdt / 2, pr.y - r - 34, wdt, 24, 7); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(label, pr.x, pr.y - r - 17);
  }
}

function drawDropZone(ctx, state, obj, isCurrent) {
  const pr = project(state, obj.x, obj.y, 0);
  if (!pr) return;
  const r = Math.max(8, obj.radius * pr.scale);
  ctx.strokeStyle = isCurrent ? '#7dffb0' : 'rgba(125,255,176,0.4)';
  ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.setLineDash([14, 9]);
  ctx.beginPath(); ctx.ellipse(pr.x, pr.y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.ellipse(pr.x, pr.y, r * 0.42, r * 0.13, 0, 0, Math.PI * 2); ctx.stroke();
  // Beacon pillar so the zone reads from altitude.
  const beam = ctx.createLinearGradient(0, pr.y - r * 2.2, 0, pr.y);
  beam.addColorStop(0, 'rgba(125,255,176,0)');
  beam.addColorStop(1, isCurrent ? 'rgba(125,255,176,0.4)' : 'rgba(125,255,176,0.14)');
  ctx.fillStyle = beam;
  ctx.fillRect(pr.x - r * 0.1, pr.y - r * 2.2, r * 0.2, r * 2.2);
  if (isCurrent) {
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#7dffb0';
    ctx.fillText(`▼ DROP ZONE · SPACE · ${state.podsLeft} pods`, pr.x, pr.y - r * 0.55);
  }
}

function drawStrip(ctx, state, obj, isCurrent) {
  // Water strip: two rows of edge lights converging on the destination.
  const dirX = Math.sin(obj.heading), dirY = -Math.cos(obj.heading);
  const sideX = Math.cos(obj.heading), sideY = Math.sin(obj.heading);
  const corners = [];
  for (const [along, side] of [[-420, -70], [-420, 70], [420, 70], [420, -70]]) {
    const pr = project(state, obj.x + dirX * along + sideX * side, obj.y + dirY * along + sideY * side, 0);
    if (!pr) return;
    corners.push(pr);
  }
  ctx.fillStyle = isCurrent ? 'rgba(20,60,86,0.85)' : 'rgba(20,60,86,0.45)';
  ctx.beginPath();
  corners.forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
  ctx.closePath(); ctx.fill();
  for (let i = 0; i <= 10; i++) {
    const along = -420 + i * 84;
    for (const side of [-70, 70]) {
      const pr = project(state, obj.x + dirX * along + sideX * side, obj.y + dirY * along + sideY * side, 0);
      if (!pr) continue;
      const blink = Math.sin(state.elapsed * 6 - i * 0.7) > 0;
      ctx.fillStyle = blink ? '#ffeeb0' : '#c98f3a';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, Math.max(1.6, 5 * pr.scale), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (isCurrent) {
    const pr = project(state, obj.x, obj.y, 0);
    if (pr) {
      ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffeeb0';
      ctx.fillText('▼ LANDING STRIP — slow, low, aligned', pr.x, pr.y - 46 * pr.scale - 14);
    }
  }
}

function drawRain(ctx, state, level) {
  ctx.strokeStyle = `rgba(190,220,255,${0.25 + level * 0.4})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const slant = 9 + level * 16;
  for (let i = 0; i < 130 * level + 30; i++) {
    const x = ((i * 197 + state.elapsed * 620) % (W + 120)) - 60;
    const y = ((i * 311 + state.elapsed * 980) % (H + 80)) - 40;
    ctx.moveTo(x, y);
    ctx.lineTo(x - slant, y + 22 + level * 18);
  }
  ctx.stroke();
}

// The flying boat, rear three-quarter, large in frame.
function drawPlane(ctx, state) {
  const p = state.plane;
  const shakeX = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const cx = W / 2 + shakeX;
  const cy = 492 - p.pitch * 46 + Math.sin(state.elapsed * 2.1) * 3 + shakeY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.roll * 0.82);

  // Propeller disc peeking over the nose + spinning blades.
  ctx.save();
  ctx.translate(0, -64);
  ctx.fillStyle = 'rgba(230,238,248,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(p.propAngle);
  ctx.fillStyle = 'rgba(40,36,32,0.62)';
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.rotate((i * Math.PI * 2) / 3);
    ctx.beginPath(); ctx.ellipse(0, -30, 5.5, 31, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Main wing with gold cheatline and roundels.
  const wingGrad = ctx.createLinearGradient(-215, 0, 215, 0);
  wingGrad.addColorStop(0, '#8c3b34'); wingGrad.addColorStop(0.5, '#c8553d'); wingGrad.addColorStop(1, '#8c3b34');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-218, -38); ctx.lineTo(-70, -58); ctx.lineTo(70, -58); ctx.lineTo(218, -38);
  ctx.lineTo(206, -14); ctx.lineTo(66, -30); ctx.lineTo(-66, -30); ctx.lineTo(-206, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-206, -22, 412, 5);
  for (const sx of [-158, 158]) {
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath(); ctx.arc(sx, -34, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#27657f';
    ctx.beginPath(); ctx.arc(sx, -34, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(sx, -34, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Aileron hint lines.
  ctx.strokeStyle = 'rgba(60,20,16,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-200, -30); ctx.lineTo(-96, -40); ctx.moveTo(200, -30); ctx.lineTo(96, -40); ctx.stroke();

  // Hull: boat body tapering to the tail.
  const hullGrad = ctx.createLinearGradient(-52, 0, 52, 0);
  hullGrad.addColorStop(0, '#7a4a2e'); hullGrad.addColorStop(0.5, '#a9713f'); hullGrad.addColorStop(1, '#7a4a2e');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-46, -52);
  ctx.quadraticCurveTo(-54, 28, -26, 78);
  ctx.quadraticCurveTo(0, 96, 26, 78);
  ctx.quadraticCurveTo(54, 28, 46, -52);
  ctx.quadraticCurveTo(0, -70, -46, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(-50, 6); ctx.quadraticCurveTo(0, 20, 50, 6); ctx.lineTo(48, 18);
  ctx.quadraticCurveTo(0, 32, -48, 18); ctx.closePath(); ctx.fill();
  // Canopy glass.
  ctx.fillStyle = '#bfe6f2';
  ctx.beginPath(); ctx.ellipse(0, -44, 30, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-11, -50, 12, 6, -0.4, 0, Math.PI * 2); ctx.fill();
  // Cabin windows.
  ctx.fillStyle = '#ffe9a8';
  for (const wx of [-30, -15, 15, 30]) {
    ctx.beginPath(); ctx.roundRect(wx - 5, -18, 10, 13, 3); ctx.fill();
  }
  // Tail fin + rudder stripes.
  ctx.fillStyle = '#c8553d';
  ctx.beginPath();
  ctx.moveTo(-9, 62); ctx.lineTo(-7, 8); ctx.quadraticCurveTo(0, -4, 7, 8); ctx.lineTo(9, 62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(-8, 30, 16, 7);
  ctx.fillStyle = '#27657f';
  ctx.fillRect(-8, 42, 16, 7);
  // Horizontal stabiliser.
  ctx.fillStyle = '#a8432f';
  ctx.beginPath();
  ctx.moveTo(-86, 74); ctx.lineTo(-16, 62); ctx.lineTo(16, 62); ctx.lineTo(86, 74);
  ctx.lineTo(78, 88); ctx.lineTo(-78, 88); ctx.closePath(); ctx.fill();

  // Wing pontoons on struts.
  for (const sx of [-138, 138]) {
    ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx, -20); ctx.lineTo(sx - 8, 34);
    ctx.moveTo(sx + (sx < 0 ? 26 : -26), -22); ctx.lineTo(sx - 8, 34);
    ctx.stroke();
    ctx.fillStyle = '#8c5a33';
    ctx.beginPath(); ctx.ellipse(sx - 8, 46, 17, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(sx - 24, 38, 32, 5);
  }
  // Cargo pod slung under the hull (gone once dropped).
  if (state.podsLeft > 0 && state.phase !== PHASE.LAND && state.phase !== PHASE.DONE) {
    ctx.fillStyle = '#3f6b4f';
    ctx.beginPath(); ctx.roundRect(-24, 84, 48, 30, 9); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('POD', 0, 103);
  }
  // Navigation lights: red port, green starboard, white tail strobe.
  const blink = Math.sin(state.elapsed * 6) > 0.2;
  ctx.fillStyle = '#ff4b4b';
  ctx.beginPath(); ctx.arc(-214, -28, blink ? 6 : 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3dff7a';
  ctx.beginPath(); ctx.arc(214, -28, blink ? 6 : 4, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0, 92, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Spray when low over the water.
  if (p.alt < 90) {
    ctx.fillStyle = 'rgba(220,242,255,0.65)';
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const t = (state.elapsed * 3 + i * 0.37) % 1;
      ctx.beginPath();
      ctx.arc(cx + side * (40 + t * 150), cy + 92 + t * 34, 3 + t * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (p.stalled) {
    ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(state.elapsed * 12) > 0 ? '#ff5b4d' : '#ffd0c8';
    ctx.fillText('⚠ STALL — nose down, throttle up', W / 2, 168);
  }
}

function updateParticles(ctx, particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { particles.splice(i, 1); continue; }
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.kind === 'pod' || pt.kind === 'flare') pt.vy += 150 * dt;
    ctx.globalAlpha = Math.min(1, pt.life);
    if (pt.kind === 'spark') {
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (pt.kind === 'pod') {
      ctx.fillStyle = '#3f6b4f';
      ctx.beginPath(); ctx.roundRect(pt.x - 17, pt.y - 11, 34, 22, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pt.x - 15, pt.y - 10); ctx.lineTo(pt.x, pt.y - 34);
      ctx.moveTo(pt.x + 15, pt.y - 10); ctx.lineTo(pt.x, pt.y - 34);
      ctx.stroke();
      ctx.fillStyle = '#f4ead2';
      ctx.beginPath(); ctx.ellipse(pt.x, pt.y - 38, 26, 9, 0, Math.PI, 0); ctx.fill();
    } else if (pt.kind === 'flare') {
      ctx.fillStyle = '#ffb340';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,60,0.35)';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 17, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
