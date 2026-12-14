import { level1 } from './level1.js';
import { level1_2 } from './level1_2.js';
import { level1_3 } from './level1_3.js';
import { level1_4 } from './level1_4.js';
import { level1_5 } from './level1_5.js';
import { level1_6 } from './level1_6.js';
import { level1_7 } from './level1_7.js';
import { level1_8 } from './level1_8.js';
import { level1_9 } from './level1_9.js';
import { level1_10 } from './level1_10.js';

import { level2 } from './level2.js';
import { level2_2 } from './level2_2.js';
import { level2_3 } from './level2_3.js';
import { level2_4 } from './level2_4.js';
import { level2_5 } from './level2_5.js';
import { level2_6 } from './level2_6.js';
import { level2_7 } from './level2_7.js';
import { level2_8 } from './level2_8.js';
import { level2_9 } from './level2_9.js';
import { level2_10 } from './level2_10.js';

import { level3 } from './level3.js';
import { level3_2 } from './level3_2.js';
import { level3_3 } from './level3_3.js';
import { level3_4 } from './level3_4.js';
import { level3_5 } from './level3_5.js';
import { level3_6 } from './level3_6.js';
import { level3_7 } from './level3_7.js';
import { level3_8 } from './level3_8.js';
import { level3_9 } from './level3_9.js';
import { level3_10 } from './level3_10.js';

import { level4 } from './level4.js';
import { level5 } from './level5.js';

export const WORLD1_LEVELS = [
  level1,
  level1_2,
  level1_3,
  level1_4,
  level1_5,
  level1_6,
  level1_7,
  level1_8,
  level1_9,
  level1_10
];

export const WORLD2_LEVELS = [
  level2,
  level2_2,
  level2_3,
  level2_4,
  level2_5,
  level2_6,
  level2_7,
  level2_8,
  level2_9,
  level2_10
];

export const WORLD3_LEVELS = [
  level3,
  level3_2,
  level3_3,
  level3_4,
  level3_5,
  level3_6,
  level3_7,
  level3_8,
  level3_9,
  level3_10
];

export const LEVELS = [
  ...WORLD1_LEVELS,
  ...WORLD2_LEVELS,
  ...WORLD3_LEVELS,
  level4,
  level5
];

const W2_START = WORLD1_LEVELS.length;
const W3_START = W2_START + WORLD2_LEVELS.length;
const W4_START = W3_START + WORLD3_LEVELS.length;

export const WORLDS = [
  {
    worldNumber: 1,
    name: 'Rovine Solari',
    startLevelIndex: 0,
    levelCount: WORLD1_LEVELS.length,
    theme: level1.theme
  },
  {
    worldNumber: 2,
    name: level2.name,
    startLevelIndex: W2_START,
    levelCount: WORLD2_LEVELS.length,
    theme: level2.theme
  },
  {
    worldNumber: 3,
    name: level3.name,
    startLevelIndex: W3_START,
    levelCount: WORLD3_LEVELS.length,
    theme: level3.theme
  },
  {
    worldNumber: 4,
    name: level4.name,
    startLevelIndex: W4_START,
    levelCount: 1,
    theme: level4.theme
  },
  {
    worldNumber: 5,
    name: level5.name,
    startLevelIndex: W4_START + 1,
    levelCount: 1,
    theme: level5.theme
  }
];