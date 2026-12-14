export const level3_5 = {
  id: 'level-3-5',
  name: "Fucina Ascendente",
  theme: {
    skyTop: 0x47255e,
    skyBottom: 0xff7847,
    fogColor: 0xcc6b54,
    fogDensity: 0.0066,
    sunColor: 0xffb873,
    hemiSky: 0xff9970,
    hemiGround: 0x442534,
    stone: 0xe0c4ad,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.4, -11], size: [5.8, 2.2, 5.8] },
    { pos: [0, 8.0, -23], size: [6.8, 2.4, 7.5] },
    { pos: [-6, 8.0, -23], size: [2.4, 2.6, 2.4] },
    { pos: [6.8, 8.8, -34], size: [4.8, 2.2, 4.8] },
    { pos: [0, 9.6, -45], size: [7.5, 2.6, 7.5] },
    { pos: [0, 10.0, -56.5], size: [5.8, 2.2, 5.8] },
    { pos: [0, 17.8, -69], size: [6.8, 2.4, 8.5] },
    { pos: [6, 17.8, -69], size: [2.4, 2.6, 2.4] },
    { pos: [0, 18.6, -82], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 0.65, -11], size: [2.6, 0.45, 2.6], power: 23.5 },
    { pos: [0, 10.25, -56.5], size: [2.6, 0.45, 2.6], power: 23.5 }
  ],
  hazards: [],
  craters: [
    { pos: [-4.8, 8.0, -23], dir: 'right', range: 7.8, interval: 3.3, phase: 0.4 },
    { pos: [4.8, 17.8, -69], dir: 'left', range: 7.8, interval: 3.2, phase: 1.1 }
  ],
  checkpoints: [[0, 9.6, -45]],
  gems: [
    [0, 6.0, -17],
    [0, 10.0, -23],
    [6.8, 10.4, -34],
    [0, 15.8, -62.5],
    [0, 19.8, -69]
  ],
  portal: [0, 18.6, -83]
};