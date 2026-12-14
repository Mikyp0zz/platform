export const level4_2 = {
  id: 'level-4-2',
  name: "Soglia dei Varchi",
  theme: {
    skyTop: 0x1b1438,
    skyBottom: 0xd97757,
    fogColor: 0x432854,
    fogDensity: 0.0066,
    sunColor: 0xffcf87,
    hemiSky: 0x9d7be8,
    hemiGround: 0x261736,
    stone: 0x3b3354,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 9] },
    { pos: [0, 1.5, -26], size: [7.5, 2.8, 9] },
    { pos: [0, 10.5, -39], size: [7.5, 2.6, 8.5] },
    { pos: [-7.5, 11.0, -52], size: [6.0, 2.2, 7.0] },
    { pos: [0, 11.4, -60], size: [5.2, 2.2, 5.2] },
    { pos: [7.5, 11.8, -68], size: [6.5, 2.2, 8.0] },
    { pos: [0, 12.6, -86], size: [8.5, 3, 8.5] }
  ],
  shadowPortals: [
    {
      a: { pos: [0, 0, -2.5], normal: [0, 1, 0] },
      b: { pos: [0, 1.5, -23.5], normal: [0, 1, 0] },
      color: 0xa855f7,
      boost: 1.08
    },
    {
      a: { pos: [0, 1.5, -28.5], normal: [0, 1, 0] },
      b: { pos: [0, 10.5, -36.5], normal: [0, 1, 0] },
      color: 0x38bdf8,
      boost: 1.15
    },
    {
      a: { pos: [7.5, 11.8, -70.2], normal: [0, 1, 0] },
      b: { pos: [0, 12.6, -83.2], normal: [0, 1, 0] },
      color: 0xf472b6,
      boost: 1.1
    }
  ],
  checkpoints: [[0, 10.5, -39]],
  gems: [
    [0, 3.8, -13],
    [0, 13.8, -36.5],
    [-7.5, 12.8, -52],
    [0, 13.2, -60],
    [3.5, 15.0, -77]
  ],
  portal: [0, 12.6, -87.5]
};