// levels/level5_5.js
export const level5_5 = {
  id: 'level-5-5',
  name: "Rintocchi dell'Aurora",
  theme: {
    divine: true,
    skyTop: 0x3b82f6,
    skyBottom: 0xffedd5,
    fogColor: 0xfef3c7,
    fogDensity: 0.0043,
    sunColor: 0xfffbeb,
    hemiSky: 0xe0f2fe,
    hemiGround: 0xd97706,
    stone: 0xffffff,
    trim: 0xffd166,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 6.5, -31], size: [7.5, 3, 7.5] },
    { pos: [0, 13.0, -63], size: [8, 3, 8] },
    { pos: [0, 20.8, -110], size: [8, 3, 8] },
    { pos: [0, 32.2, -142], size: [11, 3.5, 11] }
  ],
  updrafts: [
    { pos: [0, 20.8, -116], radius: 2.7, height: 11, force: 58, maxSpeed: 15.5 }
  ],
  dawnBells: [
    {
      pos: [0, 3.2, -5.5],
      pedestalPos: [0, 0, -2.8],
      duration: 7.2,
      steps: [
        { pos: [0, 1.4, -9.5], size: [3.6, 0.5, 3.4] },
        { pos: [0, 3.0, -14.5], size: [3.6, 0.5, 3.4] },
        { pos: [0, 4.6, -19.5], size: [3.6, 0.5, 3.4] },
        { pos: [0, 6.2, -24.5], size: [3.6, 0.5, 3.4] }
      ]
    },
    {
      pos: [0, 8.8, -37.5],
      duration: 6.8,
      steps: [
        { pos: [0, 7.5, -42.5], size: [3.4, 0.5, 3.4] },
        { pos: [3.5, 9.2, -47.0], size: [3.4, 0.5, 3.4] },
        { pos: [0, 10.9, -51.5], size: [3.4, 0.5, 3.4] },
        { pos: [-3.5, 12.6, -56.0], size: [3.4, 0.5, 3.4] }
      ]
    },
    {
      pos: [0, 16.0, -67.5],
      pedestalPos: [0, 13.0, -65.5],
      duration: 6.2,
      steps: [
        { pos: [0, 13.4, -72.0], size: [3.6, 0.5, 3.6] },
        { pos: [0, 13.6, -77.5], size: [3.6, 0.5, 3.6] },
        { pos: [0, 13.8, -83.0], size: [3.6, 0.5, 3.6] }
      ]
    },
    {
      pos: [0, 16.0, -87.5],
      duration: 6.8,
      steps: [
        { pos: [0, 15.0, -92.0], size: [3.4, 0.5, 3.2] },
        { pos: [0, 16.8, -96.5], size: [3.4, 0.5, 3.2] },
        { pos: [0, 18.6, -101.0], size: [3.4, 0.5, 3.2] },
        { pos: [0, 20.4, -105.5], size: [3.4, 0.5, 3.2] }
      ]
    },
    {
      pos: [0, 30.0, -121],
      duration: 7.0,
      steps: [
        { pos: [0, 29.0, -125.5], size: [3.6, 0.5, 3.4] },
        { pos: [0, 30.5, -130.5], size: [3.6, 0.5, 3.4] },
        { pos: [0, 32.0, -135.5], size: [3.6, 0.5, 3.4] }
      ]
    }
  ],
  judgmentColumns: [
    { pos: [0, 13.6, -77.5], radius: 1.75, height: 22, interval: 2.8, warning: 1.0, duration: 0.85, phase: 0.4 }
  ],
  checkpoints: [
    [0, 13.0, -63],
    [0, 20.8, -110]
  ],
  gems: [
    [0, 6.2, -19.5],
    [3.5, 11.0, -47.0],
    [0, 15.6, -77.5],
    [0, 20.4, -101.0],
    [0, 33.8, -130.5]
  ],
  portal: [0, 32.2, -144]
};