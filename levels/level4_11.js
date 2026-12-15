export const level4_11 = {
  id: 'level-4-11',
  name: "Sovrano dell'Eclissi",
  theme: {
    skyTop: 0x0b0617,
    skyBottom: 0xa63826,
    fogColor: 0x22102c,
    fogDensity: 0.0056,
    sunColor: 0xff9e46,
    hemiSky: 0x6543a6,
    hemiGround: 0x100718,
    stone: 0x221a33,
    trim: 0xc084fc,
    moving: 0xffb84d
  },
  killY: -14,
  spawn: [0, 0.2, 15.5],
  platforms: [
    // Ponte d'ingresso Sud
    { pos: [0, 0, 14], size: [7.5, 2.8, 9] },

    // Arena Ottagonale dell'Eclissi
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
  // Varchi d'Ombra permanenti sui lati Est/Ovest dell'arena per riposizionarsi rapidamente
  shadowPortals: [
    {
      a: { pos: [-16.5, 0, -12], normal: [0, 1, 0], radius: 1.35 },
      b: { pos: [16.5, 0, -12], normal: [0, 1, 0], radius: 1.35 },
      color: 0xa855f7,
      boost: 1.05
    }
  ],
  gems: [
    [0, 2.4, 3.5],
    [15.5, 2.4, -12],
    [0, 2.4, -27.5],
    [-15.5, 2.4, -12],
    [0, 5.2, -17.5]
  ],
  boss: {
    name: "Sovrano dell'Eclissi",
    pos: [0, -1.2, -12],
    headOffset: [0, 9.8, 0],
    headHitRadius: 2.5,
    maxHp: 3,
    accentColor: 0xc084fc,
    eyeColor: 0x38bdf8,
    beamColor: 0xa855f7,
    beamEmissive: 0x7e22ce,
    columnOuterColor: 0xc084fc,
    columnInnerColor: 0x38bdf8,
    columnBeamColor: 0x9333ea,
    beamLength: 19.5,
    beamY: 1.35,
    attackCycleDuration: 5.2,
    parkourDuration: 16.5,
    defeatToast: "SOVRANO DELL'ECLISSI SCONFITTO!",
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
      // Fase 1: Varco di Lancio Sud & Gradini d'Eclissi sotto il Faro Crepuscolare
      {
        name: "Scala dell'Eclissi",
        platforms: [
          { pos: [-4.4, 7.2, -12.0], size: [4.2, 1.2, 4.2] }
        ],
        eclipsePlatforms: [
          { pos: [0, 3.2, -3.5], size: [5.4, 1.1, 5.4] },
          { pos: [-5.2, 5.2, -7.5], size: [5.0, 1.1, 5.0] }
        ],
        twilightBeams: [
          { pos: [9.5, 2.5, -5.5], radius: 22, angleWidth: 0.62, speed: 0.85, phase: 2.6, minY: 0, maxY: 14 }
        ],
        shadowPortals: [
          {
            a: { pos: [0, 0, 2.5], normal: [0, 1, 0], radius: 1.35 },
            b: { pos: [0, 3.2, -3.5], normal: [0, 1, 0], radius: 1.3 },
            color: 0x38bdf8,
            boost: 1.05
          }
        ]
      },
      // Fase 2: Specchi Crepuscolari (Varco a parete da Est a Ovest + Ponte d'Eclissi)
      {
        name: 'Specchi Crepuscolari',
        platforms: [
          // Parete Est per il varco
          { pos: [11.0, 5.8, -14.8], size: [5.0, 4.0, 1.1] },
          // Piattaforma Ovest di uscita
          { pos: [-9.5, 5.0, -16.5], size: [5.2, 1.3, 5.2] }
        ],
        eclipsePlatforms: [
          { pos: [11.0, 2.2, -7.5], size: [5.2, 1.1, 5.6] },
          { pos: [-5.2, 7.2, -13.2], size: [4.6, 1.1, 4.6] }
        ],
        twilightBeams: [
          { pos: [0, 2.0, -2.0], radius: 24, angleWidth: 0.6, speed: -0.82, phase: 1.2, minY: 0, maxY: 15 }
        ],
        shadowPortals: [
          {
            a: { pos: [11.0, 3.6, -14.1], normal: [0, 0, 1], radius: 1.35 },
            b: { pos: [-9.5, 5.0, -16.5], normal: [0, 1, 0], radius: 1.35 },
            color: 0xa855f7,
            boost: 1.12
          }
        ]
      },
      // Fase 3: Varchi della Penombra (Doppio Teletrasporto & Piattaforme d'Eclissi incrociate)
      {
        name: 'Varchi della Penombra',
        platforms: [
          // Parete per il varco finale in quota
          { pos: [6.8, 8.2, -15.5], size: [1.1, 3.8, 4.6] },
          // Pedana finale sopra la testa del Boss
          { pos: [0, 7.0, -16.4], size: [4.4, 1.2, 4.2] }
        ],
        eclipsePlatforms: [
          { pos: [-4.8, 3.8, -21.0], size: [4.8, 1.1, 4.8] },
          { pos: [4.8, 5.6, -19.5], size: [4.8, 1.1, 4.8] }
        ],
        twilightBeams: [
          { pos: [-11.5, 3.0, -20.0], radius: 24, angleWidth: 0.62, speed: 0.88, phase: 2.2, minY: 0, maxY: 16 }
        ],
        shadowPortals: [
          {
            a: { pos: [0, 0, -26.0], normal: [0, 1, 0], radius: 1.35 },
            b: { pos: [-4.8, 3.8, -21.0], normal: [0, 1, 0], radius: 1.3 },
            color: 0x38bdf8,
            boost: 1.05
          },
          {
            a: { pos: [6.1, 6.4, -15.5], normal: [-1, 0, 0], radius: 1.35 },
            b: { pos: [0, 7.0, -16.4], normal: [0, 1, 0], radius: 1.3 },
            color: 0xa855f7,
            boost: 1.1
          }
        ]
      }
    ]
  }
};