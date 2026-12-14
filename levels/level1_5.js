export const level1_5 = {
  id: 'level-1-5',
  name: "Sorgenti Ascensionali",
  theme: {
    skyTop: 0x2f72ce,
    skyBottom: 0xffe2b8,
    fogColor: 0xe2d7ba,
    fogDensity: 0.007,
    sunColor: 0xfff6e3,
    hemiSky: 0xa6dcff,
    hemiGround: 0x7d6c57,
    stone: 0xeeeae0,
    trim: 0x4bbf8a,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.4, -10.5], size: [5.5, 2.2, 5.5] },
    { pos: [0, 7.5, -21.5], size: [6.5, 2.4, 6.5] },
    { pos: [-7, 8.2, -30], size: [4.8, 2.2, 4.8] },
    { pos: [0, 9.0, -39], size: [7.5, 2.6, 7.5] },
    { pos: [0, 9.4, -49], size: [5.5, 2.2, 5.5] },
    { pos: [0, 17.5, -60.5], size: [6, 2.4, 6] },
    { pos: [6.5, 18.2, -69.5], size: [4.5, 2.2, 4.5] },
    { pos: [0, 19.0, -79.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 0.65, -10.5], size: [2.6, 0.45, 2.6], power: 22 },
    { pos: [0, 9.65, -49], size: [2.6, 0.45, 2.6], power: 23 }
  ],
  hazards: [],
  checkpoints: [[0, 9.0, -39]],
  gems: [
    [0, 5.5, -15.5],
    [-7, 9.8, -30],
    [0, 15.0, -54.5],
    [6.5, 19.8, -69.5],
    [0, 20.8, -73]
  ],
  portal: [0, 19.0, -80.5]
};