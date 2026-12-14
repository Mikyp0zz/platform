export const level1_9 = {
  id: 'level-1-9',
  name: "Santuario delle Nuvole",
  theme: {
    skyTop: 0x2664bf,
    skyBottom: 0xffe4bd,
    fogColor: 0xdfd8c0,
    fogDensity: 0.0066,
    sunColor: 0xfff6e5,
    hemiSky: 0xaddfff,
    hemiGround: 0x736656,
    stone: 0xf2efe6,
    trim: 0x4bbf8a,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.8, -10.5], size: [4.2, 2.2, 4.2] },
    { pos: [6.8, 1.8, -19], size: [4.2, 2.2, 4.2] },
    { pos: [0, 5.2, -28], size: [4.5, 1.2, 4.5], move: { axis: 'y', range: 3.2, speed: 1.6, phase: -Math.PI / 2 } },
    { pos: [-6.8, 8.6, -37], size: [4.6, 2.2, 4.6] },
    { pos: [0, 9.4, -47.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 10.0, -59], size: [5.5, 2.2, 5.5] },
    { pos: [0, 18.0, -72], size: [6.6, 2.4, 9.5] },
    { pos: [0, 18.8, -84.5], size: [4.4, 1.2, 4.4], move: { axis: 'z', range: 4.0, speed: 1.65, phase: 0 } },
    { pos: [0, 19.6, -97], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 10.25, -59], size: [2.6, 0.45, 2.6], power: 24 }
  ],
  hazards: [
    { pos: [0, 18.95, -72], length: 5.4, speed: 1.75 }
  ],
  checkpoints: [[0, 9.4, -47.5]],
  gems: [
    [6.8, 3.4, -19],
    [0, 9.8, -28],
    [-6.8, 10.2, -37],
    [0, 15.8, -65.5],
    [0, 20.6, -84.5]
  ],
  portal: [0, 19.6, -98]
};