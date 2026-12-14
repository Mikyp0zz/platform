// levels/level5_3.js
export const level5_3 = {
  id: 'level-5-3',
  name: "Navata della Rifrazione",
  theme: {
    divine: true,
    skyTop: 0x2563eb,
    skyBottom: 0xfef08a,
    fogColor: 0xfde68a,
    fogDensity: 0.0044,
    sunColor: 0xfffbeb,
    hemiSky: 0xe0f2fe,
    hemiGround: 0xd97706,
    stone: 0xf8fafc,
    trim: 0xfbbf24,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.5, -24], size: [8, 2.8, 8] },
    { pos: [12.5, 0.8, -29.5], size: [4.5, 2.4, 4.5] },
    { pos: [0, 1.0, -48], size: [8, 2.8, 8] },
    { pos: [0, 1.5, -79], size: [8.5, 3, 8.5] },
    { pos: [0, 1.8, -99], size: [6, 2.6, 6] },
    { pos: [0, 2.2, -121], size: [11, 3.5, 11] }
  ],
  lightBridges: [
    { pos: [0, 0.2, -10], size: [3.8, 0.6, 5.5] },
    { pos: [0, 0.4, -16.5], size: [3.8, 0.6, 5.5] },
    { pos: [6.5, 0.6, -29.5], size: [6.5, 0.6, 3.6] },
    { pos: [0, 0.8, -37.5], size: [3.8, 0.6, 11] },
    { pos: [0, 1.2, -56], size: [3.8, 0.6, 5.5] },
    { pos: [0, 1.3, -63], size: [3.8, 0.6, 6.0] },
    { pos: [0, 1.4, -70], size: [3.8, 0.6, 5.5] },
    { pos: [0, 1.6, -91], size: [3.8, 0.6, 9] },
    { pos: [0, 2.0, -110], size: [3.8, 0.6, 10] }
  ],
  celestialPrisms: [
    {
      pos: [-5.5, 1.8, -13],
      yaw: 1.73,
      beamLength: 14,
      beamWidth: 2.6,
      sweepRange: 0.65,
      sweepSpeed: 1.3
    },
    {
      pos: [0, 2.2, -29.5],
      yaw: Math.PI / 2,
      beamLength: 16,
      beamWidth: 2.6,
      stepAngle: Math.PI / 2,
      altarPos: [-2.4, 0.5, -24]
    },
    {
      pos: [-6, 2.6, -59.5],
      yaw: 0,
      beamLength: 15,
      beamWidth: 2.6,
      rotateSpeed: 1.15
    },
    {
      pos: [6, 2.8, -66.5],
      yaw: Math.PI,
      beamLength: 15,
      beamWidth: 2.6,
      rotateSpeed: -1.15
    },
    {
      pos: [0, 3.0, -85],
      yaw: 0,
      beamLength: 13,
      beamWidth: 2.6,
      stepAngle: Math.PI,
      altarPos: [-2.5, 1.5, -81]
    },
    {
      pos: [0, 3.4, -103.5],
      yaw: -Math.PI / 2,
      beamLength: 14,
      beamWidth: 2.6,
      stepAngle: -Math.PI / 2,
      altarPos: [1.8, 1.8, -99]
    }
  ],
  judgmentColumns: [
    { pos: [0, 1.2, -56], radius: 1.6, height: 20, interval: 3.2, warning: 1.15, duration: 0.95, phase: 0 },
    { pos: [0, 1.4, -70], radius: 1.6, height: 20, interval: 3.2, warning: 1.15, duration: 0.95, phase: 1.6 }
  ],
  hazards: [
    { pos: [0, 2.95, -110], length: 4.8, speed: 2.1 }
  ],
  checkpoints: [
    [0, 1.0, -48],
    [0, 1.5, -79]
  ],
  gems: [
    [0, 2.2, -13.2],
    [12.5, 2.4, -29.5],
    [0, 3.2, -63],
    [0, 3.6, -91],
    [0, 4.4, -110]
  ],
  portal: [0, 2.2, -123]
};