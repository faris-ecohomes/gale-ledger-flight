// Gale Ledger — entry point. Wires input, audio, flight model, missions,
// weather rival and the two renderers into one requestAnimationFrame loop.
import { createCampaign, startSortie, PHASE } from './state.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { updateStorms, stormReadsYou, storminessAt } from './weather.js';
import { updateAircraft } from './aircraft.js';
import { updateMissions, dropPodOrFlare } from './missions.js';
import { createWorldRenderer, W, H } from './render-world.js';
import { drawHud, drawMenu, drawResults, menuCardRects } from './render-hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createCampaign();
const audio = createAudio();
const world = createWorldRenderer();
let hoverSortie = null;

// Open on a campaign already in progress (sortie 9 next) so the chart room
// shows an inked ledger; launching any sortie reseeds honestly to that point.
startSortie(state, 9);
state.screen = 'menu';

const SORTIE_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];

function launch(sortieN) {
  audio.unlock();
  startSortie(state, sortieN);
  audio.radio();
}

const input = createInput(canvas, (key) => {
  audio.unlock();
  if (state.screen === 'menu') {
    const idx = SORTIE_KEYS.indexOf(key);
    if (idx >= 0) launch(idx + 1);
    if (key === 'click' && hoverSortie) launch(hoverSortie);
    return;
  }
  if (state.screen === 'results') {
    if (key === 'enter' && state.sortie.n < 12) launch(state.sortie.n + 1);
    if (key === 'm' || key === 'escape') state.screen = 'menu';
    return;
  }
  if (state.screen === 'flying') {
    if (key === ' ') {
      const events = [];
      dropPodOrFlare(state, events);
      handleEvents(events);
    }
    if (key === 'escape' || key === 'm') state.screen = 'menu';
    if (key === 'enter' && state.phase === PHASE.DONE) state.screen = 'results';
  }
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  hoverSortie = null;
  if (state.screen === 'menu') {
    for (const card of menuCardRects()) {
      if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
        hoverSortie = card.sortie;
      }
    }
  }
  canvas.style.cursor = hoverSortie ? 'pointer' : 'crosshair';
});

function handleEvents(events) {
  world.handleEvents(events, state);
  for (const e of events) {
    if (e.type === 'ring') audio.ring(e.combo);
    if (e.type === 'pod') audio.pod();
    if (e.type === 'flare') audio.flare();
    if (e.type === 'stamp') audio.stamp();
    if (e.type === 'phase' || e.type === 'bounce') audio.radio();
    if (e.type === 'storm-hit') audio.alarm();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.poll();

  if (state.screen === 'flying') {
    const events = [];
    updateStorms(state, dt);
    const { stormLevel } = updateAircraft(state, input, dt, events);
    updateMissions(state, dt, events);
    handleEvents(events);
    audio.engine(state.plane.throttle, stormLevel, true);
    world.draw(ctx, state, dt);
    drawHud(ctx, state, stormReadsYou(state));
  } else if (state.screen === 'results') {
    updateStorms(state, dt);
    audio.engine(0, 0, false);
    world.draw(ctx, state, dt);
    drawResults(ctx, state);
  } else {
    updateStorms(state, dt);
    state.elapsed += dt;
    audio.engine(0, 0, false);
    drawMenu(ctx, state, hoverSortie);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for debugging and automated screenshot steering.
window.GALE = { state, startSortie: (n) => launch(n), storminessAt };
