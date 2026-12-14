export const level2_6 = {
  id: 'level-2-6',
  name: "Slalom di Quarzo",
  theme: {
    skyTop: 0x1958b3,
    skyBottom: 0x99e6ff,
    fogColor: 0x98d8ed,
    fogDensity: 0.0068,
    sunColor: 0xffffff,
    hemiSky: 0xafe8ff,
    hemiGround: 0x4f6d80,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.4, -11.5], size: [5.5, 2.2, 8], surface: 'ice' },
    { pos: [0, 0.8, -22], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.0, speed: 1.5, phase: 0 } },
    { pos: [0, 1.2, -32], size: [6.4, 2.2, 6.4], surface: 'snow' },
    { pos: [0, 8.6, -44], size: [7.5, 2.6, 7.5] },
    { pos: [-5.5, 9.2, -55], size: [4.5, 1.2, 4.5], move: { axis: 'z', range: 4.0, speed: 1.55, phase: 0 } },
    { pos: [5.5, 9.2, -55], size: [4.5, 1.2, 4.5], move: { axis: 'z', range: 4.0, speed: 1.55, phase: Math.PI } },
    { pos: [0, 9.8, -66.5], size: [5.8, 2.2, 8.5], surface: 'ice' },
    { pos: [0, 10.6, -78], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 1.45, -32], size: [2.6, 0.45, 2.6], power: 23 }
  ],
  hazards: [],
  checkpoints: [[0, 8.6, -44]],
  gems: [
    [0, 2.0, -11.5],
    [0, 2.6, -22],
    [0, 6.6, -38],
    [-5.5, 11.0, -55],
    [5.5, 11.0, -55]
  ],
  portal: [0, 10.6, -79]
};