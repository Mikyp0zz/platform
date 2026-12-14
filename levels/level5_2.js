// levels/level5_2.js
export const level5_2 = {
  id: 'level-5-2',
  name: "Portali del Firmamento",
  theme: {
    divine: true,
    skyTop: 0x2b6cb0,
    skyBottom: 0xfff3b0,
    fogColor: 0xffe8a3,
    fogDensity: 0.0045,
    sunColor: 0xfff8dc,
    hemiSky: 0xdbeafe,
    hemiGround: 0xd4a373,
    stone: 0xf8f9fa,
    trim: 0xffd166,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 8, -46], size: [8, 3, 12] },
    { pos: [6.5, 11.5, -74], size: [6.5, 2.5, 7] },
    { pos: [-2, 15.5, -99], size: [7.5, 2.8, 10] },
    { pos: [0, 24.5, -152], size: [11, 3.5, 11] }
  ],
  updrafts: [
    { pos: [0, 0, -9], radius: 2.8, height: 11, force: 58, maxSpeed: 15.5 },
    { pos: [-2, 15.5, -110], radius: 2.7, height: 12, force: 60, maxSpeed: 16.0 }
  ],
  solarRings: [
    { pos: [0, 9.5, -14], dir: [0, 0.25, -1], radius: 2.4, speed: 27.5, dashMultiplier: 1.2 },
    { pos: [0, 10.5, -30], dir: [0, 0.2, -1], radius: 2.4, speed: 28.0, dashMultiplier: 1.2 },
    { pos: [0, 10.2, -58], dir: [0.38, 0.28, -1], radius: 2.35, speed: 28.0, dashMultiplier: 1.22 },
    { pos: [6.5, 13.8, -82], dir: [-0.42, 0.3, -1], radius: 2.3, speed: 28.5, dashMultiplier: 1.22 },
    { pos: [-2, 25.5, -115], dir: [0.1, 0.22, -1], radius: 2.3, speed: 29.0, dashMultiplier: 1.24 },
    { pos: [0, 26.5, -133], dir: [0, 0.18, -1], radius: 2.25, speed: 29.0, dashMultiplier: 1.24 }
  ],
  judgmentColumns: [
    { pos: [0, 8, -43], radius: 2.1, height: 22, interval: 3.0, warning: 1.1, duration: 0.95, phase: 0 },
    { pos: [0, 8, -49], radius: 2.1, height: 22, interval: 3.0, warning: 1.1, duration: 0.95, phase: 1.5 },
    {
      pos: [-2, 15.5, -99],
      radius: 1.55,
      height: 22,
      continuous: true,
      move: { axis: 'x', range: 2.6, speed: 2.1, phase: 0 }
    }
  ],
  checkpoints: [
    [0, 8, -51],
    [-2, 15.5, -103]
  ],
  gems: [
    [0, 11.8, -22],
    [0, 11.2, -46],
    [3.2, 14.5, -66],
    [-2, 22.0, -110],
    [0, 28.2, -142]
  ],
  portal: [0, 24.5, -154]
};