export const level4_7 = {
  id: 'level-4-7',
  name: "Corsa nel Crepuscolo",
  theme: {
    skyTop: 0x120b22,
    skyBottom: 0xbc5038,
    fogColor: 0x2f193c,
    fogDensity: 0.0062,
    sunColor: 0xffb260,
    hemiSky: 0x7b59c0,
    hemiGround: 0x190d24,
    stone: 0x2c2440,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  shadowEchoZones: [
    { min: [-14, -5, -42], max: [14, 18, -5.5], delay: 0.4 },
    { min: [-16, -5, -88], max: [16, 22, -52.5], delay: 0.4 }
  ],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 10] },
    { pos: [0, 0.8, -14], size: [5.2, 2.2, 12] },
    { pos: [0, 8.4, -27], size: [5.6, 2.2, 11] },
    { pos: [-5.5, 9.2, -37], size: [5.0, 2.2, 8] },
    { pos: [0, 10.0, -48], size: [8.0, 2.6, 8.5] },
    { pos: [5.5, 10.8, -60], size: [5.2, 2.2, 11] },
    { pos: [-4.5, 11.6, -71], size: [5.2, 2.2, 10] },
    { pos: [3.5, 12.4, -82], size: [5.2, 2.2, 9] },
    { pos: [0, 13.2, -94], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 1.05, -18.2], size: [2.5, 0.45, 2.5], power: 23.0 }
  ],
  checkpoints: [[0, 10.0, -48]],
  gems: [
    [0, 5.8, -21],
    [-5.5, 11.0, -37],
    [5.5, 12.6, -60],
    [-4.5, 13.4, -71],
    [3.5, 14.2, -82]
  ],
  portal: [0, 13.2, -95.5]
};