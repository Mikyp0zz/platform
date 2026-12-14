// levels/level5_4.js
export const level5_4 = {
  id: 'level-5-4',
  name: "Giudizio dell'Alba",
  theme: {
    divine: true,
    skyTop: 0x1d4ed8,
    skyBottom: 0xfde047,
    fogColor: 0xfef08a,
    fogDensity: 0.0046,
    sunColor: 0xfff9db,
    hemiSky: 0xdbeafe,
    hemiGround: 0xb45309,
    stone: 0xf8fafc,
    trim: 0xf59e0b,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.2, -14], size: [3.6, 2.2, 16] },
    { pos: [0, 0.5, -28], size: [8, 2.6, 9] },
    { pos: [0, 1.0, -39], size: [7, 2.8, 7] },
    { pos: [0, 1.5, -50], size: [5.2, 1.2, 5.2], move: { axis: 'x', range: 4.5, speed: 1.6, phase: 0 } },
    { pos: [0, 2.2, -62], size: [6.5, 2.6, 8] },
    { pos: [0, 2.8, -73], size: [7.5, 3, 7.5] },
    { pos: [0, 3.0, -86], size: [3.6, 2.2, 14] },
    { pos: [0, 3.5, -101], size: [11, 3.5, 11] }
  ],
  solarRings: [
    { pos: [0, 4.8, -86], dir: [0, 0.15, -1], radius: 2.1, speed: 24.5, dashMultiplier: 1.15 }
  ],
  judgmentColumns: [
    { pos: [0, 0.2, -14], radius: 1.9, height: 24, continuous: true },
    { pos: [0, 0.5, -25.5], radius: 1.75, height: 24, interval: 2.7, warning: 1.0, duration: 0.9, phase: 0 },
    { pos: [-2.2, 0.5, -28], radius: 1.75, height: 24, interval: 2.7, warning: 1.0, duration: 0.9, phase: 0.9 },
    { pos: [2.2, 0.5, -30.5], radius: 1.75, height: 24, interval: 2.7, warning: 1.0, duration: 0.9, phase: 1.8 },
    {
      pos: [0, 1.5, -50],
      radius: 1.65,
      height: 24,
      interval: 2.6,
      warning: 0.95,
      duration: 0.85,
      move: { axis: 'x', range: 4.5, speed: 1.6, phase: 0 }
    },
    {
      pos: [0, 2.2, -60],
      radius: 1.35,
      height: 24,
      continuous: true,
      move: { axis: 'x', range: 2.3, speed: 2.3, phase: 0 }
    },
    {
      pos: [0, 2.2, -64],
      radius: 1.35,
      height: 24,
      continuous: true,
      move: { axis: 'x', range: 2.3, speed: 2.3, phase: Math.PI }
    },
    { pos: [0, 3.0, -82], radius: 1.85, height: 24, continuous: true },
    { pos: [0, 3.0, -90], radius: 1.85, height: 24, continuous: true }
  ],
  checkpoints: [
    [0, 1.0, -39],
    [0, 2.8, -73]
  ],
  gems: [
    [0, 2.0, -14],
    [0, 2.3, -28],
    [-4.5, 3.6, -50],
    [0, 4.0, -62],
    [0, 5.4, -86]
  ],
  portal: [0, 3.5, -103]
};