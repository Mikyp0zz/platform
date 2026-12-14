export const level2_5 = {
  id: 'level-2-5',
  name: "Geyser Glaciali",
  theme: {
    skyTop: 0x1a5cb8,
    skyBottom: 0x9ee8ff,
    fogColor: 0x9cdbf0,
    fogDensity: 0.0068,
    sunColor: 0xffffff,
    hemiSky: 0xb2eaff,
    hemiGround: 0x527185,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.4, -12.5], size: [5.8, 2.2, 10], surface: 'ice' },
    { pos: [0, 7.8, -24.5], size: [6.8, 2.4, 7], surface: 'snow' },
    { pos: [6.8, 8.6, -34.5], size: [4.8, 2.2, 4.8] },
    { pos: [0, 9.4, -44.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 9.8, -56], size: [6, 2.2, 9], surface: 'ice' },
    { pos: [0, 17.6, -68.5], size: [6.6, 2.4, 7], surface: 'snow' },
    { pos: [-6.5, 18.4, -78], size: [4.8, 2.2, 4.8], surface: 'ice' },
    { pos: [0, 19.2, -88.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 0.65, -15.5], size: [2.6, 0.45, 2.6], power: 23 },
    { pos: [0, 10.05, -58.5], size: [2.6, 0.45, 2.6], power: 23.5 }
  ],
  hazards: [],
  checkpoints: [[0, 9.4, -44.5]],
  gems: [
    [0, 5.8, -20],
    [6.8, 10.2, -34.5],
    [0, 15.6, -63],
    [-6.5, 20.0, -78],
    [0, 21.0, -82]
  ],
  portal: [0, 19.2, -89.5]
};