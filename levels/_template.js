// Convenzione coordinate: pos = [x, topY, z] (topY è la superficie calpestabile)
export const nuovoLivello = {
  id: 'level-6',
  name: "Nome del Livello",
  theme: {
    skyTop: 0x1b3a6b,
    skyBottom: 0x89d4cf,
    fogColor: 0x6ba7b8,
    fogDensity: 0.0068,
    sunColor: 0xfff4d4,
    hemiSky: 0x99d9ff,
    hemiGround: 0x455a64,
    stone: 0xe2e8f0,
    trim: 0x38e8ff,
    moving: 0xffca4b
  },
  killY: -14,
  spawn: [0, 0.2, 0],
  platforms: [
    { pos: [0, 0, 0], size: [8, 3, 8] },
    // Piattaforma mobile opzionale:
    // { pos: [0, 1, -12], size: [5, 1.2, 5], move: { axis: 'x', range: 4, speed: 1.5, phase: 0 } },
    { pos: [0, 1, -24], size: [8, 3, 8] }
  ],
  jumpPads: [
    // { pos: [0, 0.25, -2.5], size: [2.6, 0.45, 2.6], power: 24 }
  ],
  hazards: [
    // { pos: [0, 1.95, -24], length: 5.0, speed: 1.8 }
  ],
  checkpoints: [
    // [0, 1, -12]
  ],
  gems: [
    [0, 2.5, -12]
  ],
  portal: [0, 1, -26]
};