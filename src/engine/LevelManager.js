import * as THREE from 'three';

import {
  TowerGenerator,
  TOWER_THEME,
  getTowerRecord,
  recordTowerRun,
  updateTowerHud,
  hideTowerOverlays,
  showTowerGameOver
} from './TowerGenerator.js';

const DEFAULT_THEME = {
  skyTop: 0x3b7dd8,
  skyBottom: 0xffd59e,
  fogColor: 0xe6cfa8,
  fogDensity: 0.0075,
  sunColor: 0xfff2d6,
  hemiSky: 0x9ad1ff,
  hemiGround: 0x8f775c,
  stone: 0xece7dc,
  trim: 0x4bbf8a,
  moving: 0x45c4e8
};

export class LevelManager {
  constructor(scene, sunLight, hemiLight, skyMat, levels = []) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.skyMat = skyMat;
    this.levels = levels;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.currentIndex = 0;
    this.currentWorld = 1;
    this.activeMutator = 'none';
    this.killY = -12;
    this.time = 0;

    this.solids = [];
    this.jumpPads = [];
    this.craters = [];
    this.shadowPortals = [];
    this.eclipsePlatforms = [];
    this.twilightBeams = [];
    this.shadowEchoConfig = null;
    this.shadowEchoZones = [];

    // Meccaniche Santuario Solare
    this.updrafts = [];
    this.solarRings = [];
    this.celestialPrisms = [];
    this.lightBridges = [];
    this.judgmentColumns = [];
    this.dawnBells = [];

    this.hazards = [];
    this.gems = [];
    this.checkpoints = [];
    this.decorations = [];
    this.portal = null;
    this.isInfiniteTower = false;
    this.towerState = null;
    this.stageGates = [];
    this.bossState = null;
    this.bossSkySeals = [];
    this.bossShockwaves = [];
    this.bossMeteors = [];
    this.bossHudEl = null;
    this._toastTimer = null;

    this.collectedGems = 0;
    this.totalGems = 0;
  }

  setLevels(levels) {
    this.levels = levels;
  }

  _resolveWorld(cfg) {
    if (cfg && typeof cfg.world === 'number' && Number.isFinite(cfg.world)) {
      return Math.max(1, Math.min(5, Math.round(cfg.world)));
    }

    const id = String(cfg?.id ?? '');
    const multiMatch = id.match(/(?:level|world|w)-(\d+)-/i);
    if (multiMatch) {
      return Math.max(1, Math.min(5, parseInt(multiMatch[1], 10)));
    }

    const singleMatch = id.match(/(?:level|world|w)-?(\d+)$/i);
    if (singleMatch) {
      const num = parseInt(singleMatch[1], 10);
      if (num >= 1 && num <= 5) return num;
      return ((num - 1) % 5) + 1;
    }

    const total = Math.max(1, this.levels.length);
    if (total > 5) {
      const perWorld = Math.ceil(total / 5);
      return Math.max(1, Math.min(5, Math.floor(this.currentIndex / perWorld) + 1));
    }

    return ((this.currentIndex % 5) + 1);
  }

  loadLevel(levelOrIndex, player, mutator = 'none') {
    this._clear();
    this.time = 0;
    this.activeMutator = mutator || 'none';

    let cfg;
    if (typeof levelOrIndex === 'number') {
      this.currentIndex = levelOrIndex;
      cfg = this.levels[levelOrIndex];
    } else {
      cfg = levelOrIndex;
      const foundIdx = this.levels.indexOf(cfg);
      this.currentIndex = foundIdx >= 0 ? foundIdx : 0;
    }

    if (!cfg) {
      throw new Error(`Configurazione livello non trovata (${levelOrIndex})`);
    }

    // 1. Identificazione del Mondo e calibrazione di Nebbia e killY
    this.currentWorld = this._resolveWorld(cfg);
    this.killY = cfg.killY ?? -12;

    const t = { ...DEFAULT_THEME, ...(cfg.theme || {}) };
    const fogScaleByWorld = {
      1: 0.78,
      2: 0.54, // Montagne ghiacciate distanti nitide
      3: 0.76,
      4: 0.78,
      5: 0.56  // Isole celesti distanti nitide
    };
    const calibratedFogDensity = t.fogDensity * (fogScaleByWorld[this.currentWorld] ?? 0.75);

    this.skyMat.uniforms.topColor.value.setHex(t.skyTop);
    this.skyMat.uniforms.bottomColor.value.setHex(t.skyBottom);
    this.scene.fog = new THREE.FogExp2(t.fogColor, calibratedFogDensity);
    this.sunLight.color.setHex(t.sunColor);
    this.hemiLight.color.setHex(t.hemiSky);
    this.hemiLight.groundColor.setHex(t.hemiGround);

    const stoneMat = new THREE.MeshStandardMaterial({ color: t.stone, roughness: 0.72, metalness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({ color: t.trim, roughness: 0.35, metalness: 0.45 });
    const moveMat = new THREE.MeshStandardMaterial({ color: t.moving, roughness: 0.3, metalness: 0.4 });
    const underMat = new THREE.MeshStandardMaterial({ color: 0x262d3f, roughness: 0.85 });

    const platforms = cfg.platforms ?? [];
    const jumpPads = cfg.jumpPads ?? [];
    const hazards = cfg.hazards ?? [];
    const gems = cfg.gems ?? [];
    const checkpoints = cfg.checkpoints ?? [];

    const iceTopMat = new THREE.MeshStandardMaterial({
      color: 0xa8f1ff,
      emissive: 0x186480,
      emissiveIntensity: 0.25,
      roughness: 0.08,
      metalness: 0.25
    });
    const snowTopMat = new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      roughness: 0.96,
      metalness: 0.0
    });

    // 1. Piattaforme (statiche e mobili)
    platforms.forEach((p) => {
      const [w, h, d] = p.size;
      const [x, topY, z] = p.pos;
      const centerY = topY - h / 2;

      const platGroup = new THREE.Group();
      platGroup.position.set(x, centerY, z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), p.move ? moveMat : stoneMat);
      base.castShadow = true;
      base.receiveShadow = true;
      platGroup.add(base);

      const surface = this.activeMutator === 'ice' ? 'ice' : (p.surface || 'normal');
      const capHeight = surface === 'snow' ? 0.34 : 0.22;
      const capMat =
        surface === 'ice'
          ? iceTopMat
          : surface === 'snow'
            ? snowTopMat
            : p.move
              ? stoneMat
              : trimMat;

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.14, capHeight, d + 0.14),
        capMat
      );
      cap.position.y = h / 2 - capHeight / 2 + 0.02;
      cap.castShadow = true;
      cap.receiveShadow = true;
      platGroup.add(cap);

      if (!p.move && h >= 2) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(Math.min(w, d) * 0.45, Math.min(w, d) * 0.65, 4),
          underMat
        );
        cone.rotation.x = Math.PI;
        cone.rotation.y = Math.PI / 4;
        cone.position.y = -h / 2 - Math.min(w, d) * 0.32;
        platGroup.add(cone);
      }

      this.group.add(platGroup);

      const platObj = {
        mesh: platGroup,
        basePos: new THREE.Vector3(x, centerY, z),
        size: new THREE.Vector3(w, h, d),
        move: p.move || null,
        surface,
        delta: new THREE.Vector3(),
        box: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
      };
      this._updateSolidBox(platObj);
      this.solids.push(platObj);
    });

    // 2. Jump Pad (Piattaforme Rimbalzanti)
    if (jumpPads.length > 0) {
      const padBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e2638, roughness: 0.4, metalness: 0.6 });
      const padGlowMat = new THREE.MeshStandardMaterial({
        color: 0x38ff9c,
        emissive: 0x10cc70,
        emissiveIntensity: 1.4,
        roughness: 0.2
      });

      jumpPads.forEach((jp) => {
        const [x, topY, z] = jp.pos;
        const [w, h, d] = jp.size;
        const padGroup = new THREE.Group();
        padGroup.position.set(x, topY - h / 2, z);

        const frame = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.52, w * 0.58, h, 8), padBaseMat);
        frame.receiveShadow = true;
        padGroup.add(frame);

        const plate = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.42, h * 0.45, 8), padGlowMat);
        plate.position.y = h * 0.38;
        padGroup.add(plate);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(w * 0.32, 0.05, 8, 20),
          new THREE.MeshBasicMaterial({ color: 0xaaffdd })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = h * 0.72;
        padGroup.add(ring);

        this.group.add(padGroup);

        this.jumpPads.push({
          mesh: padGroup,
          plate,
          ring,
          pos: new THREE.Vector3(x, topY, z),
          topY,
          power: jp.power ?? 24,
          bounceAnim: 0,
          box: {
            minX: x - w / 2,
            maxX: x + w / 2,
            minZ: z - d / 2,
            maxZ: z + d / 2
          }
        });
      });
    }

    // 3. Pericoli Rotanti (Energy Sweepers)
    if (hazards.length > 0) {
      const hazardHubMat = new THREE.MeshStandardMaterial({ color: 0x261d2e, metalness: 0.7, roughness: 0.3 });
      const hazardBeamMat = new THREE.MeshStandardMaterial({
        color: 0xff3b5c,
        emissive: 0xff1f4b,
        emissiveIntensity: 1.8,
        roughness: 0.2
      });

      hazards.forEach((hz) => {
        const [x, y, z] = hz.pos;
        const hzGroup = new THREE.Group();
        hzGroup.position.set(x, y, z);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.1, 10), hazardHubMat);
        hub.position.y = -0.35;
        hub.castShadow = true;
        hzGroup.add(hub);

        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, hz.length, 10),
          hazardBeamMat
        );
        beam.rotation.z = Math.PI / 2;
        beam.castShadow = true;
        hzGroup.add(beam);

        const capGeo = new THREE.SphereGeometry(0.24, 10, 10);
        const capL = new THREE.Mesh(capGeo, hazardBeamMat);
        capL.position.x = -hz.length / 2;
        hzGroup.add(capL);
        const capR = new THREE.Mesh(capGeo, hazardBeamMat);
        capR.position.x = hz.length / 2;
        hzGroup.add(capR);

        this.group.add(hzGroup);

        this.hazards.push({
          mesh: hzGroup,
          center: new THREE.Vector3(x, y, z),
          halfLength: hz.length / 2,
          radius: 0.2,
          speed: hz.speed,
          angle: Math.random() * Math.PI * 2
        });
      });
    }

    // 3b. Crateri Lavici
    (cfg.craters ?? []).forEach((cr, idx) => {
      this._addCrater(cr, idx, false);
    });

    // 3c. Eco del Crepuscolo
    if (this.activeMutator === 'echo') {
      this.shadowEchoConfig = { enabled: true, delay: 0.5 };
    } else {
      this.shadowEchoConfig = cfg.shadowEcho
        ? (typeof cfg.shadowEcho === 'object' ? cfg.shadowEcho : { enabled: true, delay: 0.4 })
        : null;
    }
    this.shadowEchoZones = cfg.shadowEchoZones ?? [];

    // 3d. Varchi d'Ombra
    (cfg.shadowPortals ?? []).forEach((sp, idx) => {
      this._addShadowPortal(sp, idx, false);
    });

    // 3e. Piattaforme d'Eclissi & Fari Crepuscolari
    (cfg.eclipsePlatforms ?? []).forEach((ep) => {
      this._addEclipsePlatform(ep, false);
    });

    (cfg.twilightBeams ?? []).forEach((tb) => {
      this._addTwilightBeam(tb, false);
    });

    // =========================================================================
    // MECCANICHE DEL SANTUARIO SOLARE (MONDO 5)
    // =========================================================================

    // 3f. Correnti Ascensionali (Updrafts)
    const updrafts = cfg.updrafts ?? [];
    if (updrafts.length > 0) {
      const baseRingMat = new THREE.MeshStandardMaterial({
        color: 0xffdf73,
        emissive: 0xffb703,
        emissiveIntensity: 1.5,
        roughness: 0.25
      });

      updrafts.forEach((ud, idx) => {
        const [x, baseY, z] = ud.pos;
        const radius = ud.radius ?? 2.5;
        const height = ud.height ?? 14;
        const force = ud.force ?? 56;
        const maxSpeed = ud.maxSpeed ?? 15.0;

        const udGroup = new THREE.Group();
        udGroup.position.set(x, baseY, z);

        const baseRing = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 0.88, 0.08, 8, 28),
          baseRingMat
        );
        baseRing.rotation.x = Math.PI / 2;
        baseRing.position.y = 0.08;
        udGroup.add(baseRing);

        const colMat = new THREE.MeshBasicMaterial({
          color: 0xffe89e,
          transparent: true,
          opacity: 0.11,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const column = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.92, radius * 0.82, height, 20, 1, true),
          colMat
        );
        column.position.y = height * 0.5;
        udGroup.add(column);

        const windRings = [];
        for (let r = 0; r < 4; r++) {
          const rMat = new THREE.MeshBasicMaterial({
            color: r % 2 === 0 ? 0xfff3b0 : 0x72efdd,
            transparent: true,
            opacity: 0.45,
            depthWrite: false
          });
          const wRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.045, 6, 24), rMat);
          wRing.rotation.x = Math.PI / 2;
          udGroup.add(wRing);
          windRings.push({ mesh: wRing, mat: rMat, offset: r / 4 });
        }

        this.group.add(udGroup);

        this.updrafts.push({
          pos: new THREE.Vector3(x, baseY, z),
          radius,
          height,
          force,
          maxSpeed,
          windRings,
          particleAcc: idx * 0.07
        });
      });
    }

    // 3g. Anelli del Firmamento (Solar Rings)
    const solarRings = cfg.solarRings ?? [];
    if (solarRings.length > 0) {
      const goldRingMat = new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff9f1c,
        emissiveIntensity: 1.5,
        metalness: 0.75,
        roughness: 0.2
      });
      const coreRingMat = new THREE.MeshStandardMaterial({
        color: 0x72efdd,
        emissive: 0x38e8ff,
        emissiveIntensity: 1.9,
        roughness: 0.15
      });

      solarRings.forEach((sr, idx) => {
        const [x, y, z] = sr.pos;
        const dirArr = sr.dir ?? [0, 0.25, -1];
        const dir = new THREE.Vector3(...dirArr).normalize();
        const radius = sr.radius ?? 2.25;
        const rawSpeed = sr.speed ?? 27.5;
        const speed = sr.exactSpeed ? rawSpeed : rawSpeed * 0.68;
        const dashMultiplier = sr.dashMultiplier ?? 1.22;

        const ringGroup = new THREE.Group();
        ringGroup.position.set(x, y, z);
        ringGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);

        const outerTorus = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.15, 12, 32),
          goldRingMat
        );
        ringGroup.add(outerTorus);

        const innerTorus = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 0.78, 0.07, 10, 28),
          coreRingMat
        );
        ringGroup.add(innerTorus);

        const finGeo = new THREE.ConeGeometry(0.24, 0.85, 4);
        finGeo.rotateX(Math.PI / 2);
        const finPositions = [
          [radius + 0.22, 0, 0.2],
          [-(radius + 0.22), 0, 0.2],
          [0, radius + 0.22, 0.2],
          [0, -(radius + 0.22), 0.2]
        ];
        finPositions.forEach(([fx, fy, fz]) => {
          const fin = new THREE.Mesh(finGeo, goldRingMat);
          fin.position.set(fx, fy, fz);
          ringGroup.add(fin);
        });

        const portalDisc = new THREE.Mesh(
          new THREE.CircleGeometry(radius * 0.74, 24),
          new THREE.MeshBasicMaterial({
            color: 0xffea9f,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        ringGroup.add(portalDisc);

        this.group.add(ringGroup);

        this.solarRings.push({
          mesh: ringGroup,
          outerTorus,
          innerTorus,
          pos: new THREE.Vector3(x, y, z),
          dir,
          radius,
          speed,
          dashMultiplier,
          cooldown: 0,
          pulseAnim: 0,
          phase: idx * 0.9
        });
      });
    }

    // 3h. Sentieri di Luce Rifratta (Ponti Eterei) & Prismi Celesti
    const lightBridges = cfg.lightBridges ?? [];
    if (lightBridges.length > 0) {
      lightBridges.forEach((lb) => {
        const [w, h, d] = lb.size;
        const [x, topY, z] = lb.pos;
        const centerY = topY - h / 2;

        const bridgeGroup = new THREE.Group();
        bridgeGroup.position.set(x, centerY, z);

        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0xfff3b0,
          emissive: 0xffb703,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.16,
          roughness: 0.2,
          metalness: 0.15
        });
        const borderMat = new THREE.MeshBasicMaterial({
          color: 0x72efdd,
          transparent: true,
          opacity: 0.42
        });

        const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
        base.receiveShadow = true;
        bridgeGroup.add(base);

        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
          borderMat
        );
        bridgeGroup.add(edges);

        this.group.add(bridgeGroup);

        const solidObj = {
          mesh: bridgeGroup,
          basePos: new THREE.Vector3(x, centerY, z),
          size: new THREE.Vector3(w, h, d),
          move: lb.move || null,
          surface: this.activeMutator === 'ice' ? 'ice' : 'normal',
          disabled: true,
          delta: new THREE.Vector3(),
          box: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
        };
        this._updateSolidBox(solidObj);
        this.solids.push(solidObj);

        this.lightBridges.push({
          solid: solidObj,
          bodyMat,
          borderMat,
          litGrace: 0
        });
      });
    }

    const celestialPrisms = cfg.celestialPrisms ?? [];
    if (celestialPrisms.length > 0) {
      const pedMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.45, metalness: 0.25 });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xe09f3e,
        emissiveIntensity: 0.6,
        metalness: 0.75,
        roughness: 0.25
      });

      celestialPrisms.forEach((cp, idx) => {
        const [x, y, z] = cp.pos;
        const yaw = cp.yaw ?? Math.PI;
        const beamLength = cp.beamLength ?? 28;
        const beamWidth = cp.beamWidth ?? 2.3;
        const rotateSpeed = cp.rotateSpeed ?? 0;
        const sweepRange = cp.sweepRange ?? 0;
        const sweepSpeed = cp.sweepSpeed ?? 1.0;
        const phase = cp.phase ?? idx * 0.5;
        const stepAngle = cp.stepAngle ?? Math.PI / 2;

        const prismGroup = new THREE.Group();
        prismGroup.position.set(x, y, z);

        const basePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.82, 1.3, 8), pedMat);
        basePedestal.position.y = -0.9;
        basePedestal.castShadow = true;
        prismGroup.add(basePedestal);

        const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), goldTrimMat);
        haloRing.rotation.x = Math.PI / 2;
        prismGroup.add(haloRing);

        const crystalMat = new THREE.MeshStandardMaterial({
          color: 0xfff3b0,
          emissive: 0xffca3a,
          emissiveIntensity: 1.5,
          roughness: 0.1,
          metalness: 0.3
        });
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), crystalMat);
        crystal.scale.set(0.85, 1.35, 0.85);
        prismGroup.add(crystal);

        const beamPivot = new THREE.Group();
        beamPivot.rotation.y = yaw;

        const beamGeo = new THREE.BoxGeometry(beamWidth * 0.78, 0.32, beamLength);
        beamGeo.translate(0, 0, beamLength * 0.5);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xffe066,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const beamMesh = new THREE.Mesh(beamGeo, beamMat);
        beamPivot.add(beamMesh);

        const coreRayGeo = new THREE.CylinderGeometry(0.16, 0.24, beamLength, 10);
        coreRayGeo.rotateX(Math.PI / 2);
        coreRayGeo.translate(0, 0, beamLength * 0.5);
        const coreRay = new THREE.Mesh(
          coreRayGeo,
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.62,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        beamPivot.add(coreRay);
        prismGroup.add(beamPivot);

        this.group.add(prismGroup);

        let altar = null;
        if (cp.altarPos) {
          const [ax, ay, az] = cp.altarPos;
          const altarGroup = new THREE.Group();
          altarGroup.position.set(ax, ay, az);

          const dialBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.34, 8), pedMat);
          dialBase.position.y = 0.17;
          dialBase.receiveShadow = true;
          altarGroup.add(dialBase);

          const dialPlateMat = new THREE.MeshStandardMaterial({
            color: 0x72efdd,
            emissive: 0x38e8ff,
            emissiveIntensity: 1.3,
            roughness: 0.2
          });
          const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.12, 8), dialPlateMat);
          dialPlate.position.y = 0.36;
          altarGroup.add(dialPlate);

          const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.15), goldTrimMat);
          pointer.position.y = 0.44;
          altarGroup.add(pointer);

          this.group.add(altarGroup);
          altar = {
            pos: new THREE.Vector3(ax, ay, az),
            dialPlate,
            pointer,
            flashAnim: 0
          };
        }

        this.celestialPrisms.push({
          pos: new THREE.Vector3(x, y, z),
          crystal,
          haloRing,
          beamPivot,
          baseYaw: yaw,
          currentYaw: yaw,
          targetYaw: yaw,
          beamLength,
          beamWidth,
          rotateSpeed,
          sweepRange,
          sweepSpeed,
          phase,
          stepAngle,
          altar,
          altarCooldown: 0
        });
      });
    }

    // 3i. Colonne di Giudizio Solare (Fasci Radianti dal Cielo)
    const judgmentColumns = cfg.judgmentColumns ?? [];
    if (judgmentColumns.length > 0) {
      judgmentColumns.forEach((jc, idx) => {
        const [bx, by, bz] = jc.pos;
        const radius = jc.radius ?? 1.85;
        const height = jc.height ?? 24;
        const interval = jc.interval ?? 3.4;
        const warning = jc.warning ?? 1.2;
        const duration = jc.duration ?? 1.0;
        const phase = jc.phase ?? idx * 0.65;
        const continuous = Boolean(jc.continuous);

        const colGroup = new THREE.Group();
        colGroup.position.set(bx, by, bz);

        const outerFloorRing = new THREE.Mesh(
          new THREE.RingGeometry(radius * 0.88, radius * 1.02, 32),
          new THREE.MeshBasicMaterial({
            color: 0xffd166,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        outerFloorRing.rotation.x = -Math.PI / 2;
        outerFloorRing.position.y = 0.05;
        colGroup.add(outerFloorRing);

        const innerShrinkRing = new THREE.Mesh(
          new THREE.RingGeometry(0.15, radius * 0.92, 32),
          new THREE.MeshBasicMaterial({
            color: 0xff9f1c,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        innerShrinkRing.rotation.x = -Math.PI / 2;
        innerShrinkRing.position.y = 0.06;
        colGroup.add(innerShrinkRing);

        const guideRay = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, height, 12, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xffe066,
            transparent: true,
            opacity: 0.32,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        guideRay.position.y = height * 0.5;
        guideRay.visible = false;
        colGroup.add(guideRay);

        const pillarGroup = new THREE.Group();
        pillarGroup.visible = continuous;

        const coreBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.58, radius * 0.62, height, 18),
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        coreBeam.position.y = height * 0.5;
        pillarGroup.add(coreBeam);

        const outerBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.98, radius * 1.04, height, 22, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xffb703,
            transparent: true,
            opacity: 0.48,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        outerBeam.position.y = height * 0.5;
        pillarGroup.add(outerBeam);

        colGroup.add(pillarGroup);
        this.group.add(colGroup);

        this.judgmentColumns.push({
          mesh: colGroup,
          basePos: new THREE.Vector3(bx, by, bz),
          pos: new THREE.Vector3(bx, by, bz),
          outerFloorRing,
          innerShrinkRing,
          guideRay,
          pillarGroup,
          outerBeam,
          radius,
          height,
          interval,
          warning,
          duration,
          phase,
          continuous,
          move: jc.move || null,
          isActive: continuous,
          sparkAcc: 0
        });
      });
    }

    // 3j. Campane dell'Alba (Risonanza Armonica & Gradini di Luce Pura)
    const dawnBells = cfg.dawnBells ?? [];
    if (dawnBells.length > 0) {
      const archMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.45, metalness: 0.25 });
      const bellGoldMat = new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xe09f3e,
        emissiveIntensity: 0.75,
        metalness: 0.85,
        roughness: 0.18
      });

      dawnBells.forEach((db) => {
        const [bx, by, bz] = db.pos;
        const duration = db.duration ?? 6.5;

        const bellFrame = new THREE.Group();
        bellFrame.position.set(bx, by, bz);

        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 0.42), archMat);
        topBeam.position.y = 1.15;
        topBeam.castShadow = true;
        bellFrame.add(topBeam);

        const sidePillarL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.5, 0.36), archMat);
        sidePillarL.position.set(-1.05, 0.45, 0);
        bellFrame.add(sidePillarL);

        const sidePillarR = sidePillarL.clone();
        sidePillarR.position.x = 1.05;
        bellFrame.add(sidePillarR);

        const bellPivot = new THREE.Group();
        bellPivot.position.y = 0.95;

        const bellBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.82, 1.15, 18, 1, true),
          bellGoldMat
        );
        bellBody.position.y = -0.62;
        bellBody.castShadow = true;
        bellPivot.add(bellBody);

        const bellCrown = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), bellGoldMat);
        bellCrown.position.y = -0.05;
        bellPivot.add(bellCrown);

        const clapper = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x72efdd })
        );
        clapper.position.y = -1.25;
        bellPivot.add(clapper);

        bellFrame.add(bellPivot);

        const targetHalo = new THREE.Mesh(
          new THREE.TorusGeometry(1.18, 0.05, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0x72efdd, transparent: true, opacity: 0.55 })
        );
        targetHalo.position.y = 0.15;
        bellFrame.add(targetHalo);

        this.group.add(bellFrame);

        let pedestal = null;
        if (db.pedestalPos) {
          const [px, py, pz] = db.pedestalPos;
          const pedGroup = new THREE.Group();
          pedGroup.position.set(px, py, pz);

          const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.34, 8), archMat);
          pedBase.position.y = 0.17;
          pedBase.receiveShadow = true;
          pedGroup.add(pedBase);

          const runeCoreMat = new THREE.MeshStandardMaterial({
            color: 0xffd166,
            emissive: 0xff9f1c,
            emissiveIntensity: 1.3
          });
          const runeCore = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 8, 24), runeCoreMat);
          runeCore.rotation.x = Math.PI / 2;
          runeCore.position.y = 0.38;
          pedGroup.add(runeCore);

          this.group.add(pedGroup);
          pedestal = {
            pos: new THREE.Vector3(px, py, pz),
            runeCore
          };
        }

        const steps = (db.steps ?? []).map((st, sIdx) => {
          const [sw, sh, sd] = st.size ?? [3.2, 0.5, 3.0];
          const [sx, sTopY, sz] = st.pos;
          const sCenterY = sTopY - sh / 2;

          const stepGroup = new THREE.Group();
          stepGroup.position.set(sx, sCenterY, sz);

          const stepMat = new THREE.MeshStandardMaterial({
            color: 0xfff8d6,
            emissive: 0x72efdd,
            emissiveIntensity: 0.9,
            transparent: true,
            opacity: 0.12,
            roughness: 0.15
          });
          const edgeMat = new THREE.MeshBasicMaterial({
            color: 0xffd166,
            transparent: true,
            opacity: 0.38
          });

          const mesh = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), stepMat);
          mesh.receiveShadow = true;
          stepGroup.add(mesh);

          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(sw, sh, sd)),
            edgeMat
          );
          stepGroup.add(edges);

          this.group.add(stepGroup);

          const solidObj = {
            mesh: stepGroup,
            basePos: new THREE.Vector3(sx, sCenterY, sz),
            size: new THREE.Vector3(sw, sh, sd),
            move: st.move || null,
            surface: this.activeMutator === 'ice' ? 'ice' : 'normal',
            disabled: true,
            delta: new THREE.Vector3(),
            box: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
          };
          this._updateSolidBox(solidObj);
          this.solids.push(solidObj);

          return {
            solid: solidObj,
            stepMat,
            edgeMat,
            delay: sIdx * 0.08,
            materialized: false
          };
        });

        this.dawnBells.push({
          pos: new THREE.Vector3(bx, by, bz),
          bellPivot,
          targetHalo,
          pedestal,
          steps,
          duration,
          activeTimer: 0,
          ringAnim: 0,
          cooldown: 0
        });
      });
    }

    // 4. Gemme Collezionabili
    if (gems.length > 0) {
      const gemGeo = new THREE.OctahedronGeometry(0.42, 0);
      const gemMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0xff9d00,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.65
      });

      gems.forEach((gPos, i) => {
        const [x, y, z] = gPos;
        const mesh = new THREE.Mesh(gemGeo, gemMat.clone());
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        this.group.add(mesh);
        this.gems.push({
          mesh,
          baseY: y,
          pos: new THREE.Vector3(x, y, z),
          phase: i * 1.1,
          collected: false
        });
      });
    }
    this.collectedGems = 0;
    this.totalGems = this.gems.length;

    // 5. Checkpoint Intermedi
    const isHardcore = this.activeMutator === 'hardcore';
    checkpoints.forEach((cpPos) => {
      const [x, y, z] = cpPos;
      const cpGroup = new THREE.Group();
      cpGroup.position.set(x, y, z);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.78, 0.35, 8),
        stoneMat
      );
      plinth.position.y = 0.175;
      plinth.receiveShadow = true;
      cpGroup.add(plinth);

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, 2.0, 6),
        underMat
      );
      pillar.position.y = 1.15;
      pillar.castShadow = true;
      cpGroup.add(pillar);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: isHardcore ? 0x5c2330 : 0x8ea0c0,
        emissive: isHardcore ? 0x3b0d18 : 0x202a40,
        emissiveIntensity: isHardcore ? 0.45 : 0.6,
        roughness: 0.2,
        metalness: 0.5
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), crystalMat);
      crystal.position.y = 2.55;
      cpGroup.add(crystal);

      this.group.add(cpGroup);
      this.checkpoints.push({
        mesh: cpGroup,
        crystal,
        pos: new THREE.Vector3(x, y, z),
        spawnPos: new THREE.Vector3(x, y + 0.35, z),
        activated: false,
        disabled: isHardcore
      });
    });

    // 6. Portale di Fine Livello
    if (cfg.portal) {
      const [px, py, pz] = cfg.portal;
      const portalGroup = new THREE.Group();
      portalGroup.position.set(px, py, pz);

      const baseRing = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 2.0, 0.35, 16),
        trimMat
      );
      baseRing.position.y = 0.175;
      baseRing.receiveShadow = true;
      portalGroup.add(baseRing);

      const outerTorus = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.16, 12, 32),
        new THREE.MeshStandardMaterial({
          color: 0xffd15c,
          emissive: 0xff9f1a,
          emissiveIntensity: 0.7,
          metalness: 0.8,
          roughness: 0.2
        })
      );
      outerTorus.position.y = 1.9;
      outerTorus.castShadow = true;
      portalGroup.add(outerTorus);

      const innerTorus = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.08, 10, 28),
        new THREE.MeshStandardMaterial({
          color: 0x38e8ff,
          emissive: 0x38e8ff,
          emissiveIntensity: 1.6
        })
      );
      innerTorus.position.y = 1.9;
      portalGroup.add(innerTorus);

      const vortex = new THREE.Mesh(
        new THREE.CircleGeometry(1.25, 24),
        new THREE.MeshBasicMaterial({
          color: 0x38e8ff,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide
        })
      );
      vortex.position.y = 1.9;
      portalGroup.add(vortex);

      this.group.add(portalGroup);
      this.portal = {
        mesh: portalGroup,
        outerTorus,
        innerTorus,
        vortex,
        pos: new THREE.Vector3(px, py + 1.5, pz)
      };
    }

    // 6b. Arena Boss di Fine Mondo
    if (cfg.boss) {
      this._setupBoss(cfg.boss, stoneMat, trimMat);
    }

    // 7. Fondali tematici 3D low-poly camminabili & calibrazione killY
    if (cfg.scenery !== false) {
      const lowestBackgroundY = this._buildWorldBackground(cfg, this.currentWorld);
      if (Number.isFinite(lowestBackgroundY)) {
        this.killY = Math.min(this.killY, lowestBackgroundY - 14);
      }
    }

    // Posizionamento giocatore
    const spawnCoords = cfg.spawn ?? [0, 0.2, 0];
    const spawnVec = new THREE.Vector3(...spawnCoords);
    player.setSpawn(spawnVec);
    player.respawn(null, null, false);
    player.facingYaw = Math.PI;
  }

  // ===========================================================================
  // CALCOLO INCOMBRO MAPPA E GENERATORI TEMATICI LOW-POLY (MONDI 1–5)
  // ===========================================================================

  _computeBounds(cfg) {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    const includeBox = (pos, size = [4, 2, 4]) => {
      if (!pos) return;
      const [x, y, z] = pos;
      const hw = (size[0] ?? 4) * 0.5;
      const h = size[1] ?? 2;
      const hd = (size[2] ?? 4) * 0.5;
      if (x - hw < minX) minX = x - hw;
      if (x + hw > maxX) maxX = x + hw;
      if (y - h < minY) minY = y - h;
      if (y > maxY) maxY = y;
      if (z - hd < minZ) minZ = z - hd;
      if (z + hd > maxZ) maxZ = z + hd;
    };

    (cfg.platforms ?? []).forEach((p) => {
      const mx = p.move?.axis === 'x' ? Math.abs(p.move.range || 0) : 0;
      const my = p.move?.axis === 'y' ? Math.abs(p.move.range || 0) : 0;
      const mz = p.move?.axis === 'z' ? Math.abs(p.move.range || 0) : 0;
      const [w, h, d] = p.size ?? [4, 2, 4];
      includeBox(p.pos, [w + mx * 2, h + my * 2, d + mz * 2]);
    });

    (cfg.lightBridges ?? []).forEach((b) => includeBox(b.pos, b.size));
    (cfg.eclipsePlatforms ?? []).forEach((ep) => includeBox(ep.pos, ep.size));
    (cfg.jumpPads ?? []).forEach((jp) => includeBox(jp.pos, jp.size));
    if (cfg.spawn) includeBox(cfg.spawn, [4, 2, 4]);
    if (cfg.portal) includeBox(cfg.portal, [5, 3, 5]);
    if (cfg.boss?.pos) includeBox(cfg.boss.pos, [12, 10, 12]);

    if (!Number.isFinite(minX)) {
      minX = -15; maxX = 15;
      minY = -2; maxY = 12;
      minZ = -100; maxZ = 10;
    }

    const platTops = (cfg.platforms ?? []).map((p) => p.pos[1]).sort((a, b) => a - b);
    const mainPlatformY = platTops.length > 0
      ? platTops[Math.floor(platTops.length * 0.35)]
      : Math.max(0, minY + 2);

    return {
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      centerX: (minX + maxX) * 0.5,
      centerY: (minY + maxY) * 0.5,
      centerZ: (minZ + maxZ) * 0.5,
      spanX: maxX - minX,
      spanY: maxY - minY,
      spanZ: maxZ - minZ,
      mainPlatformY
    };
  }

  _createRng(seed) {
    let s = (seed >>> 0) || 1337;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  _hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /**
   * Genera punti distribuiti lungo l'anello esterno attorno alla bounding box giocabile
   * a distanza orizzontale [minDist..maxDist] (45–90 unità) dal perimetro della mappa.
   */
  _generatePerimeterSlots(bounds, count, minDist, maxDist, rng) {
    const halfX = Math.max(8, bounds.spanX * 0.5);
    const halfZ = Math.max(12, bounds.spanZ * 0.5);
    const slots = [];

    for (let i = 0; i < count; i++) {
      const t = (i + 0.15 + rng() * 0.7) / count;
      const angle = t * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const dist = minDist + rng() * (maxDist - minDist);

      // Proiezione sul perimetro rettangolare arrotondato + offset radiale calibrato [45..90]
      const rx = halfX + dist;
      const rz = halfZ + dist;
      const x = bounds.centerX + cos * rx;
      const z = bounds.centerZ + sin * rz;

      // Distanza reale dall'AABB giocabile
      const dxBox = Math.max(0, bounds.minX - x, x - bounds.maxX);
      const dzBox = Math.max(0, bounds.minZ - z, z - bounds.maxZ);
      const edgeDist = Math.hypot(dxBox, dzBox);

      slots.push({ x, z, angle, dist, edgeDist, index: i });
    }

    return slots;
  }

  _registerWalkableSolid({ x, topY, z, w, h, d, surface = 'normal', mesh = null }) {
    const effectiveSurface = this.activeMutator === 'ice' ? 'ice' : surface;
    const centerY = topY - h * 0.5;
    const solidObj = {
      mesh,
      basePos: new THREE.Vector3(x, centerY, z),
      size: new THREE.Vector3(w, h, d),
      move: null,
      surface: effectiveSurface,
      delta: new THREE.Vector3(),
      box: {
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minY: topY - h,
        maxY: topY,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5
      }
    };
    this.solids.push(solidObj);
    return solidObj;
  }

  _findFarthestSlot(slots, bounds) {
    let best = slots[0] ?? null;
    let bestDist = -Infinity;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const d = Math.hypot(s.x - bounds.centerX, s.z - bounds.centerZ);
      if (d > bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  _buildWorldBackground(cfg, worldId) {
    const bounds = this._computeBounds(cfg);
    const seed = this._hashString(`${cfg.id ?? 'lvl'}-w${worldId}`);
    const rng = this._createRng(seed);
    const baseRefY = Math.min(bounds.mainPlatformY, bounds.minY + 2.8);

    switch (worldId) {
      case 1:
        return this._buildWorld1Meadow(bounds, baseRefY, rng);
      case 2:
        return this._buildWorld2FrozenSea(bounds, baseRefY, rng);
      case 3:
        return this._buildWorld3Volcanoes(bounds, baseRefY, rng);
      case 4:
        return this._buildWorld4SunsetVillage(bounds, baseRefY, rng);
      case 5:
      default:
        return this._buildWorld5SkyIslands(bounds, baseRefY, rng);
    }
  }

  // ---------------------------------------------------------------------------
  // MONDO 1 — PRATO VERDE
  // ---------------------------------------------------------------------------
  _buildWorld1Meadow(bounds, baseRefY, rng) {
    const grassBrightMat = new THREE.MeshStandardMaterial({ color: 0x5ec962, roughness: 0.85, flatShading: true });
    const grassMidMat = new THREE.MeshStandardMaterial({ color: 0x44a853, roughness: 0.88, flatShading: true });
    const grassDeepMat = new THREE.MeshStandardMaterial({ color: 0x2f8547, roughness: 0.9, flatShading: true });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x7c583a, roughness: 0.94, flatShading: true });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9, flatShading: true });
    const foliageLightMat = new THREE.MeshStandardMaterial({ color: 0x73e069, roughness: 0.8, flatShading: true });
    const foliageDarkMat = new THREE.MeshStandardMaterial({ color: 0x359648, roughness: 0.84, flatShading: true });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8e96a4, roughness: 0.92, flatShading: true });

    // Geometrie condivise
    const hillCylinderGeo = new THREE.CylinderGeometry(1, 1.24, 1, 8);
    const topDeckGeo = new THREE.BoxGeometry(1, 1, 1);
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.2, 6);
    const coneBotGeo = new THREE.ConeGeometry(1.45, 2.1, 6);
    const coneMidGeo = new THREE.ConeGeometry(1.12, 1.85, 6);
    const coneTopGeo = new THREE.ConeGeometry(0.78, 1.55, 6);
    const icoCrownGeo = new THREE.IcosahedronGeometry(1.32, 0);
    const bushGeo = new THREE.DodecahedronGeometry(0.85, 0);
    const boulderGeo = new THREE.DodecahedronGeometry(1.05, 1);

    const innerSlots = this._generatePerimeterSlots(bounds, 14, 46, 62, rng);
    const outerSlots = this._generatePerimeterSlots(bounds, 14, 65, 90, rng);
    const allSlots = [...innerSlots, ...outerSlots];
    const farthestSlot = this._findFarthestSlot(outerSlots, bounds);

    let lowestWalkableY = Infinity;

    allSlots.forEach((slot, idx) => {
      const isOuter = idx >= innerSlots.length;
      const topY = baseRefY - (8.5 + rng() * 8.5); // 8.5–17 unità sotto le piattaforme principali
      const height = (isOuter ? 16 : 12) + rng() * 6;
      const radius = (isOuter ? 10.5 : 8.5) + rng() * 4.5;

      const hillGroup = new THREE.Group();
      hillGroup.position.set(slot.x, topY, slot.z);

      // Base terrosa + gradone erboso intermedio
      const baseTier = new THREE.Mesh(hillCylinderGeo, soilMat);
      baseTier.scale.set(radius * 1.15, height * 0.72, radius * 1.15);
      baseTier.position.y = -height * 0.62;
      baseTier.receiveShadow = true;
      hillGroup.add(baseTier);

      const midTier = new THREE.Mesh(hillCylinderGeo, isOuter ? grassDeepMat : grassMidMat);
      midTier.scale.set(radius * 0.96, height * 0.34, radius * 0.96);
      midTier.position.y = -height * 0.19;
      midTier.receiveShadow = true;
      hillGroup.add(midTier);

      // Terrazza erbosa superiore piatta (allineata alla AABB camminabile)
      const deckW = radius * 1.38;
      const deckD = radius * 1.38;
      const deckH = 0.85;
      const topDeck = new THREE.Mesh(topDeckGeo, grassBrightMat);
      topDeck.scale.set(deckW, deckH, deckD);
      topDeck.position.y = -deckH * 0.5;
      topDeck.receiveShadow = true;
      hillGroup.add(topDeck);

      // Alberi stilizzati sul bordo della collina (lasciano libera l'area centrale per l'atterraggio)
      const treeCount = 2 + (idx % 3);
      for (let t = 0; t < treeCount; t++) {
        const ang = (t / treeCount) * Math.PI * 2 + rng() * 0.7;
        const rOff = radius * 0.54;
        const tx = Math.cos(ang) * rOff;
        const tz = Math.sin(ang) * rOff;
        const scale = 0.85 + rng() * 0.65;

        const tree = new THREE.Group();
        tree.position.set(tx, 0, tz);
        tree.scale.setScalar(scale);

        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.1;
        trunk.castShadow = true;
        tree.add(trunk);

        if ((idx + t) % 2 === 0) {
          // Chioma a 3 coni sovrapposti
          const c1 = new THREE.Mesh(coneBotGeo, foliageDarkMat);
          c1.position.y = 2.4;
          c1.castShadow = true;
          tree.add(c1);

          const c2 = new THREE.Mesh(coneMidGeo, foliageLightMat);
          c2.position.y = 3.45;
          c2.castShadow = true;
          tree.add(c2);

          const c3 = new THREE.Mesh(coneTopGeo, foliageLightMat);
          c3.position.y = 4.35;
          tree.add(c3);
        } else {
          // Chioma low-poly icosaedrica
          const crownA = new THREE.Mesh(icoCrownGeo, foliageLightMat);
          crownA.position.y = 2.75;
          crownA.rotation.set(rng(), rng(), 0);
          crownA.castShadow = true;
          tree.add(crownA);

          const crownB = new THREE.Mesh(icoCrownGeo, foliageDarkMat);
          crownB.scale.setScalar(0.68);
          crownB.position.set(0.65, 2.35, 0.35);
          tree.add(crownB);
        }

        hillGroup.add(tree);
      }

      // Cespugli e massi tondeggianti
      for (let b = 0; b < 3; b++) {
        const ang = rng() * Math.PI * 2;
        const distR = radius * (0.45 + rng() * 0.25);
        const bx = Math.cos(ang) * distR;
        const bz = Math.sin(ang) * distR;

        if (b % 2 === 0) {
          const bush = new THREE.Mesh(bushGeo, foliageDarkMat);
          bush.position.set(bx, 0.42, bz);
          bush.scale.set(0.9 + rng() * 0.5, 0.72, 0.9 + rng() * 0.5);
          hillGroup.add(bush);
        } else {
          const rock = new THREE.Mesh(boulderGeo, rockMat);
          rock.position.set(bx, 0.45, bz);
          rock.scale.set(0.8 + rng() * 0.5, 0.65, 0.8 + rng() * 0.4);
          rock.rotation.set(rng() * 3, rng() * 3, 0);
          hillGroup.add(rock);
        }
      }

      // Easter Egg sulla collina più lontana: Bandiera dell'Esploratore
      if (slot === farthestSlot) {
        const flagGroup = new THREE.Group();
        flagGroup.position.set(0, 0, 0);

        const cairn = new THREE.Mesh(boulderGeo, rockMat);
        cairn.scale.set(1.2, 0.55, 1.2);
        cairn.position.y = 0.28;
        flagGroup.add(cairn);

        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.1, 4.4, 6),
          trunkMat
        );
        pole.position.y = 2.4;
        flagGroup.add(pole);

        const finial = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.28, 0),
          new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.9 })
        );
        finial.position.y = 4.72;
        flagGroup.add(finial);

        const pennant = new THREE.Mesh(
          new THREE.ConeGeometry(0.65, 1.85, 3),
          new THREE.MeshStandardMaterial({ color: 0xff5964, emissive: 0xd90429, emissiveIntensity: 0.35, flatShading: true })
        );
        pennant.rotation.z = -Math.PI / 2;
        pennant.position.set(0.95, 4.05, 0);
        flagGroup.add(pennant);

        hillGroup.add(flagGroup);
        this.decorations.push({ mesh: flagGroup, baseY: 0, phase: 0, amp: 0.06 });
      }

      this.group.add(hillGroup);

      this._registerWalkableSolid({
        x: slot.x,
        topY,
        z: slot.z,
        w: deckW,
        h: deckH + 1.2,
        d: deckD,
        surface: 'normal',
        mesh: topDeck
      });

      if (topY < lowestWalkableY) lowestWalkableY = topY;
    });

    return lowestWalkableY;
  }

  // ---------------------------------------------------------------------------
  // MONDO 2 — MARE E MONTAGNE GHIACCIATE
  // ---------------------------------------------------------------------------
  _buildWorld2FrozenSea(bounds, baseRefY, rng) {
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x168aad,
      emissive: 0x093a4a,
      emissiveIntensity: 0.22,
      roughness: 0.32,
      metalness: 0.18,
      flatShading: true
    });
    const iceTopMat = new THREE.MeshStandardMaterial({
      color: 0xcaf7ff,
      emissive: 0x1e607a,
      emissiveIntensity: 0.16,
      roughness: 0.12,
      metalness: 0.2,
      flatShading: true
    });
    const iceRimMat = new THREE.MeshStandardMaterial({
      color: 0x72d6f5,
      roughness: 0.28,
      flatShading: true
    });
    const mountainBlueMat = new THREE.MeshStandardMaterial({
      color: 0x5c8ab8,
      roughness: 0.86,
      flatShading: true
    });
    const mountainLightMat = new THREE.MeshStandardMaterial({
      color: 0x82b4e0,
      roughness: 0.82,
      flatShading: true
    });
    const snowPeakMat = new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      roughness: 0.9,
      flatShading: true
    });

    // Geometrie condivise
    const seaGeo = new THREE.BoxGeometry(460, 2.5, 460);
    const floeSlabGeo = new THREE.BoxGeometry(1, 1, 1);
    const floeUnderGeo = new THREE.CylinderGeometry(1, 0.82, 1, 7);
    const mtnConeGeo = new THREE.ConeGeometry(1, 1, 5);
    const mtnPyramidGeo = new THREE.ConeGeometry(1, 1, 4);

    // 1. Distesa marina turchese/blu a quota bassa (camminabile come lastra marina ghiacciata)
    const seaY = baseRefY - 16.5;
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.position.set(bounds.centerX, seaY - 1.25, bounds.centerZ);
    seaMesh.receiveShadow = true;
    this.group.add(seaMesh);

    this._registerWalkableSolid({
      x: bounds.centerX,
      topY: seaY,
      z: bounds.centerZ,
      w: 460,
      h: 2.5,
      d: 460,
      surface: 'ice',
      mesh: seaMesh
    });

    let lowestWalkableY = seaY;

    // 2. Lastre di ghiaccio galleggianti nell'anello [45..76] (tutte con superficie scivolosa 'ice')
    const floeSlots = this._generatePerimeterSlots(bounds, 22, 46, 74, rng);
    const farthestFloe = this._findFarthestSlot(floeSlots, bounds);

    floeSlots.forEach((slot, idx) => {
      const floeTopY = seaY + 0.75 + rng() * 0.65;
      const w = 9.5 + rng() * 6.5;
      const d = 9.5 + rng() * 6.5;
      const h = 1.1;

      const floeGroup = new THREE.Group();
      floeGroup.position.set(slot.x, floeTopY, slot.z);

      const under = new THREE.Mesh(floeUnderGeo, iceRimMat);
      under.scale.set(w * 0.62, 1.5, d * 0.62);
      under.position.y = -0.95;
      floeGroup.add(under);

      const topSlab = new THREE.Mesh(floeSlabGeo, iceTopMat);
      topSlab.scale.set(w, h, d);
      topSlab.position.y = -h * 0.5;
      topSlab.receiveShadow = true;
      floeGroup.add(topSlab);

      // Cristallo glaciale decorativo sul bordo di alcune lastre
      if (idx % 3 === 0) {
        const shard = new THREE.Mesh(mtnPyramidGeo, iceRimMat);
        shard.scale.set(1.1, 2.4 + rng() * 1.4, 1.1);
        shard.position.set(w * 0.36, 1.1, d * 0.34);
        shard.rotation.z = -0.18;
        floeGroup.add(shard);
      }

      // Easter Egg sulla lastra più lontana: Cristallo Glaciale Antico
      if (slot === farthestFloe) {
        const shrine = new THREE.Group();
        const ped = new THREE.Mesh(floeUnderGeo, iceRimMat);
        ped.scale.set(1.6, 0.7, 1.6);
        ped.position.y = 0.35;
        shrine.add(ped);

        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.95, 0),
          new THREE.MeshStandardMaterial({
            color: 0x38e8ff,
            emissive: 0x00b4d8,
            emissiveIntensity: 1.6,
            flatShading: true
          })
        );
        crystal.scale.set(0.85, 1.45, 0.85);
        crystal.position.y = 2.05;
        shrine.add(crystal);

        floeGroup.add(shrine);
        this.decorations.push({ mesh: crystal, baseY: 2.05, phase: 0, amp: 0.32 });
      }

      this.group.add(floeGroup);

      this._registerWalkableSolid({
        x: slot.x,
        topY: floeTopY,
        z: slot.z,
        w,
        h: h + 0.8,
        d,
        surface: 'ice',
        mesh: topSlab
      });
    });

    // 3. Corona di montagne piramidali/coniche bianco-azzurre con cime innevate [68..90]
    const mountainSlots = this._generatePerimeterSlots(bounds, 22, 68, 90, rng);
    mountainSlots.forEach((slot, idx) => {
      const mHeight = 26 + rng() * 24;
      const mRadius = 13 + rng() * 9;
      const usePyramid = idx % 2 === 0;
      const geo = usePyramid ? mtnPyramidGeo : mtnConeGeo;

      const mGroup = new THREE.Group();
      mGroup.position.set(slot.x, seaY - 0.5, slot.z);
      mGroup.rotation.y = rng() * Math.PI * 2;

      const body = new THREE.Mesh(geo, idx % 3 === 0 ? mountainLightMat : mountainBlueMat);
      body.scale.set(mRadius, mHeight, mRadius);
      body.position.y = mHeight * 0.5;
      mGroup.add(body);

      // Cima innevata sovrapposta sulla parte superiore
      const snowRatio = 0.36 + rng() * 0.1;
      const snowCap = new THREE.Mesh(geo, snowPeakMat);
      snowCap.scale.set(mRadius * (snowRatio + 0.03), mHeight * snowRatio, mRadius * (snowRatio + 0.03));
      snowCap.position.y = mHeight * (1 - snowRatio * 0.5) + 0.08;
      mGroup.add(snowCap);

      this.group.add(mGroup);
    });

    return lowestWalkableY;
  }

  // ---------------------------------------------------------------------------
  // MONDO 3 — VULCANI
  // ---------------------------------------------------------------------------
  _buildWorld3Volcanoes(bounds, baseRefY, rng) {
    const basaltDarkMat = new THREE.MeshStandardMaterial({ color: 0x241b22, roughness: 0.94, flatShading: true });
    const basaltMidMat = new THREE.MeshStandardMaterial({ color: 0x382830, roughness: 0.9, flatShading: true });
    const ashRockMat = new THREE.MeshStandardMaterial({ color: 0x4d363d, roughness: 0.88, flatShading: true });
    const lavaMouthMat = new THREE.MeshStandardMaterial({
      color: 0xff9e2c,
      emissive: 0xff3d00,
      emissiveIntensity: 2.1,
      roughness: 0.25,
      flatShading: true
    });
    const lavaStreamMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xe62e00,
      emissiveIntensity: 1.75,
      roughness: 0.3,
      flatShading: true
    });

    // Geometrie condivise
    const terraceCylinderGeo = new THREE.CylinderGeometry(1, 1.22, 1, 7);
    const terraceDeckGeo = new THREE.BoxGeometry(1, 1, 1);
    const volcanoConeGeo = new THREE.CylinderGeometry(0.24, 1.0, 1.0, 8);
    const craterMouthGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.14, 8);
    const lavaStreamGeo = new THREE.BoxGeometry(0.09, 1.02, 0.09);
    const rockShardGeo = new THREE.DodecahedronGeometry(1.0, 0);

    let lowestWalkableY = Infinity;

    // 1. Terrazze rocciose scure camminabili nell'anello [45..64]
    const terraceSlots = this._generatePerimeterSlots(bounds, 16, 45, 64, rng);
    const farthestTerrace = this._findFarthestSlot(terraceSlots, bounds);

    terraceSlots.forEach((slot, idx) => {
      const topY = baseRefY - (9.0 + rng() * 8.0);
      const radius = 8.5 + rng() * 4.5;
      const height = 14 + rng() * 5;
      const deckW = radius * 1.36;
      const deckD = radius * 1.36;
      const deckH = 0.9;

      const tGroup = new THREE.Group();
      tGroup.position.set(slot.x, topY, slot.z);

      const base = new THREE.Mesh(terraceCylinderGeo, basaltDarkMat);
      base.scale.set(radius * 1.12, height, radius * 1.12);
      base.position.y = -height * 0.5 - 0.3;
      tGroup.add(base);

      const deck = new THREE.Mesh(terraceDeckGeo, idx % 2 === 0 ? basaltMidMat : ashRockMat);
      deck.scale.set(deckW, deckH, deckD);
      deck.position.y = -deckH * 0.5;
      deck.receiveShadow = true;
      tGroup.add(deck);

      // Massi vulcanici ai margini
      for (let r = 0; r < 2; r++) {
        const ang = rng() * Math.PI * 2;
        const shard = new THREE.Mesh(rockShardGeo, basaltDarkMat);
        shard.position.set(Math.cos(ang) * radius * 0.52, 0.55, Math.sin(ang) * radius * 0.52);
        shard.scale.set(0.9 + rng() * 0.6, 1.1 + rng() * 0.7, 0.9 + rng() * 0.5);
        shard.rotation.set(rng(), rng(), rng());
        tGroup.add(shard);
      }

      // Easter Egg sulla terrazza vulcanica più lontana: Altare della Fiamma Primordiale
      if (slot === farthestTerrace) {
        const altar = new THREE.Group();
        const plinth = new THREE.Mesh(terraceCylinderGeo, basaltDarkMat);
        plinth.scale.set(1.5, 0.8, 1.5);
        plinth.position.y = 0.4;
        altar.add(plinth);

        const emberCore = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.85, 0),
          lavaMouthMat
        );
        emberCore.scale.set(0.9, 1.4, 0.9);
        emberCore.position.y = 1.95;
        altar.add(emberCore);

        tGroup.add(altar);
        this.decorations.push({ mesh: emberCore, baseY: 1.95, phase: 0.4, amp: 0.28 });
      }

      this.group.add(tGroup);

      this._registerWalkableSolid({
        x: slot.x,
        topY,
        z: slot.z,
        w: deckW,
        h: deckH + 1.0,
        d: deckD,
        surface: 'normal',
        mesh: deck
      });

      if (topY < lowestWalkableY) lowestWalkableY = topY;
    });

    // 2. Coni vulcanici con bocche incandescenti e strisce di lava [62..90]
    const volcanoSlots = this._generatePerimeterSlots(bounds, 18, 62, 90, rng);
    volcanoSlots.forEach((slot, idx) => {
      const vHeight = 16 + rng() * 20;
      const vRadius = 11 + rng() * 8;
      const baseY = baseRefY - 17;

      const vGroup = new THREE.Group();
      vGroup.position.set(slot.x, baseY, slot.z);
      vGroup.rotation.y = rng() * Math.PI * 2;

      const cone = new THREE.Mesh(volcanoConeGeo, idx % 2 === 0 ? basaltDarkMat : basaltMidMat);
      cone.scale.set(vRadius, vHeight, vRadius);
      cone.position.y = vHeight * 0.5;
      vGroup.add(cone);

      // Bocca craterica incandescente sulla sommità
      const mouth = new THREE.Mesh(craterMouthGeo, lavaMouthMat);
      mouth.scale.set(vRadius, 1, vRadius);
      mouth.position.y = vHeight + 0.02;
      vGroup.add(mouth);

      // Strisce di lava stilizzate lungo i pendii del cono
      const stripCount = 2 + (idx % 3);
      const slopeLen = Math.hypot(vRadius * 0.76, vHeight);
      const slopeTilt = Math.atan2(vRadius * 0.76, vHeight);

      for (let s = 0; s < stripCount; s++) {
        const sAng = (s / stripCount) * Math.PI * 2 + rng() * 0.5;
        const arm = new THREE.Group();
        arm.rotation.y = sAng;

        const strip = new THREE.Mesh(lavaStreamGeo, lavaStreamMat);
        strip.scale.set(vRadius * 0.85, slopeLen, vRadius * 0.85);
        strip.position.set(0, vHeight * 0.5, vRadius * 0.61);
        strip.rotation.x = -slopeTilt;
        arm.add(strip);

        vGroup.add(arm);
      }

      this.group.add(vGroup);
    });

    return lowestWalkableY;
  }

  // ---------------------------------------------------------------------------
  // MONDO 4 — VILLAGGIO AL TRAMONTO
  // ---------------------------------------------------------------------------
  _buildWorld4SunsetVillage(bounds, baseRefY, rng) {
    const hillPurpleMat = new THREE.MeshStandardMaterial({ color: 0x5b3769, roughness: 0.88, flatShading: true });
    const hillWarmMat = new THREE.MeshStandardMaterial({ color: 0x7d486e, roughness: 0.85, flatShading: true });
    const pastelWalls = [
      new THREE.MeshStandardMaterial({ color: 0xf6d6bd, roughness: 0.8, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0xf2b5b0, roughness: 0.8, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0xd8c7eb, roughness: 0.8, flatShading: true })
    ];
    const roofTerracottaMat = new THREE.MeshStandardMaterial({ color: 0xc85548, roughness: 0.78, flatShading: true });
    const roofPlumMat = new THREE.MeshStandardMaterial({ color: 0x6d3b6e, roughness: 0.78, flatShading: true });
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffdf6b,
      emissive: 0xffa62b,
      emissiveIntensity: 1.65,
      roughness: 0.2
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.86, flatShading: true });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.72, flatShading: true });

    // Geometrie condivise
    const hillCylinderGeo = new THREE.CylinderGeometry(1, 1.24, 1, 8);
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const prismRoofGeo = new THREE.CylinderGeometry(0.02, 0.78, 1, 4);
    const coneRoofGeo = new THREE.ConeGeometry(0.74, 1, 6);
    const windowGeo = new THREE.BoxGeometry(0.32, 0.38, 0.08);
    const postGeo = new THREE.CylinderGeometry(0.14, 0.16, 1, 6);

    const slots = this._generatePerimeterSlots(bounds, 22, 46, 88, rng);
    const farthestSlot = this._findFarthestSlot(slots, bounds);

    let lowestWalkableY = Infinity;

    slots.forEach((slot, idx) => {
      const topY = baseRefY - (8.5 + rng() * 8.5);
      const radius = 9.0 + rng() * 4.5;
      const height = 14 + rng() * 6;
      const deckW = radius * 1.36;
      const deckD = radius * 1.36;
      const deckH = 0.85;

      const vGroup = new THREE.Group();
      vGroup.position.set(slot.x, topY, slot.z);

      const hillBase = new THREE.Mesh(hillCylinderGeo, idx % 2 === 0 ? hillPurpleMat : hillWarmMat);
      hillBase.scale.set(radius * 1.12, height, radius * 1.12);
      hillBase.position.y = -height * 0.5 - 0.3;
      vGroup.add(hillBase);

      const terrace = new THREE.Mesh(boxGeo, idx % 2 === 0 ? hillWarmMat : hillPurpleMat);
      terrace.scale.set(deckW, deckH, deckD);
      terrace.position.y = -deckH * 0.5;
      terrace.receiveShadow = true;
      vGroup.add(terrace);

      // Terrazza principale camminabile
      this._registerWalkableSolid({
        x: slot.x,
        topY,
        z: slot.z,
        w: deckW,
        h: deckH + 1.0,
        d: deckD,
        surface: 'normal',
        mesh: terrace
      });
      if (topY < lowestWalkableY) lowestWalkableY = topY;

      // Casette low-poly (cubi color pastello + tetti a prisma o cono + finestre giallo caldo)
      const houseCount = 1 + (idx % 2);
      for (let hIdx = 0; hIdx < houseCount; hIdx++) {
        const hx = (hIdx === 0 ? -1 : 1) * (deckW * 0.24);
        const hz = ((idx + hIdx) % 2 === 0 ? -1 : 1) * (deckD * 0.2);
        const hw = 2.6 + rng() * 1.1;
        const hh = 2.2 + rng() * 1.0;
        const hd = 2.6 + rng() * 1.1;

        const cottage = new THREE.Group();
        cottage.position.set(hx, 0, hz);

        const wallMat = pastelWalls[(idx + hIdx) % pastelWalls.length];
        const body = new THREE.Mesh(boxGeo, wallMat);
        body.scale.set(hw, hh, hd);
        body.position.y = hh * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        cottage.add(body);

        const useCone = (idx + hIdx) % 2 === 1;
        const roofH = 1.45 + rng() * 0.5;
        const roof = new THREE.Mesh(
          useCone ? coneRoofGeo : prismRoofGeo,
          (idx + hIdx) % 2 === 0 ? roofTerracottaMat : roofPlumMat
        );
        roof.scale.set(hw * 1.14, roofH, hd * 1.14);
        if (!useCone) roof.rotation.y = Math.PI / 4;
        roof.position.y = hh + roofH * 0.5;
        roof.castShadow = true;
        cottage.add(roof);

        // Finestre giallo caldo
        const winFront = new THREE.Mesh(windowGeo, windowGlowMat);
        winFront.position.set(0, hh * 0.55, hd * 0.5 + 0.02);
        cottage.add(winFront);

        const winSide = new THREE.Mesh(windowGeo, windowGlowMat);
        winSide.rotation.y = Math.PI / 2;
        winSide.position.set(hw * 0.5 + 0.02, hh * 0.55, 0);
        cottage.add(winSide);

        vGroup.add(cottage);

        // Registra anche il corpo/tetto basso della casetta come piattaforma saltabile
        this._registerWalkableSolid({
          x: slot.x + hx,
          topY: topY + hh,
          z: slot.z + hz,
          w: hw,
          h: hh,
          d: hd,
          surface: 'normal',
          mesh: body
        });
      }

      // Piccole torri / mulini a vento (ogni 4 colline)
      if (idx % 4 === 0) {
        const tx = deckW * 0.25;
        const tz = -deckD * 0.24;
        const towerH = 4.6;
        const tower = new THREE.Group();
        tower.position.set(tx, 0, tz);

        const shaft = new THREE.Mesh(hillCylinderGeo, pastelWalls[0]);
        shaft.scale.set(1.15, towerH, 1.15);
        shaft.position.y = towerH * 0.5;
        shaft.castShadow = true;
        tower.add(shaft);

        const cap = new THREE.Mesh(coneRoofGeo, roofTerracottaMat);
        cap.scale.set(1.75, 1.8, 1.75);
        cap.position.y = towerH + 0.9;
        tower.add(cap);

        // Pale del mulino rotanti
        const rotor = new THREE.Group();
        rotor.position.set(0, towerH * 0.78, 1.15);
        for (let b = 0; b < 4; b++) {
          const blade = new THREE.Mesh(boxGeo, sailMat);
          blade.scale.set(0.32, 2.2, 0.08);
          blade.position.set(
            Math.cos((b * Math.PI) / 2) * 1.1,
            Math.sin((b * Math.PI) / 2) * 1.1,
            0
          );
          blade.rotation.z = (b * Math.PI) / 2 + Math.PI / 2;
          rotor.add(blade);
        }
        tower.add(rotor);
        vGroup.add(tower);
      }

      // Pontili in legno sporgenti verso l'interno dell'anello (camminabili!)
      if (idx % 3 === 1) {
        const dirToCenter = new THREE.Vector2(bounds.centerX - slot.x, bounds.centerZ - slot.z).normalize();
        const pierLen = 5.5;
        const pierW = 2.6;
        const px = dirToCenter.x * (deckW * 0.5 + pierLen * 0.42);
        const pz = dirToCenter.y * (deckD * 0.5 + pierLen * 0.42);
        const pierY = topY - 0.15;

        const pierGroup = new THREE.Group();
        pierGroup.position.set(px, -0.15, pz);

        const deck = new THREE.Mesh(boxGeo, woodMat);
        deck.scale.set(pierW, 0.32, pierLen);
        deck.position.y = -0.16;
        deck.receiveShadow = true;
        pierGroup.add(deck);

        [
          [-pierW * 0.4, -pierLen * 0.35],
          [pierW * 0.4, -pierLen * 0.35],
          [-pierW * 0.4, pierLen * 0.35],
          [pierW * 0.4, pierLen * 0.35]
        ].forEach(([lx, lz]) => {
          const post = new THREE.Mesh(postGeo, woodMat);
          post.scale.set(1, 3.2, 1);
          post.position.set(lx, -1.7, lz);
          pierGroup.add(post);
        });

        vGroup.add(pierGroup);

        this._registerWalkableSolid({
          x: slot.x + px,
          topY: pierY,
          z: slot.z + pz,
          w: pierW,
          h: 0.4,
          d: pierLen,
          surface: 'normal',
          mesh: deck
        });
      }

      // Easter Egg sul villaggio più lontano: Lanterna del Crepuscolo
      if (slot === farthestSlot) {
        const shrine = new THREE.Group();
        const base = new THREE.Mesh(boxGeo, woodMat);
        base.scale.set(1.8, 0.4, 1.8);
        base.position.y = 0.2;
        shrine.add(base);

        const lantern = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.75, 0),
          windowGlowMat
        );
        lantern.position.y = 1.65;
        shrine.add(lantern);

        vGroup.add(shrine);
        this.decorations.push({ mesh: lantern, baseY: 1.65, phase: 0.2, amp: 0.24 });
      }

      this.group.add(vGroup);
    });

    return lowestWalkableY;
  }

  // ---------------------------------------------------------------------------
  // MONDO 5 — ISOLE IN CIELO
  // ---------------------------------------------------------------------------
  _buildWorld5SkyIslands(bounds, baseRefY, rng) {
    const skyRockMat = new THREE.MeshStandardMaterial({ color: 0x6b728e, roughness: 0.88, flatShading: true });
    const skyRockDarkMat = new THREE.MeshStandardMaterial({ color: 0x4a5068, roughness: 0.9, flatShading: true });
    const meadowTopMat = new THREE.MeshStandardMaterial({ color: 0x67c97a, roughness: 0.82, flatShading: true });
    const marbleTopMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.45, metalness: 0.1, flatShading: true });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
      metalness: 0.72,
      roughness: 0.25,
      flatShading: true
    });
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf7,
      emissive: 0xffe8a3,
      emissiveIntensity: 0.15,
      roughness: 0.95,
      flatShading: true
    });

    // Geometrie condivise
    const invConeGeo = new THREE.ConeGeometry(1, 1, 6);
    invConeGeo.rotateX(Math.PI);
    const islandDeckGeo = new THREE.BoxGeometry(1, 1, 1);
    const columnGeo = new THREE.CylinderGeometry(0.28, 0.34, 1, 8);
    const capBlockGeo = new THREE.BoxGeometry(0.9, 0.24, 0.9);
    const templeRoofGeo = new THREE.ConeGeometry(0.84, 1, 4);

    const innerSlots = this._generatePerimeterSlots(bounds, 12, 46, 62, rng);
    const outerSlots = this._generatePerimeterSlots(bounds, 12, 65, 90, rng);
    const allSlots = [...innerSlots, ...outerSlots];
    const farthestSlot = this._findFarthestSlot(outerSlots, bounds);

    let lowestWalkableY = Infinity;

    allSlots.forEach((slot, idx) => {
      const isOuter = idx >= innerSlots.length;
      const topY = baseRefY - (8.0 + rng() * 9.5); // 8–17.5 unità sotto le piattaforme principali
      const deckW = (isOuter ? 11.5 : 9.5) + rng() * 4.5;
      const deckD = (isOuter ? 11.5 : 9.5) + rng() * 4.5;
      const deckH = 0.85;
      const coneDepth = (isOuter ? 12 : 8.5) + rng() * 5;
      const isMarble = idx % 2 === 1;

      const islandGroup = new THREE.Group();
      islandGroup.position.set(slot.x, topY, slot.z);

      // Base rocciosa a cono rovesciato
      const rockCone = new THREE.Mesh(invConeGeo, idx % 2 === 0 ? skyRockMat : skyRockDarkMat);
      rockCone.scale.set(deckW * 0.66, coneDepth, deckD * 0.66);
      rockCone.position.y = -deckH - coneDepth * 0.5 + 0.1;
      islandGroup.add(rockCone);

      // Sommità camminabile in prato o marmo bianco
      const topDeck = new THREE.Mesh(islandDeckGeo, isMarble ? marbleTopMat : meadowTopMat);
      topDeck.scale.set(deckW, deckH, deckD);
      topDeck.position.y = -deckH * 0.5;
      topDeck.receiveShadow = true;
      islandGroup.add(topDeck);

      if (isMarble) {
        const trim = new THREE.Mesh(islandDeckGeo, goldTrimMat);
        trim.scale.set(deckW + 0.2, 0.16, deckD + 0.2);
        trim.position.y = -deckH * 0.5;
        islandGroup.add(trim);
      }

      // Tempietto minimalista oppure colonne spezzate
      if (idx % 3 === 0) {
        const temple = new THREE.Group();
        const tx = -deckW * 0.22;
        const tz = -deckD * 0.22;
        temple.position.set(tx, 0, tz);

        const pH = 3.2;
        const pOff = 1.35;
        [
          [-pOff, -pOff],
          [pOff, -pOff],
          [-pOff, pOff],
          [pOff, pOff]
        ].forEach(([px, pz]) => {
          const col = new THREE.Mesh(columnGeo, marbleTopMat);
          col.scale.set(1, pH, 1);
          col.position.set(px, pH * 0.5, pz);
          col.castShadow = true;
          temple.add(col);
        });

        const roof = new THREE.Mesh(templeRoofGeo, goldTrimMat);
        roof.scale.set(3.8, 1.5, 3.8);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = pH + 0.75;
        temple.add(roof);

        islandGroup.add(temple);
      } else {
        // Colonne spezzate decorative ai margini
        const colCount = 2 + (idx % 3);
        for (let c = 0; c < colCount; c++) {
          const ang = (c / colCount) * Math.PI * 2 + 0.4;
          const cx = Math.cos(ang) * (deckW * 0.36);
          const cz = Math.sin(ang) * (deckD * 0.36);
          const ch = 1.4 + rng() * 2.2;

          const col = new THREE.Mesh(columnGeo, marbleTopMat);
          col.scale.set(1, ch, 1);
          col.position.set(cx, ch * 0.5, cz);
          col.castShadow = true;
          islandGroup.add(col);

          const basePlinth = new THREE.Mesh(capBlockGeo, marbleTopMat);
          basePlinth.position.set(cx, 0.12, cz);
          islandGroup.add(basePlinth);
        }
      }

      // Easter Egg sull'isola sospesa più lontana: Altare Solare del Firmamento
      if (slot === farthestSlot) {
        const altar = new THREE.Group();
        const dais = new THREE.Mesh(islandDeckGeo, marbleTopMat);
        dais.scale.set(2.4, 0.45, 2.4);
        dais.position.y = 0.225;
        altar.add(dais);

        const sunCrystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.95, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfff3b0,
            emissive: 0xffb703,
            emissiveIntensity: 1.8,
            flatShading: true
          })
        );
        sunCrystal.position.y = 1.95;
        altar.add(sunCrystal);

        islandGroup.add(altar);
        this.decorations.push({ mesh: sunCrystal, baseY: 1.95, phase: 0, amp: 0.3 });
      }

      this.group.add(islandGroup);

      this._registerWalkableSolid({
        x: slot.x,
        topY,
        z: slot.z,
        w: deckW,
        h: deckH + 1.0,
        d: deckD,
        surface: 'normal',
        mesh: topDeck
      });

      if (topY < lowestWalkableY) lowestWalkableY = topY;
    });

    // Nuvole a blocchi nell'anello celeste [52..90]
    const cloudSlots = this._generatePerimeterSlots(bounds, 24, 52, 90, rng);
    cloudSlots.forEach((slot, idx) => {
      const cy = baseRefY - 4 + (rng() * 18 - 6);
      const cloudGroup = new THREE.Group();
      cloudGroup.position.set(slot.x, cy, slot.z);

      const puffs = 3 + (idx % 3);
      for (let p = 0; p < puffs; p++) {
        const block = new THREE.Mesh(islandDeckGeo, cloudMat);
        block.scale.set(4.2 + p * 1.1, 1.4 + (p % 2) * 0.55, 3.2);
        block.position.set((p - 1.5) * 2.2, (p % 2) * 0.45, (p % 2) * 0.7);
        cloudGroup.add(block);
      }

      this.group.add(cloudGroup);
      this.decorations.push({
        mesh: cloudGroup,
        baseY: cy,
        phase: idx * 0.7,
        amp: 0.45,
        driftX: 0.35,
        minWrapX: bounds.centerX - 110,
        maxWrapX: bounds.centerX + 110
      });
    });

    return lowestWalkableY;
  }

  // ===========================================================================
  // COSTRUTTORI MODULARI PER CRATERI, PORTALI E PIATTAFORME D'ECLISSI
  // ===========================================================================

  _addCrater(cr, idx = 0, isBossTemp = false) {
    const craterRockMat = new THREE.MeshStandardMaterial({
      color: 0x2b1d24,
      roughness: 0.92,
      metalness: 0.12
    });
    const lavaOrbMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff3d00,
      emissiveIntensity: 2.0,
      roughness: 0.25
    });

    const dirMap = {
      up: new THREE.Vector3(0, 1, 0),
      left: new THREE.Vector3(-1, 0, 0),
      right: new THREE.Vector3(1, 0, 0),
      forward: new THREE.Vector3(0, 0, -1),
      back: new THREE.Vector3(0, 0, 1)
    };

    const [x, y, z] = cr.pos;
    const dir = Array.isArray(cr.dir)
      ? new THREE.Vector3(...cr.dir).normalize()
      : (dirMap[cr.dir || 'up'] || dirMap.up).clone();

    const isVertical = dir.y > 0.7;
    const range = cr.range ?? cr.height ?? (isVertical ? 5.2 : 6.5);
    const interval = cr.interval ?? 3.4;
    const warning = cr.warning ?? 1.15;
    const duration = cr.duration ?? 0.95;
    const basePhase = cr.phase ?? idx * 0.7;
    const phase = isBossTemp ? basePhase - this.time : basePhase;

    const crGroup = new THREE.Group();
    const muzzlePos = new THREE.Vector3(x, y, z);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xff6a1a,
      emissive: 0xff2a00,
      emissiveIntensity: 0.8,
      roughness: 0.3
    });

    let magmaCore;

    if (isVertical) {
      crGroup.position.set(x, y, z);

      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.96, 0.46, 10),
        craterRockMat
      );
      cone.position.y = 0.23;
      cone.castShadow = true;
      cone.receiveShadow = true;
      crGroup.add(cone);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.09, 8, 14),
        craterRockMat
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.45;
      crGroup.add(rim);

      magmaCore = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), coreMat);
      magmaCore.scale.set(1, 0.35, 1);
      magmaCore.position.y = 0.38;
      crGroup.add(magmaCore);

      muzzlePos.set(x, y + 0.45, z);
    } else {
      const mountX = x + dir.x * 0.42;
      const mountY = y + 0.15;
      const mountZ = z + dir.z * 0.42;
      crGroup.position.set(mountX, mountY, mountZ);

      const yaw = Math.atan2(dir.x, dir.z);
      crGroup.rotation.y = yaw;

      const bracket = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.05, 0.85),
        craterRockMat
      );
      bracket.position.y = -0.15;
      bracket.castShadow = true;
      crGroup.add(bracket);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.68, 0.72, 4),
        craterRockMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.72;
      roof.castShadow = true;
      crGroup.add(roof);

      const nozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.48, 0.48, 10),
        craterRockMat
      );
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(0, 0.25, 0.46);
      nozzle.castShadow = true;
      crGroup.add(nozzle);

      magmaCore = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), coreMat);
      magmaCore.position.set(0, 0.25, 0.56);
      crGroup.add(magmaCore);

      muzzlePos.set(
        mountX + dir.x * 0.65,
        mountY + 0.25,
        mountZ + dir.z * 0.65
      );
    }

    const streamGroup = new THREE.Group();
    streamGroup.position.copy(muzzlePos);
    streamGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    streamGroup.visible = false;

    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.34, 1, 10),
      lavaOrbMat
    );
    beamMesh.position.y = 0.5;
    streamGroup.add(beamMesh);

    const orbs = [];
    const orbGeo = new THREE.DodecahedronGeometry(0.32, 0);
    for (let k = 0; k < 4; k++) {
      const orb = new THREE.Mesh(orbGeo, lavaOrbMat);
      streamGroup.add(orb);
      orbs.push(orb);
    }

    this.group.add(crGroup);
    this.group.add(streamGroup);

    this.craters.push({
      mesh: crGroup,
      baseMeshPos: crGroup.position.clone(),
      magmaCore,
      streamGroup,
      beamMesh,
      orbs,
      muzzlePos,
      dir,
      isVertical,
      range,
      interval,
      warning,
      duration,
      phase,
      activeLength: 0,
      isErupting: false,
      smokeAcc: 0,
      isBossTemp
    });
  }

  _addShadowPortal(sp, idx = 0, isBossTemp = false) {
    const buildPortalNode = (nodeCfg, pairColor) => {
      const [x, y, z] = nodeCfg.pos;
      const nArr = nodeCfg.normal ?? [0, 1, 0];
      const normal = new THREE.Vector3(...nArr).normalize();
      const radius = nodeCfg.radius ?? 1.35;

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(x, y, z).addScaledVector(normal, 0.04);
      nodeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const pool = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.92, radius, 0.08, 24),
        new THREE.MeshBasicMaterial({ color: 0x0b0514 })
      );
      nodeGroup.add(pool);

      const runeRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.95, 0.09, 10, 28),
        new THREE.MeshStandardMaterial({
          color: pairColor,
          emissive: pairColor,
          emissiveIntensity: 1.8,
          roughness: 0.2
        })
      );
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.y = 0.05;
      nodeGroup.add(runeRing);

      const glyphs = [];
      const glyphGeo = new THREE.OctahedronGeometry(0.16, 0);
      const glyphMat = new THREE.MeshBasicMaterial({ color: pairColor });
      for (let g = 0; g < 4; g++) {
        const gl = new THREE.Mesh(glyphGeo, glyphMat);
        nodeGroup.add(gl);
        glyphs.push(gl);
      }

      this.group.add(nodeGroup);
      return {
        mesh: nodeGroup,
        runeRing,
        glyphs,
        pos: new THREE.Vector3(x, y, z),
        normal,
        radius
      };
    };

    const pairColor = sp.color ?? (idx % 2 === 0 ? 0xa855f7 : 0x38bdf8);
    const nodeA = buildPortalNode(sp.a, pairColor);
    const nodeB = buildPortalNode(sp.b, pairColor);
    this.shadowPortals.push({
      a: nodeA,
      b: nodeB,
      color: pairColor,
      boost: sp.boost ?? 1.0,
      particleAcc: idx * 0.14,
      isBossTemp
    });
  }

  _addEclipsePlatform(ep, isBossTemp = false) {
    const [w, h, d] = ep.size;
    const [x, topY, z] = ep.pos;
    const centerY = topY - h / 2;

    const platGroup = new THREE.Group();
    platGroup.position.set(x, centerY, z);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x24133d,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.94,
      roughness: 0.35
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.95
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    base.castShadow = true;
    base.receiveShadow = true;
    platGroup.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.2, d + 0.14), rimMat);
    cap.position.y = h / 2 - 0.08;
    platGroup.add(cap);

    this.group.add(platGroup);

    const solidObj = {
      mesh: platGroup,
      basePos: new THREE.Vector3(x, centerY, z),
      size: new THREE.Vector3(w, h, d),
      move: ep.move || null,
      surface: this.activeMutator === 'ice' ? 'ice' : 'normal',
      disabled: false,
      isBossTemp,
      delta: new THREE.Vector3(),
      box: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
    };
    this._updateSolidBox(solidObj);
    this.solids.push(solidObj);

    this.eclipsePlatforms.push({
      solid: solidObj,
      bodyMat,
      rimMat,
      litGrace: 0
    });
  }

  _addTwilightBeam(tb, isBossTemp = false) {
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x161224, roughness: 0.7, metalness: 0.3 });
    const sunOrbMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9f1c,
      emissiveIntensity: 2.0
    });

    const [bx, by, bz] = tb.pos;
    const radius = tb.radius ?? 26;
    const angleWidth = tb.angleWidth ?? 0.62;
    const speed = tb.speed ?? 0.7;
    const basePhase = tb.phase ?? 0;
    const phase = isBossTemp ? basePhase - this.time * speed : basePhase;

    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(bx, by, bz);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 3.2, 8), towerMat);
    pillar.position.y = 1.6;
    pillar.castShadow = true;
    beaconGroup.add(pillar);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), sunOrbMat);
    orb.position.y = 3.7;
    beaconGroup.add(orb);

    const beamPivot = new THREE.Group();
    beamPivot.position.y = 2.4;

    const coneRadius = Math.tan(angleWidth * 0.5) * radius;
    const coneGeo = new THREE.ConeGeometry(coneRadius, radius, 18, 1, true);
    coneGeo.translate(0, -radius * 0.5, 0);
    coneGeo.rotateX(-Math.PI / 2);

    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffb84d,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const coneMesh = new THREE.Mesh(coneGeo, coneMat);
    beamPivot.add(coneMesh);
    beaconGroup.add(beamPivot);

    this.group.add(beaconGroup);

    this.twilightBeams.push({
      mesh: beaconGroup,
      pos: new THREE.Vector3(bx, by, bz),
      beamPivot,
      orb,
      radius,
      angleWidth,
      speed,
      phase,
      minY: tb.minY ?? by - 12,
      maxY: tb.maxY ?? by + 22,
      isBossTemp
    });
  }

  _addUpdraft(ud, idx = 0, isBossTemp = false) {
    const baseRingMat = new THREE.MeshStandardMaterial({
      color: 0xffdf73,
      emissive: 0xffb703,
      emissiveIntensity: 1.5,
      roughness: 0.25
    });

    const [x, baseY, z] = ud.pos;
    const radius = ud.radius ?? 2.5;
    const height = ud.height ?? 14;
    const force = ud.force ?? 56;
    const maxSpeed = ud.maxSpeed ?? 15.0;

    const udGroup = new THREE.Group();
    udGroup.position.set(x, baseY, z);

    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.88, 0.08, 8, 28),
      baseRingMat
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.08;
    udGroup.add(baseRing);

    const colMat = new THREE.MeshBasicMaterial({
      color: 0xffe89e,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.92, radius * 0.82, height, 20, 1, true),
      colMat
    );
    column.position.y = height * 0.5;
    udGroup.add(column);

    const windRings = [];
    for (let r = 0; r < 4; r++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: r % 2 === 0 ? 0xfff3b0 : 0x72efdd,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      });
      const wRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.045, 6, 24), rMat);
      wRing.rotation.x = Math.PI / 2;
      udGroup.add(wRing);
      windRings.push({ mesh: wRing, mat: rMat, offset: r / 4 });
    }

    this.group.add(udGroup);

    this.updrafts.push({
      mesh: udGroup,
      basePos: new THREE.Vector3(x, baseY, z),
      pos: new THREE.Vector3(x, baseY, z),
      move: ud.move || null,
      radius,
      height,
      force,
      maxSpeed,
      windRings,
      particleAcc: idx * 0.07,
      isBossTemp
    });
  }

  _addSolarRing(sr, idx = 0, isBossTemp = false) {
    const goldRingMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9f1c,
      emissiveIntensity: 1.5,
      metalness: 0.75,
      roughness: 0.2
    });
    const coreRingMat = new THREE.MeshStandardMaterial({
      color: 0x72efdd,
      emissive: 0x38e8ff,
      emissiveIntensity: 1.9,
      roughness: 0.15
    });

    const [x, y, z] = sr.pos;
    const dirArr = sr.dir ?? [0, 0.25, -1];
    const dir = new THREE.Vector3(...dirArr).normalize();
    const radius = sr.radius ?? 2.25;
    const rawSpeed = sr.speed ?? 27.5;
    const speed = sr.exactSpeed ? rawSpeed : rawSpeed * 0.68;
    const dashMultiplier = sr.dashMultiplier ?? 1.22;

    const ringGroup = new THREE.Group();
    ringGroup.position.set(x, y, z);
    ringGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);

    const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.15, 12, 32), goldRingMat);
    ringGroup.add(outerTorus);

    const innerTorus = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.07, 10, 28), coreRingMat);
    ringGroup.add(innerTorus);

    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.74, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffea9f,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    ringGroup.add(portalDisc);

    this.group.add(ringGroup);

    this.solarRings.push({
      mesh: ringGroup,
      outerTorus,
      innerTorus,
      pos: new THREE.Vector3(x, y, z),
      dir,
      radius,
      speed,
      dashMultiplier,
      cooldown: 0,
      pulseAnim: 0,
      phase: idx * 0.9,
      isBossTemp
    });
  }

  _addDawnBell(db, isBossTemp = false) {
    const archMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.45, metalness: 0.25 });
    const bellGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xe09f3e,
      emissiveIntensity: 0.75,
      metalness: 0.85,
      roughness: 0.18
    });

    const [bx, by, bz] = db.pos;
    const duration = db.duration ?? 6.5;

    const bellFrame = new THREE.Group();
    bellFrame.position.set(bx, by, bz);

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 0.42), archMat);
    topBeam.position.y = 1.15;
    bellFrame.add(topBeam);

    const sidePillarL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.5, 0.36), archMat);
    sidePillarL.position.set(-1.05, 0.45, 0);
    bellFrame.add(sidePillarL);

    const sidePillarR = sidePillarL.clone();
    sidePillarR.position.x = 1.05;
    bellFrame.add(sidePillarR);

    const bellPivot = new THREE.Group();
    bellPivot.position.y = 0.95;

    const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.82, 1.15, 18, 1, true), bellGoldMat);
    bellBody.position.y = -0.62;
    bellPivot.add(bellBody);

    const clapper = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x72efdd })
    );
    clapper.position.y = -1.25;
    bellPivot.add(clapper);
    bellFrame.add(bellPivot);

    const targetHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.05, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x72efdd, transparent: true, opacity: 0.55 })
    );
    targetHalo.position.y = 0.15;
    bellFrame.add(targetHalo);
    this.group.add(bellFrame);

    let pedestal = null;
    if (db.pedestalPos) {
      const [px, py, pz] = db.pedestalPos;
      const pedGroup = new THREE.Group();
      pedGroup.position.set(px, py, pz);

      const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.34, 8), archMat);
      pedBase.position.y = 0.17;
      pedGroup.add(pedBase);

      const runeCore = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.08, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 1.3 })
      );
      runeCore.rotation.x = Math.PI / 2;
      runeCore.position.y = 0.38;
      pedGroup.add(runeCore);

      this.group.add(pedGroup);
      pedestal = { mesh: pedGroup, pos: new THREE.Vector3(px, py, pz), runeCore };
    }

    const steps = (db.steps ?? []).map((st, sIdx) => {
      const [sw, sh, sd] = st.size ?? [3.2, 0.5, 3.0];
      const [sx, sTopY, sz] = st.pos;
      const sCenterY = sTopY - sh / 2;

      const stepGroup = new THREE.Group();
      stepGroup.position.set(sx, sCenterY, sz);

      const stepMat = new THREE.MeshStandardMaterial({
        color: 0xfff8d6,
        emissive: 0x72efdd,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.12,
        roughness: 0.15
      });
      const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.38 });

      stepGroup.add(new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), stepMat));
      stepGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sw, sh, sd)), edgeMat));
      this.group.add(stepGroup);

      const solidObj = {
        mesh: stepGroup,
        basePos: new THREE.Vector3(sx, sCenterY, sz),
        size: new THREE.Vector3(sw, sh, sd),
        move: st.move || null,
        surface: this.activeMutator === 'ice' ? 'ice' : 'normal',
        disabled: true,
        isBossTemp,
        delta: new THREE.Vector3(),
        box: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
      };
      this._updateSolidBox(solidObj);
      this.solids.push(solidObj);

      return { solid: solidObj, stepMat, edgeMat, delay: sIdx * 0.08, materialized: false };
    });

    this.dawnBells.push({
      mesh: bellFrame,
      pos: new THREE.Vector3(bx, by, bz),
      bellPivot,
      targetHalo,
      pedestal,
      steps,
      duration,
      activeTimer: 0,
      ringAnim: 0,
      cooldown: 0,
      isBossTemp
    });
  }

  _addBossSkySeal(sealCfg) {
    const [x, y, z] = sealCfg.pos;
    const radius = sealCfg.radius ?? 2.0;
    const sealGroup = new THREE.Group();
    sealGroup.position.set(x, y, z);

    const outerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.72, 0.08, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    sealGroup.add(outerHalo);

    const coreCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38e8ff,
        emissive: 0xffb703,
        emissiveIntensity: 1.9,
        roughness: 0.12
      })
    );
    sealGroup.add(coreCrystal);

    this.group.add(sealGroup);
    this.bossSkySeals.push({
      mesh: sealGroup,
      outerHalo,
      coreCrystal,
      pos: new THREE.Vector3(x, y, z),
      radius,
      broken: false
    });
  }

  _spawnBossShockwave(origin, maxRadius = 26, speed = 10.5, color = 0xffd166) {
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1.0, 44),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(origin.x, origin.y + 0.16, origin.z);
    this.group.add(ringMesh);

    this.bossShockwaves.push({
      mesh: ringMesh,
      center: origin.clone(),
      radius: 2.2,
      maxRadius,
      speed
    });
  }

  _spawnBossMeteor(targetPos) {
    const [tx, ty, tz] = targetPos;
    const warnGroup = new THREE.Group();
    warnGroup.position.set(tx, ty + 0.08, tz);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.4, 28),
      new THREE.MeshBasicMaterial({ color: 0xff4e6a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })
    );
    outerRing.rotation.x = -Math.PI / 2;
    warnGroup.add(outerRing);

    const innerDisk = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 24),
      new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
    );
    innerDisk.rotation.x = -Math.PI / 2;
    warnGroup.add(innerDisk);
    this.group.add(warnGroup);

    const meteorMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfff3b0,
        emissive: 0xff6b00,
        emissiveIntensity: 2.4
      })
    );
    meteorMesh.position.set(tx, ty + 28, tz);
    this.group.add(meteorMesh);

    this.bossMeteors.push({
      warnGroup,
      innerDisk,
      meteorMesh,
      target: new THREE.Vector3(tx, ty, tz),
      timer: 1.35
    });
  }

  _disposeObject3D(obj) {
    if (!obj) return;
    this.group.remove(obj);
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
  }

  getActiveEchoConfig(playerPos) {
    if (this.shadowEchoConfig && this.shadowEchoConfig.enabled !== false) {
      return this.shadowEchoConfig;
    }
    for (let i = 0; i < this.shadowEchoZones.length; i++) {
      const z = this.shadowEchoZones[i];
      if (
        playerPos.x >= z.min[0] && playerPos.x <= z.max[0] &&
        playerPos.y >= z.min[1] && playerPos.y <= z.max[1] &&
        playerPos.z >= z.min[2] && playerPos.z <= z.max[2]
      ) {
        return z;
      }
    }
    return null;
  }

  _updateSolidBox(p) {
    if (!p.mesh) return;
    const halfX = p.size.x / 2;
    const halfY = p.size.y / 2;
    const halfZ = p.size.z / 2;
    const pos = p.mesh.position;
    p.box.minX = pos.x - halfX;
    p.box.maxX = pos.x + halfX;
    p.box.minY = pos.y - halfY;
    p.box.maxY = pos.y + halfY;
    p.box.minZ = pos.z - halfZ;
    p.box.maxZ = pos.z + halfZ;
  }

  _segmentIntersectsBoxXZ(ax, az, bx, bz, box, pad = 0) {
    const minX = box.minX - pad;
    const maxX = box.maxX + pad;
    const minZ = box.minZ - pad;
    const maxZ = box.maxZ + pad;

    let t0 = 0;
    let t1 = 1;
    const dx = bx - ax;
    const dz = bz - az;

    const checks = [
      [-dx, ax - minX],
      [dx, maxX - ax],
      [-dz, az - minZ],
      [dz, maxZ - az]
    ];

    for (let i = 0; i < 4; i++) {
      const p = checks[i][0];
      const q = checks[i][1];
      if (Math.abs(p) < 1e-6) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  update(dt, particles = null, player = null, audio = null) {
    this.time += dt;

    // 1. Piattaforme mobili
    for (let i = 0; i < this.solids.length; i++) {
      const p = this.solids[i];
      if (!p.move) continue;
      const prevX = p.mesh.position.x;
      const prevY = p.mesh.position.y;
      const prevZ = p.mesh.position.z;

      const offset = Math.sin(this.time * p.move.speed + (p.move.phase || 0)) * p.move.range;
      p.mesh.position.copy(p.basePos);
      p.mesh.position[p.move.axis] += offset;

      p.delta.set(
        p.mesh.position.x - prevX,
        p.mesh.position.y - prevY,
        p.mesh.position.z - prevZ
      );
      this._updateSolidBox(p);
    }

    // 2. Jump Pad animazione
    for (let i = 0; i < this.jumpPads.length; i++) {
      const pad = this.jumpPads[i];
      pad.ring.position.y = 0.35 + Math.sin(this.time * 4 + i) * 0.08;
      if (pad.bounceAnim > 0) {
        pad.bounceAnim = Math.max(0, pad.bounceAnim - dt * 4.5);
        const s = 1 + Math.sin(pad.bounceAnim * Math.PI) * 0.45;
        pad.plate.scale.set(1, s, 1);
      } else {
        pad.plate.scale.set(1, 1, 1);
      }
    }

    // 3. Pericoli rotanti
    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      hz.angle += hz.speed * dt;
      hz.mesh.rotation.y = hz.angle;
    }

    // 3b. Crateri Lavici
    for (let i = 0; i < this.craters.length; i++) {
      const cr = this.craters[i];
      const cyclePos = (((this.time + cr.phase) % cr.interval) + cr.interval) % cr.interval;
      const warnStart = Math.max(0, cr.interval - cr.warning - cr.duration);
      const eruptStart = Math.max(0, cr.interval - cr.duration);

      cr.mesh.position.copy(cr.baseMeshPos);

      if (cyclePos >= eruptStart) {
        const eruptElapsed = cyclePos - eruptStart;
        const extendFactor = Math.min(1, eruptElapsed / 0.16);
        const retractFactor = eruptElapsed > cr.duration - 0.14
          ? Math.max(0, (cr.duration - eruptElapsed) / 0.14)
          : 1;

        cr.isErupting = true;
        cr.activeLength = cr.range * extendFactor * retractFactor;

        cr.magmaCore.material.color.setHex(0xffe066);
        cr.magmaCore.material.emissive.setHex(0xff7b00);
        cr.magmaCore.material.emissiveIntensity = 2.8;

        cr.streamGroup.visible = cr.activeLength > 0.15;
        cr.beamMesh.scale.set(
          1 + Math.sin(this.time * 32) * 0.14,
          Math.max(0.1, cr.activeLength),
          1 + Math.cos(this.time * 32) * 0.14
        );
        cr.beamMesh.position.y = cr.activeLength * 0.5;

        for (let k = 0; k < cr.orbs.length; k++) {
          const orb = cr.orbs[k];
          const frac = ((this.time * 3.4 + k * 0.25) % 1);
          orb.position.y = frac * cr.activeLength;
          const s = (1.15 - frac * 0.45) * (0.85 + Math.sin(this.time * 25 + k) * 0.2);
          orb.scale.setScalar(Math.max(0.2, s));
          orb.rotation.set(this.time * 6 + k, this.time * 5, 0);
        }

        if (particles) {
          cr.smokeAcc += dt;
          if (cr.smokeAcc >= 0.045) {
            cr.smokeAcc = 0;
            const tipPos = cr.muzzlePos.clone().addScaledVector(cr.dir, cr.activeLength * 0.85);
            particles.spawnBurst(tipPos, 0xff7b1c, 3, 4.5, 0.28, 12);
          }
        }
      } else if (cyclePos >= warnStart) {
        const warnProgress = (cyclePos - warnStart) / Math.max(0.01, cr.warning);
        cr.isErupting = false;
        cr.activeLength = 0;
        cr.streamGroup.visible = false;

        const shake = 0.035 * warnProgress;
        cr.mesh.position.x += (Math.random() - 0.5) * shake;
        cr.mesh.position.z += (Math.random() - 0.5) * shake;

        const pulse = 0.5 + 0.5 * Math.sin(this.time * (14 + warnProgress * 18));
        cr.magmaCore.material.color.setHex(0xffb84d);
        cr.magmaCore.material.emissive.setHex(0xff5500);
        cr.magmaCore.material.emissiveIntensity = 1.2 + warnProgress * 1.6 + pulse * 0.5;

        if (particles) {
          cr.smokeAcc += dt;
          if (cr.smokeAcc >= 0.09) {
            cr.smokeAcc = 0;
            const puffOrigin = cr.muzzlePos.clone().addScaledVector(cr.dir, 0.25);
            particles.spawnBurst(puffOrigin, 0x3b2d2c, 2, 2.6, 0.45, -2.5);
            const sparkPos = cr.muzzlePos.clone().addScaledVector(cr.dir, 0.4 + warnProgress * 0.7);
            particles.spawnBurst(sparkPos, 0xffaa2b, 3, 4.2, 0.3, 6);
          }
        }
      } else {
        cr.isErupting = false;
        cr.activeLength = 0;
        cr.streamGroup.visible = false;
        cr.magmaCore.material.color.setHex(0xff6a1a);
        cr.magmaCore.material.emissive.setHex(0xff2a00);
        cr.magmaCore.material.emissiveIntensity = 0.65 + Math.sin(this.time * 3 + i) * 0.2;
      }
    }

    // 3c. Varchi d'Ombra
    for (let i = 0; i < this.shadowPortals.length; i++) {
      const sp = this.shadowPortals[i];
      [sp.a, sp.b].forEach((node, nIdx) => {
        node.runeRing.rotation.z += dt * (nIdx === 0 ? 1.8 : -1.8);
        for (let g = 0; g < node.glyphs.length; g++) {
          const ang = this.time * 2.4 + (g * Math.PI) / 2;
          const r = node.radius * 1.05;
          node.glyphs[g].position.set(
            Math.cos(ang) * r,
            0.22 + Math.sin(this.time * 4 + g) * 0.08,
            Math.sin(ang) * r
          );
          node.glyphs[g].rotation.y += dt * 3;
        }
      });

      if (particles) {
        sp.particleAcc += dt;
        if (sp.particleAcc >= 0.24) {
          sp.particleAcc = 0;
          const frac = (this.time * 0.9) % 1;
          const linkPos = new THREE.Vector3().lerpVectors(sp.a.pos, sp.b.pos, frac);
          linkPos.y += Math.sin(frac * Math.PI) * 1.5;
          particles.spawnTrail(linkPos, sp.color);
        }
      }

      if (player && player.portalCooldown <= 0) {
        const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.74, player.pos.z);
        const tryTeleport = (src, dst) => {
          const isFloor = src.normal.y > 0.7;
          const hit = isFloor
            ? Math.hypot(player.pos.x - src.pos.x, player.pos.z - src.pos.z) < src.radius &&
              player.pos.y >= src.pos.y - 0.5 &&
              player.pos.y <= src.pos.y + 1.25
            : pCenter.distanceTo(src.pos) < src.radius + 0.42;

          if (!hit) return false;

          const vInto = Math.max(0, -player.vel.dot(src.normal));
          const vTan = player.vel.clone().addScaledVector(src.normal, player.vel.dot(src.normal));
          const totalSpd = player.vel.length();

          if (dst.normal.y > 0.7) {
            player.pos.set(dst.pos.x, dst.pos.y + 0.16, dst.pos.z);
            const launchUp = Math.min(21.5, Math.max(13.0, vInto * 0.68)) * sp.boost;
            player.vel.set(vTan.x * 0.85 * sp.boost, launchUp, vTan.z * 0.85 * sp.boost);
          } else {
            player.pos.set(
              dst.pos.x + dst.normal.x * 0.82,
              dst.pos.y - 0.65,
              dst.pos.z + dst.normal.z * 0.82
            );
            const launchOut = Math.min(21.0, Math.max(13.5, vInto * 0.75, totalSpd * 0.75)) * sp.boost;
            player.vel.set(
              dst.normal.x * launchOut + vTan.x * 0.3,
              Math.max(5.2, vTan.y * 0.5 + 4.4),
              dst.normal.z * launchOut + vTan.z * 0.3
            );
            if (Math.hypot(player.vel.x, player.vel.z) > 0.5) {
              player.facingYaw = Math.atan2(player.vel.x, player.vel.z);
            }
          }

          player.grounded = false;
          player.currentPlatform = null;
          player.isPounding = false;
          player.poundWindup = 0;
          player.visual.rotation.x = 0;
          player.dashTimer = 0;
          player.canDoubleJump = true;
          player.fromJumpPad = true;
          player.portalCooldown = 0.42;
          player.portalMomentumTimer = 0.52;
          player.squash.set(0.68, 1.42, 0.68);

          if (particles) {
            particles.spawnRing(src.pos.clone().addScaledVector(src.normal, 0.2), sp.color, 0.4, 2.5, 0.35);
            particles.spawnRing(dst.pos.clone().addScaledVector(dst.normal, 0.2), sp.color, 0.4, 2.8, 0.4);
            particles.spawnBurst(dst.pos.clone().addScaledVector(dst.normal, 0.5), sp.color, 14, 6, 0.4, 6);
          }
          return true;
        };

        if (!tryTeleport(sp.a, sp.b)) {
          tryTeleport(sp.b, sp.a);
        }
      }
    }

    // 3d. Fari Crepuscolari & Piattaforme d'Eclissi
    for (let i = 0; i < this.twilightBeams.length; i++) {
      const tb = this.twilightBeams[i];
      const theta = this.time * tb.speed + tb.phase;
      tb.beamPivot.rotation.y = theta;
      tb.orb.rotation.y += dt * 1.8;
    }

    for (let i = 0; i < this.eclipsePlatforms.length; i++) {
      const ep = this.eclipsePlatforms[i];
      const s = ep.solid;
      const px = s.mesh.position.x;
      const py = s.mesh.position.y;
      const pz = s.mesh.position.z;
      const hw = s.size.x * 0.32;
      const hd = s.size.z * 0.32;

      const samples = [
        [px, pz],
        [px - hw, pz - hd],
        [px + hw, pz - hd],
        [px - hw, pz + hd],
        [px + hw, pz + hd]
      ];

      let isLit = false;
      for (let b = 0; b < this.twilightBeams.length; b++) {
        const tb = this.twilightBeams[b];
        if (py + s.size.y * 0.5 < tb.minY || py - s.size.y * 0.5 > tb.maxY) continue;
        const theta = this.time * tb.speed + tb.phase;
        let litCount = 0;

        for (let k = 0; k < samples.length; k++) {
          const dx = samples[k][0] - tb.pos.x;
          const dz = samples[k][1] - tb.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= tb.radius) {
            const ang = Math.atan2(dx, dz);
            const diff = Math.atan2(Math.sin(ang - theta), Math.cos(ang - theta));
            if (Math.abs(diff) <= tb.angleWidth * 0.5) litCount++;
          }
        }
        if (litCount >= 2) {
          isLit = true;
          break;
        }
      }

      if (isLit) {
        ep.litGrace += dt;
      } else {
        ep.litGrace = 0;
      }

      const vanished = ep.litGrace > 0.18;
      s.disabled = vanished;

      if (vanished) {
        ep.bodyMat.color.setHex(0xffb84d);
        ep.bodyMat.emissive.setHex(0xff8c00);
        ep.bodyMat.emissiveIntensity = 0.6;
        ep.bodyMat.opacity = 0.14;
        ep.rimMat.color.setHex(0xffd166);
        ep.rimMat.opacity = 0.28;
      } else if (ep.litGrace > 0) {
        ep.bodyMat.color.setHex(0x9333ea);
        ep.bodyMat.emissive.setHex(0xf59e0b);
        ep.bodyMat.emissiveIntensity = 1.4;
        ep.bodyMat.opacity = 0.72;
        ep.rimMat.opacity = 0.85;
      } else {
        ep.bodyMat.color.setHex(0x24133d);
        ep.bodyMat.emissive.setHex(0x4c1d95);
        ep.bodyMat.emissiveIntensity = 0.55;
        ep.bodyMat.opacity = 0.94;
        ep.rimMat.color.setHex(0xc084fc);
        ep.rimMat.opacity = 0.95;
      }
    }

    // =========================================================================
    // AGGIORNAMENTO MECCANICHE SANTUARIO SOLARE
    // =========================================================================

    // 3f. Correnti Ascensionali
    for (let i = 0; i < this.updrafts.length; i++) {
      const ud = this.updrafts[i];
      if (ud.move) {
        const offset = Math.sin(this.time * ud.move.speed + (ud.move.phase || 0)) * ud.move.range;
        ud.pos.copy(ud.basePos);
        ud.pos[ud.move.axis] += offset;
        if (ud.mesh) ud.mesh.position.copy(ud.pos);
      }
      for (let r = 0; r < ud.windRings.length; r++) {
        const wr = ud.windRings[r];
        const frac = (this.time * 0.65 + wr.offset) % 1;
        wr.mesh.position.y = frac * ud.height;
        const sc = 0.8 + Math.sin(frac * Math.PI) * 0.28;
        wr.mesh.scale.set(sc, sc, 1);
        wr.mat.opacity = Math.sin(frac * Math.PI) * 0.5;
      }

      if (particles) {
        ud.particleAcc += dt;
        if (ud.particleAcc >= 0.14) {
          ud.particleAcc = 0;
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * ud.radius * 0.75;
          const pPos = new THREE.Vector3(
            ud.pos.x + Math.cos(ang) * rad,
            ud.pos.y + Math.random() * (ud.height * 0.85),
            ud.pos.z + Math.sin(ang) * rad
          );
          particles.spawnTrail(pPos, 0xffe066);
        }
      }

      if (player) {
        const horiz = Math.hypot(player.pos.x - ud.pos.x, player.pos.z - ud.pos.z);
        if (
          horiz <= ud.radius &&
          player.pos.y >= ud.pos.y - 0.5 &&
          player.pos.y <= ud.pos.y + ud.height
        ) {
          if (player.isPounding) {
            player.isPounding = false;
            player.poundWindup = 0;
            player.visual.rotation.x = 0;
          }
          player.vel.y = Math.min(ud.maxSpeed, player.vel.y + ud.force * dt);
          player.fromJumpPad = true;
          player.canDoubleJump = true;
          if (particles && Math.random() < dt * 14) {
            particles.spawnTrail(player.pos, 0xfff3b0);
          }
        }
      }
    }

    // 3g. Anelli del Firmamento (Solar Rings)
    for (let i = 0; i < this.solarRings.length; i++) {
      const sr = this.solarRings[i];
      sr.cooldown = Math.max(0, sr.cooldown - dt);
      sr.outerTorus.rotation.z += dt * 1.4;
      sr.innerTorus.rotation.z -= dt * 2.6;

      if (sr.pulseAnim > 0) {
        sr.pulseAnim = Math.max(0, sr.pulseAnim - dt * 3.5);
        const s = 1 + Math.sin(sr.pulseAnim * Math.PI) * 0.25;
        sr.mesh.scale.setScalar(s);
      } else {
        sr.mesh.scale.setScalar(1);
      }

      if (player && sr.cooldown <= 0) {
        const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);
        if (pCenter.distanceTo(sr.pos) <= sr.radius + 0.35) {
          const isDashing = player.dashTimer > 0;

          const forwardMomentum = Math.max(0, player.vel.dot(sr.dir));
          const totalEntrySpeed = player.vel.length();
          const effectiveEntry = Math.max(forwardMomentum, totalEntrySpeed * 0.75);

          const momentumBonus = Math.min(4.8, Math.max(0, effectiveEntry - 7.5) * 0.24);
          const dashBonus = isDashing ? Math.min(2.2, (sr.dashMultiplier - 1) * 8.5) : 0;
          const launchSpeed = Math.min(24.0, sr.speed + momentumBonus + dashBonus);

          player.dashCooldown = 0;
          player.canDoubleJump = true;
          player.isPounding = false;
          player.poundWindup = 0;
          player.visual.rotation.x = 0;
          player.grounded = false;
          player.currentPlatform = null;
          player.fromJumpPad = true;
          player.portalMomentumTimer = 0.36;

          const minLift = sr.dir.y < 0.15 ? 4.4 : 5.2;
          player.vel.set(
            sr.dir.x * launchSpeed,
            Math.max(minLift, sr.dir.y * launchSpeed + (sr.dir.y < 0.15 ? 3.2 : 1.4)),
            sr.dir.z * launchSpeed
          );

          if (isDashing) {
            player.dashTimer = 0;
            player.dashInvulnTimer = Math.max(player.dashInvulnTimer, 0.28);
          }

          if (Math.hypot(sr.dir.x, sr.dir.z) > 0.1) {
            player.facingYaw = Math.atan2(sr.dir.x, sr.dir.z);
          }

          player.squash.set(0.68, 1.38, 0.68);
          sr.cooldown = 0.45;
          sr.pulseAnim = 1.0;

          audio?.playTone?.({ type: 'triangle', freq: isDashing ? 680 : 540, endFreq: 1080, duration: 0.18, volume: 0.12 });
          if (particles) {
            particles.spawnRing(sr.pos, 0xffd166, 0.6, sr.radius * 1.65, 0.38);
            particles.spawnRing(sr.pos, 0x38e8ff, 0.4, sr.radius * 1.35, 0.32);
            particles.spawnBurst(sr.pos, 0xffe066, isDashing ? 20 : 12, 7.5, 0.45, 4);
          }
        }
      }
    }

    // 3h. Prismi Celesti & Sentieri di Luce Rifratta
    const activePrismRays = [];
    for (let i = 0; i < this.celestialPrisms.length; i++) {
      const cp = this.celestialPrisms[i];
      cp.altarCooldown = Math.max(0, cp.altarCooldown - dt);
      cp.crystal.rotation.y += dt * 1.6;
      cp.haloRing.rotation.z += dt * 1.1;

      if (cp.rotateSpeed !== 0) {
        cp.currentYaw += cp.rotateSpeed * dt;
      } else if (cp.sweepRange !== 0) {
        cp.currentYaw = cp.baseYaw + Math.sin(this.time * cp.sweepSpeed + cp.phase) * cp.sweepRange;
      } else {
        let diff = cp.targetYaw - cp.currentYaw;
        cp.currentYaw += diff * Math.min(1, dt * 10);
      }

      cp.beamPivot.rotation.y = cp.currentYaw;

      if (cp.altar) {
        cp.altar.pointer.rotation.y = cp.currentYaw;
        if (cp.altar.flashAnim > 0) {
          cp.altar.flashAnim = Math.max(0, cp.altar.flashAnim - dt * 3.0);
          cp.altar.dialPlate.material.emissiveIntensity = 1.3 + Math.sin(cp.altar.flashAnim * Math.PI) * 2.2;
        }
      }

      if (player && cp.altarCooldown <= 0) {
        const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);
        const isDashing = player.dashTimer > 0;
        const isSlamming = player.justPounded || player.isPounding;

        let triggered = false;
        if (cp.altar && (isDashing || isSlamming)) {
          const hDist = Math.hypot(player.pos.x - cp.altar.pos.x, player.pos.z - cp.altar.pos.z);
          const vDist = Math.abs(player.pos.y - cp.altar.pos.y);
          if (hDist <= 2.15 && vDist <= 1.85) {
            triggered = true;
            cp.altar.flashAnim = 1.0;
          }
        }
        if (!triggered && isDashing && pCenter.distanceTo(cp.pos) <= 1.85) {
          triggered = true;
        }

        if (triggered) {
          cp.targetYaw += cp.stepAngle;
          cp.altarCooldown = 0.45;
          audio?.playTone?.({ type: 'sine', freq: 580, endFreq: 880, duration: 0.16, volume: 0.11 });
          if (particles) {
            particles.spawnRing(cp.pos, 0xffd166, 0.5, 2.8, 0.36);
            if (cp.altar) {
              particles.spawnRing(cp.altar.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0x38e8ff, 0.4, 2.4, 0.34);
            }
          }
        }
      }

      const dirX = Math.sin(cp.currentYaw);
      const dirZ = Math.cos(cp.currentYaw);
      activePrismRays.push({
        ax: cp.pos.x,
        az: cp.pos.z,
        bx: cp.pos.x + dirX * cp.beamLength,
        bz: cp.pos.z + dirZ * cp.beamLength,
        y: cp.pos.y,
        halfWidth: cp.beamWidth * 0.5
      });
    }

    for (let i = 0; i < this.lightBridges.length; i++) {
      const lb = this.lightBridges[i];
      const s = lb.solid;
      const bridgeY = s.mesh.position.y;

      let hitByLight = false;
      for (let r = 0; r < activePrismRays.length; r++) {
        const ray = activePrismRays[r];
        if (Math.abs(ray.y - bridgeY) > 7.5) continue;
        if (this._segmentIntersectsBoxXZ(ray.ax, ray.az, ray.bx, ray.bz, s.box, ray.halfWidth)) {
          hitByLight = true;
          break;
        }
      }

      if (hitByLight) {
        lb.litGrace = 0.24;
      } else {
        lb.litGrace = Math.max(0, lb.litGrace - dt);
      }

      const isSolid = lb.litGrace > 0;
      s.disabled = !isSolid;

      if (hitByLight) {
        lb.bodyMat.color.setHex(0xfff8d6);
        lb.bodyMat.emissive.setHex(0xffb703);
        lb.bodyMat.emissiveIntensity = 0.85;
        lb.bodyMat.opacity = 0.95;
        lb.borderMat.color.setHex(0xffd166);
        lb.borderMat.opacity = 0.95;
      } else if (isSolid) {
        lb.bodyMat.emissiveIntensity = 1.4;
        lb.bodyMat.opacity = 0.52;
        lb.borderMat.opacity = 0.7;
      } else {
        lb.bodyMat.color.setHex(0xfff3b0);
        lb.bodyMat.emissive.setHex(0x38e8ff);
        lb.bodyMat.emissiveIntensity = 0.25;
        lb.bodyMat.opacity = 0.14;
        lb.borderMat.color.setHex(0x72efdd);
        lb.borderMat.opacity = 0.36;
      }
    }

    // 3i. Colonne di Giudizio Solare
    for (let i = 0; i < this.judgmentColumns.length; i++) {
      const jc = this.judgmentColumns[i];

      if (jc.move) {
        const offset = Math.sin(this.time * jc.move.speed + (jc.move.phase || 0)) * jc.move.range;
        jc.pos.copy(jc.basePos);
        jc.pos[jc.move.axis] += offset;
        jc.mesh.position.copy(jc.pos);
      }

      if (jc.continuous) {
        jc.isActive = true;
        jc.guideRay.visible = false;
        jc.pillarGroup.visible = true;
        jc.innerShrinkRing.scale.setScalar(1);
        const pulse = 1 + Math.sin(this.time * 22 + i) * 0.08;
        jc.outerBeam.scale.set(pulse, 1, pulse);
      } else {
        const cyclePos = (((this.time + jc.phase) % jc.interval) + jc.interval) % jc.interval;
        const warnStart = Math.max(0, jc.interval - jc.warning - jc.duration);
        const strikeStart = Math.max(0, jc.interval - jc.duration);

        if (cyclePos >= strikeStart) {
          jc.isActive = true;
          jc.guideRay.visible = false;
          jc.pillarGroup.visible = true;
          jc.innerShrinkRing.scale.setScalar(1);
          const pulse = 1 + Math.sin(this.time * 28) * 0.1;
          jc.outerBeam.scale.set(pulse, 1, pulse);

          if (particles) {
            jc.sparkAcc += dt;
            if (jc.sparkAcc >= 0.08) {
              jc.sparkAcc = 0;
              particles.spawnBurst(jc.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xffe066, 3, 4.5, 0.28, 6);
            }
          }
        } else if (cyclePos >= warnStart) {
          jc.isActive = false;
          jc.pillarGroup.visible = false;
          jc.guideRay.visible = true;
          const prog = (cyclePos - warnStart) / Math.max(0.01, jc.warning);
          const shrink = Math.max(0.08, 1 - prog * 0.9);
          jc.innerShrinkRing.scale.setScalar(shrink);
          jc.guideRay.material.opacity = 0.2 + prog * 0.45;
        } else {
          jc.isActive = false;
          jc.pillarGroup.visible = false;
          jc.guideRay.visible = false;
          jc.innerShrinkRing.scale.setScalar(0.95);
        }
      }

      if (jc.isActive && player && player.dashInvulnTimer > 0 && particles) {
        const hDist = Math.hypot(player.pos.x - jc.pos.x, player.pos.z - jc.pos.z);
        if (hDist < jc.radius + player.radius && Math.random() < dt * 24) {
          particles.spawnTrail(player.pos, 0xffe066);
        }
      }
    }

    // 3j. Campane dell'Alba (Risonanza Armonica)
    for (let i = 0; i < this.dawnBells.length; i++) {
      const db = this.dawnBells[i];
      db.cooldown = Math.max(0, db.cooldown - dt);
      db.targetHalo.rotation.z += dt * 1.3;

      if (db.ringAnim > 0) {
        db.ringAnim = Math.max(0, db.ringAnim - dt * 1.4);
        db.bellPivot.rotation.z = Math.sin(this.time * 24) * 0.42 * db.ringAnim;
      } else {
        db.bellPivot.rotation.z = Math.sin(this.time * 2 + i) * 0.04;
      }

      if (player && db.cooldown <= 0) {
        const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);
        const isDashing = player.dashTimer > 0;
        const isSlamming = player.justPounded || player.isPounding;

        let rung = false;
        if (isDashing && pCenter.distanceTo(db.pos) <= 2.1) {
          rung = true;
          player.canDoubleJump = true;
        }
        if (!rung && db.pedestal && isSlamming) {
          const hDist = Math.hypot(player.pos.x - db.pedestal.pos.x, player.pos.z - db.pedestal.pos.z);
          const vDist = Math.abs(player.pos.y - db.pedestal.pos.y);
          if (hDist <= 2.2 && vDist <= 1.85) {
            rung = true;
          }
        }

        if (rung) {
          db.activeTimer = db.duration;
          db.ringAnim = 1.0;
          db.cooldown = 0.5;
          audio?.playTone?.({ type: 'sine', freq: 784, endFreq: 1175, duration: 0.35, volume: 0.14 });
          if (particles) {
            particles.spawnRing(db.pos, 0xffd166, 0.6, 4.4, 0.5);
            particles.spawnRing(db.pos, 0x72efdd, 0.4, 3.4, 0.42);
            particles.spawnBurst(db.pos, 0xfff3b0, 18, 6.5, 0.48, 3);
          }
        }
      }

      if (db.activeTimer > 0) {
        const elapsed = db.duration - db.activeTimer;
        db.activeTimer = Math.max(0, db.activeTimer - dt);
        const fading = db.activeTimer < 1.5;

        for (let k = 0; k < db.steps.length; k++) {
          const st = db.steps[k];
          const ready = elapsed >= st.delay;
          st.solid.disabled = !ready;

          if (ready) {
            if (!st.materialized && particles) {
              st.materialized = true;
              particles.spawnRing(
                st.solid.mesh.position.clone().add(new THREE.Vector3(0, 0.25, 0)),
                0x72efdd,
                0.4,
                2.2,
                0.32
              );
            }
            const blink = fading ? 0.45 + 0.45 * Math.sin(this.time * 22 + k) : 0.94;
            st.stepMat.opacity = blink;
            st.stepMat.emissiveIntensity = fading ? 1.5 : 1.0;
            st.edgeMat.opacity = 0.95;
          }
        }
      } else {
        for (let k = 0; k < db.steps.length; k++) {
          const st = db.steps[k];
          st.solid.disabled = true;
          st.materialized = false;
          st.stepMat.opacity = 0.12;
          st.stepMat.emissiveIntensity = 0.4;
          st.edgeMat.opacity = 0.35;
        }
      }
    }

    // 3k. Aggiornamento Boss di Fine Mondo
    if (this.bossState) {
      this._updateBoss(dt, particles, player, audio);
    }

    // 4. Gemme
    for (let i = 0; i < this.gems.length; i++) {
      const g = this.gems[i];
      if (g.collected) continue;
      g.mesh.rotation.y += dt * 2.2;
      g.mesh.position.y = g.baseY + Math.sin(this.time * 3 + g.phase) * 0.24;
    }

    // 5. Checkpoint cristalli
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      cp.crystal.rotation.y += dt * (cp.activated ? 3.2 : (cp.disabled ? 0.2 : 1.0));
      cp.crystal.position.y = 2.55 + Math.sin(this.time * 2.5 + i) * 0.14;
    }

    // 6. Portale
    if (this.portal) {
      this.portal.innerTorus.rotation.z -= dt * 2.4;
      this.portal.innerTorus.rotation.y = Math.sin(this.time * 1.5) * 0.35;
      const pulse = 1 + Math.sin(this.time * 4) * 0.06;
      this.portal.vortex.scale.setScalar(pulse);
    }

    if (this.isInfiniteTower && this.towerState && !this.towerState.ended) {
      this._updateInfiniteTower(dt, particles, player, audio);
    }

    // 7. Scenografia & Easter Egg
    for (let i = 0; i < this.decorations.length; i++) {
      const d = this.decorations[i];
      d.mesh.position.y = d.baseY + Math.sin(this.time * 0.7 + d.phase) * d.amp;
      if (d.driftX) {
        d.mesh.position.x += d.driftX * dt;
        if (d.mesh.position.x > d.maxWrapX) d.mesh.position.x = d.minWrapX;
      }
    }
  }

  checkHazards(playerPos, playerRadius, playerHeight) {
    const px = playerPos.x;
    const py = playerPos.y + playerHeight * 0.48;
    const pz = playerPos.z;

    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (Math.abs(py - hz.center.y) > playerHeight * 0.52 + hz.radius) continue;

      const cos = Math.cos(-hz.angle);
      const sin = Math.sin(-hz.angle);
      const ax = hz.center.x - cos * hz.halfLength;
      const az = hz.center.z - sin * hz.halfLength;
      const bx = hz.center.x + cos * hz.halfLength;
      const bz = hz.center.z + sin * hz.halfLength;

      const abx = bx - ax;
      const abz = bz - az;
      const apx = px - ax;
      const apz = pz - az;
      const abLenSq = abx * abx + abz * abz;
      const t = abLenSq > 0 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq)) : 0;

      const cx = ax + abx * t;
      const cz = az + abz * t;
      const distSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
      const hitDist = hz.radius + playerRadius * 0.88;
      if (distSq < hitDist * hitDist) {
        return true;
      }
    }

    // Controllo getti di lava dei crateri attivi
    const pMinY = playerPos.y;
    const pMaxY = playerPos.y + playerHeight;
    for (let i = 0; i < this.craters.length; i++) {
      const cr = this.craters[i];
      if (!cr.isErupting || cr.activeLength <= 0.1) continue;

      const ax = cr.muzzlePos.x;
      const ay = cr.muzzlePos.y;
      const az = cr.muzzlePos.z;
      const bx = ax + cr.dir.x * cr.activeLength;
      const by = ay + cr.dir.y * cr.activeLength;
      const bz = az + cr.dir.z * cr.activeLength;

      const clampedY = Math.max(pMinY + 0.15, Math.min(pMaxY - 0.15, (ay + by) * 0.5));

      const abx = bx - ax;
      const aby = by - ay;
      const abz = bz - az;
      const abLenSq = abx * abx + aby * aby + abz * abz;
      const t = abLenSq > 0
        ? Math.max(0, Math.min(1, ((px - ax) * abx + (clampedY - ay) * aby + (pz - az) * abz) / abLenSq))
        : 0;

      const cx = ax + abx * t;
      const cy = ay + aby * t;
      const cz = az + abz * t;

      const closeY = Math.max(pMinY, Math.min(pMaxY, cy));
      const dx = px - cx;
      const dy = closeY - cy;
      const dz = pz - cz;
      const hitDist = 0.34 + playerRadius * 0.85;

      if (dx * dx + dy * dy + dz * dz < hitDist * hitDist) {
        return true;
      }
    }

    // Controllo Colonne di Giudizio Solare attive
    for (let i = 0; i < this.judgmentColumns.length; i++) {
      const jc = this.judgmentColumns[i];
      if (!jc.isActive) continue;
      if (pMaxY < jc.pos.y || pMinY > jc.pos.y + jc.height) continue;

      const dx = px - jc.pos.x;
      const dz = pz - jc.pos.z;
      const hitDist = jc.radius * 0.86 + playerRadius * 0.78;
      if (dx * dx + dz * dz < hitDist * hitDist) {
        return true;
      }
    }

    // Controllo Fasci Rotanti del Boss
    if (this.bossState && !this.bossState.defeated) {
      const b = this.bossState;
      for (let i = 0; i < b.beams.length; i++) {
        const beam = b.beams[i];
        if (!beam.active) continue;
        if (Math.abs(py - beam.y) > playerHeight * 0.52 + 0.28) continue;

        const dirX = Math.sin(beam.angle);
        const dirZ = Math.cos(beam.angle);
        const ax = b.pos.x;
        const az = b.pos.z;
        const bx = ax + dirX * beam.length;
        const bz = az + dirZ * beam.length;

        const abx = bx - ax;
        const abz = bz - az;
        const abLenSq = abx * abx + abz * abz;
        const t = abLenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / abLenSq)) : 0;

        const cx = ax + abx * t;
        const cz = az + abz * t;
        const distSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
        const hitDist = 0.28 + playerRadius * 0.85;
        if (distSq < hitDist * hitDist) {
          return true;
        }
      }
    }

    // Controllo Onde d'Urto Solari del Boss
    for (let i = 0; i < this.bossShockwaves.length; i++) {
      const sw = this.bossShockwaves[i];
      if (playerPos.y > sw.center.y + 1.15 || playerPos.y + playerHeight < sw.center.y) continue;
      const horizDist = Math.hypot(px - sw.center.x, pz - sw.center.z);
      if (Math.abs(horizDist - sw.radius) <= 0.45 + playerRadius * 0.6) {
        return true;
      }
    }

    return false;
  }

  checkInteractables(player, particles, audio, callbacks) {
    const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);

    for (let i = 0; i < this.gems.length; i++) {
      const g = this.gems[i];
      if (g.collected) continue;
      if (pCenter.distanceTo(g.mesh.position) < 1.25) {
        g.collected = true;
        g.mesh.visible = false;
        this.collectedGems++;
        audio.playGem();
        particles.spawnBurst(g.mesh.position, 0xffca4b, 14, 5.5, 0.45, 8);
        callbacks.onGemCollected(this.collectedGems, this.totalGems);
      }
    }

    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (cp.activated || cp.disabled) continue;
      if (player.pos.distanceTo(cp.pos) < 2.2) {
        cp.activated = true;
        cp.crystal.material.color.setHex(0x38e8ff);
        cp.crystal.material.emissive.setHex(0x1fc8ff);
        cp.crystal.material.emissiveIntensity = 1.6;
        player.setSpawn(cp.spawnPos);
        audio.playCheckpoint();
        particles.spawnRing(cp.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0x38e8ff, 0.5, 3.2, 0.5);
        particles.spawnBurst(cp.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), 0x38e8ff, 16, 6, 0.55, 8);
        callbacks.onCheckpoint();
      }
    }

    if (this.bossState) {
      this._checkBossInteractions(player, particles, audio, callbacks);
    }

    if (this.portal && pCenter.distanceTo(this.portal.pos) < 1.95) {
      audio.playPortal();
      particles.spawnRing(this.portal.pos, 0xffca4b, 0.6, 4.5, 0.55);
      particles.spawnBurst(this.portal.pos, 0x38e8ff, 24, 8, 0.6, 4);
      callbacks.onLevelComplete();
    }
  }

  // ===========================================================================
  // SISTEMA BOSS DI FINE MONDO
  // ===========================================================================

  _ensureBossHud() {
    if (this.bossHudEl) return this.bossHudEl;
    let el = document.getElementById('boss-hud');
    if (!el) {
      el = document.createElement('div');
      el.id = 'boss-hud';
      el.innerHTML = `
        <div class="boss-hud-header">
          <span class="boss-hud-title" id="boss-hud-name">Guardiano</span>
          <span class="boss-hud-phase" id="boss-hud-phase">Fase 1 / 3</span>
        </div>
        <div class="boss-hp-track">
          <div class="boss-hp-fill" id="boss-hp-fill"></div>
        </div>
        <div class="boss-hud-status" id="boss-hud-status">Evita gli attacchi del Guardiano!</div>
      `;
      const hudParent = document.getElementById('hud') || document.body;
      hudParent.appendChild(el);
    }
    this.bossHudEl = el;
    return el;
  }

  _updateBossHud() {
    if (!this.bossState) return;
    const hud = this._ensureBossHud();
    hud.classList.add('active');

    const b = this.bossState;
    const nameEl = document.getElementById('boss-hud-name');
    const phaseEl = document.getElementById('boss-hud-phase');
    const fillEl = document.getElementById('boss-hp-fill');
    const statusEl = document.getElementById('boss-hud-status');

    if (nameEl) nameEl.textContent = b.name;
    if (phaseEl) {
      phaseEl.textContent = b.defeated
        ? 'GUARDIANO SCONFITTO'
        : `FASE ${b.phase} / ${b.maxHp}`;
    }
    if (fillEl) {
      const pct = Math.max(0, (b.hp / b.maxHp) * 100);
      fillEl.style.width = `${pct}%`;
    }
    if (statusEl) {
      if (b.defeated) {
        statusEl.textContent = 'Nucleo distrutto! Portale in apertura...';
        statusEl.classList.add('vulnerable');
      } else if (b.activeParkour) {
        const secs = Math.ceil(b.parkourTimer);
        const totalSeals = this.bossSkySeals.length;
        const brokenSeals = this.bossSkySeals.filter((s) => s.broken).length;
        statusEl.textContent =
          totalSeals > 0 && brokenSeals < totalSeals
            ? `SIGILLI INFRANTI: ${brokenSeals}/${totalSeals} — Rompili in volo per esporre il Nucleo! (${secs}s)`
            : `NUCLEO ESPOSTO! Colpisci la testa ORA (${secs}s)`;
        statusEl.classList.add('vulnerable');
      } else {
        statusEl.textContent = 'Corazza attiva — Sopravvivi agli attacchi!';
        statusEl.classList.remove('vulnerable');
      }
    }
  }

  _showBossToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2400);
  }

  _setupBoss(cfg, stoneMat, trimMat) {
    const [bx, by, bz] = cfg.pos ?? [0, -1.2, -12];
    const [hx, hy, hz] = cfg.headOffset ?? [0, 9.8, 0];

    const root = new THREE.Group();
    root.position.set(bx, by, bz);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.6, 2.4, 12),
      stoneMat
    );
    pedestal.position.y = 1.2;
    pedestal.receiveShadow = true;
    pedestal.castShadow = true;
    root.add(pedestal);

    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.1, 0.18, 10, 32),
      trimMat
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 2.35;
    root.add(pedRing);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 2.5;
    root.add(bodyGroup);

    const accentColor = cfg.accentColor ?? 0xffd166;
    const eyeColor = cfg.eyeColor ?? 0xff3b5c;
    const beamColor = cfg.beamColor ?? 0xff4e6a;
    const beamEmissive = cfg.beamEmissive ?? 0xff1f4b;

    const goldMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: cfg.accentColor ? 0x0284c7 : 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.22
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: eyeColor,
      emissive: eyeColor,
      emissiveIntensity: 2.0
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.6, 3.4), stoneMat);
    torso.position.y = 2.6;
    torso.castShadow = true;
    bodyGroup.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 3.75), trimMat);
    chestPlate.position.y = 2.7;
    bodyGroup.add(chestPlate);

    const chestOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), eyeMat);
    chestOrb.position.set(0, 2.7, 1.9);
    bodyGroup.add(chestOrb);

    const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 2.2), goldMat);
    shoulderL.position.set(-3.3, 4.1, 0);
    shoulderL.castShadow = true;
    bodyGroup.add(shoulderL);

    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 3.3;
    bodyGroup.add(shoulderR);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 5.9, 0);
    bodyGroup.add(headGroup);

    const helm = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.2, 2.5), stoneMat);
    helm.castShadow = true;
    headGroup.add(helm);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.25), eyeMat);
    visor.position.set(0, 0.1, 1.24);
    headGroup.add(visor);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x1e293b,
      emissiveIntensity: 0.6,
      roughness: 0.15,
      metalness: 0.3
    });
    const headCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), coreMat);
    headCore.position.set(0, 1.65, 0);
    headGroup.add(headCore);

    const crownRingA = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.09, 8, 28),
      goldMat
    );
    crownRingA.position.set(0, 1.65, 0);
    headGroup.add(crownRingA);

    const crownRingB = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.07, 8, 28),
      trimMat
    );
    crownRingB.position.set(0, 1.65, 0);
    crownRingB.rotation.x = Math.PI / 2;
    headGroup.add(crownRingB);

    const targetBeacon = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.1, 4),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.85 })
    );
    targetBeacon.rotation.x = Math.PI;
    targetBeacon.position.set(0, 3.35, 0);
    targetBeacon.visible = false;
    headGroup.add(targetBeacon);

    const headShield = new THREE.Mesh(
      new THREE.SphereGeometry(2.25, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.26,
        wireframe: true
      })
    );
    headShield.position.set(0, 1.65, 0);
    headShield.visible = false;
    headGroup.add(headShield);

    this.group.add(root);

    const beamLen = cfg.beamLength ?? 16.5;
    const beamY = cfg.beamY ?? 1.65;
    const beams = [];
    const bossBeamMat = new THREE.MeshStandardMaterial({
      color: beamColor,
      emissive: beamEmissive,
      emissiveIntensity: 2.0,
      roughness: 0.2
    });

    for (let i = 0; i < 2; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(bx, beamY, bz);

      const rayGeo = new THREE.CylinderGeometry(0.2, 0.24, beamLen, 10);
      rayGeo.rotateX(Math.PI / 2);
      rayGeo.translate(0, 0, beamLen * 0.5);
      const rayMesh = new THREE.Mesh(rayGeo, bossBeamMat);
      pivot.add(rayMesh);

      pivot.visible = false;
      this.group.add(pivot);

      beams.push({
        pivot,
        angle: i * Math.PI,
        y: beamY,
        length: beamLen,
        active: false
      });
    }

    this.bossState = {
      name: cfg.name ?? 'Guardiano del Mondo',
      defeatToast: cfg.defeatToast ?? null,
      arenaSpots: cfg.arenaSpots ?? null,
      columnOuterColor: cfg.columnOuterColor ?? 0xffd166,
      columnInnerColor: cfg.columnInnerColor ?? 0xff4e6a,
      columnBeamColor: cfg.columnBeamColor ?? 0xff9f1c,
      maxHp: cfg.maxHp ?? 3,
      hp: cfg.maxHp ?? 3,
      phase: 1,
      defeated: false,
      defeatTimer: 0,
      pos: new THREE.Vector3(bx, by, bz),
      headWorldPos: new THREE.Vector3(bx + hx, by + hy, bz + hz),
      headHitRadius: cfg.headHitRadius ?? 2.35,
      root,
      bodyGroup,
      headGroup,
      shoulderL,
      shoulderR,
      headCore,
      coreMat,
      crownRingA,
      crownRingB,
      targetBeacon,
      beams,
      beamCount: cfg.beamCount ?? 0,
      beamDir: 1,
      beamReverseTimer: 0,
      attackCycleDuration: cfg.attackCycleDuration ?? 5.5,
      parkourDuration: cfg.parkourDuration ?? 15.0,
      stateTimer: 2.8,
      columnTimer: 1.6,
      hurtAnim: 0,
      hitCooldown: 0,
      parkours: cfg.parkours ?? [],
      parkourIndex: 0,
      activeParkour: null,
      headShield,
      shockwaveCooldown: cfg.shockwaveCooldown ?? 0,
      shockwaveTimer: 2.4,
      meteorCooldown: cfg.meteorCooldown ?? 0,
      meteorTimer: 1.8,
      sealBonusTime: cfg.sealBonusTime ?? 3.5
    };

    this._updateBossHud();
  }

  _spawnBossParkour(particles, audio) {
    const b = this.bossState;
    if (!b || b.parkours.length === 0) return;

    this._clearBossParkour(null);

    const template = b.parkours[b.parkourIndex % b.parkours.length];
    b.parkourIndex++;

    const pkGroup = new THREE.Group();
    this.group.add(pkGroup);

    const pkStoneMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.22,
      roughness: 0.55
    });
    const pkTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.75,
      roughness: 0.25
    });
    const pkMoveMat = new THREE.MeshStandardMaterial({
      color: 0x38e8ff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.5,
      roughness: 0.25
    });

    const pkIceTopMat = new THREE.MeshStandardMaterial({
      color: 0xa8f1ff,
      emissive: 0x186480,
      emissiveIntensity: 0.28,
      roughness: 0.08,
      metalness: 0.25
    });
    const pkSnowTopMat = new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      roughness: 0.96,
      metalness: 0.0
    });

    const tempSolids = [];
    (template.platforms ?? []).forEach((p) => {
      const [w, h, d] = p.size;
      const [x, topY, z] = p.pos;
      const centerY = topY - h / 2;

      const platGroup = new THREE.Group();
      platGroup.position.set(x, centerY, z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), p.move ? pkMoveMat : pkStoneMat);
      base.castShadow = true;
      base.receiveShadow = true;
      platGroup.add(base);

      const surface = this.activeMutator === 'ice' ? 'ice' : (p.surface || 'normal');
      const capHeight = surface === 'snow' ? 0.34 : 0.22;
      const capMat =
        surface === 'ice'
          ? pkIceTopMat
          : surface === 'snow'
            ? pkSnowTopMat
            : pkTrimMat;

      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, capHeight, d + 0.14), capMat);
      cap.position.y = h / 2 - capHeight / 2 + 0.02;
      platGroup.add(cap);

      pkGroup.add(platGroup);

      const solidObj = {
        mesh: platGroup,
        basePos: new THREE.Vector3(x, centerY, z),
        size: new THREE.Vector3(w, h, d),
        move: p.move || null,
        surface,
        isBossTemp: true,
        delta: new THREE.Vector3(),
        box: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
      };
      this._updateSolidBox(solidObj);
      this.solids.push(solidObj);
      tempSolids.push(solidObj);

      if (particles) {
        particles.spawnRing(new THREE.Vector3(x, topY + 0.1, z), 0x38e8ff, 0.5, 2.8, 0.45);
      }
    });

    const padBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e2638, roughness: 0.4, metalness: 0.6 });
    const padGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38ff9c,
      emissive: 0x10cc70,
      emissiveIntensity: 1.6,
      roughness: 0.2 });

    (template.jumpPads ?? []).forEach((jp) => {
      const [x, topY, z] = jp.pos;
      const [w, h, d] = jp.size;
      const padGroup = new THREE.Group();
      padGroup.position.set(x, topY - h / 2, z);

      const frame = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.52, w * 0.58, h, 8), padBaseMat);
      padGroup.add(frame);

      const plate = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.42, h * 0.45, 8), padGlowMat);
      plate.position.y = h * 0.38;
      padGroup.add(plate);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(w * 0.32, 0.05, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xaaffdd })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = h * 0.72;
      padGroup.add(ring);

      pkGroup.add(padGroup);

      this.jumpPads.push({
        mesh: padGroup,
        plate,
        ring,
        pos: new THREE.Vector3(x, topY, z),
        topY,
        power: jp.power ?? 20,
        bounceAnim: 0,
        isBossTemp: true,
        box: {
          minX: x - w / 2,
          maxX: x + w / 2,
          minZ: z - d / 2,
          maxZ: z + d / 2
        }
      });
    });

    // Pericoli rotanti temporanei del mini-parkour
    const hazardHubMat = new THREE.MeshStandardMaterial({ color: 0x261d2e, metalness: 0.7, roughness: 0.3 });
    const hazardBeamMat = new THREE.MeshStandardMaterial({
      color: 0xff3b5c,
      emissive: 0xff1f4b,
      emissiveIntensity: 1.8,
      roughness: 0.2
    });

    (template.hazards ?? []).forEach((hz) => {
      const [x, y, z] = hz.pos;
      const hzGroup = new THREE.Group();
      hzGroup.position.set(x, y, z);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.9, 10), hazardHubMat);
      hub.position.y = -0.3;
      hzGroup.add(hub);

      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, hz.length, 10), hazardBeamMat);
      beam.rotation.z = Math.PI / 2;
      hzGroup.add(beam);

      pkGroup.add(hzGroup);

      this.hazards.push({
        mesh: hzGroup,
        center: new THREE.Vector3(x, y, z),
        halfLength: hz.length / 2,
        radius: 0.2,
        speed: hz.speed,
        angle: 0,
        isBossTemp: true
      });
    });

    // Meccaniche tematiche temporanee (Mondo 3: Crateri | Mondo 4: Eclissi & Portali)
    (template.craters ?? []).forEach((cr, idx) => {
      this._addCrater(cr, idx, true);
    });

    (template.eclipsePlatforms ?? []).forEach((ep) => {
      this._addEclipsePlatform(ep, true);
      if (particles) {
        particles.spawnRing(new THREE.Vector3(ep.pos[0], ep.pos[1] + 0.1, ep.pos[2]), 0xc084fc, 0.5, 2.8, 0.45);
      }
    });

    (template.twilightBeams ?? []).forEach((tb) => {
      this._addTwilightBeam(tb, true);
    });

    (template.shadowPortals ?? []).forEach((sp, idx) => {
      this._addShadowPortal(sp, idx, true);
      if (particles) {
        particles.spawnRing(new THREE.Vector3(...sp.a.pos), 0xa855f7, 0.4, 2.4, 0.4);
        particles.spawnRing(new THREE.Vector3(...sp.b.pos), 0x38bdf8, 0.4, 2.4, 0.4);
      }
    });

    (template.updrafts ?? []).forEach((ud, idx) => this._addUpdraft(ud, idx, true));
    (template.solarRings ?? []).forEach((sr, idx) => this._addSolarRing(sr, idx, true));
    (template.dawnBells ?? []).forEach((db) => this._addDawnBell(db, true));
    (template.skySeals ?? []).forEach((sl) => this._addBossSkySeal(sl));

    b.activeParkour = {
      name: template.name,
      group: pkGroup,
      solids: tempSolids
    };
    b.parkourTimer = b.parkourDuration;

    audio?.playParkourSpawn?.();
    if (particles) {
      particles.spawnRing(b.headWorldPos, 0x38e8ff, 0.8, 4.2, 0.55);
    }
    this._showBossToast(`${template.name} — Colpisci la testa!`);
    this._updateBossHud();
  }

  _clearBossParkour(player) {
    const b = this.bossState;
    if (!b || !b.activeParkour) return;

    if (player && player.currentPlatform && player.currentPlatform.isBossTemp) {
      player.currentPlatform = null;
      player.grounded = false;
    }

    this._disposeObject3D(b.activeParkour.group);

    for (let i = 0; i < this.solids.length; i++) {
      if (this.solids[i].isBossTemp) {
        this._disposeObject3D(this.solids[i].mesh);
      }
    }
    this.solids = this.solids.filter((s) => !s.isBossTemp);
    this.eclipsePlatforms = this.eclipsePlatforms.filter((ep) => !ep.solid.isBossTemp);

    for (let i = 0; i < this.twilightBeams.length; i++) {
      if (this.twilightBeams[i].isBossTemp) {
        this._disposeObject3D(this.twilightBeams[i].mesh);
      }
    }
    this.twilightBeams = this.twilightBeams.filter((tb) => !tb.isBossTemp);

    for (let i = 0; i < this.shadowPortals.length; i++) {
      if (this.shadowPortals[i].isBossTemp) {
        this._disposeObject3D(this.shadowPortals[i].a.mesh);
        this._disposeObject3D(this.shadowPortals[i].b.mesh);
      }
    }
    this.shadowPortals = this.shadowPortals.filter((sp) => !sp.isBossTemp);

    for (let i = 0; i < this.craters.length; i++) {
      if (this.craters[i].isBossTemp) {
        this._disposeObject3D(this.craters[i].mesh);
        this._disposeObject3D(this.craters[i].streamGroup);
      }
    }

    for (let i = 0; i < this.updrafts.length; i++) {
      if (this.updrafts[i].isBossTemp) this._disposeObject3D(this.updrafts[i].mesh);
    }
    this.updrafts = this.updrafts.filter((ud) => !ud.isBossTemp);

    for (let i = 0; i < this.solarRings.length; i++) {
      if (this.solarRings[i].isBossTemp) this._disposeObject3D(this.solarRings[i].mesh);
    }
    this.solarRings = this.solarRings.filter((sr) => !sr.isBossTemp);

    for (let i = 0; i < this.dawnBells.length; i++) {
      if (this.dawnBells[i].isBossTemp) {
        this._disposeObject3D(this.dawnBells[i].mesh);
        if (this.dawnBells[i].pedestal) this._disposeObject3D(this.dawnBells[i].pedestal.mesh);
      }
    }
    this.dawnBells = this.dawnBells.filter((db) => !db.isBossTemp);

    for (let i = 0; i < this.bossSkySeals.length; i++) {
      this._disposeObject3D(this.bossSkySeals[i].mesh);
    }
    this.bossSkySeals = [];

    this.craters = this.craters.filter((cr) => !cr.isBossTemp);

    this.jumpPads = this.jumpPads.filter((jp) => !jp.isBossTemp);
    this.hazards = this.hazards.filter((hz) => !hz.isBossTemp);

    b.activeParkour = null;
    this._updateBossHud();
  }

  _spawnBossJudgmentColumn(player) {
    const b = this.bossState;
    const arenaSpots = b?.arenaSpots || [
      [0, 0, 4.5],
      [-10.5, 0.5, -2.5],
      [-11.5, 1.0, -14.5],
      [0, 1.3, -24.5],
      [11.5, 1.0, -14.5],
      [10.5, 0.5, -2.5]
    ];

    let target = arenaSpots[Math.floor(Math.random() * arenaSpots.length)];
    if (player && player.pos.y < 4.5) {
      target = [player.pos.x, Math.max(0, player.pos.y), player.pos.z];
    }

    const [bx, by, bz] = target;
    const radius = 1.9;
    const height = 22;

    const colGroup = new THREE.Group();
    colGroup.position.set(bx, by, bz);

    const outerFloorRing = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.88, radius * 1.02, 28),
      new THREE.MeshBasicMaterial({
        color: b?.columnOuterColor ?? 0xffd166,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    outerFloorRing.rotation.x = -Math.PI / 2;
    outerFloorRing.position.y = 0.08;
    colGroup.add(outerFloorRing);

    const innerShrinkRing = new THREE.Mesh(
      new THREE.RingGeometry(0.15, radius * 0.92, 28),
      new THREE.MeshBasicMaterial({
        color: b?.columnInnerColor ?? 0xff4e6a,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    innerShrinkRing.rotation.x = -Math.PI / 2;
    innerShrinkRing.position.y = 0.09;
    colGroup.add(innerShrinkRing);

    const guideRay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, height, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: b?.columnOuterColor ?? 0xffe066,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    guideRay.position.y = height * 0.5;
    colGroup.add(guideRay);

    const pillarGroup = new THREE.Group();
    pillarGroup.visible = false;

    const coreBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.58, radius * 0.62, height, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    coreBeam.position.y = height * 0.5;
    pillarGroup.add(coreBeam);

    const outerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.98, radius * 1.04, height, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: b?.columnBeamColor ?? 0xff9f1c,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    outerBeam.position.y = height * 0.5;
    pillarGroup.add(outerBeam);

    colGroup.add(pillarGroup);
    this.group.add(colGroup);

    this.judgmentColumns.push({
      mesh: colGroup,
      basePos: new THREE.Vector3(bx, by, bz),
      pos: new THREE.Vector3(bx, by, bz),
      outerFloorRing,
      innerShrinkRing,
      guideRay,
      pillarGroup,
      outerBeam,
      radius,
      height,
      interval: 2.8,
      warning: 1.55,
      duration: 0.65,
      phase: -this.time + 0.15,
      continuous: false,
      move: null,
      isActive: false,
      sparkAcc: 0,
      oneShotLife: 2.28
    });
  }

  _updateBoss(dt, particles, player, audio) {
    const b = this.bossState;
    if (!b) return;

    b.hitCooldown = Math.max(0, b.hitCooldown - dt);

    if (b.defeated) {
      b.defeatTimer += dt;
      b.bodyGroup.position.y = 2.5 - b.defeatTimer * 1.8;
      b.bodyGroup.rotation.z = Math.sin(this.time * 28) * 0.08;
      if (particles && Math.random() < dt * 22) {
        const randOffset = new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          2 + Math.random() * 6,
          (Math.random() - 0.5) * 4.5
        );
        particles.spawnBurst(b.pos.clone().add(randOffset), 0xffd166, 8, 7, 0.45, 5);
      }
      return;
    }

    if (b.hurtAnim > 0) {
      b.hurtAnim = Math.max(0, b.hurtAnim - dt * 2.2);
      b.bodyGroup.position.y = 2.5 - Math.sin(b.hurtAnim * Math.PI) * 0.75;
      b.bodyGroup.rotation.x = -Math.sin(b.hurtAnim * Math.PI) * 0.22;
    } else {
      b.bodyGroup.position.y = 2.5 + Math.sin(this.time * 2.1) * 0.22;
      b.bodyGroup.rotation.x = b.activeParkour ? 0.14 : 0;
    }

    b.shoulderL.position.y = 4.1 + Math.sin(this.time * 3.0) * 0.25;
    b.shoulderR.position.y = 4.1 + Math.cos(this.time * 3.0) * 0.25;

    const isVulnerable = Boolean(b.activeParkour);
    b.headCore.rotation.y += dt * (isVulnerable ? 4.2 : 1.1);
    b.crownRingA.rotation.z += dt * (isVulnerable ? 3.2 : 0.8);
    b.crownRingB.rotation.y -= dt * (isVulnerable ? 2.6 : 0.6);
    b.targetBeacon.visible = isVulnerable;

    if (isVulnerable) {
      const pulse = 1 + Math.sin(this.time * 8) * 0.14;
      b.headCore.scale.setScalar(pulse);
      b.coreMat.color.setHex(0x38e8ff);
      b.coreMat.emissive.setHex(0xffd166);
      b.coreMat.emissiveIntensity = 2.2;
      b.targetBeacon.position.y = 3.35 + Math.sin(this.time * 6) * 0.25;
    } else {
      b.headCore.scale.setScalar(0.85);
      b.coreMat.color.setHex(0x64748b);
      b.coreMat.emissive.setHex(0x1e293b);
      b.coreMat.emissiveIntensity = 0.5;
    }

    if (player) {
      const targetYaw = Math.atan2(player.pos.x - b.pos.x, player.pos.z - b.pos.z);
      const diff = Math.atan2(Math.sin(targetYaw - b.headGroup.rotation.y), Math.cos(targetYaw - b.headGroup.rotation.y));
      b.headGroup.rotation.y += diff * Math.min(1, dt * 4);
    }

    const beamSpeeds = [0.85, 1.12, 1.42];
    const activeBeamCount = Math.min(b.beams.length, b.beamCount);
    const spd = beamSpeeds[Math.min(2, b.phase - 1)];

    if (b.phase === 3) {
      b.beamReverseTimer += dt;
      if (b.beamReverseTimer >= 4.5) {
        b.beamReverseTimer = 0;
        b.beamDir *= -1;
      }
    }

    for (let i = 0; i < b.beams.length; i++) {
      const beam = b.beams[i];
      beam.active = i < activeBeamCount;
      beam.pivot.visible = beam.active;
      if (beam.active) {
        beam.angle += spd * b.beamDir * dt;
        beam.pivot.rotation.y = beam.angle;
      }
    }

    const colCooldowns = [3.6, 2.7, 2.1];
    b.columnTimer -= dt;
    if (b.columnTimer <= 0) {
      b.columnTimer = colCooldowns[Math.min(2, b.phase - 1)];
      this._spawnBossJudgmentColumn(player);
      if (b.phase === 3) {
        this._spawnBossJudgmentColumn(null);
      }
    }

    for (let i = this.judgmentColumns.length - 1; i >= 0; i--) {
      const jc = this.judgmentColumns[i];
      if (jc.oneShotLife !== undefined) {
        jc.oneShotLife -= dt;
        if (jc.oneShotLife <= 0) {
          this.group.remove(jc.mesh);
          jc.mesh.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) o.material.dispose();
          });
          this.judgmentColumns.splice(i, 1);
        }
      }
    }

    if (b.activeParkour) {
      b.parkourTimer -= dt;
      if (b.parkourTimer <= 0) {
        this._clearBossParkour(player);
        b.stateTimer = b.attackCycleDuration;
        this._showBossToast('Il percorso svanisce! Attendi la prossima apertura!');
      } else if (Math.ceil(b.parkourTimer + dt) !== Math.ceil(b.parkourTimer)) {
        this._updateBossHud();
      }
    } else {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        this._spawnBossParkour(particles, audio);
      }
    }

    // Aggiornamento Sigilli Solari in volo & Scudo cranico
    const remainingSeals = this.bossSkySeals.filter((s) => !s.broken);
    if (b.headShield) {
      b.headShield.visible = Boolean(b.activeParkour) && remainingSeals.length > 0;
      b.headShield.rotation.y += dt * 1.4;
    }

    for (let i = 0; i < this.bossSkySeals.length; i++) {
      const sl = this.bossSkySeals[i];
      if (sl.broken) continue;
      sl.outerHalo.rotation.z += dt * 2.5;
      sl.coreCrystal.rotation.y -= dt * 3.2;

      if (player) {
        const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);
        if (pCenter.distanceTo(sl.pos) <= sl.radius + 0.45) {
          sl.broken = true;
          sl.mesh.visible = false;
          b.parkourTimer += b.sealBonusTime;
          player.canDoubleJump = true;
          player.dashCooldown = 0;
          audio?.playTone?.({ type: 'triangle', freq: 660, endFreq: 1320, duration: 0.24, volume: 0.14 });
          if (particles) {
            particles.spawnRing(sl.pos, 0xffd166, 0.5, 3.6, 0.45);
            particles.spawnBurst(sl.pos, 0x38e8ff, 18, 7.5, 0.5, 4);
          }
          const left = this.bossSkySeals.filter((s) => !s.broken).length;
          this._showBossToast(
            left > 0
              ? `SIGILLO INFRANTO (+${b.sealBonusTime}s)! Ne restano ${left}!`
              : `BARRIERA DEL BOSS DISTRUTTA! Colpisci il Nucleo!`
          );
          this._updateBossHud();
        }
      }
    }

    // Onde d'Urto Solari espansive
    if (b.shockwaveCooldown > 0) {
      b.shockwaveTimer -= dt;
      if (b.shockwaveTimer <= 0) {
        b.shockwaveTimer = Math.max(3.2, b.shockwaveCooldown - (b.phase - 1) * 0.75);
        this._spawnBossShockwave(new THREE.Vector3(b.pos.x, 0.05, b.pos.z), 28, 9.5 + b.phase * 1.1);
        audio?.playTone?.({ type: 'sawtooth', freq: 140, endFreq: 65, duration: 0.35, volume: 0.12 });
      }
    }

    for (let i = this.bossShockwaves.length - 1; i >= 0; i--) {
      const sw = this.bossShockwaves[i];
      sw.radius += sw.speed * dt;
      sw.mesh.scale.setScalar(sw.radius);
      sw.mesh.material.opacity = Math.max(0, 0.85 * (1 - sw.radius / sw.maxRadius));
      if (sw.radius >= sw.maxRadius) {
        this._disposeObject3D(sw.mesh);
        this.bossShockwaves.splice(i, 1);
      }
    }

    // Pioggia di Meteore Solari (Fasi 2 e 3)
    if (b.meteorCooldown > 0 && b.phase >= 2) {
      b.meteorTimer -= dt;
      if (b.meteorTimer <= 0) {
        b.meteorTimer = Math.max(2.1, b.meteorCooldown - (b.phase - 2) * 0.8);
        const spots = b.arenaSpots || [[0, 0, 14]];
        const pick = player && player.grounded && player.pos.y < 4.5
          ? [player.pos.x, Math.max(0, player.pos.y), player.pos.z]
          : spots[Math.floor(Math.random() * spots.length)];
        this._spawnBossMeteor(pick);
      }
    }

    for (let i = this.bossMeteors.length - 1; i >= 0; i--) {
      const mt = this.bossMeteors[i];
      mt.timer -= dt;
      const prog = Math.max(0, Math.min(1, 1 - mt.timer / 1.35));
      mt.meteorMesh.position.y = mt.target.y + (1 - prog) * 28;
      mt.meteorMesh.rotation.x += dt * 7;
      mt.meteorMesh.rotation.z += dt * 5;
      mt.innerDisk.scale.setScalar(0.2 + prog * 0.8);

      if (mt.timer <= 0) {
        if (particles) {
          particles.spawnBurst(mt.target, 0xffb703, 20, 8.5, 0.5, 6);
        }
        this._spawnBossShockwave(mt.target, 5.2, 11.5, 0xff4e6a);
        this._disposeObject3D(mt.warnGroup);
        this._disposeObject3D(mt.meteorMesh);
        this.bossMeteors.splice(i, 1);
      }
    }
  }

  _checkBossInteractions(player, particles, audio, callbacks) {
    const b = this.bossState;
    if (!b) return;

    if (b.defeated) {
      if (b.defeatTimer >= 1.65) {
        b.defeatTimer = -999;
        audio?.playPortal?.();
        callbacks.onLevelComplete();
      }
      return;
    }

    if (!b.activeParkour || b.hitCooldown > 0) return;

    const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);
    const distToHead = pCenter.distanceTo(b.headWorldPos);

    const isAttacking =
      player.isPounding ||
      player.justPounded ||
      player.dashTimer > 0 ||
      player.pos.y >= b.headWorldPos.y - 1.35;

    const unbrokenSeals = this.bossSkySeals.filter((s) => !s.broken).length;
    if (distToHead <= b.headHitRadius + 0.4 && unbrokenSeals > 0) {
      const bounce = new THREE.Vector3(player.pos.x - b.pos.x, 0, player.pos.z - b.pos.z).normalize();
      player.vel.set(bounce.x * 13, 9.5, bounce.z * 13);
      player.canDoubleJump = true;
      this._showBossToast(`SCUDO ATTIVO! Infrangi i ${unbrokenSeals} Sigilli Solari in cielo!`);
      return;
    }

    if (distToHead <= b.headHitRadius && isAttacking) {
      b.hp = Math.max(0, b.hp - 1);
      b.hitCooldown = 1.2;
      b.hurtAnim = 1.0;

      const pushDir = new THREE.Vector3(player.pos.x - b.pos.x, 0, player.pos.z - b.pos.z);
      if (pushDir.lengthSq() < 0.01) pushDir.set(0, 0, 1);
      pushDir.normalize();

      player.vel.set(pushDir.x * 11.5, 13.5, pushDir.z * 11.5);
      player.grounded = false;
      player.currentPlatform = null;
      player.isPounding = false;
      player.poundWindup = 0;
      player.visual.rotation.x = 0;
      player.canDoubleJump = true;
      player.dashInvulnTimer = 1.4;

      this._clearBossParkour(player);

      if (particles) {
        particles.spawnRing(b.headWorldPos, 0xffd166, 0.8, 5.5, 0.55);
        particles.spawnRing(b.headWorldPos, 0x38e8ff, 0.5, 4.2, 0.45);
        particles.spawnBurst(b.headWorldPos, 0xffd166, 28, 9.5, 0.6, 5);
      }

      if (b.hp <= 0) {
        b.defeated = true;
        b.defeatTimer = 0;
        b.beams.forEach((bm) => {
          bm.active = false;
          bm.pivot.visible = false;
        });
        for (let i = 0; i < this.bossShockwaves.length; i++) {
          this._disposeObject3D(this.bossShockwaves[i].mesh);
        }
        this.bossShockwaves = [];
        for (let i = 0; i < this.bossMeteors.length; i++) {
          this._disposeObject3D(this.bossMeteors[i].warnGroup);
          this._disposeObject3D(this.bossMeteors[i].meteorMesh);
        }
        this.bossMeteors = [];

        audio?.playBossDefeat?.();
        this._showBossToast(b.defeatToast || `${b.name.toUpperCase()} SCONFITTO!`);
      } else {
        b.phase = b.maxHp - b.hp + 1;
        b.stateTimer = Math.max(3.6, b.attackCycleDuration - (b.phase - 1) * 0.7);
        audio?.playBossHit?.();
        audio?.playBossRoar?.();
        this._showBossToast(`COLPO DIRETTO! FASE ${b.phase} DEL GUARDIANO!`);
      }

      this._updateBossHud();
    }
  }

  loadInfiniteTower(player, options = {}) {
    this._clear();
    this.time = 0;
    this.isInfiniteTower = true;
    this.activeMutator = 'none';
    this.currentWorld = 6;

    const t = TOWER_THEME;
    this.skyMat.uniforms.topColor.value.setHex(t.skyTop);
    this.skyMat.uniforms.bottomColor.value.setHex(t.skyBottom);
    this.scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity);
    this.sunLight.color.setHex(t.sunColor);
    this.hemiLight.color.setHex(t.hemiSky);
    this.hemiLight.groundColor.setHex(t.hemiGround);

    const generator = new TowerGenerator(11.5);
    const record = getTowerRecord();

    this.towerState = {
      generator,
      currentStage: 1,      // Stage corrente (N)
      stagesCleared: 0,
      elapsedTime: 0,
      recordMaxStage: record.maxStage,
      ended: false,
      chunks: new Map(),    // stageIndex -> { minY, exit, meshes: [] }
      onExitToMap: options.onExitToMap || null
    };

    // Piattaforma base (Stage 0 = N - 1 iniziale)
    const startPos = [0, 0, 11.5];
    const baseChunk = { minY: -2, exit: { x: 0, y: 0, z: 11.5, angle: 0 }, meshes: [] };
    this._spawnTowerPlatform(
      { pos: startPos, size: [6.5, 1.6, 6.5] },
      0,
      baseChunk.meshes
    );
    this._spawnTowerCoreColumn(-14, 18, 0, baseChunk.meshes);
    this.towerState.chunks.set(0, baseChunk);

    // Finestra scorrevole iniziale: genera N=1, N+1=2, N+2=3 (4 stage attivi: 0, 1, 2, 3)
    this._buildTowerChunkStage(1);
    this._buildTowerChunkStage(2);
    this._buildTowerChunkStage(3);

    this.killY = baseChunk.minY - 6;

    // Posiziona il giocatore (nessun checkpoint attivo)
    const spawnVec = new THREE.Vector3(0, 0.25, 11.5);
    player.setSpawn(spawnVec);
    player.respawn(null, null, false);
    player.facingYaw = Math.PI * 0.5;

    updateTowerHud(0, this.towerState.recordMaxStage, 0);
  }

  _buildTowerChunkStage(stageNum) {
    const ts = this.towerState;
    if (!ts || ts.chunks.has(stageNum)) return;

    const prevChunk = ts.chunks.get(stageNum - 1);
    const entry = prevChunk?.exit || { x: 0, y: 0, z: 11.5, angle: 0 };
    const data = ts.generator.generateChunk(stageNum, entry);
    const stageMeshes = [];

    // Colonna centrale della torre per dare riferimento verticale costante
    this._spawnTowerCoreColumn(data.startY, data.exit.y + 4, stageNum, stageMeshes);

    data.platforms.forEach((p) => this._spawnTowerPlatform(p, stageNum, stageMeshes));
    data.jumpPads.forEach((jp) => this._spawnTowerJumpPad(jp, stageNum, stageMeshes));
    data.hazards.forEach((hz) => this._spawnTowerHazard(hz, stageNum, stageMeshes));

    data.eclipsePlatforms.forEach((ep) => {
      this._addEclipsePlatform(ep, false);
      const lastSolid = this.solids[this.solids.length - 1];
      if (lastSolid) {
        lastSolid.towerStage = stageNum;
        stageMeshes.push(lastSolid.mesh);
      }
    });

    data.twilightBeams.forEach((tb) => {
      this._addTwilightBeam(tb, false);
      const lastBeam = this.twilightBeams[this.twilightBeams.length - 1];
      if (lastBeam) {
        lastBeam.towerStage = stageNum;
        stageMeshes.push(lastBeam.mesh);
      }
    });

    data.shadowPortals.forEach((sp, idx) => {
      this._addShadowPortal(sp, idx, false);
      const lastPortal = this.shadowPortals[this.shadowPortals.length - 1];
      if (lastPortal) {
        lastPortal.towerStage = stageNum;
        stageMeshes.push(lastPortal.a.mesh, lastPortal.b.mesh);
      }
    });

    data.updrafts.forEach((ud, idx) => {
      this._addUpdraft(ud, idx, false);
      const lastUd = this.updrafts[this.updrafts.length - 1];
      if (lastUd) {
        lastUd.towerStage = stageNum;
        stageMeshes.push(lastUd.mesh);
      }
    });

    data.solarRings.forEach((sr, idx) => {
      this._addSolarRing(sr, idx, false);
      const lastSr = this.solarRings[this.solarRings.length - 1];
      if (lastSr) {
        lastSr.towerStage = stageNum;
        stageMeshes.push(lastSr.mesh);
      }
    });

    // Varco di Ascesa (Portali Conta-Stage al posto dei Checkpoint)
    this._spawnStageGate(stageNum, data.exit, stageMeshes);

    ts.chunks.set(stageNum, {
      minY: data.minY,
      exit: data.exit,
      meshes: stageMeshes
    });
  }

  _destroyTowerChunkStage(stageNum) {
    const ts = this.towerState;
    if (!ts || !ts.chunks.has(stageNum)) return;

    const chunk = ts.chunks.get(stageNum);
    const geometries = new Set();
    const materials = new Set();

    chunk.meshes.forEach((obj) => {
      if (!obj) return;
      this.group.remove(obj);
      obj.traverse((child) => {
        if (child.geometry) geometries.add(child.geometry);
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => materials.add(m));
          else materials.add(child.material);
        }
      });
    });

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());

    this.solids = this.solids.filter((s) => s.towerStage !== stageNum);
    this.jumpPads = this.jumpPads.filter((jp) => jp.towerStage !== stageNum);
    this.hazards = this.hazards.filter((hz) => hz.towerStage !== stageNum);
    this.eclipsePlatforms = this.eclipsePlatforms.filter((ep) => ep.solid.towerStage !== stageNum);
    this.twilightBeams = this.twilightBeams.filter((tb) => tb.towerStage !== stageNum);
    this.shadowPortals = this.shadowPortals.filter((sp) => sp.towerStage !== stageNum);
    this.updrafts = this.updrafts.filter((ud) => ud.towerStage !== stageNum);
    this.solarRings = this.solarRings.filter((sr) => sr.towerStage !== stageNum);
    this.stageGates = this.stageGates.filter((sg) => sg.towerStage !== stageNum);

    ts.chunks.delete(stageNum);
  }

  _spawnTowerCoreColumn(yStart, yEnd, stageNum, stageMeshes) {
    const h = Math.max(4, yEnd - yStart);
    const colGroup = new THREE.Group();
    colGroup.position.set(0, yStart + h * 0.5, 0);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.4, h, 12),
      new THREE.MeshStandardMaterial({ color: 0x262147, roughness: 0.78, metalness: 0.15 })
    );
    colGroup.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.55, 0.12, 8, 28),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff9f1c,
        emissiveIntensity: 0.5
      })
    );
    ring.rotation.x = Math.PI / 2;
    colGroup.add(ring);

    this.group.add(colGroup);
    stageMeshes.push(colGroup);
  }

  _spawnTowerPlatform(p, stageNum, stageMeshes) {
    const [w, h, d] = p.size;
    const [x, topY, z] = p.pos;
    const centerY = topY - h / 2;

    const platGroup = new THREE.Group();
    platGroup.position.set(x, centerY, z);

    const baseMat = new THREE.MeshStandardMaterial({
      color: p.move ? TOWER_THEME.moving : TOWER_THEME.stone,
      roughness: 0.55,
      metalness: 0.18
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: p.move ? TOWER_THEME.stone : TOWER_THEME.trim,
      roughness: 0.35,
      metalness: 0.45
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
    base.castShadow = true;
    base.receiveShadow = true;
    platGroup.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.22, d + 0.14), capMat);
    cap.position.y = h / 2 - 0.09;
    platGroup.add(cap);

    this.group.add(platGroup);
    stageMeshes.push(platGroup);

    const platObj = {
      mesh: platGroup,
      basePos: new THREE.Vector3(x, centerY, z),
      size: new THREE.Vector3(w, h, d),
      move: p.move || null,
      surface: 'normal',
      towerStage: stageNum,
      delta: new THREE.Vector3(),
      box: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 }
    };
    this._updateSolidBox(platObj);
    this.solids.push(platObj);
  }

  _spawnTowerJumpPad(jp, stageNum, stageMeshes) {
    const [x, topY, z] = jp.pos;
    const [w, h, d] = jp.size;
    const padGroup = new THREE.Group();
    padGroup.position.set(x, topY - h / 2, z);

    const frame = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.52, w * 0.58, h, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e2638, roughness: 0.4, metalness: 0.6 })
    );
    padGroup.add(frame);

    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.42, w * 0.42, h * 0.45, 8),
      new THREE.MeshStandardMaterial({
        color: 0x38ff9c,
        emissive: 0x10cc70,
        emissiveIntensity: 1.4
      })
    );
    plate.position.y = h * 0.38;
    padGroup.add(plate);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(w * 0.32, 0.05, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xaaffdd })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = h * 0.72;
    padGroup.add(ring);

    this.group.add(padGroup);
    stageMeshes.push(padGroup);

    this.jumpPads.push({
      mesh: padGroup,
      plate,
      ring,
      pos: new THREE.Vector3(x, topY, z),
      topY,
      power: jp.power ?? 21,
      bounceAnim: 0,
      towerStage: stageNum,
      box: { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }
    });
  }

  _spawnTowerHazard(hz, stageNum, stageMeshes) {
    const [x, y, z] = hz.pos;
    const hzGroup = new THREE.Group();
    hzGroup.position.set(x, y, z);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 1.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x261d2e, metalness: 0.7, roughness: 0.3 })
    );
    hub.position.y = -0.35;
    hzGroup.add(hub);

    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xff3b5c,
      emissive: 0xff1f4b,
      emissiveIntensity: 1.8
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, hz.length, 10), beamMat);
    beam.rotation.z = Math.PI / 2;
    hzGroup.add(beam);

    this.group.add(hzGroup);
    stageMeshes.push(hzGroup);

    this.hazards.push({
      mesh: hzGroup,
      center: new THREE.Vector3(x, y, z),
      halfLength: hz.length / 2,
      radius: 0.2,
      speed: hz.speed,
      angle: 0,
      towerStage: stageNum
    });
  }

  _spawnStageGate(stageNum, exit, stageMeshes) {
    const gateGroup = new THREE.Group();
    gateGroup.position.set(exit.x, exit.y, exit.z);
    gateGroup.rotation.y = exit.angle + Math.PI * 0.5;

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.11, 10, 32),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff9f1c,
        emissiveIntensity: 1.4,
        metalness: 0.75,
        roughness: 0.2
      })
    );
    outerRing.position.y = 1.75;
    gateGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff })
    );
    innerRing.position.y = 1.75;
    gateGroup.add(innerRing);

    // Badge numerico dello stage sopra il Varco di Ascesa
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(12, 16, 36, 0.88)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 224, 96, 22);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffd166';
    ctx.stroke();
    ctx.fillStyle = '#38e8ff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE', 128, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillText(String(stageNum).padStart(2, '0'), 128, 96);

    const tex = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    badge.position.set(0, 3.85, 0);
    badge.scale.set(2.4, 1.2, 1);
    gateGroup.add(badge);

    this.group.add(gateGroup);
    stageMeshes.push(gateGroup);

    this.stageGates.push({
      mesh: gateGroup,
      outerRing,
      innerRing,
      pos: new THREE.Vector3(exit.x, exit.y + 1.5, exit.z),
      stageNum,
      towerStage: stageNum,
      crossed: false
    });
  }

  _updateInfiniteTower(dt, particles, player, audio) {
    const ts = this.towerState;
    ts.elapsedTime += dt;

    // Animazione Varchi di Ascesa
    for (let i = 0; i < this.stageGates.length; i++) {
      const gate = this.stageGates[i];
      gate.innerRing.rotation.z += dt * (gate.crossed ? 4.0 : 1.8);
      gate.outerRing.rotation.z -= dt * 0.9;
    }

    if (!player) return;

    updateTowerHud(ts.stagesCleared, ts.recordMaxStage, ts.elapsedTime);

    const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);

    // Controllo attraversamento del Varco di Ascesa corrente (N)
    for (let i = 0; i < this.stageGates.length; i++) {
      const gate = this.stageGates[i];
      if (gate.crossed || gate.stageNum !== ts.currentStage) continue;

      if (pCenter.distanceTo(gate.pos) < 2.2) {
        gate.crossed = true;
        gate.innerRing.material.color.setHex(0x38ff9c);
        ts.stagesCleared = gate.stageNum;
        ts.currentStage = gate.stageNum + 1;
        ts.recordMaxStage = Math.max(ts.recordMaxStage, ts.stagesCleared);

        // Suono ascendente + onda particellare
        audio?.playTone?.({
          type: 'triangle',
          freq: 480 + Math.min(400, ts.stagesCleared * 18),
          endFreq: 960 + Math.min(500, ts.stagesCleared * 24),
          duration: 0.28,
          volume: 0.16
        });
        if (particles) {
          particles.spawnRing(gate.pos, 0xffd166, 0.5, 4.4, 0.5);
          particles.spawnBurst(gate.pos, 0x38e8ff, 22, 8.5, 0.55, 6);
        }

        // Sliding Window: genera N + 2 in cima e distrugge N - 2 in basso
        const nextTopStage = ts.currentStage + 2;
        const oldBottomStage = ts.currentStage - 2;
        this._buildTowerChunkStage(nextTopStage);
        if (oldBottomStage >= 0) {
          this._destroyTowerChunkStage(oldBottomStage);
        }

        // Aggiorna la quota di morte istantanea sotto lo stage N - 1
        const prevFloorChunk = ts.chunks.get(ts.currentStage - 1);
        if (prevFloorChunk) {
          this.killY = prevFloorChunk.minY - 6;
        }

        updateTowerHud(ts.stagesCleared, ts.recordMaxStage, ts.elapsedTime);
        break;
      }
    }
  }

  triggerTowerDeath(player, particles, audio) {
    const ts = this.towerState;
    if (!ts || ts.ended) return;
    ts.ended = true;

    player.vel.set(0, 0, 0);
    audio?.playHurt?.();
    if (particles) {
      particles.spawnBurst(
        player.pos.clone().add(new THREE.Vector3(0, 0.75, 0)),
        0xff4e6a,
        26,
        8.5,
        0.6,
        10
      );
    }

    const skinName =
      player.activeCharSkin?.name ||
      player.equippedSkins?.character ||
      'Esploratore Solare';

    const result = recordTowerRun({
      stages: ts.stagesCleared,
      time: ts.elapsedTime,
      skinName
    });

    showTowerGameOver({
      stages: ts.stagesCleared,
      time: ts.elapsedTime,
      isNewRecord: result.isNewRecord,
      leaderboard: result.leaderboard,
      onRetry: () => {
        this.loadInfiniteTower(player, { onExitToMap: ts.onExitToMap });
      },
      onExit: () => {
        this._clear();
        ts.onExitToMap?.();
      }
    });
  } 

  _clear() {
    const geometries = new Set();
    const materials = new Set();

    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      this.group.remove(child);
      child.traverse((obj) => {
        if (obj.geometry) geometries.add(obj.geometry);
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
          else materials.add(obj.material);
        }
      });
    }

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());

    this.solids = [];
    this.jumpPads = [];
    this.craters = [];
    this.shadowPortals = [];
    this.eclipsePlatforms = [];
    this.twilightBeams = [];
    this.shadowEchoConfig = null;
    this.shadowEchoZones = [];
    this.updrafts = [];
    this.solarRings = [];
    this.celestialPrisms = [];
    this.lightBridges = [];
    this.judgmentColumns = [];
    this.dawnBells = [];
    this.hazards = [];
    this.gems = [];
    this.checkpoints = [];
    this.decorations = [];
    this.portal = null;
    this.bossState = null;
    this.bossSkySeals = [];
    this.bossShockwaves = [];
    this.bossMeteors = [];
    this.isInfiniteTower = false;
    this.towerState = null;
    this.stageGates = [];
    hideTowerOverlays();
    if (this.bossHudEl) {
      this.bossHudEl.classList.remove('active');
    }
  }
}