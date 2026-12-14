export const level2_4 = {
  id: 'level-2-4',
  name: "Ghiaccio e Neve",
  theme: {
    skyTop: 0x1b61c2,
    skyBottom: 0xa6ecff,
    fogColor: 0xa2dff2,
    fogDensity: 0.007,
    sunColor: 0xffffff,
    hemiSky: 0xb5ebff,
    hemiGround: 0x58778a,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.4, -13], size: [5.8, 2.2, 11], surface: 'ice' },
    { pos: [0, 0.8, -23], size: [6.4, 2.2, 6], surface: 'snow' },
    { pos: [-6, 1.6, -33], size: [5.2, 2.2, 9], surface: 'ice' },
    { pos: [0, 2.4, -43.5], size: [7.5, 2.6, 7.5] },
    { pos: [6, 3.0, -54], size: [5.2, 2.2, 9.5], surface: 'ice' },
    { pos: [6, 3.4, -63], size: [5.8, 2.2, 5.5], surface: 'snow' },
    { pos: [0, 4.2, -73], size: [5.4, 2.2, 8.5], surface: 'ice' },
    { pos: [0, 5.0, -84.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 2.4, -43.5]],
  gems: [
    [0, 2.0, -13],
    [0, 2.4, -23],
    [-6, 3.2, -33],
    [6, 4.6, -54],
    [0, 5.8, -73]
  ],
  portal: [0, 5.0, -85.5]
};
