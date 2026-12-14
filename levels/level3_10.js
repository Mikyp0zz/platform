export const level3_10 = {
  id: 'level-3-10',
  name: "Cuore del Vulcano",
  theme: {
    skyTop: 0x341542,
    skyBottom: 0xff5421,
    fogColor: 0xb04b35,
    fogDensity: 0.0062,
    sunColor: 0xff964a,
    hemiSky: 0xff7f54,
    hemiGround: 0x301420,
    stone: 0xd1af94,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.6, -13], size: [6.4, 2.2, 10] },
    { pos: [-6.5, 1.4, -25], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 4.4, speed: 1.65, phase: 0 } },
    { pos: [6.5, 2.2, -35], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 4.4, speed: 1.65, phase: Math.PI } },
    { pos: [0, 3.0, -45.5], size: [6.0, 2.2, 6.0] },
    { pos: [0, 11.0, -58.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 14.8, -69], size: [4.5, 1.2, 4.5], move: { axis: 'y', range: 3.4, speed: 1.65, phase: -Math.PI / 2 } },
    { pos: [0, 18.6, -81.5], size: [7.0, 2.4, 12] },
    { pos: [-6.2, 18.6, -79], size: [2.4, 2.6, 2.4] },
    { pos: [6.2, 18.6, -84], size: [2.4, 2.6, 2.4] },
    { pos: [-6.8, 19.4, -94.5], size: [4.6, 2.2, 4.6] },
    { pos: [6.8, 19.4, -94.5], size: [4.6, 2.2, 4.6] },
    { pos: [0, 20.2, -105.5], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.2, speed: 1.75, phase: 0 } },
    { pos: [0, 21.0, -118.5], size: [9.5, 3.2, 9.5] }
  ],
  jumpPads: [
    { pos: [0, 3.25, -45.5], size: [2.6, 0.45, 2.6], power: 24 }
  ],
  hazards: [
    { pos: [0, 1.55, -13], length: 5.2, speed: 1.7 }
  ],
  craters: [
    { pos: [0, 0.6, -10.5], dir: 'up', height: 5.5, interval: 3.1, phase: 0 },
    { pos: [-5.0, 18.6, -79], dir: 'right', range: 8.2, interval: 3.0, phase: 0.3 },
    { pos: [5.0, 18.6, -84], dir: 'left', range: 8.2, interval: 3.0, phase: 1.8 },
    { pos: [-6.8, 19.4, -94.5], dir: 'up', height: 5.6, interval: 3.0, phase: 0.5 },
    { pos: [6.8, 19.4, -94.5], dir: 'up', height: 5.6, interval: 3.0, phase: 2.0 }
  ],
  checkpoints: [
    [0, 11.0, -58.5],
    [0, 18.6, -81.5]
  ],
  gems: [
    [0, 2.6, -13],
    [0, 8.8, -52],
    [0, 20.0, -69],
    [-6.8, 21.2, -94.5],
    [6.8, 21.2, -94.5]
  ],
  portal: [0, 21.0, -120]
};