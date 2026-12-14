export const level2_7 = {
  id: 'level-2-7',
  name: "Lame dell'Inverno",
  theme: {
    skyTop: 0x1652ab,
    skyBottom: 0x94e3ff,
    fogColor: 0x93d4eb,
    fogDensity: 0.0068,
    sunColor: 0xffffff,
    hemiSky: 0xabe6ff,
    hemiGround: 0x4b687a,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.5, -13], size: [6.8, 2.2, 10], surface: 'snow' },
    { pos: [7, 1.2, -24.5], size: [5.2, 2.2, 8], surface: 'ice' },
    { pos: [0, 2.0, -35.5], size: [5.4, 2.2, 5.4] },
    { pos: [-7, 2.8, -46.5], size: [5.2, 2.2, 8], surface: 'ice' },
    { pos: [0, 3.5, -57.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 4.0, -71.5], size: [7, 2.2, 11], surface: 'snow' },
    { pos: [0, 4.8, -84.5], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 4.8, speed: 1.6, phase: 0 } },
    { pos: [0, 5.6, -96.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [
    { pos: [0, 1.45, -13], length: 5.4, speed: 1.5 },
    { pos: [0, 4.95, -71.5], length: 5.6, speed: -1.65 }
  ],
  checkpoints: [[0, 3.5, -57.5]],
  gems: [
    [0, 2.5, -13],
    [7, 2.8, -24.5],
    [-7, 4.4, -46.5],
    [0, 6.0, -71.5],
    [0, 6.6, -84.5]
  ],
  portal: [0, 5.6, -97.5]
};