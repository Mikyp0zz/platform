export const level3_7 = {
  id: 'level-3-7',
  name: "Caldera delle Lame",
  theme: {
    skyTop: 0x421f54,
    skyBottom: 0xff6b38,
    fogColor: 0xc25f48,
    fogDensity: 0.0066,
    sunColor: 0xffab63,
    hemiSky: 0xff8f66,
    hemiGround: 0x3d1f2d,
    stone: 0xdcbda4,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.5, -13.5], size: [6.8, 2.2, 11] },
    { pos: [7, 1.2, -25.5], size: [5.2, 2.2, 5.2] },
    { pos: [0, 2.0, -36], size: [5.4, 2.2, 5.4] },
    { pos: [-7, 2.8, -46.5], size: [5.2, 2.2, 5.2] },
    { pos: [0, 3.5, -58], size: [7.5, 2.6, 7.5] },
    { pos: [0, 4.0, -72.5], size: [7.0, 2.2, 12] },
    { pos: [0, 4.8, -86], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 4.8, speed: 1.6, phase: 0 } },
    { pos: [0, 5.6, -98.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [
    { pos: [0, 1.45, -13.5], length: 5.4, speed: 1.55 },
    { pos: [0, 4.95, -72.5], length: 5.6, speed: -1.7 }
  ],
  craters: [
    { pos: [7, 1.2, -25.5], dir: 'up', height: 5.4, interval: 3.1, phase: 0 },
    { pos: [-7, 2.8, -46.5], dir: 'up', height: 5.4, interval: 3.1, phase: 1.5 }
  ],
  checkpoints: [[0, 3.5, -58]],
  gems: [
    [0, 2.5, -13.5],
    [7, 3.0, -25.5],
    [-7, 4.6, -46.5],
    [0, 6.0, -72.5],
    [0, 6.6, -86]
  ],
  portal: [0, 5.6, -99.5]
};