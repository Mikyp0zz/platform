export const level1_10 = {
  id: 'level-1-10',
  name: "Cittadella del Sole",
  theme: {
    skyTop: 0x3b7dd8,
    skyBottom: 0xffcc80,
    fogColor: 0xe8c796,
    fogDensity: 0.0068,
    sunColor: 0xffebb8,
    hemiSky: 0xa6d8ff,
    hemiGround: 0x8f7152,
    stone: 0xf2ede2,
    trim: 0x4bbf8a,
    moving: 0x45c4e8
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.6, -12], size: [6.4, 2.2, 9] },
    { pos: [-6.5, 1.4, -23.5], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 4.2, speed: 1.6, phase: 0 } },
    { pos: [6.5, 2.2, -33.5], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 4.2, speed: 1.6, phase: Math.PI } },
    { pos: [0, 3.0, -44], size: [5.5, 2.2, 5.5] },
    { pos: [0, 10.8, -56.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 14.5, -67], size: [4.5, 1.2, 4.5], move: { axis: 'y', range: 3.4, speed: 1.65, phase: -Math.PI / 2 } },
    { pos: [0, 18.2, -79], size: [6.8, 2.4, 11] },
    { pos: [-6.8, 19.0, -90.5], size: [4.0, 2.2, 4.0] },
    { pos: [6.8, 19.0, -90.5], size: [4.0, 2.2, 4.0] },
    { pos: [0, 19.8, -99], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.0, speed: 1.7, phase: 0 } },
    { pos: [0, 20.6, -112], size: [9.5, 3.2, 9.5] }
  ],
  jumpPads: [
    { pos: [0, 3.25, -44], size: [2.6, 0.45, 2.6], power: 24 }
  ],
  hazards: [
    { pos: [0, 1.55, -12], length: 5.2, speed: 1.6 },
    { pos: [0, 19.15, -76], length: 5.5, speed: 1.8 },
    { pos: [0, 19.15, -82], length: 5.5, speed: -1.8 }
  ],
  checkpoints: [
    [0, 10.8, -56.5],
    [0, 18.2, -79]
  ],
  gems: [
    [0, 2.6, -12],
    [0, 8.6, -50.2],
    [0, 19.6, -67],
    [-6.8, 20.6, -90.5],
    [6.8, 20.6, -90.5]
  ],
  portal: [0, 20.6, -113.5]
};