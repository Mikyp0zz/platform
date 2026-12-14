export const level2_10 = {
  id: 'level-2-10',
  name: "Cittadella di Quarzo",
  theme: {
    skyTop: 0x10438f,
    skyBottom: 0x85d8ff,
    fogColor: 0x85c7e0,
    fogDensity: 0.0064,
    sunColor: 0xffffff,
    hemiSky: 0x9edfff,
    hemiGround: 0x3d5769,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.6, -12.5], size: [6.4, 2.2, 9.5], surface: 'ice' },
    { pos: [-6.5, 1.4, -24.5], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 4.4, speed: 1.65, phase: 0 } },
    { pos: [6.5, 2.2, -34.5], size: [4.5, 1.2, 4.5], move: { axis: 'x', range: 4.4, speed: 1.65, phase: Math.PI } },
    { pos: [0, 3.0, -45], size: [5.8, 2.2, 6], surface: 'snow' },
    { pos: [0, 11.0, -57.5], size: [7.5, 2.6, 7.5] },
    { pos: [0, 14.8, -68], size: [4.5, 1.2, 4.5], move: { axis: 'y', range: 3.4, speed: 1.65, phase: -Math.PI / 2 } },
    { pos: [0, 18.6, -80], size: [7.0, 2.4, 11.5], surface: 'snow' },
    { pos: [-6.8, 19.4, -92], size: [4.4, 2.2, 6.5], surface: 'ice' },
    { pos: [6.8, 19.4, -92], size: [4.4, 2.2, 6.5], surface: 'ice' },
    { pos: [0, 20.2, -102.5], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.2, speed: 1.75, phase: 0 } },
    { pos: [0, 21.0, -115.5], size: [9.5, 3.2, 9.5] }
  ],
  jumpPads: [
    { pos: [0, 3.25, -45], size: [2.6, 0.45, 2.6], power: 24 }
  ],
  hazards: [
    { pos: [0, 1.55, -12.5], length: 5.2, speed: 1.65 },
    { pos: [0, 19.55, -77], length: 5.6, speed: 1.85 },
    { pos: [0, 19.55, -83], length: 5.6, speed: -1.85 }
  ],
  checkpoints: [
    [0, 11.0, -57.5],
    [0, 18.6, -80]
  ],
  gems: [
    [0, 2.6, -12.5],
    [0, 8.8, -51.2],
    [0, 20.0, -68],
    [-6.8, 21.0, -92],
    [6.8, 21.0, -92]
  ],
  portal: [0, 21.0, -117]
};