export const level3_11 = {
  id: 'level-3-11',
  name: "Signore della Caldera",
  theme: {
    skyTop: 0x341542,
    skyBottom: 0xff5421,
    fogColor: 0xb04b35,
    fogDensity: 0.0056,
    sunColor: 0xff964a,
    hemiSky: 0xff7f54,
    hemiGround: 0x301420,
    stone: 0xd1af94,
    trim: 0xff6b3d,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.2, 15.5],
  platforms: [
    // Ponte d'ingresso Sud
    { pos: [0, 0, 14], size: [7.5, 2.8, 9] },

    // Arena Ottagonale del Vulcano (anello esterno continuo intorno a [0, 0, -12])
    { pos: [0, 0, 3.5], size: [14, 2.8, 8.5] },
    { pos: [10.5, 0, -1.5], size: [8.5, 2.8, 8.5] },
    { pos: [15.5, 0, -12], size: [8.5, 2.8, 14] },
    { pos: [10.5, 0, -22.5], size: [8.5, 2.8, 8.5] },
    { pos: [0, 0, -27.5], size: [14, 2.8, 8.5] },
    { pos: [-10.5, 0, -22.5], size: [8.5, 2.8, 8.5] },
    { pos: [-15.5, 0, -12], size: [8.5, 2.8, 14] },
    { pos: [-10.5, 0, -1.5], size: [8.5, 2.8, 8.5] },

    // Piedistallo centrale del Boss
    { pos: [0, 0, -12], size: [9.5, 2.8, 9.5] }
  ],
  // Crateri lavici permanenti sui 4 punti cardinali dell'arena
  craters: [
    { pos: [0, 0, 3.5], dir: 'up', height: 5.5, interval: 4.2, phase: 0.0 },
    { pos: [15.5, 0, -12], dir: 'up', height: 5.5, interval: 4.2, phase: 1.05 },
    { pos: [0, 0, -27.5], dir: 'up', height: 5.5, interval: 4.2, phase: 2.1 },
    { pos: [-15.5, 0, -12], dir: 'up', height: 5.5, interval: 4.2, phase: 3.15 }
  ],
  gems: [
    [0, 2.2, 3.5],
    [15.5, 2.2, -12],
    [0, 2.2, -27.5],
    [-15.5, 2.2, -12],
    [0, 4.5, -18.5]
  ],
  boss: {
    name: 'Signore della Caldera',
    pos: [0, -1.2, -12],
    headOffset: [0, 9.8, 0],
    headHitRadius: 2.5,
    maxHp: 3,
    accentColor: 0xff6b3d,
    eyeColor: 0xffaa00,
    beamColor: 0xff4500,
    beamEmissive: 0xff2a00,
    columnOuterColor: 0xff6b3d,
    columnInnerColor: 0xff2a00,
    columnBeamColor: 0xff5400,
    beamLength: 19.5,
    beamY: 1.35,
    attackCycleDuration: 5.2,
    parkourDuration: 16.0,
    defeatToast: 'SIGNORE DELLA CALDERA SCONFITTO!',
    arenaSpots: [
      [0, 0, 3.5],
      [10.5, 0, -1.5],
      [15.5, 0, -12],
      [10.5, 0, -22.5],
      [0, 0, -27.5],
      [-10.5, 0, -22.5],
      [-15.5, 0, -12],
      [-10.5, 0, -1.5]
    ],
    parkours: [
      // Fase 1: Scalata Sud-Ovest tra Geyser Verticali
      {
        name: 'Ascesa dei Geyser',
        platforms: [
          { pos: [-7.5, 1.8, 1.5], size: [4.6, 1.4, 4.6] },
          { pos: [-11.5, 3.6, -5.5], size: [4.8, 1.4, 4.8] },
          { pos: [-8.5, 5.5, -12.0], size: [4.6, 1.4, 4.6] },
          { pos: [-4.6, 7.2, -12.0], size: [4.2, 1.3, 4.2] }
        ],
        craters: [
          { pos: [-11.5, 3.6, -5.5], dir: 'up', height: 4.8, interval: 3.2, phase: 0.4 },
          { pos: [-8.5, 5.5, -12.0], dir: 'up', height: 4.8, interval: 3.2, phase: 1.9 }
        ]
      },
      // Fase 2: Versante Est con Bocca Magmatica Orizzontale + Geyser
      {
        name: 'Corridoio del Magma',
        platforms: [
          { pos: [11.5, 2.0, -7.0], size: [4.8, 1.4, 4.8] },
          { pos: [9.5, 4.0, -14.5], size: [5.4, 1.4, 6.4] },
          { pos: [12.9, 5.4, -14.5], size: [1.6, 2.2, 1.8] },
          { pos: [7.5, 5.8, -19.5], size: [4.6, 1.4, 4.6] },
          { pos: [4.4, 7.4, -13.5], size: [4.2, 1.3, 4.2] }
        ],
        craters: [
          { pos: [12.1, 4.1, -14.5], dir: 'left', range: 6.2, interval: 3.0, phase: 0.5 },
          { pos: [7.5, 5.8, -19.5], dir: 'up', height: 4.8, interval: 3.1, phase: 1.8 }
        ]
      },
      // Fase 3: Catapulta Nord & Fuoco Incrociato d'Ossidiana
      {
        name: "Corona d'Ossidiana",
        platforms: [
          { pos: [0, 1.6, -22.5], size: [5.4, 1.4, 5.4] },
          { pos: [0, 6.2, -18.5], size: [6.8, 1.4, 5.2] },
          { pos: [-4.2, 7.6, -18.5], size: [1.6, 2.2, 1.8] },
          { pos: [4.2, 7.6, -18.5], size: [1.6, 2.2, 1.8] },
          { pos: [0, 7.4, -16.2], size: [4.2, 1.3, 3.8] }
        ],
        jumpPads: [
          { pos: [0, 1.85, -22.5], size: [2.4, 0.4, 2.4], power: 21 }
        ],
        craters: [
          { pos: [-3.4, 6.3, -18.5], dir: 'right', range: 6.8, interval: 2.9, phase: 0.3 },
          { pos: [3.4, 6.3, -18.5], dir: 'left', range: 6.8, interval: 2.9, phase: 1.75 }
        ]
      }
    ]
  }
};