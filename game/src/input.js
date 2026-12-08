// Keyboard and mouse input. Movement keys are read live; pass and shoot
// are one-shot actions, stashed as pending flags and consumed once by the
// game loop (so a press is never eaten before the step that reads it).
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 640, y: 360, clicked: false };
    this.pendingPass = false;
    this.pendingShoot = false;
    this.pendingStart = false;
    this.sprint = false;
    this.canvas = canvas;
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (e.key === ' ' || e.key.toLowerCase() === 'j') this.pendingPass = true;
      if (e.key === 'Shift' || e.key.toLowerCase() === 'k') this.pendingShoot = true;
      if (e.key.toLowerCase() === 'p' || e.key.toLowerCase() === 'r' || e.key.toLowerCase() === 'm') this.pendingStart = true;
      if (e.key.toLowerCase() === 'l') this.sprint = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (e.key.toLowerCase() === 'l') this.sprint = false;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (this.canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (this.canvas.height / r.height);
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (this.canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (this.canvas.height / r.height);
      this.mouse.clicked = true;
      this.pendingStart = true;
    });
  }

  // Normalised move vector from WASD / arrow keys, {x, y} in [-1, 1].
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  isDown(key) {
    return this.keys.has(key);
  }

  consumePass() {
    const v = this.pendingPass;
    this.pendingPass = false;
    return v;
  }

  consumeShoot() {
    const v = this.pendingShoot;
    this.pendingShoot = false;
    return v;
  }

  consumeStart() {
    const v = this.pendingStart || this.mouse.clicked;
    this.pendingStart = false;
    this.mouse.clicked = false;
    return v;
  }

  consumeClickPass() {
    const v = this.mouse.clicked;
    this.mouse.clicked = false;
    return v;
  }
}
