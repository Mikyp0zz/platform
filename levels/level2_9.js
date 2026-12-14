export const level2_9 = {
  id: 'level-2-9',
  name: "Cresta della Tormenta",
  theme: {
    skyTop: 0x134999,
    skyBottom: 0x8adcff,
    fogColor: 0x8acbe3,
    fogDensity: 0.0066,
    sunColor: 0xffffff,
    hemiSky: 0xa3e1ff,
    hemiGround: 0x425d6e,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [-5.5, 0.6, -11.5], size: [5, 2.2, 8.5], surface: 'ice' },
    { pos: [5.5, 1.4, -22.5], size: [5, 2.2, 8.5], surface: 'snow' },
    { pos: [0, 2.2, -33.5], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.2, speed: 1.65, phase: 0 } },
    { pos: [0, 3.0, -44.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 3.6, -58], size: [6.8, 2.2, 11], surface: 'ice' },
    { pos: [0, 4.2, -68], size: [5.8, 2.2, 5.5], surface: 'snow' },
    { pos: [0, 12.0, -80.5], size: [6.4, 2.4, 6.4] },
    { pos: [0, 12.8, -91.5], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.2, speed: 1.7, phase: 0 } },
    { pos: [0, 13.6, -104], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 4.45, -68], size: [2.6, 0.45, 2.6], power: 23.5 }
  ],
  hazards: [
    { pos: [0, 4.55, -55], length: 5.4, speed: 1.75 },
    { pos: [0, 4.55, -61], length: 5.4, speed: -1.75 }
  ],
  checkpoints: [[0, 3.0, -44.5]],
  gems: [
    [-5.5, 2.2, -11.5],
    [5.5, 3.0, -22.5],
    [0, 5.6, -58],
    [0, 9.8, -74.2],
    [0, 14.6, -91.5]
  ],
  portal: [0, 13.6, -105]
};