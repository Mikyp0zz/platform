export const level1_11 = {
  id: 'level-1-11',
  name: 'Guardiano: Colosso Solare',
  isBoss: true,
  theme: {
    skyTop: 0x1e4fa3,
    skyBottom: 0xffcf87,
    fogColor: 0xdcc7a1,
    fogDensity: 0.0062,
    sunColor: 0xfff3d1,
    hemiSky: 0x9cd6ff,
    hemiGround: 0x7a6852,
    stone: 0xf0ece1,
    trim: 0x3eb489,
    moving: 0x45c4e8
  },
  killY: -12,
  spawn: [0, 0.3, 4.5],
  // Anello di piattaforme attorno al piedistallo del Boss [0, 0, -12]
  platforms: [
    // Sud (Piattaforma iniziale)
    { pos: [0, 0, 4.5], size: [8.6, 2.8, 6.4] },
    // Sud-Ovest (Mobile verticale)
    { pos: [-10.5, 0.5, -2.5], size: [5.4, 1.4, 5.4], move: { axis: 'y', range: 1.25, speed: 1.55, phase: 0 } },
    // Nord-Ovest
    { pos: [-11.5, 1.0, -14.5], size: [6.4, 2.6, 6.4] },
    // Nord (Mobile orizzontale)
    { pos: [0, 1.3, -24.5], size: [7.6, 2.6, 5.8], move: { axis: 'x', range: 3.6, speed: 1.35, phase: 0 } },
    // Nord-Est
    { pos: [11.5, 1.0, -14.5], size: [6.4, 2.6, 6.4] },
    // Sud-Est (Mobile verticale opposta)
    { pos: [10.5, 0.5, -2.5], size: [5.4, 1.4, 5.4], move: { axis: 'y', range: 1.25, speed: 1.55, phase: Math.PI } }
  ],
  jumpPads: [],
  hazards: [],
  checkpoints: [],
  gems: [],
  portal: null,

  // Configurazione del Guardiano di Fine Mondo 1
  boss: {
    type: 'solar-colossus',
    name: 'Colosso delle Rovine Solari',
    subtitle: 'Custode del Primo Santuario',
    maxHp: 3,
    pos: [0, -1.2, -12],
    headOffset: [0, 9.8, 0],
    headHitRadius: 2.35,
    attackCycleDuration: 5.5,
    parkourDuration: 15.0,
    beamY: 1.65,
    beamLength: 16.5,

    // Mini-parkour tematici del Mondo 1 (Jump Pad, Acquedotti Mobili, Fasci Rotanti)
    parkours: [
      {
        name: 'Sorgente dell’Acquedotto',
        platforms: [
          { pos: [-5.2, 1.2, -1.5], size: [4.2, 1.4, 4.2] },
          { pos: [-4.8, 6.6, -7.8], size: [4.4, 1.2, 4.4], move: { axis: 'x', range: 2.2, speed: 1.5, phase: 0 } },
          { pos: [0, 7.6, -8.4], size: [3.8, 1.2, 3.6] }
        ],
        jumpPads: [
          { pos: [-5.2, 1.42, -1.5], size: [2.4, 0.42, 2.4], power: 19.5 }
        ],
        hazards: []
      },
      {
        name: 'Gradini delle Rovine Sospese',
        platforms: [
          { pos: [6.4, 2.4, -13.5], size: [4.0, 1.3, 4.0] },
          { pos: [5.8, 4.6, -9.2], size: [3.8, 1.2, 3.8], move: { axis: 'y', range: 0.9, speed: 1.8, phase: 0 } },
          { pos: [3.6, 6.8, -11.5], size: [3.6, 1.2, 3.6] },
          { pos: [0, 7.8, -15.4], size: [3.8, 1.2, 3.6] }
        ],
        jumpPads: [],
        hazards: []
      },
      {
        name: 'Terrazza del Vortice Solare',
        platforms: [
          { pos: [0, 1.8, -19.5], size: [4.4, 1.4, 4.4] },
          { pos: [0, 6.6, -15.6], size: [5.6, 1.3, 4.8] }
        ],
        jumpPads: [
          { pos: [0, 2.02, -19.5], size: [2.5, 0.42, 2.5], power: 19.0 }
        ],
        hazards: [
          { pos: [0, 7.45, -15.6], length: 4.4, speed: 1.65 }
        ]
      }
    ]
  }
};