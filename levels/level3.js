export const level3 = {
  id: 'level-3',
  name: "Venti d'Ambra",
  theme: {
    skyTop: 0x4f2c69,
    skyBottom: 0xff8a5b,
    fogColor: 0xd97d66,
    fogDensity: 0.0068,
    sunColor: 0xffc88a,
    hemiSky: 0xffa880,
    hemiGround: 0x4d2e3d,
    stone: 0xe8cfb8,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0, -18], size: [6.2, 2.2, 6.2] },
    { pos: [8, 0.5, -32], size: [6.2, 2.2, 6.2] },
    { pos: [8, 0.5, -45], size: [4.8, 2.2, 12] },
    { pos: [8, 1.0, -59], size: [8, 2.6, 8] },
    { pos: [0, 1.5, -72], size: [4.4, 2.2, 4.4] },
    { pos: [-8, 2.0, -85], size: [4.4, 2.2, 4.4] },
    { pos: [0, 2.5, -97.5], size: [5.2, 1.2, 5.2], move: { axis: 'x', range: 4.2, speed: 1.45, phase: 0 } },
    { pos: [0, 2.5, -112], size: [5.2, 2.2, 12.5] },
    { pos: [0, 3.0, -129], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [
    { pos: [8, 1.45, -45], length: 4.4, speed: 1.65 },
    { pos: [0, 3.45, -109], length: 4.8, speed: 1.85 },
    { pos: [0, 3.45, -115], length: 4.8, speed: -1.85 }
  ],
  checkpoints: [[8, 1.0, -59]],
  gems: [
    [0, 2.2, -9.5],
    [4, 2.4, -25],
    [4, 3.2, -65.5],
    [-4, 4.2, -91.2],
    [0, 5.2, -112]
  ],
  portal: [0, 3.0, -130]
};