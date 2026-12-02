// Keyboard input: arrows or WASD to drive, Space as the handbrake, R to
// restart, Enter to start. Also tracks one-shot presses for the menus.

export class Keyboard {
  constructor() {
    this.held = new Set();
    this.tapped = new Set();
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.tapped.add(e.code);
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.held.clear());
  }

  get forward() { return this.held.has('ArrowUp') || this.held.has('KeyW'); }
  get back() { return this.held.has('ArrowDown') || this.held.has('KeyS'); }
  get turnLeft() { return this.held.has('ArrowLeft') || this.held.has('KeyA'); }
  get turnRight() { return this.held.has('ArrowRight') || this.held.has('KeyD'); }
  get slide() { return this.held.has('Space'); }

  // The player's control frame for one physics step.
  drive() {
    return {
      throttle: this.forward ? 1 : 0,
      brake: this.back ? 1 : 0,
      steer: (this.turnLeft ? -1 : 0) + (this.turnRight ? 1 : 0),
      handbrake: this.slide,
    };
  }

  wasPressed(code) {
    const hit = this.tapped.has(code);
    this.tapped.delete(code);
    return hit;
  }

  clearTaps() { this.tapped.clear(); }
}
