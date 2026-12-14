// levels/level5_9.js
export const level5_9 = {
  id: 'level-5-9',
  name: "Cattedrale dell'Eterno Meriggio",
  theme: {
    divine: true,
    skyTop: 0x1d4ed8,
    skyBottom: 0xfef08a,
    fogColor: 0xfde68a,
    fogDensity: 0.0044,
    sunColor: 0xfffbeb,
    hemiSky: 0xdbeafe,
    hemiGround: 0xd97706,
    stone: 0xf8fafc,
    trim: 0xffd166,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 9.5, -47], size: [7.5, 2.8, 11] },
    { pos: [0, 9.8, -70], size: [6.2, 2.6, 6.2] },
    { pos: [0, 10.2, -89], size: [7.5, 3, 7.5] },
    { pos: [0, 16.8, -145], size: [7.5, 3, 7.5] },
    { pos: [0, 20.0, -186], size: [11, 3.5, 11] }
  ],
  updrafts: [
    { pos: [0, 0, -8], radius: 2.8, height: 12, force: 60, maxSpeed: 16.0 }
  ],
  solarRings: [
    { pos: [0, 10.5, -13], dir: [0, 0.2, -1], radius: 2.35, speed: 28.5, dashMultiplier: 1.22 },
    { pos: [0, 11.2, -30], dir: [0, 0.15, -1], radius: 2.35, speed: 28.5, dashMultiplier: 1.22 },
    { pos: [0, 16.6, -116], dir: [0, 0.22, -1], radius: 2.3, speed: 28.0 },
    { pos: [0, 18.8, -151], dir: [0, 0.18, -1], radius: 2.3, speed: 28.5, dashMultiplier: 1.22 },
    { pos: [0, 19.2, -168], dir: [0, 0.25, -1], radius: 2.3, speed: 29.0, dashMultiplier: 1.24 }
  ],
  lightBridges: [
    { pos: [0, 9.7, -61], size: [3.8, 0.6, 10] },
    { pos: [0, 10.0, -80], size: [3.8, 0.6, 10] },
    { pos: [0, 16.5, -134], size: [4.5, 0.6, 12], move: { axis: 'x', range: 3.8, speed: 1.4, phase: 0 } }
  ],
  celestialPrisms: [
    {
      pos: [0, 11.2, -55],
      yaw: 0,
      beamLength: 14,
      beamWidth: 2.7,
      stepAngle: Math.PI,
      altarPos: [-2.4, 9.5, -51]
    },
    {
      pos: [0, 11.4, -74],
      yaw: Math.PI / 2,
      beamLength: 14,
      beamWidth: 2.7,
      stepAngle: Math.PI / 2,
      altarPos: [2.0, 9.8, -70]
    },
    {
      pos: [-8, 18.2, -134],
      yaw: Math.PI / 2,
      beamLength: 18,
      beamWidth: 2.8,
      sweepRange: 0.48,
      sweepSpeed: 1.3
    }
  ],
  dawnBells: [
    {
      pos: [0, 12.6, -95.5],
      duration: 7.0,
      steps: [
        { pos: [0, 11.5, -100.5], size: [3.5, 0.5, 3.4] },
        { pos: [0, 13.2, -106.0], size: [3.5, 0.5, 3.4] },
        { pos: [0, 14.9, -111.5], size: [3.5, 0.5, 3.4] }
      ]
    }
  ],
  hazards: [
    { pos: [0, 10.75, -70], length: 5.6, speed: 2.1 }
  ],
  judgmentColumns: [
    {
      pos: [0, 9.5, -45],
      radius: 1.5,
      height: 22,
      continuous: true,
      move: { axis: 'x', range: 2.6, speed: 2.2, phase: 0 }
    },
    {
      pos: [0, 9.5, -49],
      radius: 1.5,
      height: 22,
      continuous: true,
      move: { axis: 'x', range: 2.6, speed: 2.2, phase: Math.PI }
    },
    { pos: [0, 10.0, -80], radius: 1.75, height: 22, continuous: true },
    { pos: [0, 16.0, -160], radius: 1.8, height: 10, continuous: true }
  ],
  checkpoints: [
    [0, 9.5, -51],
    [0, 10.2, -89],
    [0, 16.8, -145]
  ],
  gems: [
    [0, 12.2, -21.5],
    [0, 11.8, -61],
    [0, 12.2, -80],
    [0, 18.6, -134],
    [0, 21.8, -177]
  ],
  portal: [0, 20.0, -188]
};