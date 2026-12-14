export const level2_8 = {
  id: 'level-2-8',
  name: "Cascate Ghiacciate",
  theme: {
    skyTop: 0x154ea3,
    skyBottom: 0x8fe0ff,
    fogColor: 0x8fd0e8,
    fogDensity: 0.0066,
    sunColor: 0xffffff,
    hemiSky: 0xa8e4ff,
    hemiGround: 0x476375,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.5, -12], size: [5.6, 2.2, 9], surface: 'ice' },
    { pos: [0, 4.2, -23], size: [4.6, 1.2, 4.6], move: { axis: 'y', range: 3.4, speed: 1.55, phase: -Math.PI / 2 } },
    { pos: [0, 7.8, -34], size: [6.6, 2.2, 6.6], surface: 'snow' },
    { pos: [0, 8.5, -45], size: [7.5, 2.6, 7.5] },
    { pos: [0, 9.0, -56.5], size: [5.6, 2.2, 8.5], surface: 'ice' },
    { pos: [0, 16.8, -69], size: [6.8, 2.4, 10] },
    { pos: [6.8, 17.6, -80], size: [4.6, 2.2, 4.6], surface: 'snow' },
    { pos: [0, 18.4, -91], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 9.25, -59], size: [2.6, 0.45, 2.6], power: 23.5 }
  ],
  hazards: [
    { pos: [0, 17.75, -69], length: 5.4, speed: 1.7 }
  ],
  checkpoints: [[0, 8.5, -45]],
  gems: [
    [0, 2.1, -12],
    [0, 9.0, -23],
    [0, 14.8, -63],
    [6.8, 19.2, -80],
    [0, 20.2, -84.5]
  ],
  portal: [0, 18.4, -92]
};