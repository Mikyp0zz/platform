export const level2 = {
  id: 'level-2',
  name: "Pendoli di Quarzo",
  theme: {
    skyTop: 0x1e66c7,
    skyBottom: 0xaef0ff,
    fogColor: 0xa8e2f5,
    fogDensity: 0.007,
    sunColor: 0xffffff,
    hemiSky: 0xb7ecff,
    hemiGround: 0x5c7c8f,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [7.5, 2.8, 7.5] },
    { pos: [0, 0.2, -11.5], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.4, speed: 1.4, phase: 0 } },
    { pos: [0, 0.6, -22], size: [6.5, 2.2, 5.5] },
    { pos: [0, 1.2, -30], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.0, speed: 1.55, phase: 0 } },
    { pos: [0, 1.9, -37.5], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.0, speed: 1.55, phase: Math.PI } },
    { pos: [0, 2.5, -46], size: [7.5, 2.6, 7.5] },
    { pos: [0, 6.0, -54], size: [4.6, 1.2, 4.6], move: { axis: 'y', range: 3.4, speed: 1.5, phase: -Math.PI / 2 } },
    { pos: [0, 9.5, -62.5], size: [6.5, 2.2, 5.5] },
    { pos: [8.5, 9.5, -62.5], size: [3.6, 1.1, 3.6], move: { axis: 'x', range: 2.8, speed: 1.75, phase: 0 } },
    { pos: [0, 10.0, -73], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 4.5, speed: 1.65, phase: 0 } },
    { pos: [0, 10.5, -84.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 2.5, -46]],
  gems: [
    [0, 2.0, -11.5],
    [4.5, 3.6, -37.5],
    [0, 11.2, -54],
    [11.3, 11.1, -62.5],
    [0, 12.2, -73]
  ],
  portal: [0, 10.5, -85.5]
};