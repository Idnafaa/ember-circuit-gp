// The pad: arrows or WASD to drive, Space as the handbrake, R to restart,
// Enter to start. Also remembers one-shot presses for the menus.

export class Pad {
  constructor() {
    this.down = new Set();
    this.justPressed = new Set();
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.justPressed.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
  }

  get gas() { return this.down.has('ArrowUp') || this.down.has('KeyW'); }
  get slow() { return this.down.has('ArrowDown') || this.down.has('KeyS'); }
  get left() { return this.down.has('ArrowLeft') || this.down.has('KeyA'); }
  get right() { return this.down.has('ArrowRight') || this.down.has('KeyD'); }
  get drift() { return this.down.has('Space'); }

  // The player's control frame for one physics step.
  read() {
    return {
      throttle: this.gas ? 1 : 0,
      brake: this.slow ? 1 : 0,
      steer: (this.left ? -1 : 0) + (this.right ? 1 : 0),
      handbrake: this.drift,
    };
  }

  tapped(code) {
    const found = this.justPressed.has(code);
    this.justPressed.delete(code);
    return found;
  }

  clearHits() { this.justPressed.clear(); }
}
