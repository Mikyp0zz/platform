export const level1 = {
  id: 'level-1',
  name: "Giardini dell'Alba",
  theme: {
    skyTop: 0x3b7dd8,
    skyBottom: 0xffd59e,
    fogColor: 0xe6cfa8,
    fogDensity: 0.0075,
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
    { pos: [0, 0.6, -10], size: [5, 2.2, 5] },
    { pos: [0, 1.5, -18.5], size: [5, 2.2, 5] },
    { pos: [-6.5, 2.4, -24.5], size: [5, 2.2, 5] },
    { pos: [0, 3.4, -31.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 6.2, -39.5], size: [5, 2.2, 5] },
    { pos: [6.2, 6.6, -45.5], size: [4.2, 2, 4.2] },
    { pos: [0, 7.0, -51.5], size: [4.5, 2, 4.5] },
    { pos: [-7.2, 7.4, -51.5], size: [3.6, 1.8, 3.6] },
    { pos: [0, 8.0, -61], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 3.4, -31.5]],
  gems: [
    [0, 2.2, -6.5],
    [-6.5, 3.9, -24.5],
    [0, 8.2, -35.8],
    [0, 8.6, -51.5],
    [-7.2, 9.0, -51.5]
  ],
  portal: [0, 8.0, -62]
};