export const level1_8 = {
  id: 'level-1-8',
  name: "Bastioni del Solstizio",
  theme: {
    skyTop: 0x3370c9,
    skyBottom: 0xffd194,
    fogColor: 0xe6cca3,
    fogDensity: 0.0072,
    sunColor: 0xfff0cf,
    hemiSky: 0x9ed3ff,
    hemiGround: 0x856c52,
    stone: 0xebe6da,
    trim: 0x3eb489,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [-5.5, 0.8, -11], size: [4.2, 2.2, 6] },
    { pos: [5.5, 0.8, -11], size: [4.2, 2.2, 6] },
    { pos: [0, 1.8, -22], size: [5.5, 2.2, 5.5] },
    { pos: [0, 9.2, -34], size: [6.4, 2.4, 9] },
    { pos: [0, 10.0, -47], size: [7.5, 2.6, 7.5] },
    { pos: [0, 10.6, -57.5], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 5.2, speed: 1.65, phase: 0 } },
    { pos: [0, 11.2, -68], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 5.2, speed: 1.65, phase: Math.PI } },
    { pos: [0, 12.0, -79], size: [5.2, 2.2, 5.2] },
    { pos: [0, 12.8, -90.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 2.05, -22], size: [2.6, 0.45, 2.6], power: 23 }
  ],
  hazards: [
    { pos: [0, 10.15, -34], length: 5.2, speed: 1.7 }
  ],
  checkpoints: [[0, 10.0, -47]],
  gems: [
    [-5.5, 2.4, -11],
    [5.5, 2.4, -11],
    [0, 7.2, -28],
    [0, 12.4, -57.5],
    [0, 13.0, -68]
  ],
  portal: [0, 12.8, -91.5]
};