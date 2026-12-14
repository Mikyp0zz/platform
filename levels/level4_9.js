export const level4_9 = {
  id: 'level-4-9',
  name: "Fuga tra le Ombre",
  theme: {
    skyTop: 0x0e081c,
    skyBottom: 0xad402c,
    fogColor: 0x271332,
    fogDensity: 0.006,
    sunColor: 0xffa650,
    hemiSky: 0x6d4bb0,
    hemiGround: 0x13091c,
    stone: 0x261e38,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  shadowEchoZones: [
    { min: [-16, -5, -42], max: [16, 16, -5.5], delay: 0.4 },
    { min: [-16, -5, -88], max: [16, 20, -52.5], delay: 0.4 }
  ],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 10] },
    { pos: [-6, 0.8, -14], size: [5.4, 2.2, 11] },
    { pos: [6, 2.0, -30], size: [5.6, 2.2, 12] },
    { pos: [0, 3.0, -47], size: [8.0, 2.6, 8.5] },
    { pos: [0, 3.8, -60], size: [5.6, 2.2, 12] },
    { pos: [-6.5, 10.5, -75], size: [5.8, 2.2, 11] },
    { pos: [0, 11.4, -93], size: [8.5, 3, 8.5] }
  ],
  shadowPortals: [
    {
      a: { pos: [-6, 0.8, -17.5], normal: [0, 1, 0] },
      b: { pos: [6, 2.0, -26.0], normal: [0, 1, 0] },
      color: 0xa855f7,
      boost: 1.05
    },
    {
      a: { pos: [0, 3.8, -64.0], normal: [0, 1, 0] },
      b: { pos: [-6.5, 10.5, -71.5], normal: [0, 1, 0] },
      color: 0x38bdf8,
      boost: 1.15
    }
  ],
  checkpoints: [[0, 3.0, -47]],
  gems: [
    [-6, 2.6, -14],
    [6, 3.8, -32],
    [0, 5.6, -60],
    [-6.5, 13.8, -71.5],
    [-3.2, 13.2, -84]
  ],
  portal: [0, 11.4, -94.5]
};