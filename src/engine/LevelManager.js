import * as THREE from 'three';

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
    this.bossState = null;
    this.bossHudEl = null;
    this._toastTimer = null;

    this.collectedGems = 0;
    this.totalGems = 0;
  }

  setLevels(levels) {
    this.levels = levels;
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

    this.killY = cfg.killY ?? -12;

    const t = { ...DEFAULT_THEME, ...(cfg.theme || {}) };
    this.skyMat.uniforms.topColor.value.setHex(t.skyTop);
    this.skyMat.uniforms.bottomColor.value.setHex(t.skyBottom);
    this.scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity);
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

    // 7. Scenografia procedurale
    if (cfg.scenery !== false) {
      this._buildScenery(cfg, stoneMat, trimMat);
    }

    // Posizionamento giocatore
    const spawnCoords = cfg.spawn ?? [0, 0.2, 0];
    const spawnVec = new THREE.Vector3(...spawnCoords);
    player.setSpawn(spawnVec);
    player.respawn(null, null, false);
    player.facingYaw = Math.PI;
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

  _computeBounds(cfg) {
    let minX = -20, maxX = 20;
    let minY = -6, maxY = 22;
    let minZ = -140, maxZ = 15;

    const points = [];
    (cfg.platforms ?? []).forEach((p) => points.push(p.pos));
    (cfg.lightBridges ?? []).forEach((b) => points.push(b.pos));
    if (cfg.spawn) points.push(cfg.spawn);
    if (cfg.portal) points.push(cfg.portal);

    if (points.length > 0) {
      minX = Infinity; maxX = -Infinity;
      minY = Infinity; maxY = -Infinity;
      minZ = Infinity; maxZ = -Infinity;

      for (const [x, y, z] of points) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }

      minX -= 22;
      maxX += 22;
      minY -= 8;
      maxY += 18;
      minZ -= 25;
      maxZ += 18;
    }

    return { minX, maxX, minY, maxY, minZ, maxZ };
  }

  _buildScenery(cfg, stoneMat, trimMat) {
    const bounds = this._computeBounds(cfg);
    const spanZ = Math.max(60, bounds.maxZ - bounds.minZ);
    const centerX = (bounds.minX + bounds.maxX) * 0.5;
    const halfWidthX = Math.max(24, (bounds.maxX - bounds.minX) * 0.5 + 8);
    const spanY = Math.max(20, bounds.maxY - bounds.minY);
    const isDivine = Boolean(cfg.theme?.divine);

    const cloudMat = new THREE.MeshStandardMaterial({
      color: isDivine ? 0xfffdf5 : 0xffffff,
      emissive: isDivine ? 0xffdf8e : 0x000000,
      emissiveIntensity: isDivine ? 0.16 : 0,
      roughness: 1,
      transparent: true,
      opacity: isDivine ? 0.72 : 0.55
    });

    const monolithCount = Math.min(48, Math.max(16, Math.round(spanZ / 8.5)));
    const stepZ = spanZ / monolithCount;

    for (let i = 0; i < monolithCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const dist = halfWidthX + (i % 4) * 10;
      const z = bounds.maxZ - i * stepZ;
      const y = bounds.minY + ((i * 7) % Math.round(spanY));
      const h = 6 + (i % 5) * 3.5;
      const w = 1.8 + (i % 3) * 1.1;

      const monolith = new THREE.Group();
      monolith.position.set(centerX + side * dist, y, z);

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stoneMat);
      monolith.add(body);

      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.45, w + 0.2), trimMat);
      band.position.y = h * 0.25;
      monolith.add(band);

      if (isDivine && i % 3 === 0) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(w * 1.15, 0.08, 8, 24), trimMat);
        halo.position.y = h * 0.55;
        monolith.add(halo);
      }

      this.group.add(monolith);
      this.decorations.push({ mesh: monolith, baseY: y, phase: i * 0.8, amp: 0.6 + (i % 3) * 0.3 });
    }

    const cloudCount = isDivine
      ? Math.min(54, Math.max(20, Math.round(spanZ / 7.5)))
      : Math.min(36, Math.max(12, Math.round(spanZ / 11)));
    const cloudStepZ = spanZ / cloudCount;

    for (let i = 0; i < cloudCount; i++) {
      const cloud = new THREE.Group();
      const cx = centerX + (((i * 37) % 120) - 60);
      const cy = isDivine
        ? bounds.minY + 2 + ((i * 11) % Math.max(14, Math.round(spanY)))
        : bounds.maxY - 6 + ((i * 13) % 24);
      const cz = bounds.maxZ - i * cloudStepZ;
      cloud.position.set(cx, cy, cz);

      const puffs = isDivine ? 4 + (i % 2) : 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(4.4 + p * 1.3, 1.5 + (p % 2) * 0.65, 3.4),
          cloudMat
        );
        box.position.set((p - 1.5) * 2.5, (p % 2) * 0.5, (p % 2) * 0.8);
        cloud.add(box);
      }
      this.group.add(cloud);
      this.decorations.push({
        mesh: cloud,
        baseY: cy,
        phase: i,
        amp: 0.38,
        driftX: 0.4,
        minWrapX: centerX - 75,
        maxWrapX: centerX + 75
      });
    }
  }

  _updateSolidBox(p) {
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

    // 7. Scenografia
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
        statusEl.textContent = `NUCLEO ESPOSTO! Scala il percorso e colpisci la testa (${secs}s)`;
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

    // Piedistallo monumentale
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

    // Corpo del Colosso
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

    // Torso monolitico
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

    // Spallacci fluttuanti
    const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 2.2), goldMat);
    shoulderL.position.set(-3.3, 4.1, 0);
    shoulderL.castShadow = true;
    bodyGroup.add(shoulderL);

    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 3.3;
    bodyGroup.add(shoulderR);

    // Testa & Corona
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 5.9, 0);
    bodyGroup.add(headGroup);

    const helm = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.2, 2.5), stoneMat);
    helm.castShadow = true;
    headGroup.add(helm);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.25), eyeMat);
    visor.position.set(0, 0.1, 1.24);
    headGroup.add(visor);

    // NUCLEO CRANICO (Punto debole sulla testa)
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

    this.group.add(root);

    // Fasci Rotanti del Boss (2 slot, attivati in base alla fase)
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
      activeParkour: null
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

    // Jump Pad temporanei del mini-parkour
    const padBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e2638, roughness: 0.4, metalness: 0.6 });
    const padGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38ff9c,
      emissive: 0x10cc70,
      emissiveIntensity: 1.6,
      roughness: 0.2
    });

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
    const activeBeamCount = b.phase === 1 ? 1 : 2;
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
    if (this.bossHudEl) {
      this.bossHudEl.classList.remove('active');
    }
  }
}