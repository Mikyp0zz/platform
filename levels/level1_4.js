export const level1_4 = {
  id: 'level-1-4',
  name: "Torre dei Petali",
  theme: {
    skyTop: 0x3275d1,
    skyBottom: 0xffdeb0,
    fogColor: 0xe3d4b4,
    fogDensity: 0.007,
    sunColor: 0xfff5e0,
    hemiSky: 0xa3d8ff,
    hemiGround: 0x826f58,
    stone: 0xf0ece1,
    trim: 0x4bbf8a,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [6.5, 1.4, -7], size: [4.6, 2.2, 4.6] },
    { pos: [6.5, 2.8, -15], size: [4.6, 2.2, 4.6] },
    { pos: [0, 4.2, -21], size: [4.6, 2.2, 4.6] },
    { pos: [-6.5, 5.6, -15], size: [4.6, 2.2, 4.6] },
    { pos: [-6.5, 7.0, -24], size: [4.6, 2.2, 4.6] },
    { pos: [0, 8.0, -32], size: [7.5, 2.6, 7.5] },
    { pos: [0, 11.2, -40.5], size: [4.6, 1.2, 4.6], move: { axis: 'y', range: 3.0, speed: 1.45, phase: -Math.PI / 2 } },
    { pos: [0, 14.4, -49.5], size: [5.2, 2.2, 5.2] },
    { pos: [0, 15.2, -60], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 8.0, -32]],
  gems: [
    [6.5, 4.4, -15],
    [-6.5, 7.2, -15],
    [0, 16.0, -40.5],
    [-4.2, 16.2, -49.5],
    [4.2, 16.2, -49.5]
  ],
  portal: [0, 15.2, -61]
};