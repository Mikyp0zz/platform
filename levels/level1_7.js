export const level1_7 = {
  id: 'level-1-7',
  name: "Chiostro delle Meridiane",
  theme: {
    skyTop: 0x2b6bc4,
    skyBottom: 0xffe0b2,
    fogColor: 0xe3d3b3,
    fogDensity: 0.007,
    sunColor: 0xfff3d8,
    hemiSky: 0xa6daff,
    hemiGround: 0x7d6852,
    stone: 0xede8dc,
    trim: 0x4bbf8a,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.5, -13], size: [6.8, 2.2, 10] },
    { pos: [7.5, 1.2, -24.5], size: [4.8, 2.2, 4.8] },
    { pos: [0, 2.0, -34], size: [4.8, 2.2, 4.8] },
    { pos: [-7.5, 2.8, -43.5], size: [4.8, 2.2, 4.8] },
    { pos: [0, 3.5, -54], size: [7.5, 2.6, 7.5] },
    { pos: [0, 4.0, -68], size: [6.8, 2.2, 11] },
    { pos: [0, 4.8, -81], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 4.5, speed: 1.55, phase: 0 } },
    { pos: [0, 5.5, -93], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [
    { pos: [0, 1.45, -13], length: 5.4, speed: 1.45 },
    { pos: [0, 4.95, -68], length: 5.6, speed: -1.65 }
  ],
  checkpoints: [[0, 3.5, -54]],
  gems: [
    [0, 2.5, -13],
    [7.5, 2.8, -24.5],
    [-7.5, 4.4, -43.5],
    [0, 6.0, -68],
    [0, 6.6, -81]
  ],
  portal: [0, 5.5, -94]
};