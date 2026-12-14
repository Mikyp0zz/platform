export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.pointerLocked = false;
    this.isDragging = false;

    this.jumpQueued = false;
    this.dashQueued = false;
    this.poundQueued = false;
    this.respawnQueued = false;

    this.onPointerLockLost = null;
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat && !this.keys.has(e.code)) {
        if (e.code === 'Space') this.jumpQueued = true;
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.dashQueued = true;
        if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') this.poundQueued = true;
        if (e.code === 'KeyR') this.respawnQueued = true;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isDragging = false;
      this.clearTransient();
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.domElement;
      const wasLocked = this.pointerLocked;
      this.pointerLocked = locked;
      this.mouseDX = 0;
      this.mouseDY = 0;

      if (wasLocked && !locked && this.onPointerLockLost) {
        this.onPointerLockLost();
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (this.pointerLocked || this.isDragging) {
        const mx = e.movementX || 0;
        const my = e.movementY || 0;
        // Ignora eventuali spike anomali del browser all'aggancio del Pointer Lock
        if (Math.abs(mx) < 250 && Math.abs(my) < 250) {
          this.mouseDX += mx;
          this.mouseDY += my;
        }
      }
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (e.button === 2) {
        this.dashQueued = true;
      } else if (e.button === 0) {
        this.isDragging = true;
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  requestLock() {
    try {
      const res = this.domElement.requestPointerLock?.();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch (_) {}
  }

  exitLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  getMoveVector() {
    let x = 0;
    let z = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z };
  }

  isJumpHeld() {
    return this.keys.has('Space');
  }

  consumeMouseDelta() {
    const dx = this.mouseDX;
    const dy = this.mouseDY;
    this.mouseDX = 0;
    this.mouseDY = 0;
    return { dx, dy };
  }

  consumeJump() {
    const v = this.jumpQueued;
    this.jumpQueued = false;
    return v;
  }

  consumeDash() {
    const v = this.dashQueued;
    this.dashQueued = false;
    return v;
  }

  consumePound() {
    const v = this.poundQueued;
    this.poundQueued = false;
    return v;
  }

  consumeRespawn() {
    const v = this.respawnQueued;
    this.respawnQueued = false;
    return v;
  }

  clearTransient() {
    this.jumpQueued = false;
    this.dashQueued = false;
    this.poundQueued = false;
    this.respawnQueued = false;
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
}