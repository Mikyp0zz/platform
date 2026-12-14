// levels/level5_8.js
export const level5_8 = {
  id: 'level-5-8',
  name: "Labirinto di Luce Pura",
  theme: {
    divine: true,
    skyTop: 0x1e40af,
    skyBottom: 0xfef08a,
    fogColor: 0xfde68a,
    fogDensity: 0.0045,
    sunColor: 0xfffbeb,
    hemiSky: 0xdbeafe,
    hemiGround: 0xb45309,
    stone: 0xf8fafc,
    trim: 0xfbbf24,
    moving: 0x38e8ff
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [5.5, 0.6, -25], size: [6.5, 2.6, 6.5] },
    { pos: [0, 1.0, -41], size: [7.5, 3, 7.5] },
    { pos: [-4.5, 6.0, -62], size: [5.5, 2.4, 5.5] },
    { pos: [0, 1.5, -76], size: [7.5, 3, 7.5] },
    { pos: [5.0, 5.5, -93], size: [5.0, 2.2, 5.0] },
    { pos: [0, 2.0, -108], size: [11, 3.5, 11] }
  ],
  lightBridges: [
    { pos: [-5.5, 0.4, -15], size: [3.4, 0.6, 11] },
    { pos: [5.5, 0.4, -15], size: [3.4, 0.6, 11] },
    { pos: [1.5, 0.8, -32], size: [3.4, 0.6, 9] },
    { pos: [0, 1.2, -62], size: [3.8, 0.6, 18] },
    { pos: [0, 1.8, -94], size: [3.8, 0.6, 16] }
  ],
  celestialPrisms: [
    {
      pos: [0, 2.2, -9],
      yaw: Math.PI,
      beamLength: 16,
      beamWidth: 2.7,
      sweepRange: 0.72,
      sweepSpeed: 1.25
    },
    {
      pos: [-6, 2.4, -32],
      yaw: Math.PI / 2,
      beamLength: 14,
      beamWidth: 2.7,
      rotateSpeed: 1.1
    },
    {
      pos: [0, 2.6, -54],
      yaw: -Math.PI / 2,
      beamLength: 22,
      beamWidth: 2.8,
      stepAngle: -Math.PI / 2,
      altarPos: [-4.5, 6.0, -62]
    },
    {
      pos: [0, 3.0, -86],
      yaw: Math.PI / 2,
      beamLength: 20,
      beamWidth: 2.8,
      stepAngle: Math.PI / 2,
      altarPos: [5.0, 5.5, -93]
    }
  ],
  dawnBells: [
    {
      pos: [-2.2, 4.0, -44],
      pedestalPos: [-2.2, 1.0, -42],
      duration: 7.5,
      steps: [
        { pos: [-4.5, 2.5, -47.5], size: [3.2, 0.5, 3.2] },
        { pos: [-4.5, 4.2, -52.0], size: [3.2, 0.5, 3.2] },
        { pos: [-4.5, 5.8, -56.5], size: [3.2, 0.5, 3.2] }
      ]
    },
    {
      pos: [2.2, 4.5, -79],
      pedestalPos: [2.2, 1.5, -77],
      duration: 8.5,
      steps: [
        { pos: [5.0, 2.8, -81.5], size: [3.2, 0.5, 3.2] },
        { pos: [5.0, 4.2, -85.5], size: [3.2, 0.5, 3.2] },
        { pos: [5.0, 5.4, -89.0], size: [3.2, 0.5, 3.2] }
      ]
    }
  ],
  solarRings: [
    { pos: [-2.2, 5.2, -56], dir: [0.4, -0.2, -1], radius: 2.2, speed: 24.0 }
  ],
  judgmentColumns: [
    { pos: [5.5, 0.6, -25], radius: 1.65, height: 22, interval: 2.8, warning: 1.0, duration: 0.9, phase: 0 },
    { pos: [0, 1.2, -67], radius: 1.75, height: 22, continuous: true },
    { pos: [0, 1.8, -96], radius: 1.75, height: 22, continuous: true }
  ],
  checkpoints: [
    [0, 1.0, -41],
    [0, 1.5, -76]
  ],
  gems: [
    [-5.5, 2.2, -17.5],
    [1.5, 2.6, -32],
    [0, 3.0, -62],
    [0, 3.6, -94],
    [0, 4.2, -104]
  ],
  portal: [0, 2.0, -110]
};