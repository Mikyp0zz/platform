export class AudioController {
      constructor() {
        this.ctx = null;
        this.muted = false;
      }

      init() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      }

      toggleMute() {
        this.muted = !this.muted;
        return this.muted;
      }

      playTone({ type = 'sine', freq = 440, endFreq = null, duration = 0.15, volume = 0.15, delay = 0 }) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      }

      playJump() {
        this.playTone({ type: 'triangle', freq: 240, endFreq: 520, duration: 0.14, volume: 0.16 });
      }

      playDoubleJump() {
        this.playTone({ type: 'sine', freq: 380, endFreq: 860, duration: 0.18, volume: 0.16 });
        this.playTone({ type: 'triangle', freq: 560, endFreq: 1040, duration: 0.14, volume: 0.1, delay: 0.03 });
      }

      playDash() {
        this.playTone({ type: 'sawtooth', freq: 620, endFreq: 160, duration: 0.19, volume: 0.12 });
        this.playTone({ type: 'sine', freq: 900, endFreq: 320, duration: 0.16, volume: 0.1 });
      }

      playGroundPoundStart() {
        this.playTone({ type: 'triangle', freq: 440, endFreq: 190, duration: 0.12, volume: 0.14 });
      }

      playGroundPoundImpact() {
        this.playTone({ type: 'sawtooth', freq: 150, endFreq: 42, duration: 0.28, volume: 0.22 });
        this.playTone({ type: 'sine', freq: 95, endFreq: 35, duration: 0.32, volume: 0.24 });
      }

      playBounce(superBounce = false) {
        const base = superBounce ? 320 : 240;
        const top = superBounce ? 1180 : 780;
        this.playTone({ type: 'sine', freq: base, endFreq: top, duration: 0.28, volume: 0.2 });
        this.playTone({ type: 'triangle', freq: base * 1.5, endFreq: top * 1.25, duration: 0.22, volume: 0.12, delay: 0.04 });
      }

      playGem() {
        this.playTone({ type: 'sine', freq: 660, endFreq: 660, duration: 0.09, volume: 0.14 });
        this.playTone({ type: 'sine', freq: 880, endFreq: 880, duration: 0.12, volume: 0.14, delay: 0.06 });
        this.playTone({ type: 'triangle', freq: 1320, endFreq: 1320, duration: 0.18, volume: 0.12, delay: 0.12 });
      }

      playCheckpoint() {
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((n, i) => {
          this.playTone({ type: 'triangle', freq: n, duration: 0.22, volume: 0.13, delay: i * 0.07 });
        });
      }

      playPortal() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, i) => {
          this.playTone({ type: 'sine', freq: n, duration: 0.3, volume: 0.15, delay: i * 0.075 });
        });
      }

      playHurt() {
        this.playTone({ type: 'sawtooth', freq: 220, endFreq: 70, duration: 0.26, volume: 0.18 });
        this.playTone({ type: 'square', freq: 150, endFreq: 55, duration: 0.22, volume: 0.12, delay: 0.04 });
      }

      playParkourSpawn() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
          this.playTone({ type: 'triangle', freq: n, duration: 0.16, volume: 0.13, delay: i * 0.045 });
        });
      }

      playBossRoar() {
        this.playTone({ type: 'sawtooth', freq: 115, endFreq: 48, duration: 0.55, volume: 0.22 });
        this.playTone({ type: 'triangle', freq: 82, endFreq: 38, duration: 0.65, volume: 0.24, delay: 0.05 });
      }

      playBossHit() {
        this.playTone({ type: 'sawtooth', freq: 180, endFreq: 42, duration: 0.36, volume: 0.24 });
        this.playTone({ type: 'sine', freq: 980, endFreq: 320, duration: 0.28, volume: 0.18 });
        this.playTone({ type: 'triangle', freq: 1320, endFreq: 660, duration: 0.24, volume: 0.14, delay: 0.05 });
      }

      playBossDefeat() {
        this.playTone({ type: 'sawtooth', freq: 140, endFreq: 36, duration: 0.7, volume: 0.22 });
        const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
        fanfare.forEach((n, i) => {
          this.playTone({ type: 'triangle', freq: n, duration: 0.34, volume: 0.16, delay: 0.12 + i * 0.08 });
        });
      }
    }
