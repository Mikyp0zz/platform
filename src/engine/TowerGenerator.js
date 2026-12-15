import * as THREE from 'three';

const STORAGE_RECORD_KEY = 'skyhop_infinite_tower_record_v1';
const STORAGE_LEADERBOARD_KEY = 'skyhop_infinite_tower_top5_v1';

export const TOWER_THEME = {
  skyTop: 0x161238,
  skyBottom: 0xffb86c,
  fogColor: 0x3b2d63,
  fogDensity: 0.0042,
  sunColor: 0xffe6a3,
  hemiSky: 0x9d8df1,
  hemiGround: 0x2b2147,
  stone: 0xf4f1ea,
  trim: 0xffd166,
  moving: 0x38e8ff
};

export function getTowerRecord() {
  try {
    const raw = localStorage.getItem(STORAGE_RECORD_KEY);
    if (!raw) return { maxStage: 0, bestTime: 0 };
    const parsed = JSON.parse(raw);
    return {
      maxStage: Number(parsed.maxStage) || 0,
      bestTime: Number(parsed.bestTime) || 0
    };
  } catch {
    return { maxStage: 0, bestTime: 0 };
  }
}

export function getTowerLeaderboard() {
  try {
    const raw = localStorage.getItem(STORAGE_LEADERBOARD_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function formatTowerTime(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const tenths = Math.floor((s % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function recordTowerRun({ stages, time, skinName }) {
  const cleanStages = Math.max(0, Math.floor(stages));
  const cleanTime = Math.max(0, Number(time) || 0);
  const prevRecord = getTowerRecord();
  const isNewRecord = cleanStages > 0 && cleanStages > prevRecord.maxStage;

  const updatedRecord = {
    maxStage: Math.max(prevRecord.maxStage, cleanStages),
    bestTime:
      cleanStages > prevRecord.maxStage
        ? cleanTime
        : cleanStages === prevRecord.maxStage && (prevRecord.bestTime === 0 || cleanTime < prevRecord.bestTime)
          ? cleanTime
          : prevRecord.bestTime
  };

  const leaderboard = getTowerLeaderboard();
  if (cleanStages > 0 || cleanTime > 0.5) {
    leaderboard.push({
      stages: cleanStages,
      time: cleanTime,
      skin: skinName || 'Esploratore Solare',
      date: new Date().toLocaleDateString('it-IT')
    });
    leaderboard.sort((a, b) => (b.stages !== a.stages ? b.stages - a.stages : a.time - b.time));
  }
  const top5 = leaderboard.slice(0, 5);

  try {
    localStorage.setItem(STORAGE_RECORD_KEY, JSON.stringify(updatedRecord));
    localStorage.setItem(STORAGE_LEADERBOARD_KEY, JSON.stringify(top5));
  } catch {
    // Ignora errori quota storage
  }

  return { isNewRecord, record: updatedRecord, leaderboard: top5 };
}

export class TowerGenerator {
  constructor(towerRadius = 11.5) {
    this.towerRadius = towerRadius;
    this.rngState = (Date.now() >>> 0) || 48271;
  }

  resetSeed(seed = Date.now()) {
    this.rngState = (seed >>> 0) || 48271;
  }

  _rand() {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  _pick(arr) {
    return arr[Math.floor(this._rand() * arr.length)];
  }

  _polar(angle, y, radiusOffset = 0) {
    const r = this.towerRadius + radiusOffset;
    return [Math.sin(angle) * r, y, Math.cos(angle) * r];
  }

  /**
   * Genera il chunk parametrico per lo stage indicato partendo da `entry = { x, y, z, angle }`.
   * Restituisce piattaforme, meccaniche, punto di uscita (dove nasce il Varco di Ascesa) e quota minima.
   */
  generateChunk(stageNumber, entry) {
    const startAngle =
      typeof entry.angle === 'number' ? entry.angle : Math.atan2(entry.x, entry.z);
    const startY = entry.y;
    const chunkHeight = 14 + Math.floor(this._rand() * 4.5); // 14..18 unità
    const dirSign = stageNumber % 2 === 0 ? 1 : -1;

    // Scala progressiva della larghezza piattaforme oltre lo stage 13
    const widthScale =
      stageNumber <= 5
        ? 1.0
        : stageNumber <= 12
          ? 0.92
          : Math.max(0.66, 0.88 - (stageNumber - 13) * 0.012);

    const w = (val) => Number((val * widthScale).toFixed(2));

    // Pool dei 14 chunk in base alla fascia di difficoltà
    let pool;
    if (stageNumber <= 5) {
      pool = [0, 1, 2, 3];
    } else if (stageNumber <= 12) {
      pool = [4, 5, 6, 7, 8, 9];
    } else {
      pool = [10, 11, 12, 13, 6, 7, 9];
    }

    const templateId = this._pick(pool);
    const out = {
      stage: stageNumber,
      startY,
      minY: startY - 3,
      platforms: [],
      jumpPads: [],
      hazards: [],
      eclipsePlatforms: [],
      twilightBeams: [],
      updrafts: [],
      solarRings: [],
      shadowPortals: [],
      exit: null
    };

    const addExitTerrace = (exitAngle, exitY, size = 4.6) => {
      const s = Math.max(3.4, w(size));
      const pos = this._polar(exitAngle, exitY, 0);
      out.platforms.push({ pos, size: [s, 1.2, s] });
      out.exit = {
        x: pos[0],
        y: exitY,
        z: pos[2],
        angle: exitAngle
      };
    };

    switch (templateId) {
      // --- FASCIA 1 (STAGE 1-5): Salti Base, Piattaforme Mobili & Jump Pad ---
      case 0: {
        // 01. Spirale a Gradoni Classica
        const steps = 4;
        const arc = 0.88 * dirSign;
        for (let i = 1; i <= steps; i++) {
          const f = i / (steps + 1);
          const ang = startAngle + arc * f;
          const py = startY + chunkHeight * f;
          out.platforms.push({
            pos: this._polar(ang, py, (i % 2 === 0 ? 1.1 : -1.1)),
            size: [w(3.5), 1.0, w(3.5)]
          });
        }
        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.8);
        break;
      }

      case 1: {
        // 02. Doppio Rimbalzo con Jump Pad
        const arc = 0.82 * dirSign;
        const p1 = this._polar(startAngle + arc * 0.22, startY + 2.2, 0);
        out.platforms.push({ pos: p1, size: [w(3.8), 1.0, w(3.8)] });
        out.jumpPads.push({ pos: [p1[0], p1[1], p1[2]], size: [2.2, 0.35, 2.2], power: 21 });

        const p2 = this._polar(startAngle + arc * 0.62, startY + chunkHeight * 0.56, 0.8);
        out.platforms.push({ pos: p2, size: [w(3.6), 1.0, w(3.6)] });
        out.jumpPads.push({ pos: [p2[0], p2[1], p2[2]], size: [2.2, 0.35, 2.2], power: 21 });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.6);
        break;
      }

      case 2: {
        // 03. Ponte Oscillante & Salto Finale
        const arc = 0.9 * dirSign;
        out.platforms.push({
          pos: this._polar(startAngle + arc * 0.25, startY + chunkHeight * 0.24, 0),
          size: [w(3.4), 0.9, w(3.4)],
          move: { axis: 'x', range: 2.4, speed: 1.7, phase: 0 }
        });
        out.platforms.push({
          pos: this._polar(startAngle + arc * 0.55, startY + chunkHeight * 0.52, 0),
          size: [w(3.4), 0.9, w(3.4)],
          move: { axis: 'z', range: 2.4, speed: 1.8, phase: 1.4 }
        });
        const p3 = this._polar(startAngle + arc * 0.8, startY + chunkHeight * 0.72, 0);
        out.platforms.push({ pos: p3, size: [w(3.5), 1.0, w(3.5)] });
        out.jumpPads.push({ pos: [p3[0], p3[1], p3[2]], size: [2.1, 0.35, 2.1], power: 19 });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.6);
        break;
      }

      case 3: {
        // 04. Ascensori Alternati della Torre
        const arc = 0.84 * dirSign;
        out.platforms.push({
          pos: this._polar(startAngle + arc * 0.28, startY + chunkHeight * 0.32, -0.8),
          size: [w(3.6), 0.9, w(3.6)],
          move: { axis: 'y', range: 2.2, speed: 1.9, phase: 0 }
        });
        out.platforms.push({
          pos: this._polar(startAngle + arc * 0.65, startY + chunkHeight * 0.68, 0.9),
          size: [w(3.6), 0.9, w(3.6)],
          move: { axis: 'y', range: 2.4, speed: 2.0, phase: Math.PI }
        });
        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.6);
        break;
      }

      // --- FASCIA 2 (STAGE 6-12): Piattaforme Eclissi, Correnti Ascensionali & Anelli Solari ---
      case 4: {
        // 05. Camino di Correnti Ascensionali
        const arc = 0.85 * dirSign;
        const u1 = this._polar(startAngle + arc * 0.25, startY + 0.5, 0);
        out.updrafts.push({
          pos: [u1[0], u1[1], u1[2]],
          radius: 2.6,
          height: chunkHeight * 0.62,
          force: 58,
          maxSpeed: 15.5
        });

        const mid = this._polar(startAngle + arc * 0.55, startY + chunkHeight * 0.52, 0.6);
        out.platforms.push({ pos: mid, size: [w(3.5), 1.0, w(3.5)] });

        const u2 = this._polar(startAngle + arc * 0.8, startY + chunkHeight * 0.5, 0);
        out.updrafts.push({
          pos: [u2[0], u2[1], u2[2]],
          radius: 2.5,
          height: chunkHeight * 0.58,
          force: 60,
          maxSpeed: 16.0
        });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.4);
        break;
      }

      case 5: {
        // 06. Fionda degli Anelli Solari
        const arc = 0.96 * dirSign;
        const midAngle = startAngle + arc * 0.5;
        const midPos = this._polar(midAngle, startY + chunkHeight * 0.52, 0);
        const exitAngle = startAngle + arc;
        const exitPos = this._polar(exitAngle, startY + chunkHeight, 0);

        const r1Pos = this._polar(startAngle + arc * 0.22, startY + 2.4, 0);
        const dir1 = new THREE.Vector3(
          midPos[0] - r1Pos[0],
          midPos[1] + 2.2 - r1Pos[1],
          midPos[2] - r1Pos[2]
        ).normalize();
        out.solarRings.push({
          pos: r1Pos,
          dir: [dir1.x, dir1.y, dir1.z],
          radius: 2.3,
          speed: 25
        });

        out.platforms.push({ pos: midPos, size: [w(3.8), 1.0, w(3.8)] });

        const r2Pos = this._polar(startAngle + arc * 0.72, startY + chunkHeight * 0.66, 0);
        const dir2 = new THREE.Vector3(
          exitPos[0] - r2Pos[0],
          exitPos[1] + 2.4 - r2Pos[1],
          exitPos[2] - r2Pos[2]
        ).normalize();
        out.solarRings.push({
          pos: r2Pos,
          dir: [dir2.x, dir2.y, dir2.z],
          radius: 2.25,
          speed: 26
        });

        addExitTerrace(exitAngle, startY + chunkHeight, 4.5);
        break;
      }

      case 6: {
        // 07. Sentiero d'Eclissi sotto il Faro Crepuscolare
        const arc = 0.92 * dirSign;
        const beamAngle = startAngle + arc * 0.5;
        const beamPos = this._polar(beamAngle, startY + chunkHeight * 0.45, -4.5);
        out.twilightBeams.push({
          pos: beamPos,
          radius: 22,
          angleWidth: 0.56,
          speed: stageNumber >= 13 ? 1.05 : 0.72,
          phase: this._rand() * Math.PI * 2,
          minY: startY - 4,
          maxY: startY + chunkHeight + 8
        });

        for (let i = 1; i <= 3; i++) {
          const f = i / 4;
          out.eclipsePlatforms.push({
            pos: this._polar(startAngle + arc * f, startY + chunkHeight * f, 0.6),
            size: [w(3.6), 0.9, w(3.6)]
          });
        }
        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.4);
        break;
      }

      case 7: {
        // 08. Corrente Ascensionale + Anello Solare in Volo
        const arc = 0.94 * dirSign;
        const exitAngle = startAngle + arc;
        const exitPos = this._polar(exitAngle, startY + chunkHeight, 0);

        const uPos = this._polar(startAngle + arc * 0.26, startY + 0.5, 0);
        out.updrafts.push({
          pos: uPos,
          radius: 2.6,
          height: chunkHeight * 0.68,
          force: 60,
          maxSpeed: 16
        });

        const ringPos = this._polar(startAngle + arc * 0.52, startY + chunkHeight * 0.66, 0);
        const dir = new THREE.Vector3(
          exitPos[0] - ringPos[0],
          exitPos[1] + 2.2 - ringPos[1],
          exitPos[2] - ringPos[2]
        ).normalize();
        out.solarRings.push({
          pos: ringPos,
          dir: [dir.x, dir.y, dir.z],
          radius: 2.35,
          speed: 26.5
        });

        addExitTerrace(exitAngle, startY + chunkHeight, 4.4);
        break;
      }

      case 8: {
        // 09. Rimbalzo sull'Eclissi
        const arc = 0.88 * dirSign;
        const p1 = this._polar(startAngle + arc * 0.22, startY + 2.0, 0);
        out.platforms.push({ pos: p1, size: [w(3.6), 1.0, w(3.6)] });
        out.jumpPads.push({ pos: [p1[0], p1[1], p1[2]], size: [2.1, 0.35, 2.1], power: 21 });

        out.eclipsePlatforms.push({
          pos: this._polar(startAngle + arc * 0.56, startY + chunkHeight * 0.58, 0),
          size: [w(3.8), 0.9, w(3.8)]
        });
        out.eclipsePlatforms.push({
          pos: this._polar(startAngle + arc * 0.8, startY + chunkHeight * 0.8, 0),
          size: [w(3.5), 0.9, w(3.5)]
        });

        out.twilightBeams.push({
          pos: this._polar(startAngle + arc * 0.68, startY + chunkHeight * 0.6, -4.2),
          radius: 20,
          angleWidth: 0.52,
          speed: 0.78,
          phase: 0.8,
          minY: startY - 2,
          maxY: startY + chunkHeight + 8
        });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.4);
        break;
      }

      case 9: {
        // 10. Vortice Solare Doppio
        const arc = 0.9 * dirSign;
        const p1 = this._polar(startAngle + arc * 0.28, startY + chunkHeight * 0.28, -0.9);
        out.platforms.push({ pos: p1, size: [w(3.5), 1.0, w(3.5)] });

        const uPos = this._polar(startAngle + arc * 0.56, startY + chunkHeight * 0.25, 0.8);
        out.updrafts.push({
          pos: uPos,
          radius: 2.5,
          height: chunkHeight * 0.62,
          force: 58,
          maxSpeed: 15.5
        });

        out.platforms.push({
          pos: this._polar(startAngle + arc * 0.8, startY + chunkHeight * 0.82, 0),
          size: [w(3.2), 0.9, w(3.2)],
          move: { axis: 'x', range: 2.1, speed: 2.0, phase: 0.5 }
        });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.3);
        break;
      }

      // --- FASCIA 3 (STAGE 13+): Raggi Crepuscolari, Portali d'Ombra & Piattaforme Strette ---
      case 10: {
        // 11. Ponte di Varchi d'Ombra
        const arc = 1.02 * dirSign;
        const pA = this._polar(startAngle + arc * 0.24, startY + 2.4, 0);
        out.platforms.push({ pos: pA, size: [w(3.6), 1.0, w(3.6)] });

        const pB = this._polar(startAngle + arc * 0.68, startY + chunkHeight * 0.68, 0.8);
        out.platforms.push({ pos: pB, size: [w(3.6), 1.0, w(3.6)] });
        out.jumpPads.push({ pos: [pB[0], pB[1], pB[2]], size: [2.0, 0.35, 2.0], power: 19 });

        out.shadowPortals.push({
          a: { pos: [pA[0], pA[1] + 0.05, pA[2]], normal: [0, 1, 0], radius: 1.3 },
          b: { pos: [pB[0], pB[1] + 0.05, pB[2]], normal: [0, 1, 0], radius: 1.3 },
          color: 0xa855f7,
          boost: 1.05
        });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.1);
        break;
      }

      case 11: {
        // 12. Eclissi Crepuscolare + Teletrasporto
        const arc = 1.05 * dirSign;
        const e1 = this._polar(startAngle + arc * 0.22, startY + chunkHeight * 0.22, 0);
        out.eclipsePlatforms.push({ pos: e1, size: [w(3.4), 0.9, w(3.4)] });

        const e2 = this._polar(startAngle + arc * 0.48, startY + chunkHeight * 0.48, 0.7);
        out.eclipsePlatforms.push({ pos: e2, size: [w(3.3), 0.9, w(3.3)] });

        const pHigh = this._polar(startAngle + arc * 0.82, startY + chunkHeight * 0.84, -0.5);
        out.platforms.push({ pos: pHigh, size: [w(3.4), 1.0, w(3.4)] });

        out.shadowPortals.push({
          a: { pos: [e2[0], e2[1] + 0.05, e2[2]], normal: [0, 1, 0], radius: 1.25 },
          b: { pos: [pHigh[0], pHigh[1] + 0.05, pHigh[2]], normal: [0, 1, 0], radius: 1.25 },
          color: 0x38bdf8,
          boost: 1.0
        });

        out.twilightBeams.push({
          pos: this._polar(startAngle + arc * 0.35, startY + chunkHeight * 0.35, -4.4),
          radius: 22,
          angleWidth: 0.62,
          speed: 1.15,
          phase: 0.3,
          minY: startY - 2,
          maxY: startY + chunkHeight + 8
        });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 4.0);
        break;
      }

      case 12: {
        // 13. Lame Rotanti & Anello dell'Abisso
        const arc = 0.98 * dirSign;
        const exitAngle = startAngle + arc;
        const exitPos = this._polar(exitAngle, startY + chunkHeight, 0);

        const p1 = this._polar(startAngle + arc * 0.3, startY + chunkHeight * 0.32, 0);
        out.platforms.push({ pos: p1, size: [w(4.2), 1.0, w(4.2)] });
        out.hazards.push({
          pos: [p1[0], p1[1] + 0.78, p1[2]],
          length: 4.1,
          speed: 2.3 * dirSign
        });

        const ringPos = this._polar(startAngle + arc * 0.64, startY + chunkHeight * 0.56, 0);
        const dir = new THREE.Vector3(
          exitPos[0] - ringPos[0],
          exitPos[1] + 2.3 - ringPos[1],
          exitPos[2] - ringPos[2]
        ).normalize();
        out.solarRings.push({
          pos: ringPos,
          dir: [dir.x, dir.y, dir.z],
          radius: 2.15,
          speed: 27
        });

        addExitTerrace(exitAngle, startY + chunkHeight, 4.0);
        break;
      }

      case 13:
      default: {
        // 14. Prova Suprema: Raggi Crepuscolari, Corrente & Portale d'Ombra
        const arc = 1.06 * dirSign;
        const uPos = this._polar(startAngle + arc * 0.22, startY + 0.4, 0);
        out.updrafts.push({
          pos: uPos,
          radius: 2.35,
          height: chunkHeight * 0.54,
          force: 60,
          maxSpeed: 16
        });

        const eMid = this._polar(startAngle + arc * 0.5, startY + chunkHeight * 0.52, 0.6);
        out.eclipsePlatforms.push({ pos: eMid, size: [w(3.3), 0.9, w(3.3)] });

        const pTop = this._polar(startAngle + arc * 0.84, startY + chunkHeight * 0.86, -0.6);
        out.platforms.push({ pos: pTop, size: [w(3.3), 1.0, w(3.3)] });

        out.shadowPortals.push({
          a: { pos: [eMid[0], eMid[1] + 0.05, eMid[2]], normal: [0, 1, 0], radius: 1.2 },
          b: { pos: [pTop[0], pTop[1] + 0.05, pTop[2]], normal: [0, 1, 0], radius: 1.2 },
          color: 0xa855f7,
          boost: 1.05
        });

        out.twilightBeams.push({
          pos: this._polar(startAngle + arc * 0.5, startY + chunkHeight * 0.5, -4.6),
          radius: 24,
          angleWidth: 0.66,
          speed: 1.22,
          phase: 1.1,
          minY: startY - 2,
          maxY: startY + chunkHeight + 10
        });

        addExitTerrace(startAngle + arc, startY + chunkHeight, 3.9);
        break;
      }
    }

    return out;
  }
}

// =============================================================================
// HUD IN CORSA & SCHERMATA DEDICATA "SCALATA TERMINATA" (PERMADEATH)
// =============================================================================

let towerStylesInjected = false;

function ensureTowerStyles() {
  if (towerStylesInjected) return;
  towerStylesInjected = true;

  const style = document.createElement('style');
  style.textContent = `
    #tower-run-hud {
      position: fixed;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 40;
      display: none;
      align-items: center;
      gap: 14px;
      padding: 10px 22px;
      border-radius: 999px;
      background: rgba(12, 16, 34, 0.88);
      border: 2px solid rgba(255, 209, 102, 0.75);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
      color: #ffffff;
      font-family: system-ui, -apple-system, sans-serif;
      font-weight: 800;
      letter-spacing: 0.06em;
      font-size: 14px;
      pointer-events: none;
      backdrop-filter: blur(8px);
    }
    #tower-run-hud.active { display: flex; }
    #tower-run-hud .tower-hud-accent { color: #ffd166; }
    #tower-run-hud .tower-hud-cyan { color: #38e8ff; }

    #tower-gameover-modal {
      position: fixed;
      inset: 0;
      z-index: 120;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(7, 10, 22, 0.82);
      backdrop-filter: blur(10px);
      font-family: system-ui, -apple-system, sans-serif;
      color: #ffffff;
    }
    #tower-gameover-modal.active { display: flex; }
    .tower-go-card {
      width: min(480px, 92vw);
      background: linear-gradient(160deg, rgba(20, 26, 52, 0.96), rgba(11, 14, 30, 0.98));
      border: 2px solid rgba(255, 209, 102, 0.65);
      border-radius: 22px;
      padding: 26px 28px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
      text-align: center;
    }
    .tower-go-title {
      margin: 0 0 6px;
      font-size: 26px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #ff5c77;
      text-transform: uppercase;
    }
    .tower-go-badge {
      display: inline-block;
      margin: 6px 0 12px;
      padding: 5px 14px;
      border-radius: 999px;
      background: linear-gradient(90deg, #ffb703, #ffd166);
      color: #141829;
      font-weight: 900;
      font-size: 13px;
      letter-spacing: 0.08em;
    }
    .tower-go-stats {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin: 14px 0 18px;
    }
    .tower-go-stat {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 14px;
      padding: 12px;
    }
    .tower-go-stat-label {
      font-size: 11px;
      opacity: 0.75;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .tower-go-stat-val {
      font-size: 22px;
      font-weight: 900;
      color: #ffd166;
      margin-top: 4px;
    }
    .tower-lb-title {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: #38e8ff;
      text-transform: uppercase;
      margin-bottom: 8px;
      text-align: left;
    }
    .tower-lb-list {
      list-style: none;
      margin: 0 0 20px;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .tower-lb-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 12px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      font-size: 13px;
    }
    .tower-lb-row.highlight {
      background: rgba(255, 209, 102, 0.16);
      border: 1px solid rgba(255, 209, 102, 0.5);
    }
    .tower-go-actions {
      display: flex;
      gap: 10px;
    }
    .tower-btn-retry {
      flex: 2;
      padding: 14px 18px;
      border: none;
      border-radius: 14px;
      background: linear-gradient(135deg, #ffd166, #ff9f1c);
      color: #141829;
      font-weight: 900;
      font-size: 15px;
      letter-spacing: 0.06em;
      cursor: pointer;
    }
    .tower-btn-retry:hover { filter: brightness(1.08); }
    .tower-btn-exit {
      flex: 1;
      padding: 14px 14px;
      border: 1px solid rgba(255, 255, 255, 0.25);
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);
}

export function updateTowerHud(stage, record, elapsedSeconds = 0) {
  ensureTowerStyles();
  let hud = document.getElementById('tower-run-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'tower-run-hud';
    document.body.appendChild(hud);
  }
  hud.classList.add('active');
  hud.innerHTML = `
    <span>STAGE: <strong class="tower-hud-accent">${stage}</strong></span>
    <span>•</span>
    <span>RECORD: <strong class="tower-hud-cyan">${Math.max(stage, record)}</strong></span>
    <span>•</span>
    <span>${formatTowerTime(elapsedSeconds)}</span>
  `;
}

export function hideTowerOverlays() {
  const hud = document.getElementById('tower-run-hud');
  if (hud) hud.classList.remove('active');
  const modal = document.getElementById('tower-gameover-modal');
  if (modal) modal.classList.remove('active');
}

export function showTowerGameOver({ stages, time, isNewRecord, leaderboard, onRetry, onExit }) {
  ensureTowerStyles();
  const hud = document.getElementById('tower-run-hud');
  if (hud) hud.classList.remove('active');

  let modal = document.getElementById('tower-gameover-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'tower-gameover-modal';
    document.body.appendChild(modal);
  }

  const rowsHtml = (leaderboard || [])
    .map(
      (entry, i) => `
      <li class="tower-lb-row ${entry.stages === stages && Math.abs(entry.time - time) < 0.05 ? 'highlight' : ''}">
        <span><strong>#${i + 1}</strong> • Stage <strong>${entry.stages}</strong></span>
        <span>${formatTowerTime(entry.time)} • <em>${entry.skin}</em></span>
      </li>`
    )
    .join('');

  modal.innerHTML = `
    <div class="tower-go-card">
      <h2 class="tower-go-title">Scalata Terminata</h2>
      ${isNewRecord ? '<div class="tower-go-badge">★ NUOVO RECORD! ★</div>' : ''}
      <div class="tower-go-stats">
        <div class="tower-go-stat">
          <div class="tower-go-stat-label">Stage Superati</div>
          <div class="tower-go-stat-val">${stages}</div>
        </div>
        <div class="tower-go-stat">
          <div class="tower-go-stat-label">Sopravvivenza</div>
          <div class="tower-go-stat-val">${formatTowerTime(time)}</div>
        </div>
      </div>
      <div class="tower-lb-title">Top 5 Scalate Personali</div>
      <ul class="tower-lb-list">
        ${rowsHtml || '<li class="tower-lb-row"><span>Nessuna scalata registrata</span></li>'}
      </ul>
      <div class="tower-go-actions">
        <button type="button" class="tower-btn-retry" id="tower-retry-btn">SCALA ANCORA</button>
        <button type="button" class="tower-btn-exit" id="tower-exit-btn">MAPPA</button>
      </div>
    </div>
  `;

  modal.classList.add('active');

  document.getElementById('tower-retry-btn')?.addEventListener('click', () => {
    modal.classList.remove('active');
    onRetry?.();
  });

  document.getElementById('tower-exit-btn')?.addEventListener('click', () => {
    modal.classList.remove('active');
    onExit?.();
  });
}