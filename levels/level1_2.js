export const level1_2 = {
  id: 'level-1-2',
  name: "Terrazze del Mattino",
  theme: {
    skyTop: 0x3b7dd8,
    skyBottom: 0xffd59e,
    fogColor: 0xe6cfa8,
    fogDensity: 0.0074,
    sunColor: 0xfff2d6,
    hemiSky: 0x9ad1ff,
    hemiGround: 0x8f775c,
    stone: 0xece7dc,
    trim: 0x4bbf8a,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [5.5, 0.8, -9], size: [5, 2.2, 5] },
    { pos: [-5.5, 1.6, -18], size: [5, 2.2, 5] },
    { pos: [0, 2.4, -27], size: [5.5, 2.2, 5.5] },
    { pos: [0, 2.8, -37], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 4.5, speed: 1.35, phase: 0 } },
    { pos: [0, 3.4, -47], size: [7.5, 2.6, 7.5] },
    { pos: [-6.5, 4.4, -55.5], size: [4.5, 2.2, 4.5] },
    { pos: [0, 5.4, -63.5], size: [4.5, 2.2, 4.5] },
    { pos: [6.5, 6.4, -71.5], size: [4.5, 2.2, 4.5] },
    { pos: [0, 7.2, -81], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 3.4, -47]],
  gems: [
    [5.5, 2.4, -9],
    [-5.5, 3.2, -18],
    [0, 4.6, -37],
    [-6.5, 6.0, -55.5],
    [6.5, 8.0, -71.5]
  ],
  portal: [0, 7.2, -82]
};