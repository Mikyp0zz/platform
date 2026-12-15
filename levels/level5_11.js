// levels/level5_11.js
export const level5_11 = {
  id: 'level-5-11',
  name: "Zenit dell'Eterno",
  theme: {
    divine: true,
    skyTop: 0x1e3a8a,
    skyBottom: 0xfef08a,
    fogColor: 0xfde68a,
    fogDensity: 0.0036,
    sunColor: 0xffffff,
    hemiSky: 0xe0f2fe,
    hemiGround: 0xd97706,
    stone: 0xffffff,
    trim: 0xffd166,
    moving: 0x38e8ff
  },
  killY: -14,
  spawn: [0, 0.4, 15],

  // Arena celeste ad anello attorno al trono di Aurelion [0, -1.0, -14]
  platforms: [
    // Terrazza Sud (Spawn)
    { pos: [0, 0, 14], size: [12, 3.2, 10] },
    // Isole di raccordo Sud-Ovest & Sud-Est
    { pos: [-9.5, 0.25, 5.5], size: [5.5, 2.4, 5.5] },
    { pos: [9.5, 0.25, 5.5], size: [5.5, 2.4, 5.5] },
    // Bastioni Laterali Ovest & Est
    { pos: [-15, 0.5, -4], size: [8.5, 3.0, 9.5] },
    { pos: [15, 0.5, -4], size: [8.5, 3.0, 9.5] },
    // Isole di raccordo Nord-Ovest & Nord-Est
    { pos: [-10.5, 0.75, -22], size: [6.0, 2.6, 6.0] },
    { pos: [10.5, 0.75, -22], size: [6.0, 2.6, 6.0] },
    // Altare Settentrionale
    { pos: [0, 1.0, -34], size: [11, 3.2, 9] }
  ],

  // Correnti ascensionali permanenti ai fianchi per evadere onde d'urto e meteore
  updrafts: [
    { pos: [-19.5, 0.5, -14], radius: 2.8, height: 11.5, force: 60, maxSpeed: 16.0 },
    { pos: [19.5, 0.5, -14], radius: 2.8, height: 11.5, force: 60, maxSpeed: 16.0 }
  ],

  gems: [
    [-15, 2.3, -4],
    [15, 2.3, -4],
    [0, 2.8, -34],
    [-19.5, 9.5, -14],
    [19.5, 9.5, -14]
  ],

  boss: {
    name: "Aurelion, Architetto del Sole",
    defeatToast: "AURELION È CADUTO! IL FIRMAMENTO È LIBERO!",
    pos: [0, -1.0, -14],
    headOffset: [0, 10.5, 0],
    headHitRadius: 2.6,
    maxHp: 3,

    // Raggio laser rotante singolo (attivo solo su questo boss finale)
    beamCount: 1,
    beamLength: 19.5,
    beamY: 1.85,
    accentColor: 0xffd166,
    eyeColor: 0x38e8ff,
    beamColor: 0xffb703,
    beamEmissive: 0xff6b00,
    columnOuterColor: 0xffd166,
    columnInnerColor: 0x38e8ff,
    columnBeamColor: 0xffb703,

    // Nuove feature del Boss Finale
    shockwaveCooldown: 5.4,
    meteorCooldown: 3.9,
    sealBonusTime: 3.5,

    // Fasi di combattimento e parkour estesi
    attackCycleDuration: 5.2,
    parkourDuration: 26.0,

    arenaSpots: [
      [0, 0, 14],
      [-9.5, 0.25, 5.5],
      [9.5, 0.25, 5.5],
      [-15, 0.5, -4],
      [15, 0.5, -4],
      [-10.5, 0.75, -22],
      [10.5, 0.75, -22],
      [0, 1.0, -34]
    ],

    parkours: [
      // =====================================================================
      // FASE 1: SPIRALE DELLE CORRENTI SOLARI (1 Sigillo Solare)
      // =====================================================================
      {
        name: "Atto I — Spirale delle Correnti Solari",
        skySeals: [
          { pos: [10.5, 10.8, -19.5], radius: 2.1 }
        ],
        updrafts: [
          { pos: [0, 0, 8.5], radius: 2.9, height: 11.5, force: 62, maxSpeed: 16.5 },
          { pos: [3.5, 9.5, -27.5], radius: 2.8, height: 9.5, force: 60, maxSpeed: 15.5 }
        ],
        solarRings: [
          { pos: [0, 8.5, 4.5], dir: [0.65, 0.28, -0.70], radius: 2.4, speed: 29.0, dashMultiplier: 1.24 },
          { pos: [12.5, 9.6, -12.5], dir: [-0.25, 0.30, -1.0], radius: 2.4, speed: 29.0, dashMultiplier: 1.24 },
          { pos: [0, 14.5, -25.5], dir: [0, -0.15, 1.0], radius: 2.4, speed: 28.0, dashMultiplier: 1.25 }
        ],
        platforms: [
          { pos: [11.5, 8.2, -5.5], size: [5.4, 1.2, 5.4] },
          { pos: [8.5, 9.5, -26.5], size: [5.2, 1.2, 5.2] },
          { pos: [0, 9.2, -21.5], size: [4.8, 1.0, 4.8] }
        ]
      },

      // =====================================================================
      // FASE 2: VORTICE DELLE CAMPANE CELESTI (2 Sigilli Solari)
      // =====================================================================
      {
        name: "Atto II — Vortice delle Campane Celesti",
        skySeals: [
          { pos: [-8.0, 11.4, -21.5], radius: 2.1 },
          { pos: [5.5, 15.2, -11.5], radius: 2.1 }
        ],
        updrafts: [
          {
            pos: [-15, 0.5, -10],
            radius: 2.9,
            height: 12.5,
            force: 62,
            maxSpeed: 16.5,
            move: { axis: 'z', range: 3.5, speed: 1.5, phase: 0 }
          }
        ],
        solarRings: [
          { pos: [-14.5, 10.2, -16.5], dir: [0.75, 0.26, -0.60], radius: 2.4, speed: 29.5, dashMultiplier: 1.24 },
          { pos: [10.2, 14.5, -7.5], dir: [-0.62, 0.25, -0.74], radius: 2.4, speed: 29.0, dashMultiplier: 1.25 }
        ],
        dawnBells: [
          {
            pos: [2.2, 12.6, -26.5],
            pedestalPos: [-1.2, 10.2, -26.5],
            duration: 10.0,
            steps: [
              { pos: [6.5, 11.2, -23.0], size: [3.6, 0.5, 3.4] },
              { pos: [9.5, 12.2, -18.0], size: [3.6, 0.5, 3.4] },
              { pos: [10.5, 13.2, -12.0], size: [3.6, 0.5, 3.4] }
            ]
          }
        ],
        platforms: [
          { pos: [-2.0, 10.2, -26.5], size: [5.5, 1.2, 5.5] },
          { pos: [4.5, 11.2, -14.0], size: [4.6, 1.0, 4.6] }
        ]
      },

      // =====================================================================
      // FASE 3: APOTEOSI DELL'ZENIT (3 Sigilli Solari)
      // =====================================================================
      {
        name: "Atto III — Apoteosi dell'Zenit",
        skySeals: [
          { pos: [-6.6, 11.2, -2.4], radius: 2.1 },
          { pos: [-3.5, 15.8, -22.8], radius: 2.1 },
          { pos: [3.2, 16.2, -17.5], radius: 2.1 }
        ],
        updrafts: [
          { pos: [0, 0, 7.5], radius: 2.9, height: 13.0, force: 64, maxSpeed: 17.0 },
          { pos: [-12.5, 8.2, -14.0], radius: 2.8, height: 10.0, force: 62, maxSpeed: 16.5 },
          { pos: [5.5, 10.5, -24.5], radius: 2.8, height: 8.5, force: 62, maxSpeed: 16.0 }
        ],
        solarRings: [
          { pos: [0, 10.5, 3.5], dir: [-0.72, 0.28, -0.64], radius: 2.35, speed: 30.0, dashMultiplier: 1.25 },
          { pos: [-11.5, 15.5, -18.5], dir: [0.85, 0.24, -0.45], radius: 2.35, speed: 30.5, dashMultiplier: 1.25 },
          { pos: [6.5, 16.5, -21.0], dir: [-0.68, 0.10, 0.73], radius: 2.35, speed: 28.0, dashMultiplier: 1.26 }
        ],
        platforms: [
          { pos: [-12.5, 8.2, -7.5], size: [5.4, 1.2, 5.4] },
          { pos: [5.0, 10.5, -26.5], size: [5.5, 1.2, 5.5] },
          { pos: [-3.5, 10.5, -10.5], size: [4.5, 1.0, 4.5] }
        ]
      }
    ]
  }
};