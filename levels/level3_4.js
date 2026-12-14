export const level3_4 = {
  id: 'level-3-4',
  name: "Sentiero dei Geyser Magmatici",
  theme: {
    skyTop: 0x4a2763,
    skyBottom: 0xff7e4d,
    fogColor: 0xd1715a,
    fogDensity: 0.0068,
    sunColor: 0xffbe7a,
    hemiSky: 0xff9e75,
    hemiGround: 0x472837,
    stone: 0xe3c7b0,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [6, 0.6, -11.5], size: [5.4, 2.2, 5.4] },
    { pos: [-6, 1.2, -23], size: [5.4, 2.2, 5.4] },
    { pos: [0, 1.8, -34.5], size: [6.4, 2.2, 8] },
    { pos: [0, 2.4, -47], size: [7.5, 2.6, 7.5] },
    { pos: [-6.5, 3.0, -59], size: [5.4, 2.2, 5.4] },
    { pos: [6.5, 3.6, -71], size: [5.4, 2.2, 5.4] },
    { pos: [0, 4.2, -83.5], size: [6.4, 2.2, 9] },
    { pos: [0, 4.8, -97], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  craters: [
    { pos: [6, 0.6, -11.5], dir: 'up', height: 5.2, interval: 3.2, phase: 0 },
    { pos: [-6, 1.2, -23], dir: 'up', height: 5.2, interval: 3.2, phase: 1.4 },
    { pos: [0, 1.8, -34.5], dir: 'up', height: 5.5, interval: 3.1, phase: 0.7 },
    { pos: [-6.5, 3.0, -59], dir: 'up', height: 5.2, interval: 3.1, phase: 0.2 },
    { pos: [6.5, 3.6, -71], dir: 'up', height: 5.2, interval: 3.1, phase: 1.7 },
    { pos: [0, 4.2, -83.5], dir: 'up', height: 5.6, interval: 3.0, phase: 0.9 }
  ],
  checkpoints: [[0, 2.4, -47]],
  gems: [
    [6, 2.4, -11.5],
    [-6, 3.0, -23],
    [0, 3.6, -34.5],
    [-6.5, 4.8, -59],
    [6.5, 5.4, -71]
  ],
  portal: [0, 4.8, -98]
};