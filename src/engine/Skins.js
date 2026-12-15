export const DEFAULT_EQUIPPED_SKINS = {
  character: 'solaris',
  trail: 'cyan_sparks',
  doubleJump: 'aether_ring',
  stomp: 'golden_quake'
};

export const CHARACTER_SKINS = [
  {
    id: 'solaris',
    name: 'Guardiano Solare',
    desc: 'Armatura bianco perla con finiture in oro antico e nucleo etereo.',
    unlockGems: 0,
    previewGradient: 'linear-gradient(135deg, #f4f7fc 45%, #ffb83d 45%, #38e8ff 100%)',
    body: 0xf4f7fc,
    bodyRoughness: 0.35,
    bodyMetalness: 0.15,
    trim: 0xffb83d,
    trimRoughness: 0.3,
    trimMetalness: 0.65,
    dark: 0x222a3e,
    glow: 0x38e8ff,
    glowEmissive: 0x1fc8ff,
    shield: 0x38e8ff
  },
  {
    id: 'abyssal',
    name: "Viandante d'Abisso",
    desc: 'Corazza in ossidiana crepuscolare con riflessi ametista e visiera cremisi.',
    unlockGems: 10,
    previewGradient: 'linear-gradient(135deg, #1b1035 45%, #a855f7 45%, #ff2a6d 100%)',
    body: 0x1b1035,
    bodyRoughness: 0.28,
    bodyMetalness: 0.45,
    trim: 0xa855f7,
    trimRoughness: 0.25,
    trimMetalness: 0.7,
    dark: 0x0c0718,
    glow: 0xff2a6d,
    glowEmissive: 0xe11d48,
    shield: 0xc084fc
  },
  {
    id: 'ignis',
    name: 'Forgia Cremisi',
    desc: 'Piastre in grafite vulcanica, bronzo rovente e nucleo di magma vivo.',
    unlockGems: 20,
    previewGradient: 'linear-gradient(135deg, #272024 45%, #ff6b35 45%, #ffbe0b 100%)',
    body: 0x272024,
    bodyRoughness: 0.42,
    bodyMetalness: 0.5,
    trim: 0xff6b35,
    trimRoughness: 0.28,
    trimMetalness: 0.65,
    dark: 0x141012,
    glow: 0xffbe0b,
    glowEmissive: 0xff5400,
    shield: 0xff7b00
  },
  {
    id: 'glacial',
    name: 'Sentinella Glaciale',
    desc: 'Lega di cristallo polare con finiture zaffiro e visiera acquamarina.',
    unlockGems: 30,
    previewGradient: 'linear-gradient(135deg, #d8f3ff 45%, #3b82f6 45%, #72efdd 100%)',
    body: 0xd8f3ff,
    bodyRoughness: 0.16,
    bodyMetalness: 0.35,
    trim: 0x3b82f6,
    trimRoughness: 0.2,
    trimMetalness: 0.6,
    dark: 0x172a46,
    glow: 0x72efdd,
    glowEmissive: 0x00b4d8,
    shield: 0x90e0ef
  },
  {
    id: 'emerald',
    name: 'Custode Silvano',
    desc: 'Scocca in giada antica intarsiata in oro pallido e gemma smeraldo.',
    unlockGems: 40,
    previewGradient: 'linear-gradient(135deg, #164234 45%, #ffd166 45%, #38ff9c 100%)',
    body: 0x164234,
    bodyRoughness: 0.32,
    bodyMetalness: 0.35,
    trim: 0xffd166,
    trimRoughness: 0.28,
    trimMetalness: 0.72,
    dark: 0x0d241c,
    glow: 0x38ff9c,
    glowEmissive: 0x10b981,
    shield: 0x38ff9c
  },
  {
    id: 'celestial',
    name: 'Aureola Celeste',
    desc: 'Armatura regale in oro solare e seta radiosa del Santuario.',
    unlockGems: 50,
    previewGradient: 'linear-gradient(135deg, #ffd166 45%, #fff8dc 45%, #ffffff 100%)',
    body: 0xffd166,
    bodyRoughness: 0.2,
    bodyMetalness: 0.82,
    trim: 0xfff8dc,
    trimRoughness: 0.18,
    trimMetalness: 0.5,
    dark: 0x4a3512,
    glow: 0xffffff,
    glowEmissive: 0xffe066,
    shield: 0xffea9f
  }
];

export const TRAIL_SKINS = [
  {
    id: 'cyan_sparks',
    name: 'Scintille Eteree',
    desc: 'Scia classica di particelle ciano luminose.',
    unlockGems: 0,
    previewGradient: 'linear-gradient(135deg, #1bb6ff, #6ff7ff)',
    colors: [0x38e8ff, 0x80f5ff],
    shape: 'box',
    scale: 1.0,
    life: 0.26,
    vy: 0.65
  },
  {
    id: 'solar_embers',
    name: 'Braci Solari',
    desc: 'Scintille dorate e ambrate che fluttuano verso il cielo.',
    unlockGems: 10,
    previewGradient: 'linear-gradient(135deg, #ff7b00, #ffe066)',
    colors: [0xff9f1c, 0xffe066, 0xff5400],
    shape: 'diamond',
    scale: 1.15,
    life: 0.32,
    vy: 1.25
  },
  {
    id: 'void_crystals',
    name: 'Frammenti del Vuoto',
    desc: 'Cristalli ottaedrici viola e magenta sospesi nell’aria.',
    unlockGems: 20,
    previewGradient: 'linear-gradient(135deg, #7e22ce, #ff2a6d)',
    colors: [0xa855f7, 0xe879f9, 0xff2a6d],
    shape: 'octahedron',
    scale: 1.15,
    life: 0.3,
    vy: 0.45
  },
  {
    id: 'frost_flakes',
    name: 'Cristalli di Brina',
    desc: 'Schegge di ghiaccio bianco-azzurro a dissolvenza lenta.',
    unlockGems: 30,
    previewGradient: 'linear-gradient(135deg, #72efdd, #ffffff)',
    colors: [0xa8f1ff, 0xffffff, 0x72efdd],
    shape: 'diamond',
    scale: 1.05,
    life: 0.34,
    vy: -0.25
  },
  {
    id: 'emerald_leaf',
    name: 'Polline Smeraldo',
    desc: 'Scia vivace verde smeraldo con riflessi dorati.',
    unlockGems: 40,
    previewGradient: 'linear-gradient(135deg, #10b981, #ffd166)',
    colors: [0x38ff9c, 0x10b981, 0xffd166],
    shape: 'octahedron',
    scale: 1.0,
    life: 0.28,
    vy: 0.85
  },
  {
    id: 'rainbow_prism',
    name: 'Prisma Iridato',
    desc: 'Scia prismatica che attraversa tutti i colori dello spettro.',
    unlockGems: 50,
    previewGradient: 'linear-gradient(135deg, #ff4e6a, #ffca4b, #38ff9c, #38e8ff, #a855f7)',
    rainbow: true,
    colors: [0xffffff],
    shape: 'diamond',
    scale: 1.15,
    life: 0.32,
    vy: 0.75
  }
];

export const DOUBLE_JUMP_SKINS = [
  {
    id: 'aether_ring',
    name: 'Anello Etereo',
    desc: 'Onda d’urto ciano con scia di scintille ascendenti.',
    unlockGems: 0,
    previewGradient: 'linear-gradient(135deg, #00b4d8, #90e0ef)',
    ringColor: 0x38e8ff,
    secondaryRingColor: null,
    particleColors: [0x38e8ff, 0xa5f3fc],
    shape: 'box',
    particleCount: 9
  },
  {
    id: 'solar_nova',
    name: 'Nova Solare',
    desc: 'Doppio anello concentrico dorato con esplosione radiante.',
    unlockGems: 10,
    previewGradient: 'linear-gradient(135deg, #ff9f1c, #fff3b0)',
    ringColor: 0xffd166,
    secondaryRingColor: 0xff7b00,
    particleColors: [0xffe066, 0xff9f1c, 0xffffff],
    shape: 'diamond',
    particleCount: 12
  },
  {
    id: 'void_rift',
    name: "Frattura d'Ombra",
    desc: 'Impulso violaceo che libera frammenti ottaedrici del crepuscolo.',
    unlockGems: 20,
    previewGradient: 'linear-gradient(135deg, #6b21a8, #f43f5e)',
    ringColor: 0xa855f7,
    secondaryRingColor: 0xff2a6d,
    particleColors: [0xc084fc, 0xff2a6d],
    shape: 'octahedron',
    particleCount: 11
  },
  {
    id: 'frost_burst',
    name: 'Esplosione Glaciale',
    desc: 'Onda cristallina polare accompagnata da schegge di brina.',
    unlockGems: 30,
    previewGradient: 'linear-gradient(135deg, #38bdf8, #e0f2fe)',
    ringColor: 0x72efdd,
    secondaryRingColor: 0xffffff,
    particleColors: [0xa8f1ff, 0xffffff],
    shape: 'diamond',
    particleCount: 11
  },
  {
    id: 'phoenix_wings',
    name: 'Impulso Cremisi',
    desc: 'Vampata scarlatta e oro ad alta energia.',
    unlockGems: 40,
    previewGradient: 'linear-gradient(135deg, #ff2a55, #ffbe0b)',
    ringColor: 0xff4e6a,
    secondaryRingColor: 0xffbe0b,
    particleColors: [0xff4e6a, 0xffbe0b, 0xff7b00],
    shape: 'diamond',
    particleCount: 12
  }
];

export const STOMP_SKINS = [
  {
    id: 'golden_quake',
    name: 'Sisma Dorato',
    desc: 'Scia ambrata in picchiata e onda d’urto solare all’impatto.',
    unlockGems: 0,
    previewGradient: 'linear-gradient(135deg, #ff9f1c, #ffca4b)',
    trailColors: [0xffca4b, 0xffe066],
    ringColor: 0xffca4b,
    secondaryRingColor: null,
    particleColors: [0xffca4b, 0xfff3b0],
    shape: 'box'
  },
  {
    id: 'meteor_strike',
    name: 'Impatto Meteorico',
    desc: 'Discesa infuocata con doppia onda d’urto lavica e scintille.',
    unlockGems: 10,
    previewGradient: 'linear-gradient(135deg, #dc2626, #f97316)',
    trailColors: [0xff5a1f, 0xffbe0b],
    ringColor: 0xff3d00,
    secondaryRingColor: 0xffbe0b,
    particleColors: [0xff5a1f, 0xffbe0b, 0xff2a00],
    shape: 'octahedron'
  },
  {
    id: 'thunder_clap',
    name: 'Folgore Celeste',
    desc: 'Scia elettrica ad alta tensione e scarica azzurro-bianca.',
    unlockGems: 20,
    previewGradient: 'linear-gradient(135deg, #0284c7, #a5f3fc)',
    trailColors: [0x38e8ff, 0xffffff],
    ringColor: 0x38e8ff,
    secondaryRingColor: 0xffffff,
    particleColors: [0x38e8ff, 0xa5f3fc, 0xffffff],
    shape: 'diamond'
  },
  {
    id: 'abyss_slam',
    name: 'Collasso Abissale',
    desc: 'Vortice gravitazionale viola e cremisi che frantuma il suolo.',
    unlockGems: 30,
    previewGradient: 'linear-gradient(135deg, #581c87, #ff2a6d)',
    trailColors: [0xa855f7, 0xff2a6d],
    ringColor: 0x9333ea,
    secondaryRingColor: 0xff2a6d,
    particleColors: [0xa855f7, 0xff2a6d, 0xe879f9],
    shape: 'octahedron'
  },
  {
    id: 'jade_shockwave',
    name: 'Onda di Giada',
    desc: 'Impulso smeraldo e oro antico con cristalli ascendenti.',
    unlockGems: 40,
    previewGradient: 'linear-gradient(135deg, #059669, #ffd166)',
    trailColors: [0x38ff9c, 0xffd166],
    ringColor: 0x38ff9c,
    secondaryRingColor: 0xffd166,
    particleColors: [0x38ff9c, 0x10b981, 0xffd166],
    shape: 'diamond'
  }
];

export const SKIN_CATEGORIES = [
  { key: 'character', label: 'Personaggio', list: CHARACTER_SKINS },
  { key: 'trail', label: 'Scia', list: TRAIL_SKINS },
  { key: 'doubleJump', label: 'Doppio Salto', list: DOUBLE_JUMP_SKINS },
  { key: 'stomp', label: 'Schianto', list: STOMP_SKINS }
];

export function getSkinById(list, id) {
  return list.find((s) => s.id === id) || list[0];
}

export function isSkinUnlocked(skin, totalAccountGems) {
  return totalAccountGems >= (skin?.unlockGems ?? 0);
}