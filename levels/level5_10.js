// levels/level5_10.js
export const level5_10 = {
  id: 'level-5-10',
  name: "Apoteosi del Sole",
  theme: {
    divine: true,
    skyTop: 0x1e3a8a,
    skyBottom: 0xfef08a,
    fogColor: 0xfef3c7,
    fogDensity: 0.004,
    sunColor: 0xffffff,
    hemiSky: 0xe0f2fe,
    hemiGround: 0xd97706,
    stone: 0xffffff,
    trim: 0xffd166,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [9, 3, 9] },
    { pos: [0, 13.0, -63], size: [8, 3, 10] },
    { pos: [0, 13.7, -89], size: [5.0, 1.2, 5.0], move: { axis: 'x', range: 4.2, speed: 1.65, phase: 0 } },
    { pos: [0, 14.3, -112], size: [8, 3, 8] },
    { pos: [0, 24.5, -189], size: [13, 4, 13] }
  ],
  updrafts: [
    { pos: [0, 0, -9], radius: 2.8, height: 13, force: 60, maxSpeed: 16.0 }
  ],
  solarRings: [
    { pos: [0, 10.5, -14], dir: [0.32, 0.32, -1], radius: 2.35, speed: 28.5, dashMultiplier: 1.22 },
    { pos: [5.0, 11.8, -30], dir: [-0.35, 0.32, -1], radius: 2.35, speed: 28.5, dashMultiplier: 1.22 },
    { pos: [-5.0, 13.0, -46], dir: [0.32, 0.30, -1], radius: 2.35, speed: 28.5, dashMultiplier: 1.22 },
    { pos: [0, 24.9, -151], dir: [0, 0.28, -1], radius: 2.3, speed: 29.0, dashMultiplier: 1.24 },
    { pos: [0, 24.5, -168], dir: [0, 0.30, -1], radius: 2.3, speed: 29.5, dashMultiplier: 1.25 }
  ],
  lightBridges: [
    { pos: [0, 13.3, -78], size: [3.8, 0.6, 12] },
    { pos: [0, 14.0, -101], size: [4.0, 0.6, 12] }
  ],
  celestialPrisms: [
    {
      pos: [0, 14.7, -71],
      yaw: -Math.PI / 2,
      beamLength: 16,
      beamWidth: 2.8,
      stepAngle: -Math.PI / 2,
      altarPos: [-2.5, 13.0, -67]
    },
    {
      pos: [8, 15.5, -101],
      yaw: -Math.PI / 2,
      beamLength: 18,
      beamWidth: 2.8,
      sweepRange: 0.5,
      sweepSpeed: 1.35
    }
  ],
  dawnBells: [
    {
      pos: [0, 16.7, -118.5],
      duration: 8.5,
      steps: [
        { pos: [0, 15.7, -123.5], size: [3.6, 0.5, 3.4] },
        { pos: [0, 17.5, -129.0], size: [3.6, 0.5, 3.4] },
        { pos: [0, 19.3, -134.5], size: [3.6, 0.5, 3.4] },
        { pos: [0, 21.1, -140.0], size: [3.6, 0.5, 3.4] },
        { pos: [0, 22.9, -145.5], size: [3.6, 0.5, 3.4] }
      ]
    }
  ],
  hazards: [
    { pos: [0, 14.95, -101], length: 5.8, speed: -2.2 }
  ],
  judgmentColumns: [
    { pos: [-2.1, 13.0, -61], radius: 1.75, height: 22, interval: 2.7, warning: 1.0, duration: 0.85, phase: 0 },
    { pos: [2.1, 13.0, -65], radius: 1.75, height: 22, interval: 2.7, warning: 1.0, duration: 0.85, phase: 1.35 },
    {
      pos: [0, 13.7, -89],
      radius: 1.65,
      height: 22,
      interval: 2.8,
      warning: 1.0,
      duration: 0.9,
      move: { axis: 'x', range: 4.2, speed: 1.65, phase: 0 }
    },
    { pos: [0, 19.3, -134.5], radius: 1.7, height: 20, interval: 2.6, warning: 0.95, duration: 0.85, phase: 0.3 },
    { pos: [0, 21.0, -160], radius: 1.85, height: 12, continuous: true },
    { pos: [0, 21.5, -177], radius: 1.85, height: 12, continuous: true }
  ],
  checkpoints: [
    [0, 13.0, -63],
    [0, 14.3, -112]
  ],
  gems: [
    [2.5, 11.8, -22],
    [-2.5, 13.0, -38],
    [0, 15.5, -78],
    [0, 16.3, -101],
    [0, 26.5, -177]
  ],
  portal: [0, 24.5, -192]
};