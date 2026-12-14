export const level1_3 = {
  id: 'level-1-3',
  name: "Acquedotti Sospesi",
  theme: {
    skyTop: 0x3578d4,
    skyBottom: 0xffd9a6,
    fogColor: 0xe4d1ad,
    fogDensity: 0.0072,
    sunColor: 0xfff4dc,
    hemiSky: 0x9ed4ff,
    hemiGround: 0x877259,
    stone: 0xeee9de,
    trim: 0x3eb489,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.4, -12], size: [4.2, 2.2, 9] },
    { pos: [0, 0.8, -23.5], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 3.6, speed: 1.4, phase: 0 } },
    { pos: [0, 1.2, -35], size: [4.2, 2.2, 9] },
    { pos: [7.5, 1.8, -35], size: [3.8, 2.0, 3.8] },
    { pos: [0, 2.0, -47.5], size: [7.5, 2.6, 7.5] },
    { pos: [-5.5, 2.8, -57.5], size: [4.4, 2.2, 6.5] },
    { pos: [5.5, 3.6, -67.5], size: [4.4, 2.2, 6.5] },
    { pos: [0, 4.2, -78], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 4.8, speed: 1.5, phase: 0 } },
    { pos: [0, 4.8, -89], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 2.0, -47.5]],
  gems: [
    [0, 2.0, -12],
    [7.5, 3.4, -35],
    [-5.5, 4.4, -57.5],
    [5.5, 5.2, -67.5],
    [0, 6.0, -78]
  ],
  portal: [0, 4.8, -90]
};