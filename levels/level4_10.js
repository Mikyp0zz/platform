export const level4_10 = {
  id: 'level-4-10',
  name: "Cuspide dell'Eclissi",
  theme: {
    skyTop: 0x0b0617,
    skyBottom: 0xa63826,
    fogColor: 0x22102c,
    fogDensity: 0.0058,
    sunColor: 0xff9e46,
    hemiSky: 0x6543a6,
    hemiGround: 0x100718,
    stone: 0x221a33,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  shadowEchoZones: [
    { min: [-16, 4, -84], max: [16, 22, -54.5], delay: 0.4 }
  ],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 9] },
    { pos: [0, 2.0, -36], size: [7.5, 2.6, 8] },
    { pos: [0, 10.5, -50], size: [8.0, 2.6, 8.5] },
    { pos: [-5.5, 11.3, -63], size: [5.4, 2.2, 11] },
    { pos: [5.5, 12.1, -75], size: [5.4, 2.2, 11] },
    { pos: [0, 13.0, -90], size: [9.5, 3.2, 9.5] }
  ],
  eclipsePlatforms: [
    { pos: [-4.5, 0.8, -14], size: [5.4, 1.1, 7.0] },
    { pos: [4.5, 1.4, -24.5], size: [5.4, 1.1, 7.0] }
  ],
  twilightBeams: [
    { pos: [11, 0.5, -19], radius: 24, angleWidth: 0.65, speed: 0.82, phase: 0.3 },
    { pos: [-11, 1.0, -19], radius: 24, angleWidth: 0.65, speed: -0.82, phase: 2.2 }
  ],
  shadowPortals: [
    {
      a: { pos: [0, 2.0, -38.5], normal: [0, 1, 0] },
      b: { pos: [0, 10.5, -47.5], normal: [0, 1, 0] },
      color: 0xa855f7,
      boost: 1.15
    }
  ],
  checkpoints: [
    [0, 2.0, -36],
    [0, 10.5, -50]
  ],
  gems: [
    [-4.5, 2.6, -14],
    [4.5, 3.2, -24.5],
    [0, 13.8, -47.5],
    [-5.5, 13.1, -63],
    [5.5, 13.9, -75]
  ],
  portal: [0, 13.0, -91.5]
};