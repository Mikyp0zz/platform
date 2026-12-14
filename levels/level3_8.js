export const level3_8 = {
  id: 'level-3-8',
  name: "Bastioni di Ossidiana",
  theme: {
    skyTop: 0x3e1c4f,
    skyBottom: 0xff6430,
    fogColor: 0xbd5942,
    fogDensity: 0.0064,
    sunColor: 0xffa45b,
    hemiSky: 0xff8a61,
    hemiGround: 0x3a1c29,
    stone: 0xd9b99f,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [-5.5, 0.6, -12.5], size: [4.4, 2.2, 9] },
    { pos: [5.5, 0.6, -12.5], size: [4.4, 2.2, 9] },
    { pos: [0, 1.4, -24.5], size: [5.8, 2.2, 5.8] },
    { pos: [0, 9.2, -37], size: [6.8, 2.4, 10] },
    { pos: [-6, 9.2, -35], size: [2.4, 2.6, 2.4] },
    { pos: [6, 9.2, -39], size: [2.4, 2.6, 2.4] },
    { pos: [0, 10.0, -50.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 10.8, -63], size: [6.2, 2.2, 9] },
    { pos: [0, 11.6, -76], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 1.65, -24.5], size: [2.6, 0.45, 2.6], power: 23.5 }
  ],
  hazards: [],
  craters: [
    { pos: [-3.3, 0.6, -12.5], dir: 'right', range: 6.6, interval: 3.2, phase: 0 },
    { pos: [3.3, 0.6, -12.5], dir: 'left', range: 6.6, interval: 3.2, phase: 1.6 },
    { pos: [-4.8, 9.2, -35], dir: 'right', range: 8.0, interval: 3.1, phase: 0.4 },
    { pos: [4.8, 9.2, -39], dir: 'left', range: 8.0, interval: 3.1, phase: 1.95 },
    { pos: [0, 10.8, -63], dir: 'up', height: 5.8, interval: 3.0, phase: 0.8 }
  ],
  checkpoints: [[0, 10.0, -50.5]],
  gems: [
    [-5.5, 2.2, -12.5],
    [5.5, 2.2, -12.5],
    [0, 7.4, -30.5],
    [0, 11.2, -37],
    [0, 12.8, -63]
  ],
  portal: [0, 11.6, -77]
};