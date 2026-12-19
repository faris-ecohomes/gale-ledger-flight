// Keyboard + mouse input. Keys are tracked as a set; the aircraft module
// reads intent (pitch/roll/throttle axes) rather than raw key codes.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const input = {
    keys,
    mouseX: 0.5, mouseY: 0.5, mouseActive: false, mouseDown: false,
    pitchAxis: 0, rollAxis: 0, throttleAxis: 0,
    consumeAction: null,
  };

  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) onAction(k);
    keys.add(k);
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) / r.width;
    input.mouseY = (e.clientY - r.top) / r.height;
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', () => { input.mouseDown = true; onAction('click'); });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('mouseleave', () => { input.mouseActive = false; });

  input.poll = () => {
    const has = (...ks) => ks.some((k) => keys.has(k));
    input.pitchAxis = (has('w', 'arrowup') ? 1 : 0) + (has('s', 'arrowdown') ? -1 : 0);
    input.rollAxis = (has('d', 'arrowright') ? 1 : 0) + (has('a', 'arrowleft') ? -1 : 0);
    input.throttleAxis = (has('r', 'shift') ? 1 : 0) + (has('f', 'control') ? -1 : 0);
    // Mouse steering blends in only while the pointer is held down, so the
    // keyboard stays authoritative for precise ring work.
    if (input.mouseActive && input.mouseDown) {
      input.rollAxis += Math.max(-1, Math.min(1, (input.mouseX - 0.5) * 2.4));
      input.pitchAxis += Math.max(-1, Math.min(1, (0.5 - input.mouseY) * 2.2));
    }
    input.pitchAxis = Math.max(-1, Math.min(1, input.pitchAxis));
    input.rollAxis = Math.max(-1, Math.min(1, input.rollAxis));
  };
  return input;
}
