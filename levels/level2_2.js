export const level2_2 = {
  id: 'level-2-2',
  name: "Lastroni di Ghiaccio",
  theme: {
    skyTop: 0x1e66c7,
    skyBottom: 0xaef0ff,
    fogColor: 0xa8e2f5,
    fogDensity: 0.007,
    sunColor: 0xffffff,
    hemiSky: 0xb7ecff,
    hemiGround: 0x5c7c8f,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.4, -14], size: [6.5, 2.2, 13], surface: 'ice' },
    { pos: [0, 1.0, -27], size: [6, 2.4, 6] },
    { pos: [6.5, 1.6, -38], size: [5.5, 2.2, 10], surface: 'ice' },
    { pos: [0, 2.2, -49], size: [7.5, 2.6, 7.5] },
    { pos: [-6, 2.8, -60], size: [5.5, 2.2, 10], surface: 'ice' },
    { pos: [0, 3.4, -71], size: [5.5, 2.2, 5.5] },
    { pos: [0, 4.0, -83], size: [6.2, 2.2, 11], surface: 'ice' },
    { pos: [0, 4.6, -95.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 2.2, -49]],
  gems: [
    [0, 2.0, -14],
    [6.5, 3.2, -38],
    [-6, 4.4, -60],
    [-2.0, 5.6, -83],
    [2.0, 5.6, -83]
  ],
  portal: [0, 4.6, -96.5]
};