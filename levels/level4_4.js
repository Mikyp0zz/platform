export const level4_4 = {
  id: 'level-4-4',
  name: "Fari del Tramonto",
  theme: {
    skyTop: 0x17102e,
    skyBottom: 0xcf674a,
    fogColor: 0x3b224b,
    fogDensity: 0.0064,
    sunColor: 0xffc478,
    hemiSky: 0x8f6dd8,
    hemiGround: 0x221330,
    stone: 0x352d4c,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 1.6, -34], size: [7.5, 2.6, 7.5] },
    { pos: [0, 3.2, -70], size: [8.5, 3, 8.5] }
  ],
  eclipsePlatforms: [
    { pos: [0, 0.4, -10.5], size: [5.4, 1.1, 6.5] },
    { pos: [0, 0.9, -18.5], size: [5.4, 1.1, 6.5] },
    { pos: [0, 1.3, -26.5], size: [5.4, 1.1, 6.0] },
    { pos: [-5.5, 2.0, -44], size: [5.2, 1.1, 7.0] },
    { pos: [5.5, 2.4, -52], size: [5.2, 1.1, 7.0] },
    { pos: [0, 2.8, -60.5], size: [5.6, 1.1, 6.5] }
  ],
  twilightBeams: [
    { pos: [-11, 0, -18.5], radius: 22, angleWidth: 0.62, speed: 0.72, phase: 0 },
    { pos: [11, 1.5, -52], radius: 23, angleWidth: 0.65, speed: -0.78, phase: 1.4 }
  ],
  checkpoints: [[0, 1.6, -34]],
  gems: [
    [0, 2.2, -10.5],
    [0, 2.7, -18.5],
    [-5.5, 3.8, -44],
    [5.5, 4.2, -52],
    [0, 4.6, -60.5]
  ],
  portal: [0, 3.2, -71.5]
};