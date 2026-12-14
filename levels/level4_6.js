export const level4_6 = {
  id: 'level-4-6',
  name: "L'Inseguitore Silente",
  theme: {
    skyTop: 0x140d26,
    skyBottom: 0xc2583e,
    fogColor: 0x331c41,
    fogDensity: 0.0064,
    sunColor: 0xffb868,
    hemiSky: 0x8260c8,
    hemiGround: 0x1c0f28,
    stone: 0x2f2744,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  shadowEchoZones: [
    { min: [-12, -5, -35], max: [12, 12, -5.5], delay: 0.4 },
    { min: [-14, -5, -72], max: [14, 14, -44.5], delay: 0.4 }
  ],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 10] },
    { pos: [0, 0.8, -13], size: [5.6, 2.2, 12] },
    { pos: [-5.5, 1.6, -24], size: [5.2, 2.2, 9] },
    { pos: [4.5, 2.2, -31], size: [5.2, 2.2, 8] },
    { pos: [0, 2.8, -40], size: [8.0, 2.6, 8.5] },
    { pos: [0, 3.6, -52], size: [5.4, 2.2, 12] },
    { pos: [-6.5, 4.4, -63], size: [5.2, 2.2, 10] },
    { pos: [4.5, 5.2, -69], size: [5.2, 2.2, 8] },
    { pos: [0, 6.0, -79], size: [8.5, 3, 8.5] }
  ],
  checkpoints: [[0, 2.8, -40]],
  gems: [
    [0, 2.6, -13],
    [-5.5, 3.4, -24],
    [4.5, 4.0, -31],
    [0, 5.4, -52],
    [-6.5, 6.2, -63]
  ],
  portal: [0, 6.0, -80.5]
};