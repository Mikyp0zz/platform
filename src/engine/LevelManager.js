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
    this.hazards = [];
    this.gems = [];
    this.checkpoints = [];
    this.decorations = [];
    this.portal = null;

    this.collectedGems = 0;
    this.totalGems = 0;
  }

  setLevels(levels) {
    this.levels = levels;
  }

  /**
   * Carica un livello tramite indice (da `this.levels`) oppure passando
   * direttamente l'oggetto di configurazione del livello.
   */
  loadLevel(levelOrIndex, player) {
    this._clear();
    this.time = 0;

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

    // Atmosfera & illuminazione (con fallback per chiavi omesse)
    const t = { ...DEFAULT_THEME, ...(cfg.theme || {}) };
    this.skyMat.uniforms.topColor.value.setHex(t.skyTop);
    this.skyMat.uniforms.bottomColor.value.setHex(t.skyBottom);
    this.scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity);
    this.sunLight.color.setHex(t.sunColor);
    this.hemiLight.color.setHex(t.hemiSky);
    this.hemiLight.groundColor.setHex(t.hemiGround);

    // Materiali tema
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

      // Corpo pietra principale
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), p.move ? moveMat : stoneMat);
      base.castShadow = true;
      base.receiveShadow = true;
      platGroup.add(base);

      const surface = p.surface || 'normal';
      const capHeight = surface === 'snow' ? 0.34 : 0.22;
      const capMat =
        surface === 'ice'
          ? iceTopMat
          : surface === 'snow'
            ? snowTopMat
            : p.move
              ? stoneMat
              : trimMat;

      // Cornice superiore stilizzata (ghiaccio lucido / neve soffice / pietra)
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.14, capHeight, d + 0.14),
        capMat
      );
      cap.position.y = h / 2 - capHeight / 2 + 0.02;
      cap.castShadow = true;
      cap.receiveShadow = true;
      platGroup.add(cap);

      // Cristallo/base conica inferiore per effetto "isola sospesa"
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

    // 3b. Crateri Lavici (verticali e strutture laterali non calpestabili)
    const craters = cfg.craters ?? [];
    if (craters.length > 0) {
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

      craters.forEach((cr, idx) => {
        const [x, y, z] = cr.pos;
        const dir = Array.isArray(cr.dir)
          ? new THREE.Vector3(...cr.dir).normalize()
          : (dirMap[cr.dir || 'up'] || dirMap.up).clone();

        const isVertical = dir.y > 0.7;
        const range = cr.range ?? cr.height ?? (isVertical ? 5.2 : 6.5);
        const interval = cr.interval ?? 3.4;
        const warning = cr.warning ?? 1.15;
        const duration = cr.duration ?? 0.95;
        const phase = cr.phase ?? idx * 0.7;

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
          // Cratere a cono vulcanico sulla superficie della piattaforma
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
          // Bocca lavica ancorata al lato della piattaforma (tetto spiovente non calpestabile)
          const mountX = x + dir.x * 0.42;
          const mountY = y + 0.15;
          const mountZ = z + dir.z * 0.42;
          crGroup.position.set(mountX, mountY, mountZ);

          // Orienta l'asse +Z locale lungo `dir`
          const yaw = Math.atan2(dir.x, dir.z);
          crGroup.rotation.y = yaw;

          // Mensola rocciosa ancorata al fianco della piattaforma
          const bracket = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, 1.05, 0.85),
            craterRockMat
          );
          bracket.position.y = -0.15;
          bracket.castShadow = true;
          crGroup.add(bracket);

          // Cuspide superiore inclinata per impedire visivamente di camminarci sopra
          const roof = new THREE.Mesh(
            new THREE.ConeGeometry(0.68, 0.72, 4),
            craterRockMat
          );
          roof.rotation.y = Math.PI / 4;
          roof.position.y = 0.72;
          roof.castShadow = true;
          crGroup.add(roof);

          // Ugello orizzontale sporgente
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

        // Gruppo del getto di lava (nascosto finché il cratere non erutta)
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
          smokeAcc: 0
        });
      });
    }

    // 3c. Eco del Crepuscolo (livello intero o sezioni specifiche della torre)
    this.shadowEchoConfig = cfg.shadowEcho
      ? (typeof cfg.shadowEcho === 'object' ? cfg.shadowEcho : { enabled: true, delay: 0.4 })
      : null;
    this.shadowEchoZones = cfg.shadowEchoZones ?? [];

    // 3d. Varchi d'Ombra (Mini-portali accoppiati pavimento/muro)
    const shadowPortals = cfg.shadowPortals ?? [];
    if (shadowPortals.length > 0) {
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

      shadowPortals.forEach((sp, idx) => {
        const pairColor = sp.color ?? (idx % 2 === 0 ? 0xa855f7 : 0x38bdf8);
        const nodeA = buildPortalNode(sp.a, pairColor);
        const nodeB = buildPortalNode(sp.b, pairColor);
        this.shadowPortals.push({
          a: nodeA,
          b: nodeB,
          color: pairColor,
          boost: sp.boost ?? 1.0,
          particleAcc: idx * 0.14
        });
      });
    }

    // 3e. Piattaforme d'Eclissi & Fari Crepuscolari (Luce contro Ombra)
    const eclipsePlatforms = cfg.eclipsePlatforms ?? [];
    if (eclipsePlatforms.length > 0) {
      eclipsePlatforms.forEach((ep) => {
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
          surface: 'normal',
          disabled: false,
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
      });
    }

    const twilightBeams = cfg.twilightBeams ?? [];
    if (twilightBeams.length > 0) {
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x161224, roughness: 0.7, metalness: 0.3 });
      const sunOrbMat = new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff9f1c,
        emissiveIntensity: 2.0
      });

      twilightBeams.forEach((tb) => {
        const [bx, by, bz] = tb.pos;
        const radius = tb.radius ?? 26;
        const angleWidth = tb.angleWidth ?? 0.62;
        const speed = tb.speed ?? 0.7;
        const phase = tb.phase ?? 0;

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
          pos: new THREE.Vector3(bx, by, bz),
          beamPivot,
          orb,
          radius,
          angleWidth,
          speed,
          phase,
          minY: tb.minY ?? by - 12,
          maxY: tb.maxY ?? by + 22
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
        color: 0x8ea0c0,
        emissive: 0x202a40,
        emissiveIntensity: 0.6,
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
        activated: false
      });
    });

    // 6. Portale di Fine Livello (opzionale per livelli di test/sandbox)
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

    // 7. Scenografia procedurale adattata ai limiti del livello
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

    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      transparent: true,
      opacity: 0.55
    });

    // Monoliti fluttuanti distribuiti lungo tutta la lunghezza del livello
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

      this.group.add(monolith);
      this.decorations.push({ mesh: monolith, baseY: y, phase: i * 0.8, amp: 0.6 + (i % 3) * 0.3 });
    }

    // Nuvole geometriche stilizzate
    const cloudCount = Math.min(36, Math.max(12, Math.round(spanZ / 11)));
    const cloudStepZ = spanZ / cloudCount;

    for (let i = 0; i < cloudCount; i++) {
      const cloud = new THREE.Group();
      const cx = centerX + (((i * 37) % 120) - 60);
      const cy = bounds.maxY - 6 + ((i * 13) % 24);
      const cz = bounds.maxZ - i * cloudStepZ;
      cloud.position.set(cx, cy, cz);

      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(4 + p * 1.2, 1.4 + (p % 2) * 0.6, 3.2),
          cloudMat
        );
        box.position.set((p - 1) * 2.5, (p % 2) * 0.5, (p % 2) * 0.8);
        cloud.add(box);
      }
      this.group.add(cloud);
      this.decorations.push({
        mesh: cloud,
        baseY: cy,
        phase: i,
        amp: 0.35,
        driftX: 0.35,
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

  update(dt, particles = null,player = null) {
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
    // 3b. Crateri Lavici (ciclo quiete -> preavviso -> eruzione)
    for (let i = 0; i < this.craters.length; i++) {
      const cr = this.craters[i];
      const cyclePos = (((this.time + cr.phase) % cr.interval) + cr.interval) % cr.interval;
      const warnStart = Math.max(0, cr.interval - cr.warning - cr.duration);
      const eruptStart = Math.max(0, cr.interval - cr.duration);

      cr.mesh.position.copy(cr.baseMeshPos);

      if (cyclePos >= eruptStart) {
        // FASE ERUZIONE: sparo di lava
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
        // FASE PREAVVISO: tremolio, incandescenza, fumo scuro e scintille
        const warnProgress = (cyclePos - warnStart) / Math.max(0.01, cr.warning);
        cr.isErupting = false;
        cr.activeLength = 0;
        cr.streamGroup.visible = false;

        // Vibrazione crescente della struttura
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
            // Sbuffo di fumo scuro
            particles.spawnBurst(puffOrigin, 0x3b2d2c, 2, 2.6, 0.45, -2.5);
            // Scintille incandescenti nella direzione di sparo
            const sparkPos = cr.muzzlePos.clone().addScaledVector(cr.dir, 0.4 + warnProgress * 0.7);
            particles.spawnBurst(sparkPos, 0xffaa2b, 3, 4.2, 0.3, 6);
          }
        }
      } else {
        // FASE QUIETE
        cr.isErupting = false;
        cr.activeLength = 0;
        cr.streamGroup.visible = false;
        cr.magmaCore.material.color.setHex(0xff6a1a);
        cr.magmaCore.material.emissive.setHex(0xff2a00);
        cr.magmaCore.material.emissiveIntensity = 0.65 + Math.sin(this.time * 3 + i) * 0.2;
      }
    }

    // 3c. Varchi d'Ombra (animazione, scia di collegamento e teletrasporto con slancio)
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
            const launchUp = Math.min(28.0, Math.max(13.5, vInto * 0.8)) * sp.boost;
            player.vel.set(vTan.x * sp.boost, launchUp, vTan.z * sp.boost);
          } else {
            player.pos.set(
              dst.pos.x + dst.normal.x * 0.82,
              dst.pos.y - 0.65,
              dst.pos.z + dst.normal.z * 0.82
            );
            const launchOut = Math.max(15.5, vInto, totalSpd * 0.95) * sp.boost;
            player.vel.set(
              dst.normal.x * launchOut + vTan.x * 0.35,
              Math.max(5.5, vTan.y * 0.6 + 4.8),
              dst.normal.z * launchOut + vTan.z * 0.35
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

    // 3d. Fari Crepuscolari & Piattaforme d'Eclissi (solide nell'ombra, svaniscono nella luce)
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
      cp.crystal.rotation.y += dt * (cp.activated ? 3.2 : 1.0);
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

  // Distanza esatta punto-segmento 3D contro le barre rotanti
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

      // Punto più vicino lungo la capsula verticale del giocatore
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
    return false;
  }

  checkInteractables(player, particles, audio, callbacks) {
    const pCenter = new THREE.Vector3(player.pos.x, player.pos.y + 0.75, player.pos.z);

    // Gemme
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

    // Checkpoint
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (cp.activated) continue;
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

    // Portale di fine livello
    if (this.portal && pCenter.distanceTo(this.portal.pos) < 1.95) {
      audio.playPortal();
      particles.spawnRing(this.portal.pos, 0xffca4b, 0.6, 4.5, 0.55);
      particles.spawnBurst(this.portal.pos, 0x38e8ff, 24, 8, 0.6, 4);
      callbacks.onLevelComplete();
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
    this.hazards = [];
    this.gems = [];
    this.checkpoints = [];
    this.decorations = [];
    this.portal = null;
  }
}