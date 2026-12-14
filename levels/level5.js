export const level5 = {
  id: 'level-5',
  name: "Santuario Solare",
  theme: {
    skyTop: 0x090f26,
    skyBottom: 0x3b2c66,
    fogColor: 0x1f1e42,
    fogDensity: 0.0058,
    sunColor: 0xffe29c,
    hemiSky: 0x7c9eff,
    hemiGround: 0x33221a,
    stone: 0x393f54,
    trim: 0xffca4b,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.5, -15], size: [5.0, 1.2, 5.0], move: { axis: 'x', range: 4.5, speed: 1.7, phase: 0 } },
    { pos: [0, 1.0, -27], size: [5.4, 2.2, 10.5] },
    { pos: [0, 8.5, -42], size: [8.0, 2.6, 8.0] },
    { pos: [0, 8.5, -53], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.0, speed: 1.75, phase: 0 } },
    { pos: [0, 9.0, -66], size: [7.0, 2.2, 12.5] },
    { pos: [0, 9.5, -79.5], size: [7.5, 2.6, 7.5] },
    { pos: [-8.5, 10.0, -91.5], size: [4.8, 2.2, 4.8] },
    { pos: [0, 17.0, -101.5], size: [6.4, 2.2, 6.4] },
    { pos: [0, 21.0, -111.5], size: [4.8, 1.2, 4.8], move: { axis: 'y', range: 3.5, speed: 1.7, phase: -Math.PI / 2 } },
    { pos: [0, 24.5, -124], size: [11, 3.5, 11] }
  ],
  jumpPads: [
    { pos: [0, 1.25, -30.5], size: [2.6, 0.45, 2.6], power: 24.5 },
    { pos: [-8.5, 10.25, -91.5], size: [2.6, 0.45, 2.6], power: 24.5 }
  ],
  hazards: [
    { pos: [0, 1.95, -26.0], length: 5.0, speed: 2.0 },
    { pos: [0, 9.95, -63.0], length: 6.4, speed: 1.95 },
    { pos: [0, 9.95, -69.0], length: 6.4, speed: -2.15 },
    { pos: [0, 17.95, -101.5], length: 5.8, speed: 1.9 }
  ],
  checkpoints: [
    [0, 8.5, -42],
    [0, 9.5, -79.5]
  ],
  gems: [
    [0, 2.8, -9.5],
    [0, 10.6, -36.0],
    [0, 12.2, -66.0],
    [-4.2, 12.0, -85.5],
    [0, 27.0, -119.5]
  ],
  portal: [0, 24.5, -126]
};