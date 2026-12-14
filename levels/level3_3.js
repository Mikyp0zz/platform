export const level3_3 = {
  id: 'level-3-3',
  name: "Gole delle Bocche Ardenti",
  theme: {
    skyTop: 0x522a66,
    skyBottom: 0xff8454,
    fogColor: 0xd67760,
    fogDensity: 0.0068,
    sunColor: 0xffc482,
    hemiSky: 0xffa37a,
    hemiGround: 0x4a2b3a,
    stone: 0xe6ccb5,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.4, -14], size: [6.0, 2.2, 12] },
    { pos: [-5.5, 0.4, -14], size: [2.4, 2.6, 2.4] },
    { pos: [0, 1.0, -27.5], size: [5.6, 2.2, 6.5] },
    { pos: [0, 1.6, -40], size: [7.5, 2.6, 7.5] },
    { pos: [0, 2.2, -54], size: [6.0, 2.2, 13] },
    { pos: [5.5, 2.2, -51], size: [2.4, 2.6, 2.4] },
    { pos: [-5.5, 2.2, -57], size: [2.4, 2.6, 2.4] },
    { pos: [0, 2.8, -68], size: [5.6, 2.2, 5.6] },
    { pos: [0, 3.4, -81], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  craters: [
    { pos: [-4.3, 0.4, -14], dir: 'right', range: 7.2, interval: 3.4, phase: 0 },
    { pos: [4.3, 2.2, -51], dir: 'left', range: 7.2, interval: 3.3, phase: 0.4 },
    { pos: [-4.3, 2.2, -57], dir: 'right', range: 7.2, interval: 3.3, phase: 2.05 }
  ],
  checkpoints: [[0, 1.6, -40]],
  gems: [
    [0, 2.4, -14],
    [0, 2.6, -27.5],
    [0, 4.2, -51],
    [0, 4.2, -57],
    [0, 4.4, -68]
  ],
  portal: [0, 3.4, -82]
};