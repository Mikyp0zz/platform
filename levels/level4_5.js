export const level4_5 = {
  id: 'level-4-5',
  name: "Orologio d'Ombra",
  theme: {
    skyTop: 0x150e29,
    skyBottom: 0xc95f44,
    fogColor: 0x371f46,
    fogDensity: 0.0064,
    sunColor: 0xffbe70,
    hemiSky: 0x8866d0,
    hemiGround: 0x1f112c,
    stone: 0x322a48,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 1.8, -36], size: [7.5, 2.6, 7.5] },
    { pos: [0, 9.6, -49], size: [6.8, 2.4, 7.5] },
    { pos: [0, 11.4, -84], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [
    { pos: [0, 2.05, -36], size: [2.6, 0.45, 2.6], power: 23.5 }
  ],
  eclipsePlatforms: [
    { pos: [0, 0.6, -12], size: [5.0, 1.1, 6.5], move: { axis: 'x', range: 4.5, speed: 1.35, phase: 0 } },
    { pos: [0, 1.2, -24], size: [5.0, 1.1, 6.5], move: { axis: 'x', range: 4.5, speed: 1.35, phase: Math.PI } },
    { pos: [0, 10.1, -60], size: [5.2, 1.1, 7.5] },
    { pos: [0, 10.8, -71.5], size: [5.2, 1.1, 7.5] }
  ],
  twilightBeams: [
    { pos: [12, 0, -18], radius: 24, angleWidth: 0.66, speed: 0.85, phase: 0.4 },
    { pos: [-11, 9.5, -65], radius: 23, angleWidth: 0.64, speed: 0.9, phase: 2.1 },
    { pos: [11, 9.5, -65], radius: 23, angleWidth: 0.64, speed: -0.9, phase: 0.6 }
  ],
  checkpoints: [[0, 9.6, -49]],
  gems: [
    [-4.5, 2.4, -12],
    [4.5, 3.0, -24],
    [0, 7.6, -42.5],
    [0, 11.9, -60],
    [0, 12.6, -71.5]
  ],
  portal: [0, 11.4, -85.5]
};