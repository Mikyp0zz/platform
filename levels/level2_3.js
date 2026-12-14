export const level2_3 = {
  id: 'level-2-3',
  name: "Nevaio dei Cristalli",
  theme: {
    skyTop: 0x236ec9,
    skyBottom: 0xbef5ff,
    fogColor: 0xb3e8f7,
    fogDensity: 0.0068,
    sunColor: 0xffffff,
    hemiSky: 0xc4f0ff,
    hemiGround: 0x678596,
    stone: 0xeaf2f7,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -12,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    { pos: [0, 0.5, -12], size: [7, 2.2, 9], surface: 'snow' },
    { pos: [5.5, 1.3, -22], size: [4.8, 2.2, 4.8] },
    { pos: [0, 2.1, -31.5], size: [6.8, 2.2, 8], surface: 'snow' },
    { pos: [0, 2.8, -42], size: [7.5, 2.6, 7.5] },
    { pos: [-5.5, 3.6, -52], size: [5.2, 2.2, 7.5], surface: 'snow' },
    { pos: [5.5, 4.4, -61.5], size: [5.2, 2.2, 7.5], surface: 'snow' },
    { pos: [0, 5.2, -71], size: [4.8, 2.2, 4.8] },
    { pos: [0, 6.0, -82], size: [8.5, 3, 8.5] }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [[0, 2.8, -42]],
  gems: [
    [0, 2.1, -12],
    [5.5, 2.9, -22],
    [0, 3.7, -31.5],
    [-5.5, 5.2, -52],
    [5.5, 6.0, -61.5]
  ],
  portal: [0, 6.0, -83]
};