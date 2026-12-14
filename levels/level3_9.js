export const level3_9 = {
  id: 'level-3-9',
  name: "Tempesta di Cenere",
  theme: {
    skyTop: 0x3a194a,
    skyBottom: 0xff5d29,
    fogColor: 0xb8533c,
    fogDensity: 0.0064,
    sunColor: 0xff9e54,
    hemiSky: 0xff855c,
    hemiGround: 0x361926,
    stone: 0xd6b59b,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.6, -12.5], size: [6.2, 2.2, 9] },
    { pos: [0, 1.4, -24], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.2, speed: 1.65, phase: 0 } },
    { pos: [0, 2.2, -35.5], size: [6.4, 2.2, 8] },
    { pos: [5.8, 2.2, -35.5], size: [2.4, 2.6, 2.4] },
    { pos: [0, 3.0, -48], size: [7.5, 2.6, 7.5] },
    { pos: [0, 3.8, -61], size: [6.8, 2.2, 11] },
    { pos: [0, 4.6, -74.5], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.2, speed: 1.7, phase: 0 } },
    { pos: [0, 5.4, -88], size: [6.4, 2.2, 8] },
    { pos: [-5.8, 5.4, -88], size: [2.4, 2.6, 2.4] },
    { pos: [0, 6.2, -101], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [
    { pos: [0, 4.75, -61], length: 5.4, speed: 1.8 }
  ],
  craters: [
    { pos: [0, 0.6, -12.5], dir: 'up', height: 5.6, interval: 3.1, phase: 0 },
    { pos: [4.6, 2.2, -35.5], dir: 'left', range: 7.6, interval: 3.0, phase: 0.9 },
    { pos: [-4.6, 5.4, -88], dir: 'right', range: 7.6, interval: 3.0, phase: 1.5 }
  ],
  checkpoints: [
    [0, 3.0, -48],
    [0, 5.4, -88]
  ],
  gems: [
    [0, 2.4, -12.5],
    [0, 3.2, -24],
    [0, 4.2, -35.5],
    [0, 5.8, -61],
    [0, 6.4, -74.5]
  ],
  portal: [0, 6.2, -102]
};