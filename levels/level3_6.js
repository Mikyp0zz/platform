export const level3_6 = {
  id: 'level-3-6',
  name: "Ponte delle Scintille",
  theme: {
    skyTop: 0x452259,
    skyBottom: 0xff7240,
    fogColor: 0xc7654e,
    fogDensity: 0.0066,
    sunColor: 0xffb26b,
    hemiSky: 0xff946b,
    hemiGround: 0x402230,
    stone: 0xdec0a8,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 2.8, 8] },
    { pos: [0, 0.5, -11.5], size: [4.6, 1.2, 4.6], move: { axis: 'x', range: 5.0, speed: 1.5, phase: 0 } },
    { pos: [0, 1.0, -22.5], size: [6.2, 2.2, 8] },
    { pos: [5.8, 1.0, -22.5], size: [2.4, 2.6, 2.4] },
    { pos: [0, 1.6, -34], size: [4.6, 1.2, 4.6], move: { axis: 'z', range: 3.8, speed: 1.55, phase: 0 } },
    { pos: [0, 2.2, -46], size: [7.5, 2.6, 7.5] },
    { pos: [0, 5.8, -56.5], size: [4.6, 1.2, 4.6], move: { axis: 'y', range: 3.4, speed: 1.55, phase: -Math.PI / 2 } },
    { pos: [0, 9.4, -68], size: [6.4, 2.2, 8] },
    { pos: [-5.8, 9.4, -68], size: [2.4, 2.6, 2.4] },
    { pos: [0, 10.0, -80.5], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  craters: [
    { pos: [4.6, 1.0, -22.5], dir: 'left', range: 7.5, interval: 3.3, phase: 0 },
    { pos: [-4.6, 9.4, -68], dir: 'right', range: 7.5, interval: 3.2, phase: 1.2 }
  ],
  checkpoints: [[0, 2.2, -46]],
  gems: [
    [-4.5, 2.3, -11.5],
    [0, 3.0, -22.5],
    [0, 3.4, -34],
    [0, 11.0, -56.5],
    [0, 11.4, -68]
  ],
  portal: [0, 10.0, -81.5]
};