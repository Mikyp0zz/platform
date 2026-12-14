// levels/level5_7.js
export const level5_7 = {
  id: 'level-5-7',
  name: "Sinfonia dei Cieli",
  theme: {
    divine: true,
    skyTop: 0x0284c7,
    skyBottom: 0xfef08a,
    fogColor: 0xfef9c3,
    fogDensity: 0.0042,
    sunColor: 0xfffbeb,
    hemiSky: 0xe0f2fe,
    hemiGround: 0xd97706,
    stone: 0xf8fafc,
    trim: 0xffd166,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 10.0, -64], size: [8, 3, 8] },
    { pos: [0, 19.5, -110], size: [8, 3, 8] },
    { pos: [0, 32.0, -166], size: [11, 3.5, 11] }
  ],
  updrafts: [
    { pos: [0, 10.0, -71], radius: 2.8, height: 12, force: 60, maxSpeed: 16.0 }
  ],
  solarRings: [
    { pos: [0, 6.2, -25.5], dir: [0, 0.25, -1], radius: 2.35, speed: 28.0, dashMultiplier: 1.2 },
    { pos: [0, 20.5, -76], dir: [-0.35, 0.15, -1], radius: 2.35, speed: 28.0, dashMultiplier: 1.2 },
    { pos: [-6, 21.0, -93], dir: [0.35, 0.15, -1], radius: 2.35, speed: 28.0, dashMultiplier: 1.2 },
    { pos: [0, 31.2, -148], dir: [0, 0.28, -1], radius: 2.3, speed: 29.0, dashMultiplier: 1.24 }
  ],
  dawnBells: [
    {
      pos: [0, 2.6, -6.5],
      duration: 6.5,
      steps: [
        { pos: [0, 1.5, -11.0], size: [3.5, 0.5, 3.4] },
        { pos: [0, 3.0, -16.0], size: [3.5, 0.5, 3.4] },
        { pos: [0, 4.5, -21.0], size: [3.5, 0.5, 3.4] }
      ]
    },
    {
      pos: [0, 7.5, -41.0],
      duration: 6.5,
      steps: [
        { pos: [0, 6.5, -46.0], size: [3.5, 0.5, 3.4] },
        { pos: [0, 8.0, -51.5], size: [3.5, 0.5, 3.4] },
        { pos: [0, 9.5, -57.0], size: [3.5, 0.5, 3.4] }
      ]
    },
    {
      pos: [0, 22.5, -114.0],
      pedestalPos: [0, 19.5, -112.5],
      duration: 7.5,
      steps: [
        { pos: [0, 21.0, -118.0], size: [3.5, 0.5, 3.2] },
        { pos: [0, 22.8, -122.5], size: [3.5, 0.5, 3.2] },
        { pos: [0, 24.6, -127.0], size: [3.5, 0.5, 3.2] }
      ]
    },
    {
      pos: [0, 26.8, -131.0],
      duration: 7.0,
      steps: [
        { pos: [0, 25.8, -135.5], size: [3.5, 0.5, 3.2] },
        { pos: [0, 27.6, -140.0], size: [3.5, 0.5, 3.2] },
        { pos: [0, 29.4, -144.5], size: [3.5, 0.5, 3.2] }
      ]
    }
  ],
  judgmentColumns: [
    { pos: [-2.2, 19.5, -108], radius: 1.7, height: 22, interval: 2.7, warning: 1.0, duration: 0.85, phase: 0 },
    { pos: [2.2, 19.5, -112], radius: 1.7, height: 22, interval: 2.7, warning: 1.0, duration: 0.85, phase: 1.35 }
  ],
  checkpoints: [
    [0, 10.0, -64],
    [0, 19.5, -110]
  ],
  gems: [
    [0, 6.2, -16.0],
    [0, 9.8, -51.5],
    [-3.0, 22.5, -84.5],
    [0, 26.4, -127.0],
    [0, 33.6, -157.0]
  ],
  portal: [0, 32.0, -168]
};