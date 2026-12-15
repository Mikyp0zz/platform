import * as THREE from 'three';

import { LEVELS, WORLDS } from '../../levels/index.js';
import { AudioController } from './AudioController.js';
import { InputManager } from './InputManager.js';
import { ParticleSystem } from './ParticleSystem.js';
import { Player } from './Player.js';
import { LevelManager } from './LevelManager.js';
import { WorldMap } from './WorldMap.js';
import {
  DEFAULT_EQUIPPED_SKINS,
  SKIN_CATEGORIES,
  getSkinById,
  isSkinUnlocked
} from './Skins.js';

const STORAGE_KEY = 'aetheria_level_progress_v1';
const SKINS_STORAGE_KEY = 'aetheria_skins_v1';
const GHOSTS_STORAGE_KEY = 'aetheria_best_ghosts_v1';
const GHOST_ENABLED_KEY = 'aetheria_ghost_enabled_v1';

const GHOST_SAMPLE_INTERVAL = 0.05; // 20 Hz -> fluido e leggerissimo nello storage
const GHOST_MAX_FRAMES = 12000; // Limite di sicurezza (10 minuti)

const MUTATORS = {
  none: {
    id: 'none',
    label: 'STANDARD',
    badge: '',
    desc: 'Regole originali del livello • Salva nei record principali.'
  },
  hardcore: {
    id: 'hardcore',
    label: '💀 SENZA CHECKPOINT',
    badge: '💀 SENZA CHECKPOINT',
    desc: 'Tutti i checkpoint sono sigillati: ogni errore riporta all inizio del livello.'
  },
  echo: {
    id: 'echo',
    label: '👻 ECO DEL CREPUSCOLO',
    badge: '👻 ECO DEL CREPUSCOLO',
    desc: 'Un ombra oscura ripercorre ogni tuo passo con 1.45s di ritardo e ti elimina al contatto.'
  },
  ice: {
    id: 'ice',
    label: '❄️ GHIACCIO OVUNQUE',
    badge: '❄️ GHIACCIO OVUNQUE',
    desc: 'Tutte le piattaforme sono ricoperte di ghiaccio scivoloso ad alta velocità.'
  },
  lowGravity: {
    id: 'lowGravity',
    label: '🌙 GRAVITÀ LUNARE',
    badge: '🌙 GRAVITÀ LUNARE',
    desc: 'Gravità ridotta per salti fluttuanti e lunghe traiettorie aeree.'
  }
};

export class Game {
  constructor(levels = LEVELS) {
    this.levels = levels;
    this.state = 'MENU'; // MENU | PLAYING | PAUSED | VICTORY
    this.menuView = 'WORLDS'; // WORLDS | LEVELS | SKINS
    this.mapExploreMode = false;
    this._savedMapPlayerPos = null;
    this.selectedWorldIndex = 0;
    this.selectedStageOffset = 0;
    this.activeSkinCategory = 'character';
    this.activeMutator = 'none';
    this.pauseUiHidden = false;

    this.speedrunTime = 0;
    this.levelTime = 0;
    this.levelDeaths = 0;
    this.savedProgress = this._loadProgress();
    this.equippedSkins = this._loadSkins();
    this.savedGhosts = this._loadGhosts();
    this.ghostEnabled = this._loadGhostEnabled();

    // Buffer di registrazione della run corrente
    this.ghostRecordBuffer = [];
    this._lastGhostSampleTime = -Infinity;

    this.levelGemsRecord = this.levels.map((_, idx) => {
      const key = this._getLevelKey(idx);
      return this.savedProgress[key]?.bestGems ?? 0;
    });

    // Camera orbitale in gioco e FOV dinamico
    this.baseFov = 62;
    this.camYaw = 0;
    this.camPitch = 0.32;
    this.camDistance = 8.8;
    this.camCurrentPos = new THREE.Vector3(0, 5, 10);
    this.camLookTarget = new THREE.Vector3(0, 1.5, 0);
    this.shakeAmount = 0;

    // Vettori temporanei riutilizzati ogni frame
    this._desiredLook = new THREE.Vector3();
    this._camDir = new THREE.Vector3();
    this._desiredPos = new THREE.Vector3();
    this._previewForward = new THREE.Vector3();
    this._previewRight = new THREE.Vector3();
    this._previewUp = new THREE.Vector3();

    this.toastTimer = 0;
    this._lastLockLostTime = 0;

    this._initThree();
    this.audio = new AudioController();
    this.input = new InputManager(this.renderer.domElement);
    this.particles = new ParticleSystem(this.scene);
    this.player = new Player(this.scene);
    this.player.applySkins(this.equippedSkins);
    this.player.setGhostEnabled(this.ghostEnabled);
    this.player.onFall = () => {
      if (this.state === 'PLAYING') {
        this.levelDeaths++;
        this._updateDeathsHUD();
      }
    };

    this.levelManager = new LevelManager(this.scene, this.sunLight, this.hemiLight, this.skyMat, this.levels);

    // Mappa 3D per la selezione mondi/livelli
    this.worlds = WORLDS;

    this.worldMap = new WorldMap(
      this.scene,
      this.sunLight,
      this.hemiLight,
      this.skyMat,
      this.renderer.domElement,
      this.worlds,
      (worldIdx, launch) => {
        this._syncMenuSelection(worldIdx);
        if (launch) {
          this.audio.init();
          if (this.worlds[worldIdx]?.isInfiniteTower) {
            this.startInfiniteTower();
          } else {
            this.openWorldLevels(worldIdx);
          }
        } else {
          this.audio.playTone({ type: 'sine', freq: 520, endFreq: 680, duration: 0.08, volume: 0.08 });
        }
      },
      {
        getGemProgress: () => ({
          collected: this.getTotalAccountGems(),
          total: this.levels.reduce((acc, l) => acc + (l.gems?.length ?? 0), 0)
        }),
        onLockedClick: (collected, total) => {
          this.audio.playTone?.({ type: 'sawtooth', freq: 210, endFreq: 150, duration: 0.14, volume: 0.08 });
          this.showToast(`🔒 RACCOGLI TUTTE LE GEMME PER APRIRE LA TORRE (${collected}/${total})`);
        }
      }
    );

    this._initUI();
    this._bindHandlers();

    // Avvia direttamente sulla Mappa 3D
    this.showMenu(false);

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _getLevelKey(levelIndex) {
    const lvl = this.levels[levelIndex];
    return lvl?.id || `level-${levelIndex + 1}`;
  }

  _getGhostCategoryKey(levelIndex, mutator = this.activeMutator) {
    const levelKey = this._getLevelKey(levelIndex);
    const mutKey = mutator || 'none';
    return `${levelKey}__${mutKey}`;
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  getTotalAccountGems() {
    let total = 0;
    for (let i = 0; i < this.levels.length; i++) {
      const key = this._getLevelKey(i);
      const entry = this.savedProgress[key];
      if (!entry) continue;

      let levelMax = entry.bestGems ?? 0;
      if (entry.mutators && typeof entry.mutators === 'object') {
        for (const mutData of Object.values(entry.mutators)) {
          if (typeof mutData?.bestGems === 'number' && mutData.bestGems > levelMax) {
            levelMax = mutData.bestGems;
          }
        }
      }
      total += levelMax;
    }
    return total;
  }

  _getNewlyUnlockedSkins(prevGems, newGems) {
    const unlocked = [];
    for (const cat of SKIN_CATEGORIES) {
      for (const skin of cat.list) {
        const req = skin.unlockGems ?? 0;
        if (req > prevGems && req <= newGems) {
          unlocked.push({ category: cat.label, skin });
        }
      }
    }
    return unlocked;
  }

  _loadSkins() {
    const totalGems = this.getTotalAccountGems();
    let parsed = {};
    try {
      const raw = localStorage.getItem(SKINS_STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && typeof data === 'object') parsed = data;
      }
    } catch {
      parsed = {};
    }

    const validated = { ...DEFAULT_EQUIPPED_SKINS };
    for (const cat of SKIN_CATEGORIES) {
      const candidateId = parsed[cat.key];
      if (!candidateId) continue;
      const skinObj = cat.list.find((s) => s.id === candidateId);
      if (skinObj && isSkinUnlocked(skinObj, totalGems)) {
        validated[cat.key] = skinObj.id;
      }
    }
    return validated;
  }

  _saveSkins() {
    try {
      localStorage.setItem(SKINS_STORAGE_KEY, JSON.stringify(this.equippedSkins));
    } catch (err) {
      console.warn('Impossibile salvare le skin nel localStorage:', err);
    }
  }

  _loadGhosts() {
    try {
      const raw = localStorage.getItem(GHOSTS_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  _persistGhosts() {
    try {
      localStorage.setItem(GHOSTS_STORAGE_KEY, JSON.stringify(this.savedGhosts));
    } catch (err) {
      console.warn('Impossibile salvare il replay dello spettro nel localStorage:', err);
    }
  }

  _loadGhostEnabled() {
    try {
      const raw = localStorage.getItem(GHOST_ENABLED_KEY);
      if (raw === null) return true; // Acceso di default
      return raw === '1' || raw === 'true';
    } catch {
      return true;
    }
  }

  _saveGhostEnabled() {
    try {
      localStorage.setItem(GHOST_ENABLED_KEY, this.ghostEnabled ? '1' : '0');
    } catch {
      // Ignora errori storage
    }
  }

  _hasSavedGhost(levelIndex, mutator = this.activeMutator) {
    const catKey = this._getGhostCategoryKey(levelIndex, mutator);
    const entry = this.savedGhosts[catKey];
    return Boolean(entry && Array.isArray(entry.data) && entry.data.length >= 6);
  }

  _saveBestGhost(levelIndex, mutator, completionTime, rawFrames) {
    if (!Array.isArray(rawFrames) || rawFrames.length === 0) return;

    const catKey = this._getGhostCategoryKey(levelIndex, mutator);

    delete this.savedGhosts[catKey];
    this.savedGhosts[catKey] = {
      v: 1,
      time: Math.round(completionTime * 1000) / 1000,
      data: rawFrames.slice()
    };

    this._persistGhosts();
  }

  _loadGhostFramesForPlayback(levelIndex, mutator = this.activeMutator) {
    const catKey = this._getGhostCategoryKey(levelIndex, mutator);
    const entry = this.savedGhosts[catKey];
    if (!entry || !Array.isArray(entry.data) || entry.data.length < 6) {
      return null;
    }

    const d = entry.data;
    const frames = [];
    for (let i = 0; i + 5 < d.length; i += 6) {
      const flags = d[i + 5] | 0;
      frames.push({
        t: d[i],
        x: d[i + 1],
        y: d[i + 2],
        z: d[i + 3],
        yaw: d[i + 4],
        grounded: (flags & 1) !== 0,
        dashing: (flags & 2) !== 0,
        pounding: (flags & 4) !== 0
      });
    }
    return frames;
  }

  _startGhostRecording() {
    this.ghostRecordBuffer = [];
    this._lastGhostSampleTime = -Infinity;
    this._sampleGhostFrame(true);
  }

  _sampleGhostFrame(force = false) {
    if (!force) {
      if (this.levelTime - this._lastGhostSampleTime < GHOST_SAMPLE_INTERVAL) return;
      if (this.ghostRecordBuffer.length >= GHOST_MAX_FRAMES * 6) return;
    }

    this._lastGhostSampleTime = this.levelTime;
    const t = Math.round(this.levelTime * 100) / 100;
    const x = Math.round(this.player.pos.x * 100) / 100;
    const y = Math.round(this.player.pos.y * 100) / 100;
    const z = Math.round(this.player.pos.z * 100) / 100;
    const yaw = Math.round(this.player.facingYaw * 100) / 100;
    const flags =
      (this.player.grounded ? 1 : 0) |
      (this.player.dashTimer > 0 ? 2 : 0) |
      (this.player.isPounding ? 4 : 0);

    this.ghostRecordBuffer.push(t, x, y, z, yaw, flags);
  }

  _prepareGhostForLevel(levelIndex, mutator = this.activeMutator) {
    const frames = this._loadGhostFramesForPlayback(levelIndex, mutator);
    this.player.setGhostPlayback(frames, this.ghostEnabled);
  }

  _getMutatorRecord(levelIndex, mutator = this.activeMutator) {
    const key = this._getLevelKey(levelIndex);
    const entry = this.savedProgress[key];
    if (!entry) return null;
    if (!mutator || mutator === 'none') {
      return entry;
    }
    return entry.mutators?.[mutator] || null;
  }

  _saveLevelCompletion(levelIndex, gemsCollected, completionTime, deaths = 0, mutator = this.activeMutator) {
    const key = this._getLevelKey(levelIndex);
    const rootEntry = this.savedProgress[key] || {};
    const prev = (!mutator || mutator === 'none')
      ? rootEntry
      : (rootEntry.mutators?.[mutator] || {});

    const hasPrevTime = typeof prev.bestTime === 'number' && prev.bestTime > 0;
    let bestTime = completionTime;
    let bestTimeDeaths = deaths;
    let isNewBestTime = false;

    if (hasPrevTime) {
      if (completionTime < prev.bestTime) {
        bestTime = completionTime;
        bestTimeDeaths = deaths;
        isNewBestTime = true;
      } else if (completionTime === prev.bestTime) {
        bestTime = prev.bestTime;
        bestTimeDeaths = Math.min(prev.bestTimeDeaths ?? deaths, deaths);
        isNewBestTime = deaths <= (prev.bestTimeDeaths ?? deaths);
      } else {
        bestTime = prev.bestTime;
        bestTimeDeaths = prev.bestTimeDeaths ?? 0;
      }
    } else {
      isNewBestTime = true;
    }

    const updatedRecord = {
      completed: true,
      bestGems: Math.max(prev.bestGems ?? 0, gemsCollected),
      bestTime,
      bestTimeDeaths,
      totalDeaths: (prev.totalDeaths ?? 0) + deaths
    };

    if (!mutator || mutator === 'none') {
      this.savedProgress[key] = {
        ...rootEntry,
        ...updatedRecord
      };
    } else {
      this.savedProgress[key] = {
        ...rootEntry,
        mutators: {
          ...(rootEntry.mutators || {}),
          [mutator]: updatedRecord
        }
      };
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.savedProgress));
    } catch (err) {
      console.warn('Impossibile salvare i progressi nel localStorage:', err);
    }

    return { updatedRecord, isNewBestTime };
  }

  _initThree() {
    const container = document.getElementById('game-container');
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(this.baseFov, window.innerWidth / window.innerHeight, 0.15, 280);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // Cielo a gradiente procedurale
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x3b7dd8) },
        bottomColor: { value: new THREE.Color(0xffd59e) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPos = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(vWorldPos.y * 0.65 + 0.35, 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.75)), 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16), this.skyMat);
    this.scene.add(this.skyDome);

    // Illuminazione
    this.hemiLight = new THREE.HemisphereLight(0x9ad1ff, 0x7a6a58, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff2d6, 1.45);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initUI() {
    this.ui = {
      hud: document.getElementById('hud'),
      levelTag: document.getElementById('hud-level-tag'),
      levelName: document.getElementById('hud-level-name'),
      mutatorBadge: document.getElementById('hud-mutator-badge'),
      gems: document.getElementById('hud-gems'),
      timer: document.getElementById('hud-timer'),
      bestRecord: document.getElementById('hud-best-record'),
      deaths: document.getElementById('hud-deaths'),
      dashFill: document.getElementById('hud-dash-fill'),
      toast: document.getElementById('toast'),
      menu: document.getElementById('menu-overlay'),
      menuHint: document.getElementById('menu-hint'),
      btnToggleMapExplore: document.getElementById('btn-toggle-map-explore'),
      mapExploreState: document.getElementById('map-explore-state'),
      btnPlay: document.getElementById('btn-play'),
      btnOpenSkins: document.getElementById('btn-open-skins'),
      levelGrid: document.getElementById('level-grid'),
      levelSelectView: document.getElementById('level-select-view'),
      levelSelectWorldTag: document.getElementById('level-select-world-tag'),
      levelSelectWorldTitle: document.getElementById('level-select-world-title'),
      mutatorsBar: document.getElementById('mutators-bar'),
      mutatorDesc: document.getElementById('mutator-desc'),
      worldLevelsGrid: document.getElementById('world-levels-grid'),
      btnBackWorlds: document.getElementById('btn-back-worlds'),
      btnStartSelectedLevel: document.getElementById('btn-start-selected-level'),
      skinsView: document.getElementById('skins-select-view'),
      btnCloseSkins: document.getElementById('btn-close-skins'),
      skinsTabs: document.getElementById('skins-tabs'),
      skinsGrid: document.getElementById('skins-grid'),
      skinActiveTitle: document.getElementById('skin-active-title'),
      skinActiveDesc: document.getElementById('skin-active-desc'),
      pause: document.getElementById('pause-overlay'),
      btnToggleGhost: document.getElementById('btn-toggle-ghost'),
      btnTogglePauseUI: document.getElementById('btn-toggle-pause-ui'),
      btnRestorePauseUI: document.getElementById('btn-restore-pause-ui'),
      victory: document.getElementById('victory-overlay'),
      victoryTime: document.getElementById('victory-time'),
      victoryGems: document.getElementById('victory-gems'),
      btnToggleAudio: document.getElementById('btn-toggle-audio'),
      skinsTotalGems: document.getElementById('skins-total-gems'),
      skinsNextMilestone: document.getElementById('skins-next-milestone')
    };

    if (this.ui.menu) {
      this.ui.menu.style.background = 'transparent';
      this.ui.menu.style.backdropFilter = 'none';
      this.ui.menu.style.pointerEvents = 'none';
    }

    this.ui.btnToggleMapExplore?.addEventListener('click', () => {
      this.audio.init();
      this.toggleMapExplore();
    });

    // Genera bottoni rapidi per i mondi (sincronizzati con le isole 3D)
    if (this.ui.levelGrid) {
      this.ui.levelGrid.style.pointerEvents = 'auto';
      this.worlds.forEach((world, idx) => {
        const btn = document.createElement('button');
        btn.className = 'level-btn';
        const num = String(idx + 1).padStart(2, '0');
        btn.innerHTML = `<span class="num">${num}</span><span class="name">${world.name}</span>`;
        btn.addEventListener('click', () => {
          this.audio.init();
          if (this.mapExploreMode) {
            this.worldMap.selectNode(idx, true);
            const node = this.worldMap.nodes[idx];
            if (node) {
              this.player.setSpawn(new THREE.Vector3(node.group.position.x, node.group.position.y + 0.65, node.group.position.z + 1.45));
              this.player.respawn(this.particles, null, false, false);
            }
            return;
          }
          if (this.worldMap.selectedIndex === idx) {
            if (world.isInfiniteTower) {
              this.worldMap.launchSelected();
            } else {
              this.openWorldLevels(idx);
            }
          } else {
            this.worldMap.selectNode(idx, true);
          }
        });
        this.ui.levelGrid.appendChild(btn);
      });
    }

    if (this.ui.btnPlay) {
      this.ui.btnPlay.style.pointerEvents = 'auto';
      this.ui.btnPlay.addEventListener('click', () => {
        this.audio.init();
        const idx = this.worldMap.selectedIndex;
        if (this.worlds[idx]?.isInfiniteTower) {
          this.worldMap.launchSelected();
        } else {
          this.openWorldLevels(idx);
        }
      });
    }

    if (this.ui.btnOpenSkins) {
      this.ui.btnOpenSkins.style.pointerEvents = 'auto';
      this.ui.btnOpenSkins.addEventListener('click', () => {
        this.audio.init();
        this.openSkinsMenu();
      });
    }

    this.ui.btnCloseSkins?.addEventListener('click', () => {
      this.audio.init();
      this.closeSkinsMenu();
    });

    this.ui.skinsView?.addEventListener('click', (e) => {
      if (e.target === this.ui.skinsView) {
        this.audio.init();
        this.closeSkinsMenu();
      }
    });

    this._buildSkinTabs();
    this._buildMutatorsBar();

    this.ui.btnBackWorlds?.addEventListener('click', () => {
      this.audio.init();
      this.closeWorldLevels();
    });

    this.ui.btnStartSelectedLevel?.addEventListener('click', () => {
      this.audio.init();
      this._launchSelectedLevel();
    });

    this.ui.levelSelectView?.addEventListener('click', (e) => {
      if (e.target === this.ui.levelSelectView) {
        this.audio.init();
        this.closeWorldLevels();
      }
    });

    document.getElementById('btn-resume')?.addEventListener('click', () => {
      this.resumeGame();
    });

    document.getElementById('btn-restart-level')?.addEventListener('click', () => {
      if (this.levelManager.isInfiniteTower) {
        this.startInfiniteTower();
        return;
      }
      this.particles.clear();
      this.levelTime = 0;
      this.levelDeaths = 0;
      this._updateDeathsHUD();
      this.player.setMutator(this.activeMutator);
      this.levelManager.loadLevel(this.levelManager.currentIndex, this.player, this.activeMutator);
      this._startGhostRecording();
      this.player.resetGhostPlayback(this.ghostEnabled);
      this.camYaw = 0;
      this.camPitch = 0.34;
      this._snapCameraToPlayer();
      this._updateLevelHUD();
      this.resumeGame();
    });

    document.getElementById('btn-pause-level-select')?.addEventListener('click', () => {
      this.showMenu(true);
    });

    this.ui.btnToggleGhost?.addEventListener('click', () => {
      this.ghostEnabled = !this.ghostEnabled;
      this._saveGhostEnabled();
      this._syncGhostToggleUI();
      this.player.setGhostEnabled(this.ghostEnabled);
      if (this.ghostEnabled && this.player.ghostFrames) {
        this.player.updateGhost(0, this.levelTime, null);
      }
    });

    this.ui.btnTogglePauseUI?.addEventListener('click', () => {
      this.togglePauseUI();
    });

    this.ui.btnRestorePauseUI?.addEventListener('click', () => {
      this.togglePauseUI(true);
    });

    this.ui.btnToggleAudio?.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.ui.btnToggleAudio.textContent = muted ? 'AUDIO: DISATTIVO' : 'AUDIO: ATTIVO';
    });

    document.getElementById('btn-back-menu')?.addEventListener('click', () => {
      this.showMenu(false);
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.startGame(0, true);
    });

    document.getElementById('btn-victory-menu')?.addEventListener('click', () => {
      this.showMenu(true);
    });

    this.renderer.domElement.addEventListener('click', () => {
      if (this.state === 'PLAYING' && !this.input.pointerLocked) {
        this.input.requestLock();
      }
    });

    this._syncMenuSelection(0);
    this._syncMutatorUI();
    this._syncGhostToggleUI();
    this._syncMapExploreUI();
  }

  toggleMapExplore(forceState = null) {
    const nextState = forceState !== null ? Boolean(forceState) : !this.mapExploreMode;
    if (this.mapExploreMode === nextState) return;

    this.mapExploreMode = nextState;
    this.input.clearTransient();
    this.worldMap.setExploreMode(this.mapExploreMode, this.player);
    this._syncMapExploreUI();

    if (this.mapExploreMode) {
      this.audio.playTone?.({ type: 'triangle', freq: 520, endFreq: 840, duration: 0.14, volume: 0.1 });
      this.showToast('ESPLORAZIONE MAPPA ATTIVA • RAGGIUNGI I PORTALI!');
    } else {
      this.audio.playTone?.({ type: 'sine', freq: 560, endFreq: 380, duration: 0.1, volume: 0.08 });
    }
  }

  _syncMapExploreUI() {
    if (this.ui.btnToggleMapExplore) {
      this.ui.btnToggleMapExplore.classList.toggle('active', this.mapExploreMode);
      this.ui.btnToggleMapExplore.setAttribute('aria-pressed', String(this.mapExploreMode));
    }
    if (this.ui.mapExploreState) {
      this.ui.mapExploreState.textContent = this.mapExploreMode ? 'ON' : 'OFF';
    }
    if (this.ui.menuHint) {
      this.ui.menuHint.textContent = this.mapExploreMode
        ? 'WASD Muovi • SPAZIO Salto • SHIFT Dash • Trascina per ruotare • Entra nel Portale o premi Invio'
        : "Clicca un'isola o usa ← → per scegliere • Trascina per ruotare • Invio per i livelli";
    }
  }

  _syncGhostToggleUI() {
    if (this.ui.btnToggleGhost) {
      this.ui.btnToggleGhost.textContent = this.ghostEnabled
        ? 'SPETTRO RECORD: ATTIVO'
        : 'SPETTRO RECORD: DISATTIVO';
    }
  }

  _buildMutatorsBar() {
    if (!this.ui.mutatorsBar) return;
    this.ui.mutatorsBar.innerHTML = '';

    Object.values(MUTATORS).forEach((mut) => {
      const btn = document.createElement('button');
      btn.className = 'mutator-btn';
      btn.dataset.mutator = mut.id;
      btn.textContent = mut.label;
      btn.addEventListener('click', () => {
        this.audio.init();
        const nextId = (this.activeMutator === mut.id && mut.id !== 'none') ? 'none' : mut.id;
        this._selectMutator(nextId);
      });
      this.ui.mutatorsBar.appendChild(btn);
    });
  }

  _selectMutator(mutatorId) {
    if (!MUTATORS[mutatorId]) return;
    this.activeMutator = mutatorId;
    this._syncMutatorUI();
    this._renderWorldLevelCards();
    this.audio.playTone?.({
      type: 'sine',
      freq: mutatorId === 'none' ? 440 : 620,
      endFreq: mutatorId === 'none' ? 360 : 860,
      duration: 0.09,
      volume: 0.08
    });
  }

  _syncMutatorUI() {
    const info = MUTATORS[this.activeMutator] || MUTATORS.none;
    const btns = this.ui.mutatorsBar?.querySelectorAll('.mutator-btn');
    btns?.forEach((b) => {
      b.classList.toggle('active', b.dataset.mutator === this.activeMutator);
    });
    if (this.ui.mutatorDesc) {
      this.ui.mutatorDesc.textContent = info.desc;
    }
  }

  _buildSkinTabs() {
    if (!this.ui.skinsTabs) return;
    this.ui.skinsTabs.innerHTML = '';

    SKIN_CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.className = 'skin-tab-btn';
      btn.dataset.category = cat.key;
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        this.audio.init();
        this.activeSkinCategory = cat.key;
        this._renderSkinCategory();
        this.audio.playTone?.({ type: 'sine', freq: 560, endFreq: 740, duration: 0.08, volume: 0.08 });
      });
      this.ui.skinsTabs.appendChild(btn);
    });
  }

  openSkinsMenu() {
    this.menuView = 'SKINS';
    this.ui.menu?.classList.remove('selecting-levels');
    this.ui.menu?.classList.add('selecting-skins');

    if (this.mapExploreMode) {
      this._savedMapPlayerPos = this.player.pos.clone();
    }

    this.player.root.visible = true;
    this.player.dropShadow.visible = false;
    this.player.squash.set(1, 1, 1);

    this._renderSkinCategory();
    this.audio.playTone?.({ type: 'sine', freq: 520, endFreq: 780, duration: 0.1, volume: 0.09 });
  }

  closeSkinsMenu() {
    this.menuView = 'WORLDS';
    this.ui.menu?.classList.remove('selecting-skins');
    this.particles.clear();
    if (this.state === 'MENU') {
      if (this.mapExploreMode) {
        if (this._savedMapPlayerPos) {
          this.player.pos.copy(this._savedMapPlayerPos);
          this.player.root.position.copy(this.player.pos);
          this._savedMapPlayerPos = null;
        }
        this.player.root.visible = true;
        this.player.dropShadow.visible = true;
        this.input.clearTransient();
      } else {
        this.player.root.visible = false;
      }
    }
    this.audio.playTone?.({ type: 'sine', freq: 520, endFreq: 390, duration: 0.09, volume: 0.08 });
  }

  _renderSkinCategory() {
    const cat = SKIN_CATEGORIES.find((c) => c.key === this.activeSkinCategory) || SKIN_CATEGORIES[0];
    const currentId = this.equippedSkins[cat.key];
    const totalGems = this.getTotalAccountGems();
    const totalPossibleGems = this.levels.reduce((acc, l) => acc + (l.gems?.length ?? 0), 0);

    if (this.ui.skinsTotalGems) {
      this.ui.skinsTotalGems.textContent = `${totalGems} / ${totalPossibleGems}`;
    }

    if (this.ui.skinsNextMilestone) {
      const nextLocked = cat.list.find((s) => !isSkinUnlocked(s, totalGems));
      if (nextLocked) {
        const missing = nextLocked.unlockGems - totalGems;
        this.ui.skinsNextMilestone.textContent = `Prossimo sblocco: ${nextLocked.unlockGems} ◆ (-${missing})`;
      } else {
        this.ui.skinsNextMilestone.textContent = 'Tutte sbloccate! ✓';
      }
    }

    const tabs = this.ui.skinsTabs?.querySelectorAll('.skin-tab-btn');
    tabs?.forEach((t) => {
      const tabCat = SKIN_CATEGORIES.find((c) => c.key === t.dataset.category);
      if (tabCat) {
        const unlockedCount = tabCat.list.filter((s) => isSkinUnlocked(s, totalGems)).length;
        t.textContent = `${tabCat.label} (${unlockedCount}/${tabCat.list.length})`;
      }
      t.classList.toggle('active', t.dataset.category === cat.key);
    });

    if (this.ui.skinsGrid) {
      this.ui.skinsGrid.innerHTML = '';
      cat.list.forEach((skin) => {
        const unlocked = isSkinUnlocked(skin, totalGems);
        const isEquipped = unlocked && skin.id === currentId;
        const reqGems = skin.unlockGems ?? 0;
        const progressPct = reqGems > 0 ? Math.min(100, Math.round((totalGems / reqGems) * 100)) : 100;

        const card = document.createElement('button');
        card.className = 'skin-card';
        if (isEquipped) card.classList.add('equipped');
        if (!unlocked) card.classList.add('locked');

        card.innerHTML = `
          <div class="skin-swatch" style="background: ${skin.previewGradient};">
            ${!unlocked ? '<span class="skin-lock-icon">🔒</span>' : ''}
          </div>
          <div class="skin-card-info">
            <span class="skin-card-name">${skin.name}</span>
            ${
              unlocked
                ? `<span class="skin-card-status">${isEquipped ? 'EQUIPAGGIATA' : 'SELEZIONA'}</span>`
                : `<span class="skin-card-status locked-req">🔒 SBLOCCA A ${reqGems} ◆ (${Math.min(totalGems, reqGems)}/${reqGems})</span>
                   <div class="skin-progress-track"><div class="skin-progress-fill" style="width: ${progressPct}%;"></div></div>`
            }
          </div>
        `;

        card.addEventListener('click', () => {
          this.audio.init();
          if (!unlocked) {
            this._handleLockedSkinClick(skin, totalGems, card);
            return;
          }
          this._equipSkin(cat.key, skin.id);
        });

        this.ui.skinsGrid.appendChild(card);
      });
    }

    const activeSkin = getSkinById(cat.list, currentId);
    if (this.ui.skinActiveTitle) this.ui.skinActiveTitle.textContent = activeSkin.name;
    if (this.ui.skinActiveDesc) this.ui.skinActiveDesc.textContent = activeSkin.desc;
  }

  _handleLockedSkinClick(skin, totalGems, cardEl) {
    const missing = Math.max(0, (skin.unlockGems ?? 0) - totalGems);
    this.audio.playTone?.({ type: 'sawtooth', freq: 210, endFreq: 150, duration: 0.14, volume: 0.08 });

    if (cardEl) {
      cardEl.classList.remove('shake');
      void cardEl.offsetWidth;
      cardEl.classList.add('shake');
    }

    if (this.ui.skinActiveTitle) {
      this.ui.skinActiveTitle.textContent = `🔒 ${skin.name}`;
    }
    if (this.ui.skinActiveDesc) {
      this.ui.skinActiveDesc.textContent =
        `${skin.desc} • Richiede ${skin.unlockGems} gemme account (te ne mancano ${missing}).`;
    }
    this.showToast(`SERVONO ${skin.unlockGems} GEMME ACCOUNT!`);
  }

  _equipSkin(categoryKey, skinId) {
    const cat = SKIN_CATEGORIES.find((c) => c.key === categoryKey);
    const skin = cat?.list.find((s) => s.id === skinId);
    if (!skin || !isSkinUnlocked(skin, this.getTotalAccountGems())) return;

    this.equippedSkins[categoryKey] = skinId;
    this.player.applySkins(this.equippedSkins);
    this._saveSkins();
    this._renderSkinCategory();

    this.player.squash.set(0.82, 1.24, 0.82);
    if (categoryKey === 'character') {
      this.audio.playTone?.({ type: 'triangle', freq: 540, endFreq: 860, duration: 0.14, volume: 0.11 });
      this.particles.spawnRing(
        this.player.root.position.clone().add(new THREE.Vector3(0, 0.15, 0)),
        this.player.activeCharSkin.glow,
        0.35,
        1.8,
        0.35
      );
    } else if (categoryKey === 'trail') {
      this.audio.playDash();
      for (let i = 0; i < 10; i++) {
        this.particles.spawnCustomTrail(this.player.root.position, this.player.activeTrailSkin);
      }
    } else if (categoryKey === 'doubleJump') {
      this.audio.playDoubleJump();
      this.particles.spawnDoubleJumpEffect(this.player.root.position, this.player.activeDoubleJumpSkin);
    } else if (categoryKey === 'stomp') {
      this.audio.playGroundPoundImpact();
      this.particles.spawnStompImpact(this.player.root.position, this.player.activeStompSkin);
    }
  }

  _updateSkinPreview(dt) {
    this.camera.getWorldDirection(this._previewForward);
    this._previewRight.crossVectors(this._previewForward, this.camera.up).normalize();
    this._previewUp.crossVectors(this._previewRight, this._previewForward).normalize();

    this.player.root.position
      .copy(this.camera.position)
      .addScaledVector(this._previewForward, 4.3)
      .addScaledVector(this._previewRight, 1.35)
      .addScaledVector(this._previewUp, -0.78);

    const toCamX = this.camera.position.x - this.player.root.position.x;
    const toCamZ = this.camera.position.z - this.player.root.position.z;
    const baseFacing = Math.atan2(toCamX, toCamZ);
    this.player.visual.rotation.y = baseFacing + Math.sin(performance.now() * 0.0018) * 0.45;
    this.player.visual.rotation.x = 0;

    this.player.squash.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 10));
    this.player.visual.scale.copy(this.player.squash);

    const idle = Math.sin(performance.now() * 0.004) * 0.06;
    this.player.leftArm.rotation.x = idle;
    this.player.rightArm.rotation.x = -idle;
    this.player.leftLeg.rotation.x = 0;
    this.player.rightLeg.rotation.x = 0;

    if (this.activeSkinCategory === 'trail' && Math.random() < dt * 10) {
      this.particles.spawnCustomTrail(this.player.root.position, this.player.activeTrailSkin);
    }
  }

  _syncMenuSelection(idx) {
    this.selectedWorldIndex = idx;
    const world = this.worlds[idx];
    if (!world) return;

    const tagEl = document.getElementById('menu-world-tag');
    const titleEl = document.getElementById('menu-world-title');
    if (tagEl) tagEl.textContent = `MONDO ${String(idx + 1).padStart(2, '0')}`;
    if (titleEl) titleEl.textContent = world.name;

    if (this.ui?.btnPlay) {
      if (world.isInfiniteTower) {
        this.ui.btnPlay.textContent = this.worldMap?.isNodeLocked(idx)
          ? '🔒 TORRE SIGILLATA'
          : 'SCALA LA TORRE';
      } else {
        this.ui.btnPlay.textContent = `SCEGLI LIVELLO`;
      }
    }

    if (this.ui?.levelGrid) {
      const buttons = this.ui.levelGrid.querySelectorAll('.level-btn');
      buttons.forEach((b, i) => {
        b.classList.toggle('selected', i === idx);
        b.style.borderColor = i === idx ? '#ffca4b' : '';
      });
    }
  }

  _renderWorldLevelCards() {
    const world = this.worlds[this.selectedWorldIndex];
    if (!world) return;

    let completedInWorld = 0;

    if (this.ui.worldLevelsGrid) {
      this.ui.worldLevelsGrid.innerHTML = '';

      for (let i = 0; i < world.levelCount; i++) {
        const globalIdx = world.startLevelIndex + i;
        const lvl = this.levels[globalIdx];
        if (!lvl) continue;

        const record = this._getMutatorRecord(globalIdx, this.activeMutator);
        const isCompleted = Boolean(record?.completed);
        if (isCompleted) completedInWorld++;

        const totalGems = lvl.gems?.length ?? 0;
        const bestGems = record?.bestGems ?? 0;
        const allGemsCollected = totalGems > 0 && bestGems >= totalGems;
        const bestTimeText =
          typeof record?.bestTime === 'number' ? this._formatTime(record.bestTime) : '--:--.--';
        const bestTimeDeaths = record?.bestTimeDeaths ?? 0;
        const deathsBadge = isCompleted ? ` • 💀 ${bestTimeDeaths}` : '';

        const card = document.createElement('button');
        card.className = 'stage-card';
        if (isCompleted) card.classList.add('completed');
        if (i === this.selectedStageOffset) card.classList.add('selected');

        const stageNum = String(i + 1).padStart(2, '0');
        card.innerHTML = `
          <div class="stage-header">
            <span class="stage-num">LIV. ${stageNum}</span>
            ${isCompleted ? '<span class="stage-badge" title="Livello completato">✓</span>' : ''}
          </div>
          <span class="stage-name">${lvl.name}</span>
          <div class="stage-stats">
            <span class="stage-gems ${allGemsCollected ? 'complete' : ''}">◆ ${bestGems}/${totalGems}</span>
            <span class="stage-time ${isCompleted ? 'has-record' : ''}" title="Miglior tempo e cadute nel miglior tempo">⏱ ${bestTimeText}${deathsBadge}</span>
          </div>
        `;

        card.addEventListener('mouseenter', () => {
          this._selectStageCard(i);
        });

        card.addEventListener('click', () => {
          this.audio.init();
          this.startGame(globalIdx, false);
        });

        this.ui.worldLevelsGrid.appendChild(card);
      }
    }

    if (this.ui.levelSelectWorldTag) {
      const mutLabel = this.activeMutator !== 'none' ? ` • ${MUTATORS[this.activeMutator].badge}` : '';
      this.ui.levelSelectWorldTag.textContent =
        `MONDO ${String(world.worldNumber).padStart(2, '0')} • ${completedInWorld}/${world.levelCount} COMPLETATI${mutLabel}`;
    }
    if (this.ui.levelSelectWorldTitle) {
      this.ui.levelSelectWorldTitle.textContent = world.name;
    }

    this._selectStageCard(this.selectedStageOffset);
  }

  openWorldLevels(worldIdx, initialStageOffset = 0) {
    const world = this.worlds[worldIdx];
    if (!world) return;

    this.selectedWorldIndex = worldIdx;
    this.selectedStageOffset = Math.max(0, Math.min(world.levelCount - 1, initialStageOffset));
    this.menuView = 'LEVELS';

    this._syncMutatorUI();
    this._renderWorldLevelCards();

    this.ui.menu?.classList.remove('selecting-skins');
    this.ui.menu?.classList.add('selecting-levels');
    this.audio.playTone?.({ type: 'sine', freq: 560, endFreq: 780, duration: 0.1, volume: 0.09 });
  }

  closeWorldLevels() {
    this.menuView = 'WORLDS';
    this.ui.menu?.classList.remove('selecting-levels');
    this.input.clearTransient();
    if (this.mapExploreMode) {
      this.worldMap.portalTriggerCooldown = 1.1;
    }
    this.audio.playTone?.({ type: 'sine', freq: 520, endFreq: 390, duration: 0.09, volume: 0.08 });
  }

  _selectStageCard(stageOffset) {
    const world = this.worlds[this.selectedWorldIndex];
    if (!world) return;
    this.selectedStageOffset = Math.max(0, Math.min(world.levelCount - 1, stageOffset));

    const cards = this.ui.worldLevelsGrid?.querySelectorAll('.stage-card');
    cards?.forEach((c, idx) => {
      c.classList.toggle('selected', idx === this.selectedStageOffset);
    });

    if (this.ui.btnStartSelectedLevel) {
      this.ui.btnStartSelectedLevel.textContent = `GIOCA LIVELLO ${this.selectedStageOffset + 1}`;
    }
  }

  _stepLevelSelection(delta) {
    const world = this.worlds[this.selectedWorldIndex];
    if (!world) return;
    const count = world.levelCount;
    const next = (this.selectedStageOffset + delta + count) % count;
    this._selectStageCard(next);
    this.audio.playTone?.({ type: 'sine', freq: 520, endFreq: 640, duration: 0.06, volume: 0.07 });
  }

  _launchSelectedLevel() {
    const world = this.worlds[this.selectedWorldIndex];
    if (!world) return;
    const globalIdx = world.startLevelIndex + this.selectedStageOffset;
    this.startGame(globalIdx, false);
  }

  _bindHandlers() {
    this.input.onPointerLockLost = () => {
      if (this.state === 'PLAYING' && !this.levelManager.towerState?.ended) {
        this._lastLockLostTime = performance.now();
        this.pauseGame();
      }
    };

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      // Navigazione Menu (Mappa Mondi 3D, Selezione Livelli & Skin)
      if (this.state === 'MENU') {
        if (this.menuView === 'SKINS') {
          if (e.code === 'Escape' || e.code === 'Backspace') {
            e.preventDefault();
            this.audio.init();
            this.closeSkinsMenu();
          }
          return;
        }

        if (this.menuView === 'LEVELS') {
          if (e.code === 'Escape' || e.code === 'Backspace') {
            e.preventDefault();
            this.audio.init();
            this.closeWorldLevels();
          } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
            this.audio.init();
            this._stepLevelSelection(1);
          } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            this.audio.init();
            this._stepLevelSelection(-1);
          } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
            this.audio.init();
            this._stepLevelSelection(5);
          } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
            this.audio.init();
            this._stepLevelSelection(-5);
          } else if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            this.audio.init();
            this._launchSelectedLevel();
          }
          return;
        }

        // In Esplorazione Mappa, WASD / Spazio / Shift / C controllano il personaggio
        if (this.mapExploreMode) {
          this.audio.init();
          if (e.code === 'Enter' || e.code === 'KeyE') {
            e.preventDefault();
            const idx = this.worldMap.selectedIndex;
            if (this.worlds[idx]?.isInfiniteTower) {
              this.worldMap.launchSelected();
            } else {
              this.openWorldLevels(idx);
            }
          } else if (e.code === 'KeyR') {
            this.player.respawn(this.particles, this.audio, false, false);
          }
          return;
        }

        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          this.audio.init();
          this.worldMap.stepSelection(1);
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          this.audio.init();
          this.worldMap.stepSelection(-1);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.audio.init();
          const idx = this.worldMap.selectedIndex;
          if (this.worlds[idx]?.isInfiniteTower) {
            this.worldMap.launchSelected();
          } else {
            this.openWorldLevels(idx);
          }
        }
        return;
      }

      if (this.state === 'PAUSED' && e.code === 'KeyH') {
        e.preventDefault();
        this.togglePauseUI();
        return;
      }

      if (e.code === 'Escape') {
        if (this.state === 'PLAYING') {
          this.pauseGame();
        } else if (this.state === 'PAUSED') {
          if (performance.now() - this._lastLockLostTime < 250) return;
          this.resumeGame();
        }
      }
    });
  }

  _formatLevelBanner(idx) {
    const world = this.worlds.find(
      (w) => idx >= w.startLevelIndex && idx < w.startLevelIndex + w.levelCount
    );
    const mutTag = this.activeMutator !== 'none' ? ` [${MUTATORS[this.activeMutator].badge}]` : '';
    if (world) {
      const stage = idx - world.startLevelIndex + 1;
      return `MONDO ${world.worldNumber} • LIVELLO ${stage}: ${this.levels[idx].name}${mutTag}`;
    }
    return `LIVELLO ${idx + 1}: ${this.levels[idx].name}${mutTag}`;
  }

  startGame(levelIndex, resetTimer = false) {
    if (resetTimer) {
      this.speedrunTime = 0;
    }
    this.levelTime = 0;
    this.levelDeaths = 0;
    this._updateDeathsHUD();

    this.worldMap.setVisible(false);
    this.levelManager.group.visible = true;
    this.player.root.visible = true;
    this.player.dropShadow.visible = true;

    this.particles.clear();
    this.player.setMutator(this.activeMutator);
    this.levelManager.loadLevel(levelIndex, this.player, this.activeMutator);
    this._startGhostRecording();
    this._prepareGhostForLevel(levelIndex, this.activeMutator);

    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.camYaw = 0;
    this.camPitch = 0.34;
    this._snapCameraToPlayer();
    this._updateLevelHUD();

    this.state = 'PLAYING';
    this.menuView = 'WORLDS';
    this.togglePauseUI(true);
    this.ui.menu?.classList.remove('active', 'selecting-levels', 'selecting-skins');
    this.ui.pause?.classList.remove('active');
    this.ui.victory?.classList.remove('active');
    this.ui.hud?.classList.add('visible');

    this.input.clearTransient();
    this.input.requestLock();
    this.showToast(this._formatLevelBanner(levelIndex));
  }

  startInfiniteTower() {
    this.levelTime = 0;
    this.levelDeaths = 0;
    this.activeMutator = 'none';

    this.worldMap.setVisible(false);
    this.levelManager.group.visible = true;
    this.player.root.visible = true;
    this.player.dropShadow.visible = true;

    this.particles.clear();
    this.player.clearGhost();
    this.player.setMutator('none');
    this.levelManager.loadInfiniteTower(this.player, {
      onExitToMap: () => this.showMenu(false)
    });

    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.camYaw = 0;
    this.camPitch = 0.34;
    this._snapCameraToPlayer();

    this.state = 'PLAYING';
    this.menuView = 'WORLDS';
    this.togglePauseUI(true);
    this.ui.menu?.classList.remove('active', 'selecting-levels', 'selecting-skins');
    this.ui.pause?.classList.remove('active');
    this.ui.victory?.classList.remove('active');
    this.ui.hud?.classList.remove('visible');

    this.input.clearTransient();
    this.input.requestLock();
    this.showToast('LA TORRE INFINITA • SCALA PIÙ IN ALTO CHE PUOI!');
  }

  togglePauseUI(forceVisible = null) {
    this.pauseUiHidden = forceVisible !== null ? !forceVisible : !this.pauseUiHidden;
    this.ui.pause?.classList.toggle('ui-hidden', this.pauseUiHidden);
    if (this.ui.btnTogglePauseUI) {
      this.ui.btnTogglePauseUI.textContent = this.pauseUiHidden
        ? 'MOSTRA MENU PAUSA [H]'
        : 'NASCONDI MENU PAUSA [H]';
    }
  }

  pauseGame() {
    this.state = 'PAUSED';
    this.togglePauseUI(true);
    this._syncGhostToggleUI();
    this.ui.pause?.classList.add('active');
    this.input.exitLock();
  }

  resumeGame() {
    this.state = 'PLAYING';
    this.togglePauseUI(true);
    this.ui.pause?.classList.remove('active');
    this.input.clearTransient();
    this.input.requestLock();
  }

  showMenu(openLevelsForCurrentWorld = false) {
    this.state = 'MENU';
    this.input.exitLock();
    this.input.clearTransient();
    this.particles.clear();
    this.togglePauseUI(true);

    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();

    this.levelManager.group.visible = false;
    if (this.player.echoRoot) this.player.echoRoot.visible = false;
    if (this.player.ghostRoot) this.player.ghostRoot.visible = false;

    this.worldMap.setVisible(true);
    this.worldMap.setGemProgress(
      this.getTotalAccountGems(),
      this.levels.reduce((acc, l) => acc + (l.gems?.length ?? 0), 0)
    );

    const currentLvlIdx = this.levelManager.currentIndex;
    const currentWorldIdx = this.worlds.findIndex(
      (w) => currentLvlIdx >= w.startLevelIndex && currentLvlIdx < w.startLevelIndex + w.levelCount
    );

    if (openLevelsForCurrentWorld && currentWorldIdx >= 0) {
      this.worldMap.selectNode(currentWorldIdx, false);
      this._syncMenuSelection(currentWorldIdx);
      this.worldMap.setExploreMode(this.mapExploreMode, this.player);
      const stageOffset = currentLvlIdx - this.worlds[currentWorldIdx].startLevelIndex;
      this.openWorldLevels(currentWorldIdx, stageOffset);
    } else {
      this.menuView = 'WORLDS';
      this.ui.menu?.classList.remove('selecting-levels', 'selecting-skins');
      this._syncMenuSelection(this.worldMap.selectedIndex);
      this.worldMap.setExploreMode(this.mapExploreMode, this.player);
    }

    this._syncMapExploreUI();
    this.ui.hud?.classList.remove('visible');
    this.ui.pause?.classList.remove('active');
    this.ui.victory?.classList.remove('active');
    this.ui.menu?.classList.add('active');
  }

  showVictory() {
    this.state = 'VICTORY';
    this.input.exitLock();
    this.player.clearGhost();
    this.ui.hud?.classList.remove('visible');
    this.ui.victory?.classList.add('active');

    const totalPossible = this.levels.reduce((acc, l) => acc + (l.gems?.length ?? 0), 0);
    const totalCollected = this.levelGemsRecord.reduce((acc, n) => acc + n, 0);
    this.ui.victoryTime.textContent = this._formatTime(this.speedrunTime);
    this.ui.victoryGems.textContent = `${totalCollected} / ${totalPossible}`;
  }

  showToast(text) {
    this.ui.toast.textContent = text;
    this.ui.toast.classList.add('show');
    this.toastTimer = 2.2;
  }

  _updateDeathsHUD() {
    if (this.ui.deaths) {
      this.ui.deaths.textContent = `💀 ${this.levelDeaths}`;
    }
  }

  _updateLevelHUD() {
    const idx = this.levelManager.currentIndex;
    const world = this.worlds.find(
      (w) => idx >= w.startLevelIndex && idx < w.startLevelIndex + w.levelCount
    );
    if (world) {
      const stage = idx - world.startLevelIndex + 1;
      this.ui.levelTag.textContent = `MONDO ${world.worldNumber} • LIVELLO ${stage}/${world.levelCount}`;
    } else {
      this.ui.levelTag.textContent = `LIVELLO ${idx + 1} / ${this.levels.length}`;
    }
    this.ui.levelName.textContent = this.levels[idx].name;
    this.ui.gems.textContent = `${this.levelManager.collectedGems} / ${this.levelManager.totalGems}`;

    if (this.ui.mutatorBadge) {
      if (this.activeMutator !== 'none') {
        this.ui.mutatorBadge.textContent = MUTATORS[this.activeMutator].badge;
        this.ui.mutatorBadge.style.display = 'inline-flex';
      } else {
        this.ui.mutatorBadge.style.display = 'none';
      }
    }

    if (this.ui.bestRecord) {
      const rec = this._getMutatorRecord(idx, this.activeMutator);
      if (rec?.completed && typeof rec.bestTime === 'number') {
        this.ui.bestRecord.textContent = `RECORD: ${this._formatTime(rec.bestTime)} • 💀 ${rec.bestTimeDeaths ?? 0}`;
      } else {
        this.ui.bestRecord.textContent = 'RECORD: --:--.--';
      }
    }

    this._updateDeathsHUD();
  }

  _formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const s = Math.floor(rem);
    const ms = Math.floor((rem - s) * 100);
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  }

  _snapCameraToPlayer() {
    this.camLookTarget.set(this.player.pos.x, this.player.pos.y + 1.35, this.player.pos.z);
    this._camDir.set(
      Math.sin(this.camYaw) * Math.cos(this.camPitch),
      Math.sin(this.camPitch),
      Math.cos(this.camYaw) * Math.cos(this.camPitch)
    );
    this.camCurrentPos.copy(this.camLookTarget).addScaledVector(this._camDir, this.camDistance);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camLookTarget);
  }

  _updateCamera(dt) {
    const { dx, dy } = this.input.consumeMouseDelta();
    const sensitivity = 0.0024;
    this.camYaw -= dx * sensitivity;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sensitivity, -0.35, 1.18);

    const hSpeed = Math.hypot(this.player.vel.x, this.player.vel.z);
    let targetFov = this.baseFov;
    if (this.player.dashTimer > 0) {
      targetFov = 74;
    } else if (this.player.portalMomentumTimer > 0 || hSpeed > 13.5) {
      targetFov = 68;
    }

    if (Math.abs(this.camera.fov - targetFov) > 0.02) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 12));
      this.camera.updateProjectionMatrix();
    }

    this._desiredLook.set(
      this.player.pos.x,
      this.player.pos.y + 1.35,
      this.player.pos.z
    );
    this.camLookTarget.lerp(this._desiredLook, Math.min(1, dt * 14));

    this._camDir.set(
      Math.sin(this.camYaw) * Math.cos(this.camPitch),
      Math.sin(this.camPitch),
      Math.cos(this.camYaw) * Math.cos(this.camPitch)
    ).normalize();

    let safeDist = this.camDistance;
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      const dist = (this.camDistance * i) / steps;
      const testX = this.camLookTarget.x + this._camDir.x * dist;
      const testY = this.camLookTarget.y + this._camDir.y * dist;
      const testZ = this.camLookTarget.z + this._camDir.z * dist;

      let blocked = false;
      for (let j = 0; j < this.levelManager.solids.length; j++) {
        if (this.levelManager.solids[j].disabled) continue;
        const b = this.levelManager.solids[j].box;
        if (
          testX > b.minX - 0.35 && testX < b.maxX + 0.35 &&
          testY > b.minY - 0.35 && testY < b.maxY + 0.35 &&
          testZ > b.minZ - 0.35 && testZ < b.maxZ + 0.35
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        safeDist = Math.max(2.2, dist - 0.55);
        break;
      }
    }

    this._desiredPos.copy(this.camLookTarget).addScaledVector(this._camDir, safeDist);
    this.camCurrentPos.lerp(this._desiredPos, Math.min(1, dt * 12));

    this.camera.position.copy(this.camCurrentPos);

    if (this.shakeAmount > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmount;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 1.4);
    }

    this.camera.lookAt(this.camLookTarget);
  }

  _updateSunShadowTracking(targetPos) {
    const px = targetPos.x;
    const py = targetPos.y;
    const pz = targetPos.z;
    this.sunLight.position.set(px + 22, py + 42, pz + 20);
    this.sunLight.target.position.set(px, py, pz);
    this.sunLight.target.updateMatrixWorld();
    this.skyDome.position.copy(this.camera.position);
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.ui.toast.classList.remove('show');
      }
    }

    if (this.state === 'PLAYING') {
      if (this.levelManager.isInfiniteTower && this.levelManager.towerState?.ended) {
        if (this.input.pointerLocked) {
          this.input.exitLock();
        }
        this.renderer.render(this.scene, this.camera);
        return;
      }

      this.speedrunTime += dt;
      this.levelTime += dt;

      if (this.input.consumeRespawn()) {
        if (this.levelManager.isInfiniteTower) {
          this.showToast('NESSUN CHECKPOINT NELLA TORRE INFINITA');
        } else {
          this.player.respawn(this.particles, this.audio, false, true);
          this.showToast(
            this.activeMutator === 'hardcore'
              ? 'SENZA CHECKPOINT: RITORNO ALL INIZIO'
              : 'RESPAWN AL CHECKPOINT'
          );
        }
      }

      this.levelManager.update(dt, this.particles, this.player, this.audio);
      this.player.update(
        dt,
        this.input,
        this.camYaw,
        this.levelManager,
        this.particles,
        this.audio,
        (amt) => {
          this.shakeAmount = Math.max(this.shakeAmount, amt);
        }
      );

      if (!this.levelManager.isInfiniteTower) {
        this._sampleGhostFrame(false);
        this.player.updateGhost(dt, this.levelTime, this.particles);

        this.levelManager.checkInteractables(this.player, this.particles, this.audio, {
          onGemCollected: (count, total) => {
            this.ui.gems.textContent = `${count} / ${total}`;
            if (count === total) {
              this.showToast('TUTTE LE GEMME RACCOLTE!');
            }
          },
          onCheckpoint: () => {
            this.showToast('CHECKPOINT ATTIVATO');
          },
          onLevelComplete: () => {
            const idx = this.levelManager.currentIndex;
            const collected = this.levelManager.collectedGems;
            const gemsBefore = this.getTotalAccountGems();

            this._sampleGhostFrame(true);

            if (this.activeMutator === 'none') {
              this.levelGemsRecord[idx] = Math.max(this.levelGemsRecord[idx], collected);
            }
            const { isNewBestTime } = this._saveLevelCompletion(
              idx,
              collected,
              this.levelTime,
              this.levelDeaths,
              this.activeMutator
            );

            const gemsAfter = this.getTotalAccountGems();
            const newlyUnlocked = this._getNewlyUnlockedSkins(gemsBefore, gemsAfter);

            if (isNewBestTime || !this._hasSavedGhost(idx, this.activeMutator)) {
              this._saveBestGhost(idx, this.activeMutator, this.levelTime, this.ghostRecordBuffer);
            }

            if (idx + 1 < this.levels.length) {
              this.particles.clear();
              this.levelTime = 0;
              this.levelDeaths = 0;
              this.player.setMutator(this.activeMutator);
              this.levelManager.loadLevel(idx + 1, this.player, this.activeMutator);
              this._startGhostRecording();
              this._prepareGhostForLevel(idx + 1, this.activeMutator);
              this.camYaw = 0;
              this.camPitch = 0.34;
              this._snapCameraToPlayer();
              this._updateLevelHUD();

              if (newlyUnlocked.length > 0) {
                const label =
                  newlyUnlocked.length === 1
                    ? `✦ NUOVA SKIN SBLOCCATA: ${newlyUnlocked[0].skin.name.toUpperCase()}!`
                    : `✦ ${newlyUnlocked.length} NUOVE SKIN SBLOCCATE NELL'ARMERIA!`;
                this.showToast(label);
              } else {
                this.showToast(this._formatLevelBanner(idx + 1));
              }
            } else {
              this.showVictory();
            }
          }
        });
      }

      this.particles.update(dt);
      this._updateCamera(dt);
      this._updateSunShadowTracking(this.player.pos);

      this.ui.timer.textContent = this._formatTime(this.levelTime);
      const dashRatio = this.player.getDashReadyRatio();
      this.ui.dashFill.style.width = `${Math.round(dashRatio * 100)}%`;
      this.ui.dashFill.classList.toggle('charging', dashRatio < 1);
    } else if (this.state === 'MENU') {
      if (this.mapExploreMode && this.menuView === 'WORLDS') {
        this.player.update(
          dt,
          this.input,
          this.worldMap.getExploreCameraYaw(),
          this.worldMap.exploreWorld,
          this.particles,
          this.audio,
          () => {}
        );
      }

      this.worldMap.update(dt, this.camera, this.player);

      if (this.menuView === 'SKINS') {
        this._updateSkinPreview(dt);
      }

      this.particles.update(dt);
      this._updateSunShadowTracking(
        this.mapExploreMode && this.menuView === 'WORLDS' ? this.player.pos : this.worldMap.camTarget
      );
    } else {
      this.levelManager.update(dt * 0.65);
      this.particles.update(dt);
    }

    this.renderer.render(this.scene, this.camera);
  }
}