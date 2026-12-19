// Instrument HUD + chart-room menu. The ledger chart is the permanent board:
// inked routes, stamped contracts and the live trail stay visible in flight.
import { AIRFIELDS, SORTIES, CONTENT_SCALE, airfieldByCode } from './data-archipelago.js';
import { checklist, currentObjective, PHASE } from './state.js';
import { headingDeg, bearingDeg } from './weather.js';
import { W, H } from './render-world.js';

const INK = '#f4ead2', GOLD = '#f2c14e', PANEL = 'rgba(10,16,30,0.78)';
const FONT = 'system-ui, sans-serif';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(242,193,78,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillStyle = GOLD;
    ctx.fillText(title, x + 12, y + 19);
  }
}

export function drawChart(ctx, state, x, y, w, h, big = false) {
  panel(ctx, x, y, w, h, big ? 'THE GALE LEDGER — INKED CHART' : 'LEDGER CHART');
  const mx = x + 12, my = y + 28, mw = w - 24, mh = h - 40;
  const toMap = (wx, wy) => [
    mx + ((wx + 3300) / 6600) * mw,
    my + ((wy + 2900) / 5700) * mh,
  ];
  // Sea parchment + graticule.
  ctx.fillStyle = '#14324a';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(160,200,230,0.16)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(mx + (mw / 6) * i, my); ctx.lineTo(mx + (mw / 6) * i, my + mh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my + (mh / 5) * i); ctx.lineTo(mx + mw, my + (mh / 5) * i); ctx.stroke();
  }
  // Storm fronts as hatched circles.
  for (const storm of state.storms) {
    const [sx, sy] = toMap(storm.x, storm.y);
    const sr = (storm.radius / 6600) * mw;
    ctx.fillStyle = storm.guard ? 'rgba(255,110,80,0.16)' : 'rgba(150,160,200,0.09)';
    ctx.strokeStyle = storm.guard ? 'rgba(255,140,100,0.8)' : 'rgba(170,180,220,0.5)';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (big) {
      ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb37a';
      ctx.fillText(storm.name, sx, sy - sr - 3);
    }
  }
  // Inked routes — the permanent board filling up.
  for (const sortie of SORTIES) {
    const a = airfieldByCode(sortie.from), b = airfieldByCode(sortie.to);
    const [ax, ay] = toMap(a.x, a.y), [bx, by] = toMap(b.x, b.y);
    const inked = state.inkedRoutes.has(sortie.n);
    const current = state.sortie && sortie.n === state.sortie.n && state.screen !== 'menu';
    ctx.strokeStyle = inked ? GOLD : current ? '#7dffb0' : 'rgba(200,215,235,0.20)';
    ctx.lineWidth = inked || current ? 2.4 : 1.2;
    ctx.setLineDash(current && !inked ? [6, 5] : []);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - (big ? 16 : 8), bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    if (inked) {
      // Wax stamp at the midpoint of every completed route.
      const sx = (ax + bx) / 2, sy = (ay + by) / 2 - (big ? 8 : 4);
      ctx.fillStyle = '#b8433a';
      ctx.beginPath(); ctx.arc(sx, sy, big ? 8 : 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9bd';
      ctx.font = `900 ${big ? 9 : 7}px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('✓', sx, sy + (big ? 3 : 2.5));
    }
  }
  // Live trail.
  if (state.trail.length > 1) {
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
    ctx.beginPath();
    state.trail.forEach((pt, i) => {
      const [tx, ty] = toMap(pt.x, pt.y);
      if (i) ctx.lineTo(tx, ty); else ctx.moveTo(tx, ty);
    });
    ctx.stroke();
  }
  // Airfields.
  for (const field of AIRFIELDS) {
    const [fx, fy] = toMap(field.x, field.y);
    ctx.fillStyle = '#e8d9ae';
    ctx.beginPath(); ctx.arc(fx, fy, big ? 3.4 : 2.4, 0, Math.PI * 2); ctx.fill();
    if (big) {
      ctx.font = `700 9px ${FONT}`; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(244,234,210,0.85)';
      ctx.fillText(field.code, fx + 5, fy + 3);
    }
  }
  // Objective + plane.
  const objective = state.screen === 'flying' ? currentObjective(state) : null;
  if (objective) {
    const [ox, oy] = toMap(objective.x, objective.y);
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, 7 + Math.sin(performance.now() / 180) * 1.6, 0, Math.PI * 2); ctx.stroke();
  }
  if (state.plane && state.screen !== 'menu') {
    const [px, py] = toMap(state.plane.x, state.plane.y);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(state.plane.heading);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function dial(ctx, x, y, r, label, value, min, max, unit, danger) {
  ctx.fillStyle = 'rgba(16,24,42,0.92)';
  ctx.strokeStyle = danger ? '#ff5b4d' : 'rgba(242,193,78,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(244,234,210,0.6)';
    ctx.lineWidth = i % 5 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const na = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = danger ? '#ff5b4d' : GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * (r - 9), y + Math.sin(na) * (r - 9)); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.font = `800 ${Math.round(r * 0.42)}px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x, y + r * 0.62);
  ctx.font = `700 9px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.75)';
  ctx.fillText(`${label} ${unit}`, x, y + r + 12);
}

function bar(ctx, x, y, w, label, frac, color, text) {
  ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = INK;
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 62, y - 7, w - 62, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    ctx.beginPath(); ctx.roundRect(x + 62, y - 7, (w - 62) * Math.max(0, Math.min(1, frac)), 13, 6); ctx.fill();
  }
  ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'right';
  ctx.fillStyle = frac > 0.82 ? '#0c1424' : INK;
  ctx.fillText(text, x + w - 8, y + 4);
}

export function drawHud(ctx, state, read) {
  const p = state.plane;
  const sortie = state.sortie;
  // Top bar.
  ctx.fillStyle = 'rgba(8,13,26,0.82)';
  ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 48, W, 2);
  ctx.textAlign = 'left';
  ctx.font = `900 21px ${FONT}`; ctx.fillStyle = INK;
  ctx.fillText('GALE LEDGER', 16, 32);
  ctx.font = `700 13px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`Sortie ${sortie.n}/12 · ${sortie.title} · ${airfieldByCode(sortie.from).code} → ${airfieldByCode(sortie.to).code}`, 196, 31);
  // Landfall timer.
  const mins = Math.floor(state.timer / 60), secs = Math.floor(state.timer % 60);
  ctx.textAlign = 'center';
  ctx.font = `900 24px ${FONT}`;
  ctx.fillStyle = state.timer < 30 ? '#ff5b4d' : INK;
  ctx.fillText(`⏱ ${mins}:${String(secs).padStart(2, '0')}`, W / 2 + 60, 34);
  ctx.font = `700 10px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.7)';
  ctx.fillText('TO LANDFALL', W / 2 + 60, 46 - 34 + 34);
  // Score + combo.
  ctx.textAlign = 'right';
  ctx.font = `900 22px ${FONT}`; ctx.fillStyle = INK;
  ctx.fillText(state.score.toLocaleString('en-US'), W - 196, 33);
  ctx.font = `700 10px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.7)';
  ctx.fillText('LEDGER SCORE', W - 196, 45);
  if (state.combo > 0) {
    ctx.font = `900 23px ${FONT}`; ctx.fillStyle = '#ffd76a';
    ctx.fillText(`COMBO x${state.combo}`, W - 16, 34);
  } else {
    ctx.font = `800 14px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.65)';
    ctx.fillText('combo —', W - 16, 32);
  }

  // Objective guidance arrow under the top bar.
  const objective = currentObjective(state);
  if (objective) {
    const want = bearingDeg(p.x, p.y, objective.x, objective.y);
    const diff = ((want - headingDeg(p.heading) + 540) % 360) - 180;
    const dist = Math.round(Math.hypot(objective.x - p.x, objective.y - p.y));
    ctx.save();
    ctx.translate(W / 2, 86);
    ctx.rotate((diff * Math.PI) / 180);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(9, 8); ctx.lineTo(0, 3); ctx.lineTo(-9, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center';
    const what = state.phase === PHASE.RINGS ? `Ring ${state.ringIndex + 1}` : state.phase === PHASE.DROP ? 'Drop zone' : 'Landing strip';
    const label = `${what} · ${dist} m · bearing ${String(Math.round(want)).padStart(3, '0')}°`;
    const lw = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(8,14,26,0.62)';
    ctx.beginPath(); ctx.roundRect(W / 2 - lw / 2, 106, lw, 23, 7); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(label, W / 2, 122);
  }

  // Left instruments.
  panel(ctx, 14, 62, 204, 238, 'INSTRUMENTS');
  dial(ctx, 66, 128, 38, 'SPEED', p.speed, 0, 200, 'kt', p.stalled);
  dial(ctx, 162, 128, 38, 'ALT', p.alt, 0, 1200, 'ft', p.alt < 70 && state.phase !== PHASE.LAND);
  // Artificial horizon.
  const hx = 66, hy = 232, hr = 38;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-p.roll);
  ctx.fillStyle = '#3d7ea6'; ctx.fillRect(-hr, -hr + p.pitch * 60, hr * 2, hr);
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(-hr, p.pitch * 60, hr * 2, hr);
  ctx.fillStyle = INK; ctx.fillRect(-hr, p.pitch * 60 - 1, hr * 2, 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(242,193,78,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx - 24, hy); ctx.lineTo(hx - 8, hy); ctx.lineTo(hx, hy + 6); ctx.lineTo(hx + 8, hy); ctx.lineTo(hx + 24, hy);
  ctx.stroke();
  ctx.font = `700 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(244,234,210,0.75)';
  ctx.fillText('HORIZON', hx, hy + hr + 12);
  dial(ctx, 162, 232, 38, 'HDG', headingDeg(p.heading), 0, 360, '°', false);

  // STORM READS YOU — the rival panel.
  const threatColor = { low: '#7dffb0', medium: '#ffd76a', high: '#ffb37a', critical: '#ff5b4d' }[read.threat];
  panel(ctx, W - 330, 62, 316, 168, '🌩 STORM READS YOU');
  ctx.fillStyle = threatColor;
  ctx.beginPath(); ctx.arc(W - 42, 76, 8, 0, Math.PI * 2); ctx.fill();
  ctx.font = `800 10px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = threatColor;
  ctx.fillText(read.threat.toUpperCase(), W - 56, 80);
  ctx.textAlign = 'left';
  let ly = 104;
  ctx.font = `600 13.5px ${FONT}`; ctx.fillStyle = INK;
  for (const line of read.lines) ly = wrapText(ctx, line, W - 316, ly, 288, 18);
  ctx.fillStyle = 'rgba(125,255,176,0.13)';
  ctx.beginPath(); ctx.roundRect(W - 318, ly + 2, 292, 52, 7); ctx.fill();
  ctx.font = `800 13.5px ${FONT}`; ctx.fillStyle = '#7dffb0';
  wrapText(ctx, read.counter, W - 308, ly + 20, 272, 17);

  // Ledger chart, bottom left — the board that fills permanently.
  drawChart(ctx, state, 14, 452, 302, 212);

  // Checklist + radio, bottom centre.
  panel(ctx, 428, 580, 424, 84, null);
  const items = checklist(state);
  ctx.textAlign = 'left';
  items.forEach((item, i) => {
    const ix = 444 + i * 138;
    ctx.font = `900 15px ${FONT}`;
    ctx.fillStyle = item.done ? '#7dffb0' : 'rgba(244,234,210,0.4)';
    ctx.fillText(item.done ? '☑' : '☐', ix, 606);
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillStyle = item.done ? '#b8ffd2' : INK;
    wrapText(ctx, item.label, ix + 20, 606, 112, 14);
  });
  ctx.font = `italic 600 12px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  wrapText(ctx, `📻 ${state.radio}`, 444, 640, 392, 14);

  // Fuel / hull / throttle, bottom right.
  panel(ctx, W - 330, 496, 316, 168, 'FLYING BOAT');
  bar(ctx, W - 316, 528, 288, 'FUEL', p.fuel / 100, p.fuel < 25 ? '#ff5b4d' : '#f2c14e', `${Math.round(p.fuel)}%`);
  bar(ctx, W - 316, 556, 288, 'HULL', p.hull / 100, p.hull < 35 ? '#ff5b4d' : '#7dffb0', `${Math.round(p.hull)}%`);
  bar(ctx, W - 316, 584, 288, 'THROTTLE', p.throttle, '#7db8dd', `${Math.round(p.throttle * 100)}%`);
  ctx.font = `700 12.5px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = INK;
  ctx.fillText(`Cargo pods ${'●'.repeat(state.podsLeft)}${'○'.repeat(2 - state.podsLeft)}   Flares ${state.flares}   Bank ${state.bank} marks`, W - 316, 616);
  ctx.font = `600 11.5px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.75)';
  ctx.fillText('W/S pitch · A/D bank · R/F throttle · SPACE pod/flare', W - 316, 640);

  drawContentStrip(ctx, state);
}

export function drawContentStrip(ctx, state) {
  ctx.fillStyle = 'rgba(8,13,26,0.88)';
  ctx.fillRect(0, H - 30, W, 30);
  ctx.fillStyle = GOLD; ctx.fillRect(0, H - 30, W, 1.5);
  ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.fillText(
    `${CONTENT_SCALE.sorties} sorties · ${CONTENT_SCALE.contracts} named contracts (${state.stampedContracts.size} stamped) · ${CONTENT_SCALE.airfields} airfields · ${CONTENT_SCALE.storms} storm fronts · ${CONTENT_SCALE.refits} refits · ${CONTENT_SCALE.feats} feats (${state.featsEarned.size} earned) · routes inked ${state.inkedRoutes.size}/12`,
    W / 2, H - 10,
  );
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, cy); cy += lineHeight; }
  return cy;
}

// --- Chart-room menu -------------------------------------------------------
export function menuCardRects() {
  const rects = [];
  for (let i = 0; i < 12; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    rects.push({ x: 28 + col * 262, y: 168 + row * 104, w: 248, h: 92, sortie: i + 1 });
  }
  return rects;
}

export function drawMenu(ctx, state, hoverSortie) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1d2a52'); grad.addColorStop(0.55, '#5e3a5e'); grad.addColorStop(1, '#173f5c');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // Distant island silhouettes + lantern dots.
  ctx.fillStyle = 'rgba(10,22,38,0.8)';
  for (let i = 0; i < 9; i++) {
    const ix = i * 160 - 40, ih = 46 + ((i * 53) % 60);
    ctx.beginPath();
    ctx.moveTo(ix, H - 30); ctx.lineTo(ix + 70, H - 30 - ih); ctx.lineTo(ix + 150, H - 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 60; i++) {
    ctx.globalAlpha = 0.35 + ((i * 29) % 10) / 16;
    ctx.beginPath(); ctx.arc((i * 211) % W, H - 44 - ((i * 67) % 70), 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'left';
  ctx.font = `900 54px ${FONT}`; ctx.fillStyle = INK;
  ctx.fillText('GALE LEDGER', 28, 72);
  ctx.font = `700 16px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Courier pilot of the storm archipelago — every route you fly is inked forever.', 30, 100);
  ctx.font = `600 13.5px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.85)';
  ctx.fillText('Thread the storm rings, drop the cargo pod, splash down before landfall. The fronts read your plan — heed the COUNTER.', 30, 124);
  ctx.font = `800 13px ${FONT}`; ctx.fillStyle = GOLD;
  ctx.fillText('CHOOSE A SORTIE — all 12 open; later sorties start with the earlier ledger already inked', 30, 152);

  for (const rect of menuCardRects()) {
    const sortie = SORTIES[rect.sortie - 1];
    const hover = hoverSortie === rect.sortie;
    const inked = state.inkedRoutes.has(sortie.n);
    ctx.fillStyle = hover ? 'rgba(38,52,86,0.95)' : 'rgba(12,20,38,0.88)';
    ctx.strokeStyle = hover ? GOLD : 'rgba(242,193,78,0.4)';
    ctx.lineWidth = hover ? 2.4 : 1.4;
    ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `900 13px ${FONT}`; ctx.fillStyle = GOLD;
    ctx.fillText(`SORTIE ${sortie.n}`, rect.x + 12, rect.y + 22);
    ctx.font = `900 17px ${FONT}`; ctx.fillStyle = INK;
    ctx.fillText(sortie.title, rect.x + 12, rect.y + 44);
    ctx.font = `700 12px ${FONT}`; ctx.fillStyle = '#ffd9a0';
    ctx.fillText(`${airfieldByCode(sortie.from).name} → ${airfieldByCode(sortie.to).name}`, rect.x + 12, rect.y + 62);
    ctx.font = `600 11.5px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.8)';
    ctx.fillText(`${sortie.rings} rings · storm ${Math.round(sortie.storm * 100)}% · pay ${sortie.reward}`, rect.x + 12, rect.y + 79);
    if (inked) {
      ctx.fillStyle = '#b8433a';
      ctx.beginPath(); ctx.arc(rect.x + rect.w - 24, rect.y + 24, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9bd'; ctx.font = `900 13px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('✓', rect.x + rect.w - 24, rect.y + 29);
    }
  }

  // Right column: the big inked chart + ledger tallies.
  drawChart(ctx, state, 824, 150, 428, 300, true);
  panel(ctx, 824, 462, 428, 128, 'LEDGER TALLIES');
  ctx.font = `700 13px ${FONT}`; ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.fillText(`Contracts stamped ${state.stampedContracts.size}/36 · Feats ${state.featsEarned.size}/20 · Bank ${state.bank} marks`, 838, 492);
  ctx.font = `600 12px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.85)';
  const next = state.contracts.find((c) => !state.stampedContracts.has(c.id));
  if (next) wrapText(ctx, `Next contract ${next.id}: ${next.cargo}, ${airfieldByCode(next.from).name} → ${airfieldByCode(next.to).name}, ${next.pay} marks${next.fragile ? ', fragile' : ''}.`, 838, 516, 398, 16);
  ctx.fillText('18 refits at Gale Depot Nine: pontons, storm glass, gust dampers…', 838, 556);
  ctx.font = `700 12.5px ${FONT}`; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('W/S pitch · A/D bank · R/F throttle · SPACE pod/flare', 838, 580);

  ctx.font = `600 12.5px ${FONT}`; ctx.fillStyle = 'rgba(244,234,210,0.8)'; ctx.textAlign = 'left';
  ctx.fillText('Keys 1–9, 0, -, = also launch sorties 1–12.', 30, H - 44);
  drawContentStrip(ctx, state);
}

export function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  const r = state.result;
  panel(ctx, W / 2 - 330, 190, 660, 300, null);
  ctx.textAlign = 'center';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillStyle = r.success ? '#7dffb0' : '#ff8a7a';
  ctx.fillText(r.title, W / 2, 252);
  if (r.success) {
    ctx.fillStyle = '#b8433a';
    ctx.beginPath(); ctx.arc(W / 2 + 262, 238, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(W / 2 + 262, 238, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffe9bd'; ctx.font = `900 22px ${FONT}`;
    ctx.fillText('✓', W / 2 + 262, 246);
  }
  ctx.font = `700 16px ${FONT}`; ctx.fillStyle = INK;
  r.lines.forEach((line, i) => ctx.fillText(line, W / 2, 302 + i * 34));
  ctx.font = `900 20px ${FONT}`; ctx.fillStyle = GOLD;
  ctx.fillText(`Score ${state.score.toLocaleString('en-US')} · routes inked ${state.inkedRoutes.size}/12 · contracts stamped ${state.stampedContracts.size}/36`, W / 2, 302 + r.lines.length * 34 + 14);
  drawContentStrip(ctx, state);
}
