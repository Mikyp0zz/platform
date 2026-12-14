export const level3_2 = {
  id: 'level-3-2',
  name: "Fumarole d'Ambra",
  theme: {
    skyTop: 0x4f2c69,
    skyBottom: 0xff8a5b,
    fogColor: 0xd97d66,
    fogDensity: 0.0068,
    sunColor: 0xffc88a,
    hemiSky: 0xffa880,
    hemiGround: 0x4d2e3d,
    stone: 0xe8cfb8,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.4, -14], size: [6.8, 2.2, 12] },
    { pos: [6.5, 1.0, -27], size: [6.2, 2.2, 6.2] },
    { pos: [0, 1.6, -39.5], size: [7.5, 2.6, 7.5] },
    { pos: [-6.5, 2.2, -52], size: [6.4, 2.2, 10] },
    { pos: [0, 2.8, -65], size: [6.2, 2.2, 6.2] },
    { pos: [0, 3.4, -79], size: [6.8, 2.2, 12] },
    { pos: [0, 4.0, -93], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  craters: [
    { pos: [0, 0.4, -14], dir: 'up', height: 5.5, interval: 3.4, phase: 0 },
    { pos: [-6.5, 2.2, -49.5], dir: 'up', height: 5.5, interval: 3.3, phase: 0 },
    { pos: [-6.5, 2.2, -54.5], dir: 'up', height: 5.5, interval: 3.3, phase: 1.65 },
    { pos: [0, 3.4, -76], dir: 'up', height: 5.8, interval: 3.2, phase: 0.5 },
    { pos: [0, 3.4, -82], dir: 'up', height: 5.8, interval: 3.2, phase: 2.1 }
  ],
  checkpoints: [[0, 1.6, -39.5]],
  gems: [
    [0, 2.2, -14],
    [6.5, 2.6, -27],
    [-6.5, 4.0, -52],
    [0, 4.4, -65],
    [0, 5.2, -79]
  ],
  portal: [0, 4.0, -94]
};