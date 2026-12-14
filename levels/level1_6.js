export const level1_6 = {
  id: 'level-1-6',
  name: "Ponte dei Zefiri",
  theme: {
    skyTop: 0x2c6ec9,
    skyBottom: 0xffe5bf,
    fogColor: 0xe0d9be,
    fogDensity: 0.0068,
    sunColor: 0xfff6e5,
    hemiSky: 0xabdeff,
    hemiGround: 0x786956,
    stone: 0xede9df,
    trim: 0x3eb489,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.5, -10.5], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.0, speed: 1.5, phase: 0 } },
    { pos: [0, 1.0, -19.5], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.0, speed: 1.5, phase: Math.PI } },
    { pos: [0, 1.5, -29.5], size: [6.5, 2.4, 6.5] },
    { pos: [0, 8.8, -41.5], size: [7.5, 2.6, 7.5] },
    { pos: [-5.5, 9.4, -52], size: [4.4, 1.2, 4.4], move: { axis: 'z', range: 3.8, speed: 1.55, phase: 0 } },
    { pos: [5.5, 9.4, -52], size: [4.4, 1.2, 4.4], move: { axis: 'z', range: 3.8, speed: 1.55, phase: Math.PI } },
    { pos: [0, 10.2, -63.5], size: [5.5, 2.2, 5.5] },
    { pos: [0, 11.0, -74.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 1.75, -29.5], size: [2.6, 0.45, 2.6], power: 22 }
  ],
  hazards: [],
  checkpoints: [[0, 8.8, -41.5]],
  gems: [
    [-4.5, 2.2, -10.5],
    [4.5, 2.7, -19.5],
    [0, 6.8, -35.5],
    [-5.5, 11.2, -52],
    [5.5, 11.2, -52]
  ],
  portal: [0, 11.0, -75.5]
};