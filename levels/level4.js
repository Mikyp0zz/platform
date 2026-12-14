export const level4 = {
  id: 'level-4',
  name: "Torre del Crepuscolo",
  theme: {
    skyTop: 0x1a1442,
    skyBottom: 0x9c4299,
    fogColor: 0x5c3075,
    fogDensity: 0.0068,
    sunColor: 0xffd2f0,
    hemiSky: 0xc28cff,
    hemiGround: 0x2a1d3d,
    stone: 0xd5d2e6,
    trim: 0xffca4b,
    moving: 0x4be3ff
  },
  killY: -12,
  spawn: [0, 0.2, 1],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 6.5, -11], size: [7.2, 2.2, 7.2] },
    { pos: [0, 6.5, -21], size: [7.2, 2.2, 7.2] },
    { pos: [8.5, 13.5, -21], size: [7.4, 2.4, 7.4] },
    { pos: [16.5, 14.0, -13], size: [5.5, 2.2, 5.5] },
    { pos: [8.5, 21.5, -6], size: [7.2, 2.2, 7.2] },
    { pos: [8.5, 25.2, 0.5], size: [4.2, 1.6, 4.2] },
    { pos: [0, 21.5, -6], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.0, speed: 1.55, phase: 0 } },
    { pos: [-8.5, 21.5, -6], size: [6.4, 2.2, 6.4] },
    { pos: [-8.5, 30.0, -17], size: [9.5, 3, 10] }
  ],
  jumpPads: [
    { pos: [0, 0.25, -2.6], size: [2.6, 0.45, 2.6], power: 23.5 },
    { pos: [0, 6.75, -23.1], size: [2.6, 0.45, 2.6], power: 24.0 },
    { pos: [16.5, 14.25, -11.4], size: [2.6, 0.45, 2.6], power: 24.5 },
    { pos: [-8.5, 21.75, -6.0], size: [2.8, 0.45, 2.8], power: 25.5 }
  ],
  hazards: [
    { pos: [0, 7.45, -20.0], length: 5.8, speed: 1.75 },
    { pos: [16.5, 14.95, -13.8], length: 4.4, speed: -1.9 },
    { pos: [-8.5, 30.95, -14.2], length: 6.2, speed: 1.45 }
  ],
  checkpoints: [[8.5, 13.5, -21]],
  gems: [
    [0, 7.8, -6.5],
    [4.2, 15.8, -21],
    [12.5, 23.2, -9.2],
    [8.5, 27.0, 0.5],
    [-8.5, 32.4, -14.2]
  ],
  portal: [-8.5, 30.0, -20.0]
};