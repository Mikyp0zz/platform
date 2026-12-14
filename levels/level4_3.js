export const level4_3 = {
  id: 'level-4-3',
  name: "Specchi della Torre",
  theme: {
    skyTop: 0x191233,
    skyBottom: 0xd46f50,
    fogColor: 0x3f2550,
    fogDensity: 0.0066,
    sunColor: 0xffca80,
    hemiSky: 0x9674e0,
    hemiGround: 0x241533,
    stone: 0x383050,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 10] },
    { pos: [0, 4.2, -5.2], size: [5.5, 4.2, 1.2] },
    { pos: [0, 5.5, -18], size: [7.5, 2.4, 8] },
    { pos: [0, 6.2, -33], size: [7.5, 2.6, 8] },
    { pos: [-7, 7.0, -47], size: [6.5, 2.2, 8] },
    { pos: [-10.4, 11.2, -47], size: [1.2, 4.2, 5.5] },
    { pos: [7, 13.5, -47], size: [6.8, 2.4, 8] },
    { pos: [0, 14.4, -63], size: [8.5, 3, 8.5] }
  ],
  shadowPortals: [
    {
      a: { pos: [0, 1.6, -4.5], normal: [0, 0, 1] },
      b: { pos: [0, 5.5, -15.5], normal: [0, 1, 0] },
      color: 0xa855f7,
      boost: 1.15
    },
    {
      a: { pos: [-9.7, 8.6, -47], normal: [1, 0, 0] },
      b: { pos: [7, 13.5, -47], normal: [0, 1, 0] },
      color: 0x38bdf8,
      boost: 1.18
    }
  ],
  checkpoints: [[0, 6.2, -33]],
  gems: [
    [0, 9.8, -15.5],
    [0, 7.5, -18],
    [-7, 8.8, -47],
    [7, 17.5, -47],
    [3.5, 16.2, -55]
  ],
  portal: [0, 14.4, -64.5]
};