// levels/level5_6.js
export const level5_6 = {
  id: 'level-5-6',
  name: "Crocevia dei Prismi Solari",
  theme: {
    divine: true,
    skyTop: 0x2563eb,
    skyBottom: 0xfef3c7,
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
  spawn: [0, 0.2, 2],
  platforms: [
    { pos: [0, 0, 0], size: [9, 3, 9] },
    { pos: [-20, 1.5, -14], size: [7, 2.8, 7] },
    { pos: [21, 3.0, -25], size: [7, 2.8, 7] },
    { pos: [0, 1.5, -36], size: [8, 3, 8] },
    { pos: [0, 2.2, -65], size: [7.5, 3, 7.5] },
    { pos: [0, 5.5, -106], size: [11, 3.5, 11] }
  ],
  updrafts: [
    { pos: [6.5, 0, -2], radius: 2.5, height: 10, force: 56, maxSpeed: 15.0 }
  ],
  solarRings: [
    { pos: [-6, 2.2, -2], dir: [-0.85, 0.3, -0.55], radius: 2.3, speed: 26.0 },
    { pos: [-16, 3.5, -10], dir: [0.9, 0.3, 0.5], radius: 2.3, speed: 26.0 },
    { pos: [9, 8.5, -8], dir: [0.8, 0.15, -0.75], radius: 2.3, speed: 26.5 },
    { pos: [17, 5.0, -21], dir: [-0.85, 0.25, 0.85], radius: 2.3, speed: 27.0 },
    { pos: [0, 4.5, -88], dir: [0, 0.32, -1], radius: 2.3, speed: 28.0 }
  ],
  lightBridges: [
    { pos: [0, 0.5, -14], size: [4.0, 0.6, 10] },
    { pos: [0, 1.0, -25], size: [4.0, 0.6, 10] },
    { pos: [0, 1.8, -52], size: [4.2, 0.6, 14] },
    { pos: [0, 2.5, -79], size: [4.4, 0.6, 10] }
  ],
  celestialPrisms: [
    {
      pos: [-16.5, 3.0, -14],
      yaw: Math.PI,
      beamLength: 20,
      beamWidth: 2.8,
      stepAngle: -Math.PI / 2,
      altarPos: [-20, 1.5, -14]
    },
    {
      pos: [17.5, 4.2, -25],
      yaw: 0,
      beamLength: 20,
      beamWidth: 2.8,
      stepAngle: -Math.PI / 2,
      altarPos: [21, 3.0, -25]
    },
    {
      pos: [-7, 3.2, -52],
      yaw: Math.PI / 2,
      beamLength: 16,
      beamWidth: 2.8,
      sweepRange: 0.45,
      sweepSpeed: 1.2
    },
    {
      pos: [7, 4.0, -79],
      yaw: -Math.PI / 2,
      beamLength: 16,
      beamWidth: 2.8,
      rotateSpeed: 1.05
    }
  ],
  judgmentColumns: [
    {
      pos: [-20, 1.5, -14],
      radius: 1.5,
      height: 22,
      interval: 2.8,
      warning: 1.0,
      duration: 0.85,
      move: { axis: 'z', range: 2.2, speed: 1.8, phase: 0 }
    },
    { pos: [0, 0.8, -19.5], radius: 1.85, height: 22, interval: 2.9, warning: 1.05, duration: 0.9, phase: 0.5 },
    { pos: [0, 1.8, -52], radius: 1.75, height: 22, continuous: true }
  ],
  checkpoints: [
    [0, 1.5, -36],
    [0, 2.2, -65]
  ],
  gems: [
    [-22.2, 3.3, -16.2],
    [23.2, 4.8, -27.2],
    [0, 2.6, -19.5],
    [0, 3.8, -52],
    [0, 4.4, -79]
  ],
  portal: [0, 5.5, -108]
};