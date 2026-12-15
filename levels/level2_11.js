export const level2_11 = {
  id: 'level-2-11',
  name: "Trono del Ghiacciaio Eterno",
  theme: {
    skyTop: 0x0b2d6b,
    skyBottom: 0x7dd3fc,
    fogColor: 0x7cc4e4,
    fogDensity: 0.0058,
    sunColor: 0xffffff,
    hemiSky: 0x9edfff,
    hemiGround: 0x3b5568,
    stone: 0xe6eff5,
    trim: 0x26c6da,
    moving: 0xffb74d
  },
  killY: -14,
  spawn: [0, 0.2, 6.2],
  platforms: [
    // Piattaforma Sud (Neve - partenza sicura)
    { pos: [0, 0, 5.5], size: [10, 3, 7], surface: 'snow' },

    // Ponti Sud-Ovest e Sud-Est (Ghiaccio)
    { pos: [-7.5, 0.3, 1.5], size: [6.5, 2.4, 5.0], surface: 'ice' },
    { pos: [7.5, 0.3, 1.5], size: [6.5, 2.4, 5.0], surface: 'ice' },

    // Bastioni Ovest ed Est (Neve)
    { pos: [-12.0, 0.6, -6.5], size: [6.5, 2.6, 7.5], surface: 'snow' },
    { pos: [12.0, 0.6, -6.5], size: [6.5, 2.6, 7.5], surface: 'snow' },

    // Fianchi Nord-Ovest e Nord-Est (Ghiaccio)
    { pos: [-10.0, 0.9, -16.5], size: [6.5, 2.6, 7.0], surface: 'ice' },
    { pos: [10.0, 0.9, -16.5], size: [6.5, 2.6, 7.0], surface: 'ice' },

    // Corona Nord (Neve)
    { pos: [0, 1.2, -23.5], size: [11.5, 3.0, 6.5], surface: 'snow' }
  ],
  jumpPads: [
    { pos: [-9.5, 0.75, -6.5], size: [2.2, 0.4, 2.2], power: 19 },
    { pos: [9.5, 0.75, -6.5], size: [2.2, 0.4, 2.2], power: 19 }
  ],
  hazards: [],
  checkpoints: [],
  gems: [
    [-7.5, 1.9, 1.5],
    [7.5, 1.9, 1.5],
    [-10.0, 2.5, -16.5],
    [10.0, 2.5, -16.5],
    [0, 2.8, -23.5]
  ],
  boss: {
    name: 'Colosso di Quarzo',
    defeatToast: 'COLOSSO DI QUARZO SCONFITTO!',
    pos: [0, -1.2, -12],
    headOffset: [0, 9.8, 0],
    headHitRadius: 2.4,
    maxHp: 3,
    beamLength: 16.5,
    beamY: 1.85,
    attackCycleDuration: 5.2,
    parkourDuration: 16.5,
    accentColor: 0x38e8ff,
    eyeColor: 0x00e5ff,
    beamColor: 0xff3b5c,
    arenaSpots: [
      [0, 0, 5.5],
      [-7.5, 0.3, 1.5],
      [7.5, 0.3, 1.5],
      [-12.0, 0.6, -6.5],
      [12.0, 0.6, -6.5],
      [-10.0, 0.9, -16.5],
      [10.0, 0.9, -16.5],
      [0, 1.2, -23.5]
    ],
    parkours: [
      // Percorso 1: Spirale Neve & Ghiaccio da Sud
      {
        name: 'Sentiero dei Ghiaccioli',
        platforms: [
          { pos: [-4.2, 2.0, 2.2], size: [3.8, 1.1, 3.8], surface: 'snow' },
          { pos: [-7.2, 3.8, -2.5], size: [3.6, 1.1, 4.2], surface: 'ice' },
          {
            pos: [-6.8, 5.6, -8.2],
            size: [3.6, 1.1, 3.6],
            move: { axis: 'z', range: 2.2, speed: 1.6, phase: 0 }
          },
          { pos: [-4.6, 7.2, -12.0], size: [3.6, 1.2, 3.6], surface: 'snow' }
        ],
        jumpPads: [],
        hazards: []
      },
      // Percorso 2: Slalom Ghiacciato + Jump Pad da Est
      {
        name: 'Cascata di Quarzo',
        platforms: [
          { pos: [8.8, 2.2, -11.5], size: [3.6, 1.1, 4.8], surface: 'ice' },
          { pos: [7.6, 3.6, -17.2], size: [4.0, 1.2, 4.0], surface: 'snow' },
          { pos: [3.8, 7.6, -16.8], size: [3.8, 1.2, 3.8], surface: 'snow' }
        ],
        jumpPads: [
          { pos: [7.6, 3.8, -17.2], size: [2.2, 0.4, 2.2], power: 19 }
        ],
        hazards: [
          { pos: [8.2, 3.1, -14.4], length: 3.6, speed: 1.7 }
        ]
      },
      // Percorso 3: Ponte Scivoloso & Ali di Ghiaccio da Nord
      {
        name: 'Cresta della Tormenta',
        platforms: [
          {
            pos: [0, 3.0, -19.5],
            size: [4.2, 1.1, 3.6],
            surface: 'ice',
            move: { axis: 'x', range: 3.4, speed: 1.65, phase: 0 }
          },
          { pos: [0, 4.8, -15.6], size: [4.4, 1.2, 3.4], surface: 'snow' },
          { pos: [-4.4, 6.8, -14.2], size: [3.4, 1.1, 3.4], surface: 'ice' },
          { pos: [4.4, 6.8, -14.2], size: [3.4, 1.1, 3.4], surface: 'ice' }
        ],
        jumpPads: [],
        hazards: [
          { pos: [0, 5.6, -14.0], length: 4.2, speed: -1.85 }
        ]
      }
    ]
  }
};