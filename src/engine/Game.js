import * as THREE from 'three';

import { LEVELS, WORLDS } from '../../levels/index.js';
import { AudioController } from './AudioController.js';
import { InputManager } from './InputManager.js';
import { ParticleSystem } from './ParticleSystem.js';
import { Player } from './Player.js';
import { LevelManager } from './LevelManager.js';
import { WorldMap } from './WorldMap.js';

const STORAGE_KEY = 'aetheria_level_progress_v1';

export class Game {
  constructor(levels = LEVELS) {
    this.levels = levels;
    this.state = 'MENU'; // MENU | PLAYING | PAUSED | VICTORY
    this.menuView = 'WORLDS'; // WORLDS | LEVELS
    this.selectedWorldIndex = 0;
    this.selectedStageOffset = 0;

    this.speedrunTime = 0;
    this.levelTime = 0;
    this.savedProgress = this._loadProgress();
    this.levelGemsRecord = this.levels.map((_, idx) => {
      const key = this._getLevelKey(idx);
      return this.savedProgress[key]?.bestGems ?? 0;
    });

    // Camera orbitale in gioco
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

    this.toastTimer = 0;
    this._lastLockLostTime = 0;

    this._initThree();
    this.audio = new AudioController();
    this.input = new InputManager(this.renderer.domElement);
    this.particles = new ParticleSystem(this.scene);
    this.player = new Player(this.scene);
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
          this.openWorldLevels(worldIdx);
        } else {
          this.audio.playTone({ type: 'sine', freq: 520, endFreq: 680, duration: 0.08, volume: 0.08 });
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

  _saveLevelCompletion(levelIndex, gemsCollected, completionTime) {
    const key = this._getLevelKey(levelIndex);
    const prev = this.savedProgress[key] || {};

    const updated = {
      completed: true,
      bestGems: Math.max(prev.bestGems ?? 0, gemsCollected),
      bestTime:
        typeof prev.bestTime === 'number' && prev.bestTime > 0
          ? Math.min(prev.bestTime, completionTime)
          : completionTime
    };

    this.savedProgress[key] = updated;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.savedProgress));
    } catch (err) {
      console.warn('Impossibile salvare i progressi nel localStorage:', err);
    }

    return updated;
  }

  _initThree() {
    const container = document.getElementById('game-container');
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.15, 280);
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
      gems: document.getElementById('hud-gems'),
      timer: document.getElementById('hud-timer'),
      dashFill: document.getElementById('hud-dash-fill'),
      toast: document.getElementById('toast'),
      menu: document.getElementById('menu-overlay'),
      btnPlay: document.getElementById('btn-play'),
      levelGrid: document.getElementById('level-grid'),
      levelSelectView: document.getElementById('level-select-view'),
      levelSelectWorldTag: document.getElementById('level-select-world-tag'),
      levelSelectWorldTitle: document.getElementById('level-select-world-title'),
      worldLevelsGrid: document.getElementById('world-levels-grid'),
      btnBackWorlds: document.getElementById('btn-back-worlds'),
      btnStartSelectedLevel: document.getElementById('btn-start-selected-level'),
      pause: document.getElementById('pause-overlay'),
      victory: document.getElementById('victory-overlay'),
      victoryTime: document.getElementById('victory-time'),
      victoryGems: document.getElementById('victory-gems'),
      btnToggleAudio: document.getElementById('btn-toggle-audio')
    };

    // Rende l'overlay del menu trasparente ai click per interagire con la mappa 3D
    if (this.ui.menu) {
      this.ui.menu.style.background = 'transparent';
      this.ui.menu.style.backdropFilter = 'none';
      this.ui.menu.style.pointerEvents = 'none';
    }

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
          if (this.worldMap.selectedIndex === idx) {
            this.openWorldLevels(idx);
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
        this.openWorldLevels(this.worldMap.selectedIndex);
      });
    }

    this.ui.btnBackWorlds?.addEventListener('click', () => {
      this.audio.init();
      this.closeWorldLevels();
    });

    this.ui.btnStartSelectedLevel?.addEventListener('click', () => {
      this.audio.init();
      this._launchSelectedLevel();
    });

    // Cliccando sullo sfondo scuro attorno al pannello dei livelli si torna ai mondi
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
      this.particles.clear();
      this.levelTime = 0;
      this.levelManager.loadLevel(this.levelManager.currentIndex, this.player);
      this.camYaw = 0;
      this.camPitch = 0.34;
      this._snapCameraToPlayer();
      this._updateLevelHUD();
      this.resumeGame();
    });

    document.getElementById('btn-pause-level-select')?.addEventListener('click', () => {
      this.showMenu(true);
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

    // Cliccando sul canvas in gioco si riaggancia il Pointer Lock
    this.renderer.domElement.addEventListener('click', () => {
      if (this.state === 'PLAYING' && !this.input.pointerLocked) {
        this.input.requestLock();
      }
    });

    this._syncMenuSelection(0);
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
      this.ui.btnPlay.textContent = `SCEGLI LIVELLO`;
    }

    if (this.ui?.levelGrid) {
      const buttons = this.ui.levelGrid.querySelectorAll('.level-btn');
      buttons.forEach((b, i) => {
        b.classList.toggle('selected', i === idx);
        b.style.borderColor = i === idx ? '#ffca4b' : '';
      });
    }
  }

  openWorldLevels(worldIdx, initialStageOffset = 0) {
    const world = this.worlds[worldIdx];
    if (!world) return;

    this.selectedWorldIndex = worldIdx;
    this.selectedStageOffset = Math.max(0, Math.min(world.levelCount - 1, initialStageOffset));
    this.menuView = 'LEVELS';

    let completedInWorld = 0;

    if (this.ui.worldLevelsGrid) {
      this.ui.worldLevelsGrid.innerHTML = '';

      for (let i = 0; i < world.levelCount; i++) {
        const globalIdx = world.startLevelIndex + i;
        const lvl = this.levels[globalIdx];
        if (!lvl) continue;

        const key = this._getLevelKey(globalIdx);
        const record = this.savedProgress[key];
        const isCompleted = Boolean(record?.completed);
        if (isCompleted) completedInWorld++;

        const totalGems = lvl.gems?.length ?? 0;
        const bestGems = record?.bestGems ?? 0;
        const allGemsCollected = totalGems > 0 && bestGems >= totalGems;
        const bestTimeText =
          typeof record?.bestTime === 'number' ? this._formatTime(record.bestTime) : '--:--.--';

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
            <span class="stage-time ${isCompleted ? 'has-record' : ''}">⏱ ${bestTimeText}</span>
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
      this.ui.levelSelectWorldTag.textContent =
        `MONDO ${String(world.worldNumber).padStart(2, '0')} • ${completedInWorld}/${world.levelCount} COMPLETATI`;
    }
    if (this.ui.levelSelectWorldTitle) {
      this.ui.levelSelectWorldTitle.textContent = world.name;
    }

    this._selectStageCard(this.selectedStageOffset);
    this.ui.menu?.classList.add('selecting-levels');
    this.audio.playTone?.({ type: 'sine', freq: 560, endFreq: 780, duration: 0.1, volume: 0.09 });
  }

  closeWorldLevels() {
    this.menuView = 'WORLDS';
    this.ui.menu?.classList.remove('selecting-levels');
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
      if (this.state === 'PLAYING') {
        this._lastLockLostTime = performance.now();
        this.pauseGame();
      }
    };

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      // Navigazione Menu (Mappa Mondi 3D & Selezione Livelli)
      if (this.state === 'MENU') {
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

        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          this.audio.init();
          this.worldMap.stepSelection(1);
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          this.audio.init();
          this.worldMap.stepSelection(-1);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.audio.init();
          this.openWorldLevels(this.worldMap.selectedIndex);
        }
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
    if (world) {
      const stage = idx - world.startLevelIndex + 1;
      return `MONDO ${world.worldNumber} • LIVELLO ${stage}: ${this.levels[idx].name}`;
    }
    return `LIVELLO ${idx + 1}: ${this.levels[idx].name}`;
  }

  startGame(levelIndex, resetTimer = false) {
    if (resetTimer) {
      this.speedrunTime = 0;
    }
    this.levelTime = 0;

    // Nasconde la mappa 3D e mostra livello + personaggio
    this.worldMap.setVisible(false);
    this.levelManager.group.visible = true;
    this.player.root.visible = true;

    this.particles.clear();
    this.levelManager.loadLevel(levelIndex, this.player);
    this.camYaw = 0;
    this.camPitch = 0.34;
    this._snapCameraToPlayer();
    this._updateLevelHUD();

    this.state = 'PLAYING';
    this.menuView = 'WORLDS';
    this.ui.menu?.classList.remove('active', 'selecting-levels');
    this.ui.pause?.classList.remove('active');
    this.ui.victory?.classList.remove('active');
    this.ui.hud?.classList.add('visible');

    this.input.clearTransient();
    this.input.requestLock();
    this.showToast(this._formatLevelBanner(levelIndex));
  }

  pauseGame() {
    this.state = 'PAUSED';
    this.ui.pause?.classList.add('active');
    this.input.exitLock();
  }

  resumeGame() {
    this.state = 'PLAYING';
    this.ui.pause?.classList.remove('active');
    this.input.clearTransient();
    this.input.requestLock();
  }

  showMenu(openLevelsForCurrentWorld = false) {
    this.state = 'MENU';
    this.input.exitLock();
    this.particles.clear();

    // Nasconde il livello attivo e mostra la mappa 3D
    this.levelManager.group.visible = false;
    this.player.root.visible = false;
    this.player.dropShadow.visible = false;
    if (this.player.echoRoot) this.player.echoRoot.visible = false;
    this.worldMap.setVisible(true);

    const currentLvlIdx = this.levelManager.currentIndex;
    const currentWorldIdx = this.worlds.findIndex(
      (w) => currentLvlIdx >= w.startLevelIndex && currentLvlIdx < w.startLevelIndex + w.levelCount
    );

    if (openLevelsForCurrentWorld && currentWorldIdx >= 0) {
      this.worldMap.selectNode(currentWorldIdx, false);
      this._syncMenuSelection(currentWorldIdx);
      const stageOffset = currentLvlIdx - this.worlds[currentWorldIdx].startLevelIndex;
      this.openWorldLevels(currentWorldIdx, stageOffset);
    } else {
      this.menuView = 'WORLDS';
      this.ui.menu?.classList.remove('selecting-levels');
      this._syncMenuSelection(this.worldMap.selectedIndex);
    }

    this.ui.hud?.classList.remove('visible');
    this.ui.pause?.classList.remove('active');
    this.ui.victory?.classList.remove('active');
    this.ui.menu?.classList.add('active');
  }

  showVictory() {
    this.state = 'VICTORY';
    this.input.exitLock();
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
      this.speedrunTime += dt;
      this.levelTime += dt;

      if (this.input.consumeRespawn()) {
        this.player.respawn(this.particles, this.audio, false);
        this.showToast('RESPAWN AL CHECKPOINT');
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

          // Salva nel localStorage completamento, gemme prese al traguardo e best time del livello
          this.levelGemsRecord[idx] = Math.max(this.levelGemsRecord[idx], collected);
          this._saveLevelCompletion(idx, collected, this.levelTime);

          if (idx + 1 < this.levels.length) {
            this.particles.clear();
            this.levelTime = 0;
            this.levelManager.loadLevel(idx + 1, this.player);
            this.camYaw = 0;
            this.camPitch = 0.34;
            this._snapCameraToPlayer();
            this._updateLevelHUD();
            this.showToast(this._formatLevelBanner(idx + 1));
          } else {
            this.showVictory();
          }
        }
      });

      this.particles.update(dt);
      this._updateCamera(dt);
      this._updateSunShadowTracking(this.player.pos);

      this.ui.timer.textContent = this._formatTime(this.levelTime);
      const dashRatio = this.player.getDashReadyRatio();
      this.ui.dashFill.style.width = `${Math.round(dashRatio * 100)}%`;
      this.ui.dashFill.classList.toggle('charging', dashRatio < 1);
    } else if (this.state === 'MENU') {
      this.worldMap.update(dt, this.camera);
      this._updateSunShadowTracking(this.worldMap.camTarget);
    } else {
      this.levelManager.update(dt * 0.65);
      this.particles.update(dt);
    }

    this.renderer.render(this.scene, this.camera);
  }
}