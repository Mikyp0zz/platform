export const level4_8 = {
  id: 'level-4-8',
  name: "Eclissi e Varchi",
  theme: {
    skyTop: 0x100a1f,
    skyBottom: 0xb54832,
    fogColor: 0x2b1637,
    fogDensity: 0.0062,
    sunColor: 0xffac58,
    hemiSky: 0x7452b8,
    hemiGround: 0x160b20,
    stone: 0x29213c,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 9] },
    { pos: [0, 2.2, -40], size: [7.5, 2.6, 8.5] },
    { pos: [0, 10.5, -53], size: [7.5, 2.6, 8.5] },
    { pos: [0, 12.0, -88], size: [8.5, 3, 8.5] }
  ],
  eclipsePlatforms: [
    { pos: [0, 1.0, -18], size: [6.2, 1.1, 7.5] },
    { pos: [0, 1.6, -28.5], size: [6.2, 1.1, 7.5] },
    { pos: [-5.5, 11.0, -65], size: [5.6, 1.1, 7.5] },
    { pos: [5.5, 11.5, -76], size: [5.6, 1.1, 7.5] }
  ],
  shadowPortals: [
    {
      a: { pos: [0, 0, -2.5], normal: [0, 1, 0] },
      b: { pos: [0, 1.0, -16.0], normal: [0, 1, 0] },
      color: 0xa855f7,
      boost: 1.0
    },
    {
      a: { pos: [0, 2.2, -42.5], normal: [0, 1, 0] },
      b: { pos: [0, 10.5, -50.5], normal: [0, 1, 0] },
      color: 0x38bdf8,
      boost: 1.15
    }
  ],
  twilightBeams: [
    { pos: [11, 0.5, -23], radius: 23, angleWidth: 0.62, speed: 0.72, phase: 1.8 },
    { pos: [-11, 10.5, -70], radius: 24, angleWidth: 0.64, speed: -0.76, phase: 0.5 }
  ],
  checkpoints: [[0, 2.2, -40]],
  gems: [
    [0, 2.8, -18],
    [0, 3.4, -28.5],
    [0, 13.8, -50.5],
    [-5.5, 12.8, -65],
    [5.5, 13.3, -76]
  ],
  portal: [0, 12.0, -89.5]
};