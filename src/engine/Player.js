import * as THREE from 'three';
import {
  DEFAULT_EQUIPPED_SKINS,
  CHARACTER_SKINS,
  TRAIL_SKINS,
  DOUBLE_JUMP_SKINS,
  STOMP_SKINS,
  getSkinById
} from './Skins.js';

export class Player {
  constructor(scene) {
    this.scene = scene;

    // Dimensioni collider (pos.y rappresenta la base dei piedi)
    this.radius = 0.42;
    this.height = 1.48;

    this.pos = new THREE.Vector3(0, 1, 0);
    this.vel = new THREE.Vector3();
    this.facingYaw = Math.PI;
    this.spawnPoint = new THREE.Vector3(0, 1, 0);

    // Mutatore attivo
    this.activeMutator = 'none';

    // Callback per tracciare cadute/morti
    this.onFall = null;

    // Stati movimento
    this.grounded = false;
    this.currentPlatform = null;
    this.fromJumpPad = false;
    this.canDoubleJump = true;

    // Timer Coyote & Buffer
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    // Dash
    this.dashCooldown = 0;
    this.dashMaxCooldown = 1.1;
    this.dashTimer = 0;
    this.dashInvulnTimer = 0;
    this.dashDir = new THREE.Vector3(0, 0, -1);
    this.dashTrailAcc = 0;
    this.runTrailAcc = 0;

    // Ground Pound (Schianto)
    this.isPounding = false;
    this.poundWindup = 0;
    this.justPounded = false;

    // Varchi d'Ombra & Eco del Crepuscolo
    this.portalCooldown = 0;
    this.portalMomentumTimer = 0;
    this.echoClock = 0;
    this.echoActive = false;
    this.echoHarmful = false;
    this.echoPos = new THREE.Vector3();
    this.echoYaw = Math.PI;
    this.echoHead = 0;
    this.echoCount = 0;
    this.echoBuffer = Array.from({ length: 240 }, () => ({
      t: 0,
      pos: new THREE.Vector3(),
      yaw: Math.PI,
      walkCycle: 0,
      grounded: true
    }));

    // Spettro Dorato (Replay migliore run)
    this.ghostFrames = null;
    this.ghostEnabled = true;
    this.ghostCursor = 0;
    this.ghostWalkCycle = 0;
    this.ghostTrailAcc = 0;
    this._ghostPrevPos = new THREE.Vector3();
    this._ghostNextPos = new THREE.Vector3();
    this._ghostInterpPos = new THREE.Vector3();

    // Animazione & feedback
    this.walkCycle = 0;
    this.squash = new THREE.Vector3(1, 1, 1);

    // Parametri fisica arcade
    this.maxSpeed = 10.6;
    this.groundAccel = 72;
    this.groundFriction = 56;
    this.airAccel = 34;
    this.airDrag = 5;
    this.gravity = 34;
    this.fallGravity = 43;
    this.jumpForce = 13.8;
    this.doubleJumpForce = 12.4;
    this.dashSpeed = 27.5;
    this.dashDuration = 0.19;

    // Skin equipaggiate
    this.equippedSkins = { ...DEFAULT_EQUIPPED_SKINS };
    this.activeCharSkin = getSkinById(CHARACTER_SKINS, this.equippedSkins.character);
    this.activeTrailSkin = getSkinById(TRAIL_SKINS, this.equippedSkins.trail);
    this.activeDoubleJumpSkin = getSkinById(DOUBLE_JUMP_SKINS, this.equippedSkins.doubleJump);
    this.activeStompSkin = getSkinById(STOMP_SKINS, this.equippedSkins.stomp);

    this._buildMesh();
    this._buildDropShadow();
    this._buildEchoMesh();
    this._buildGhostMesh();
    this.applySkins(this.equippedSkins);
  }

  setMutator(mutator = 'none') {
    this.activeMutator = mutator || 'none';
  }

  _buildMesh() {
    this.root = new THREE.Group();
    this.visual = new THREE.Group();
    this.root.add(this.visual);

    this.bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fc, roughness: 0.35, metalness: 0.15 });
    this.trimMat = new THREE.MeshStandardMaterial({ color: 0xffb83d, roughness: 0.3, metalness: 0.65 });
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x222a3e, roughness: 0.5, metalness: 0.3 });
    this.glowMat = new THREE.MeshStandardMaterial({
      color: 0x38e8ff,
      emissive: 0x1fc8ff,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.62, 12), this.bodyMat);
    torso.position.y = 0.72;
    torso.castShadow = true;
    this.visual.add(torso);

    // Cintura / Collarino dorato
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 8, 16), this.trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.02;
    collar.castShadow = true;
    this.visual.add(collar);

    // Nucleo energetico sul petto
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), this.glowMat);
    core.position.set(0, 0.78, 0.27);
    this.visual.add(core);

    // Zaino propulsore
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), this.darkMat);
    pack.position.set(0, 0.78, -0.26);
    pack.castShadow = true;
    this.visual.add(pack);

    const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.14, 8), this.trimMat);
    nozzleL.position.set(-0.09, 0.58, -0.28);
    this.visual.add(nozzleL);

    const nozzleR = nozzleL.clone();
    nozzleR.position.x = 0.09;
    this.visual.add(nozzleR);

    // Testa
    this.head = new THREE.Group();
    this.head.position.y = 1.24;
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), this.bodyMat);
    headMesh.castShadow = true;
    this.head.add(headMesh);

    // Visiera luminosa
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.16), this.glowMat);
    visor.position.set(0, 0.02, 0.17);
    this.head.add(visor);

    // Cresta solare sull'elmo
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.28), this.trimMat);
    crest.position.set(0, 0.2, -0.02);
    crest.castShadow = true;
    this.head.add(crest);
    this.visual.add(this.head);

    // Braccia
    const armGeo = new THREE.CapsuleGeometry(0.075, 0.3, 6, 8);
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.33, 0.95, 0);
    const lArmMesh = new THREE.Mesh(armGeo, this.darkMat);
    lArmMesh.position.y = -0.18;
    lArmMesh.castShadow = true;
    this.leftArm.add(lArmMesh);
    this.visual.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.33, 0.95, 0);
    const rArmMesh = new THREE.Mesh(armGeo, this.darkMat);
    rArmMesh.position.y = -0.18;
    rArmMesh.castShadow = true;
    this.rightArm.add(rArmMesh);
    this.visual.add(this.rightArm);

    // Gambe
    const legGeo = new THREE.CapsuleGeometry(0.09, 0.28, 6, 8);
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.14, 0.44, 0);
    const lLegMesh = new THREE.Mesh(legGeo, this.darkMat);
    lLegMesh.position.y = -0.22;
    lLegMesh.castShadow = true;
    this.leftLeg.add(lLegMesh);
    this.visual.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.14, 0.44, 0);
    const rLegMesh = new THREE.Mesh(legGeo, this.darkMat);
    rLegMesh.position.y = -0.22;
    rLegMesh.castShadow = true;
    this.rightLeg.add(rLegMesh);
    this.visual.add(this.rightLeg);

    // Aura scudo durante il Dash (invulnerabilità)
    this.dashShieldMat = new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.28,
      wireframe: true
    });
    this.dashShield = new THREE.Mesh(new THREE.SphereGeometry(0.86, 16, 14), this.dashShieldMat);
    this.dashShield.position.y = 0.78;
    this.dashShield.visible = false;
    this.root.add(this.dashShield);

    this.scene.add(this.root);
  }

  applySkins(skinsConfig = {}) {
    this.equippedSkins = {
      ...this.equippedSkins,
      ...skinsConfig
    };

    this.activeCharSkin = getSkinById(CHARACTER_SKINS, this.equippedSkins.character);
    this.activeTrailSkin = getSkinById(TRAIL_SKINS, this.equippedSkins.trail);
    this.activeDoubleJumpSkin = getSkinById(DOUBLE_JUMP_SKINS, this.equippedSkins.doubleJump);
    this.activeStompSkin = getSkinById(STOMP_SKINS, this.equippedSkins.stomp);

    const cs = this.activeCharSkin;
    if (cs && this.bodyMat) {
      this.bodyMat.color.setHex(cs.body);
      this.bodyMat.roughness = cs.bodyRoughness ?? 0.35;
      this.bodyMat.metalness = cs.bodyMetalness ?? 0.15;

      this.trimMat.color.setHex(cs.trim);
      this.trimMat.roughness = cs.trimRoughness ?? 0.3;
      this.trimMat.metalness = cs.trimMetalness ?? 0.65;

      this.darkMat.color.setHex(cs.dark);

      this.glowMat.color.setHex(cs.glow);
      this.glowMat.emissive.setHex(cs.glowEmissive);

      this.dashShieldMat.color.setHex(cs.shield ?? cs.glow);
    }
  }

  _buildDropShadow() {
    const geo = new THREE.CircleGeometry(0.48, 20);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x050812,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.dropShadow = new THREE.Mesh(geo, mat);
    this.scene.add(this.dropShadow);
  }

  _buildEchoMesh() {
    this.echoRoot = new THREE.Group();
    this.echoVisual = new THREE.Group();
    this.echoRoot.add(this.echoVisual);

    this.echoBodyMat = new THREE.MeshStandardMaterial({
      color: 0x12061f,
      emissive: 0x6b21a8,
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.78,
      roughness: 0.35
    });
    const echoDarkMat = new THREE.MeshStandardMaterial({
      color: 0x090312,
      emissive: 0x3b0764,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.82
    });
    const echoDangerMat = new THREE.MeshBasicMaterial({
      color: 0xff2a6d
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.62, 12), this.echoBodyMat);
    torso.position.y = 0.72;
    this.echoVisual.add(torso);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), echoDangerMat);
    core.position.set(0, 0.78, 0.27);
    this.echoVisual.add(core);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), this.echoBodyMat);
    head.position.y = 1.24;
    this.echoVisual.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.16), echoDangerMat);
    visor.position.set(0, 1.26, 0.17);
    this.echoVisual.add(visor);

    const armGeo = new THREE.CapsuleGeometry(0.075, 0.3, 6, 8);
    this.echoLeftArm = new THREE.Group();
    this.echoLeftArm.position.set(-0.33, 0.95, 0);
    const lArmMesh = new THREE.Mesh(armGeo, echoDarkMat);
    lArmMesh.position.y = -0.18;
    this.echoLeftArm.add(lArmMesh);
    this.echoVisual.add(this.echoLeftArm);

    this.echoRightArm = new THREE.Group();
    this.echoRightArm.position.set(0.33, 0.95, 0);
    const rArmMesh = new THREE.Mesh(armGeo, echoDarkMat);
    rArmMesh.position.y = -0.18;
    this.echoRightArm.add(rArmMesh);
    this.echoVisual.add(this.echoRightArm);

    const legGeo = new THREE.CapsuleGeometry(0.09, 0.28, 6, 8);
    this.echoLeftLeg = new THREE.Group();
    this.echoLeftLeg.position.set(-0.14, 0.44, 0);
    const lLegMesh = new THREE.Mesh(legGeo, echoDarkMat);
    lLegMesh.position.y = -0.22;
    this.echoLeftLeg.add(lLegMesh);
    this.echoVisual.add(this.echoLeftLeg);

    this.echoRightLeg = new THREE.Group();
    this.echoRightLeg.position.set(0.14, 0.44, 0);
    const rLegMesh = new THREE.Mesh(legGeo, echoDarkMat);
    rLegMesh.position.y = -0.22;
    this.echoRightLeg.add(rLegMesh);
    this.echoVisual.add(this.echoRightLeg);

    const ringGeo = new THREE.RingGeometry(0.38, 0.62, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.echoRingMat = new THREE.MeshBasicMaterial({
      color: 0xff2a6d,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, this.echoRingMat);
    ring.position.y = 0.04;
    this.echoRoot.add(ring);

    this.echoRoot.visible = false;
    this.scene.add(this.echoRoot);
  }

  _buildGhostMesh() {
    this.ghostRoot = new THREE.Group();
    this.ghostVisual = new THREE.Group();
    this.ghostRoot.add(this.ghostVisual);

    // Aspetto interamente dorato e semitrasparente
    this.ghostGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.9,
      metalness: 0.75,
      roughness: 0.22,
      transparent: true,
      opacity: 0.56,
      depthWrite: false
    });

    this.ghostGoldLimbMat = new THREE.MeshStandardMaterial({
      color: 0xf4b41a,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
      metalness: 0.7,
      roughness: 0.28,
      transparent: true,
      opacity: 0.54,
      depthWrite: false
    });

    this.ghostBrightGoldMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.62, 12), this.ghostGoldMat);
    torso.position.y = 0.72;
    this.ghostVisual.add(torso);

    // Collarino
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 8, 16), this.ghostBrightGoldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.02;
    this.ghostVisual.add(collar);

    // Nucleo pettorale
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), this.ghostBrightGoldMat);
    core.position.set(0, 0.78, 0.27);
    this.ghostVisual.add(core);

    // Zaino propulsore
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), this.ghostGoldLimbMat);
    pack.position.set(0, 0.78, -0.26);
    this.ghostVisual.add(pack);

    // Testa
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), this.ghostGoldMat);
    headMesh.position.y = 1.24;
    this.ghostVisual.add(headMesh);

    // Visiera luminosa
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.16), this.ghostBrightGoldMat);
    visor.position.set(0, 1.26, 0.17);
    this.ghostVisual.add(visor);

    // Cresta sull'elmo
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.28), this.ghostBrightGoldMat);
    crest.position.set(0, 1.44, -0.02);
    this.ghostVisual.add(crest);

    // Braccia
    const armGeo = new THREE.CapsuleGeometry(0.075, 0.3, 6, 8);
    this.ghostLeftArm = new THREE.Group();
    this.ghostLeftArm.position.set(-0.33, 0.95, 0);
    const lArmMesh = new THREE.Mesh(armGeo, this.ghostGoldLimbMat);
    lArmMesh.position.y = -0.18;
    this.ghostLeftArm.add(lArmMesh);
    this.ghostVisual.add(this.ghostLeftArm);

    this.ghostRightArm = new THREE.Group();
    this.ghostRightArm.position.set(0.33, 0.95, 0);
    const rArmMesh = new THREE.Mesh(armGeo, this.ghostGoldLimbMat);
    rArmMesh.position.y = -0.18;
    this.ghostRightArm.add(rArmMesh);
    this.ghostVisual.add(this.ghostRightArm);

    // Gambe
    const legGeo = new THREE.CapsuleGeometry(0.09, 0.28, 6, 8);
    this.ghostLeftLeg = new THREE.Group();
    this.ghostLeftLeg.position.set(-0.14, 0.44, 0);
    const lLegMesh = new THREE.Mesh(legGeo, this.ghostGoldLimbMat);
    lLegMesh.position.y = -0.22;
    this.ghostLeftLeg.add(lLegMesh);
    this.ghostVisual.add(this.ghostLeftLeg);

    this.ghostRightLeg = new THREE.Group();
    this.ghostRightLeg.position.set(0.14, 0.44, 0);
    const rLegMesh = new THREE.Mesh(legGeo, this.ghostGoldLimbMat);
    rLegMesh.position.y = -0.22;
    this.ghostRightLeg.add(rLegMesh);
    this.ghostVisual.add(this.ghostRightLeg);

    // Anello dorato ai piedi
    const ringGeo = new THREE.RingGeometry(0.34, 0.52, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.ghostRingMat = new THREE.MeshBasicMaterial({
      color: 0xffca4b,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, this.ghostRingMat);
    ring.position.y = 0.03;
    this.ghostRoot.add(ring);

    this.ghostRoot.visible = false;
    this.scene.add(this.ghostRoot);
  }

  setGhostPlayback(frames, enabled = this.ghostEnabled) {
    this.ghostFrames = Array.isArray(frames) && frames.length > 0 ? frames : null;
    this.ghostEnabled = Boolean(enabled);
    this.ghostCursor = 0;
    this.ghostWalkCycle = 0;
    this.ghostTrailAcc = 0;

    if (this.ghostFrames && this.ghostEnabled) {
      const f0 = this.ghostFrames[0];
      this.ghostRoot.position.set(f0.x, f0.y, f0.z);
      this.ghostVisual.rotation.set(0, f0.yaw, 0);
      this.ghostRoot.visible = true;
    } else if (this.ghostRoot) {
      this.ghostRoot.visible = false;
    }
  }

  resetGhostPlayback(enabled = this.ghostEnabled) {
    this.setGhostPlayback(this.ghostFrames, enabled);
  }

  setGhostEnabled(enabled) {
    this.ghostEnabled = Boolean(enabled);
    if (!this.ghostRoot) return;
    this.ghostRoot.visible = Boolean(this.ghostEnabled && this.ghostFrames && this.ghostFrames.length > 0);
  }

  clearGhost() {
    this.ghostFrames = null;
    this.ghostCursor = 0;
    if (this.ghostRoot) this.ghostRoot.visible = false;
  }

  updateGhost(dt, levelTime, particles) {
    if (!this.ghostRoot) return;
    if (!this.ghostEnabled || !this.ghostFrames || this.ghostFrames.length === 0) {
      this.ghostRoot.visible = false;
      return;
    }

    this.ghostRoot.visible = true;
    const frames = this.ghostFrames;
    const lastIdx = frames.length - 1;

    if (this.ghostCursor > lastIdx || (this.ghostCursor > 0 && frames[this.ghostCursor].t > levelTime)) {
      this.ghostCursor = 0;
    }
    while (this.ghostCursor < lastIdx - 1 && frames[this.ghostCursor + 1].t <= levelTime) {
      this.ghostCursor++;
    }

    const prev = frames[this.ghostCursor];
    const next = frames[Math.min(lastIdx, this.ghostCursor + 1)];
    const finished = levelTime >= frames[lastIdx].t;

    let hSpeed = 0;
    let activeFrame = prev;

    if (!finished && next.t > prev.t) {
      const span = next.t - prev.t;
      const alpha = THREE.MathUtils.clamp((levelTime - prev.t) / span, 0, 1);

      this._ghostPrevPos.set(prev.x, prev.y, prev.z);
      this._ghostNextPos.set(next.x, next.y, next.z);
      this._ghostInterpPos.lerpVectors(this._ghostPrevPos, this._ghostNextPos, alpha);
      this.ghostRoot.position.copy(this._ghostInterpPos);

      let yawDiff = next.yaw - prev.yaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      this.ghostVisual.rotation.y = prev.yaw + yawDiff * alpha;

      hSpeed = Math.hypot(next.x - prev.x, next.z - prev.z) / span;
      activeFrame = alpha < 0.5 ? prev : next;
    } else {
      const last = frames[lastIdx];
      this.ghostRoot.position.set(last.x, last.y, last.z);
      this.ghostVisual.rotation.y = last.yaw;
      activeFrame = last;
    }

    // Animazione arti fluida coerente con velocità e stato
    const grounded = Boolean(activeFrame.grounded);
    const dashing = Boolean(activeFrame.dashing);
    const pounding = Boolean(activeFrame.pounding);

    const targetLean = dashing ? 0.35 : (!finished ? Math.min(0.18, hSpeed * 0.015) : 0);
    this.ghostVisual.rotation.x = THREE.MathUtils.lerp(
      this.ghostVisual.rotation.x,
      pounding ? 0 : targetLean,
      Math.min(1, dt * 12)
    );

    if (dashing) {
      this.ghostLeftLeg.rotation.x = THREE.MathUtils.lerp(this.ghostLeftLeg.rotation.x, 0.45, dt * 14);
      this.ghostRightLeg.rotation.x = THREE.MathUtils.lerp(this.ghostRightLeg.rotation.x, -0.35, dt * 14);
      this.ghostLeftArm.rotation.x = THREE.MathUtils.lerp(this.ghostLeftArm.rotation.x, 0.85, dt * 14);
      this.ghostRightArm.rotation.x = THREE.MathUtils.lerp(this.ghostRightArm.rotation.x, 0.85, dt * 14);
      this.ghostVisual.position.y = 0;

      this.ghostTrailAcc += dt;
      if (particles && this.ghostTrailAcc >= 0.045) {
        this.ghostTrailAcc = 0;
        particles.spawnTrail(this.ghostRoot.position, 0xffca4b);
      }
    } else if (grounded && hSpeed > 0.6 && !finished) {
      this.ghostWalkCycle += dt * hSpeed * 1.45;
      const swing = Math.sin(this.ghostWalkCycle) * 0.72;
      this.ghostLeftLeg.rotation.x = swing;
      this.ghostRightLeg.rotation.x = -swing;
      this.ghostLeftArm.rotation.x = -swing * 0.85;
      this.ghostRightArm.rotation.x = swing * 0.85;
      this.ghostVisual.position.y = Math.abs(Math.sin(this.ghostWalkCycle)) * 0.07;
    } else if (!grounded && !finished) {
      this.ghostLeftLeg.rotation.x = THREE.MathUtils.lerp(this.ghostLeftLeg.rotation.x, 0.35, dt * 10);
      this.ghostRightLeg.rotation.x = THREE.MathUtils.lerp(this.ghostRightLeg.rotation.x, -0.35, dt * 10);
      this.ghostLeftArm.rotation.x = THREE.MathUtils.lerp(this.ghostLeftArm.rotation.x, -2.2, dt * 8);
      this.ghostRightArm.rotation.x = THREE.MathUtils.lerp(this.ghostRightArm.rotation.x, -2.2, dt * 8);
      this.ghostVisual.position.y = 0;
    } else {
      const idle = Math.sin(performance.now() * 0.004) * 0.04;
      this.ghostLeftLeg.rotation.x = THREE.MathUtils.lerp(this.ghostLeftLeg.rotation.x, 0, dt * 12);
      this.ghostRightLeg.rotation.x = THREE.MathUtils.lerp(this.ghostRightLeg.rotation.x, 0, dt * 12);
      this.ghostLeftArm.rotation.x = THREE.MathUtils.lerp(this.ghostLeftArm.rotation.x, idle, dt * 10);
      this.ghostRightArm.rotation.x = THREE.MathUtils.lerp(this.ghostRightArm.rotation.x, -idle, dt * 10);
      this.ghostVisual.position.y = 0;
    }

    // Leggera pulsazione aurea
    const pulse = 0.54 + Math.sin(performance.now() * 0.006) * 0.06;
    this.ghostGoldMat.opacity = pulse;
    this.ghostGoldLimbMat.opacity = pulse - 0.02;
    this.ghostRingMat.opacity = grounded ? 0.55 : 0.25;
  }

  _updateEchoVisuals(dt, walkCycle, grounded) {
    this.echoRoot.visible = true;
    this.echoRoot.position.copy(this.echoPos);
    this.echoVisual.rotation.y = this.echoYaw;

    if (grounded) {
      const swing = Math.sin(walkCycle) * 0.72;
      this.echoLeftLeg.rotation.x = swing;
      this.echoRightLeg.rotation.x = -swing;
      this.echoLeftArm.rotation.x = -swing * 0.85;
      this.echoRightArm.rotation.x = swing * 0.85;
      this.echoVisual.position.y = Math.abs(Math.sin(walkCycle)) * 0.07;
    } else {
      this.echoLeftLeg.rotation.x = 0.35;
      this.echoRightLeg.rotation.x = -0.35;
      this.echoLeftArm.rotation.x = -2.2;
      this.echoRightArm.rotation.x = -2.2;
      this.echoVisual.position.y = 0;
    }
  }

  setSpawn(vec3) {
    this.spawnPoint.copy(vec3);
  }

  respawn(particles, audio, playSound = false, countAsFall = playSound) {
    if (countAsFall && typeof this.onFall === 'function') {
      this.onFall();
    }

    this.pos.copy(this.spawnPoint);
    this.vel.set(0, 0, 0);
    this.grounded = false;
    this.currentPlatform = null;
    this.fromJumpPad = false;
    this.canDoubleJump = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashInvulnTimer = 0.4;
    this.isPounding = false;
    this.poundWindup = 0;
    this.justPounded = false;
    this.portalCooldown = 0;
    this.portalMomentumTimer = 0;
    this.echoClock = 0;
    this.echoHead = 0;
    this.echoCount = 0;
    this.echoActive = false;
    this.echoHarmful = false;
    if (this.echoRoot) this.echoRoot.visible = false;
    this.squash.set(0.75, 1.3, 0.75);
    this.root.position.copy(this.pos);
    if (particles) {
      particles.spawnRing(this.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xffca4b, 0.4, 2.2, 0.35);
    }
    if (playSound && audio) audio.playHurt();
  }

  getDashReadyRatio() {
    return 1 - Math.max(0, this.dashCooldown) / this.dashMaxCooldown;
  }

  update(dt, input, cameraYaw, levelManager, particles, audio, triggerShake) {
    this.justPounded = false;

    const isLowGravity = this.activeMutator === 'lowGravity';
    const activeGravity = isLowGravity ? 18.5 : this.gravity;
    const activeFallGravity = isLowGravity ? 22.5 : this.fallGravity;
    const activeJumpForce = isLowGravity ? 12.2 : this.jumpForce;
    const activeDoubleJumpForce = isLowGravity ? 10.8 : this.doubleJumpForce;

    // 1. Trasporto da piattaforma mobile su cui poggiamo
    if (this.grounded && this.currentPlatform && this.currentPlatform.delta) {
      this.pos.add(this.currentPlatform.delta);
    }

    // 2. Aggiornamento timer
    if (this.grounded) {
      this.coyoteTimer = 0.14;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.consumeJump()) {
      this.jumpBufferTimer = 0.14;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashInvulnTimer = Math.max(0, this.dashInvulnTimer - dt);

    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    this.portalMomentumTimer = Math.max(0, this.portalMomentumTimer - dt);

    // 3. Direzione di input relativa alla telecamera
    const moveInput = input.getMoveVector();
    const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const wishDir = new THREE.Vector3()
      .addScaledVector(forward, moveInput.z)
      .addScaledVector(right, moveInput.x);
    const hasMoveInput = wishDir.lengthSq() > 0.001;
    if (hasMoveInput) wishDir.normalize();

    // 4. Gestione Dash
    if (input.consumeDash() && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashTimer = this.dashDuration;
      this.dashInvulnTimer = this.dashDuration + 0.12;
      this.dashCooldown = this.dashMaxCooldown;
      this.isPounding = false;
      this.poundWindup = 0;
      this.fromJumpPad = false;

      if (hasMoveInput) {
        this.dashDir.copy(wishDir);
        this.facingYaw = Math.atan2(wishDir.x, wishDir.z);
      } else {
        this.dashDir.set(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw)).normalize();
      }

      this.vel.set(this.dashDir.x * this.dashSpeed, 0, this.dashDir.z * this.dashSpeed);
      this.squash.set(0.72, 0.85, 1.45);
      audio.playDash();

      const dashRingColor = this.activeTrailSkin?.rainbow
        ? 0x38e8ff
        : (this.activeTrailSkin?.colors?.[0] ?? 0x38e8ff);
      particles.spawnRing(this.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), dashRingColor, 0.4, 2.0, 0.25);
      triggerShake(0.14);
    }

    // 5. Gestione Ground Pound (Schianto in aria)
    if (input.consumePound() && !this.grounded && this.dashTimer <= 0 && !this.isPounding) {
      this.isPounding = true;
      this.poundWindup = 0.11;
      this.fromJumpPad = false;
      this.vel.set(0, 2.2, 0);
      this.squash.set(1.25, 0.72, 1.25);
      audio.playGroundPoundStart();
    }

    // 6. Fisica attiva per stato
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vel.set(this.dashDir.x * this.dashSpeed, 0, this.dashDir.z * this.dashSpeed);
      this.dashTrailAcc += dt;
      if (this.dashTrailAcc >= 0.022) {
        this.dashTrailAcc = 0;
        particles.spawnCustomTrail(this.pos, this.activeTrailSkin);
      }
      if (this.dashTimer <= 0) {
        this.vel.x *= 0.45;
        this.vel.z *= 0.45;
      }
    } else if (this.isPounding) {
      if (this.poundWindup > 0) {
        this.poundWindup -= dt;
        this.vel.x *= 0.85;
        this.vel.z *= 0.85;
        this.vel.y = 0;
        this.visual.rotation.x += dt * 26;
      } else {
        this.visual.rotation.x = 0;
        this.vel.x = 0;
        this.vel.z = 0;
        this.vel.y = -34;
        particles.spawnStompTrail(this.pos, this.activeStompSkin);
      }
    } else {
      const baseSurface = (this.grounded && this.currentPlatform?.surface) || 'normal';
      const surface = this.activeMutator === 'ice' && this.grounded ? 'ice' : baseSurface;
      if (this.grounded) {
        this.lastGroundSurface = surface;
      } else if (this.coyoteTimer <= 0) {
        this.lastGroundSurface = 'normal';
      }

      let effectiveMaxSpeed = this.maxSpeed;
      let accel = this.grounded ? this.groundAccel : (this.portalMomentumTimer > 0 ? 18 : this.airAccel);
      let friction = this.grounded ? this.groundFriction : (this.portalMomentumTimer > 0 ? 2.4 : this.airDrag);

      if (this.grounded) {
        if (surface === 'ice') {
          effectiveMaxSpeed = this.maxSpeed * 1.18;
          accel = 20;
          friction = 5.5;
        } else if (surface === 'snow') {
          effectiveMaxSpeed = this.maxSpeed * 0.56;
          accel = 46;
          friction = 85;
        }
      }

      if (hasMoveInput) {
        const currentHSpeed = Math.hypot(this.vel.x, this.vel.z);
        const keepBoost = !this.grounded && this.portalMomentumTimer > 0 && currentHSpeed > effectiveMaxSpeed;
        const targetSpeed = keepBoost ? currentHSpeed : effectiveMaxSpeed;
        const targetVX = wishDir.x * targetSpeed;
        const targetVZ = wishDir.z * targetSpeed;
        const dvx = targetVX - this.vel.x;
        const dvz = targetVZ - this.vel.z;
        const dLen = Math.hypot(dvx, dvz);
        const maxStep = accel * dt;
        if (dLen <= maxStep) {
          this.vel.x = targetVX;
          this.vel.z = targetVZ;
        } else {
          this.vel.x += (dvx / dLen) * maxStep;
          this.vel.z += (dvz / dLen) * maxStep;
        }

        const targetYaw = Math.atan2(wishDir.x, wishDir.z);
        let diff = targetYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 14);
      } else {
        const hSpeed = Math.hypot(this.vel.x, this.vel.z);
        if (hSpeed > 0.001) {
          const drop = Math.min(hSpeed, friction * dt);
          const ratio = (hSpeed - drop) / hSpeed;
          this.vel.x *= ratio;
          this.vel.z *= ratio;
        }
      }

      const currentHSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (currentHSpeed > this.maxSpeed * 0.82) {
        this.runTrailAcc += dt;
        if (this.runTrailAcc >= 0.085) {
          this.runTrailAcc = 0;
          particles.spawnCustomTrail(this.pos, this.activeTrailSkin);
        }
      } else {
        this.runTrailAcc = 0;
      }

      if (this.grounded && (surface === 'ice' || surface === 'snow')) {
        if (currentHSpeed > 2.2 && Math.random() < dt * 16) {
          particles.spawnTrail(this.pos, surface === 'ice' ? 0xaef4ff : 0xffffff);
        }
      }

      // Salto (Coyote Time + Jump Buffering) & Doppio Salto
      if (this.jumpBufferTimer > 0) {
        if (this.coyoteTimer > 0) {
          const isSnowJump = surface === 'snow' || this.lastGroundSurface === 'snow';
          this.vel.y = isSnowJump ? activeJumpForce * 0.68 : activeJumpForce;
          this.grounded = false;
          this.currentPlatform = null;
          this.lastGroundSurface = 'normal';
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.canDoubleJump = true;
          this.fromJumpPad = false;
          this.squash.set(
            isSnowJump ? 0.86 : 0.76,
            isSnowJump ? 1.16 : 1.32,
            isSnowJump ? 0.86 : 0.76
          );
          audio.playJump();
          particles.spawnBurst(
            this.pos.clone().add(new THREE.Vector3(0, 0.1, 0)),
            0xffffff,
            isSnowJump ? 12 : 6,
            isSnowJump ? 4.2 : 3.2,
            isSnowJump ? 0.35 : 0.25,
            10
          );
        } else if (this.canDoubleJump) {
          this.vel.y = activeDoubleJumpForce;
          this.canDoubleJump = false;
          this.jumpBufferTimer = 0;
          this.fromJumpPad = false;
          this.squash.set(0.72, 1.36, 0.72);
          audio.playDoubleJump();
          particles.spawnDoubleJumpEffect(this.pos, this.activeDoubleJumpSkin);
        }
      }

      // Salto a lunghezza variabile
      if (!input.isJumpHeld() && this.vel.y > 4.5 && !this.fromJumpPad) {
        this.vel.y *= Math.pow(0.28, dt * 9);
      }

      // Gravità
      const g = this.vel.y < 0 ? activeFallGravity : activeGravity;
      this.vel.y = Math.max(-40, this.vel.y - g * dt);
    }

    // 7. Sub-stepping e risoluzione collisioni AABB contro piattaforme
    const moveDist = this.vel.length() * dt;
    const substeps = Math.min(4, Math.max(1, Math.ceil(moveDist / 0.32)));
    const subDt = dt / substeps;

    let landedThisFrame = false;
    let landedPlatform = null;
    const wasGrounded = this.grounded;
    const wasPounding = this.isPounding && this.poundWindup <= 0;
    this.grounded = false;

    for (let s = 0; s < substeps; s++) {
      this.pos.x += this.vel.x * subDt;
      this._resolveHorizontal('x', levelManager.solids);

      this.pos.z += this.vel.z * subDt;
      this._resolveHorizontal('z', levelManager.solids);

      this.pos.y += this.vel.y * subDt;
      const yHit = this._resolveVertical(levelManager.solids);
      if (yHit) {
        landedThisFrame = true;
        landedPlatform = yHit;
      }

      // Controllo Jump Pad
      const pad = this._checkJumpPads(levelManager.jumpPads);
      if (pad) {
        const isSuper = this.isPounding;
        this.vel.y = isSuper ? pad.power * 1.28 : pad.power;
        this.pos.y = pad.topY + 0.08;
        this.grounded = false;
        this.currentPlatform = null;
        this.fromJumpPad = true;
        this.canDoubleJump = true;
        this.isPounding = false;
        this.poundWindup = 0;
        this.dashCooldown = Math.min(this.dashCooldown, 0.15);
        this.squash.set(0.68, 1.45, 0.68);
        pad.bounceAnim = 1.0;
        audio.playBounce(isSuper);
        particles.spawnRing(
          new THREE.Vector3(pad.pos.x, pad.topY + 0.15, pad.pos.z),
          isSuper ? 0xffca4b : 0x38ff9c,
          0.6,
          isSuper ? 3.8 : 2.8,
          0.42
        );
        particles.spawnBurst(this.pos, isSuper ? 0xffca4b : 0x38ff9c, isSuper ? 18 : 10, 7, 0.45, 10);
        triggerShake(isSuper ? 0.32 : 0.16);
        landedThisFrame = false;
        break;
      }
    }

    if (landedThisFrame) {
      this.grounded = true;
      this.currentPlatform = landedPlatform;
      this.canDoubleJump = true;
      this.fromJumpPad = false;

      if (wasPounding) {
        this.isPounding = false;
        this.poundWindup = 0;
        this.justPounded = true;
        this.visual.rotation.x = 0;
        this.squash.set(1.5, 0.55, 1.5);
        audio.playGroundPoundImpact();
        particles.spawnStompImpact(this.pos, this.activeStompSkin);
        triggerShake(0.36);
      } else if (!wasGrounded) {
        this.squash.set(1.24, 0.78, 1.24);
      }
    } else {
      this.currentPlatform = null;
    }

    // 8. Controllo caduta nel vuoto
    if (this.pos.y < levelManager.killY) {
      if (levelManager.isInfiniteTower) {
        levelManager.triggerTowerDeath(this, particles, audio);
      } else {
        this.respawn(particles, audio, true, true);
      }
      triggerShake(0.25);
      return;
    }

    // 9. Controllo pericoli
    if (this.dashInvulnTimer <= 0 && levelManager.checkHazards(this.pos, this.radius, this.height)) {
      particles.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xff4e6a, 18, 7, 0.5, 12);
      if (levelManager.isInfiniteTower) {
        levelManager.triggerTowerDeath(this, particles, audio);
      } else {
        this.respawn(particles, audio, true, true);
      }
      triggerShake(0.32);
      return;
    }

    // 9b. Eco del Crepuscolo
    const echoZone = levelManager.getActiveEchoConfig(this.pos);
    if (echoZone) {
      this.echoClock += dt;
      const slot = this.echoBuffer[this.echoHead];
      slot.t = this.echoClock;
      slot.pos.copy(this.pos);
      slot.yaw = this.facingYaw;
      slot.walkCycle = this.walkCycle;
      slot.grounded = this.grounded;
      this.echoHead = (this.echoHead + 1) % this.echoBuffer.length;
      if (this.echoCount < this.echoBuffer.length) this.echoCount++;

      const delay = echoZone.delay ?? 1.5;
      const targetTime = this.echoClock - delay;

      if (targetTime <= 0) {
        const firstIdx = (this.echoHead - this.echoCount + this.echoBuffer.length) % this.echoBuffer.length;
        const startSample = this.echoBuffer[firstIdx];
        this.echoActive = true;
        this.echoHarmful = false;
        this.echoPos.copy(startSample.pos);
        this.echoYaw = startSample.yaw;

        const ratio = Math.max(0.15, this.echoClock / Math.max(0.01, delay));
        this.echoBodyMat.opacity = 0.22 + ratio * 0.35;
        this.echoRingMat.color.setHex(0xa855f7);
        this.echoRingMat.opacity = 0.35 + ratio * 0.35;
        this._updateEchoVisuals(dt, startSample.walkCycle, startSample.grounded);
      } else {
        let newer = null;
        let older = null;
        for (let i = 0; i < this.echoCount; i++) {
          const idx = (this.echoHead - 1 - i + this.echoBuffer.length) % this.echoBuffer.length;
          const s = this.echoBuffer[idx];
          if (s.t >= targetTime) {
            newer = s;
          } else {
            older = s;
            break;
          }
        }

        const sample = newer || older;
        if (sample) {
          this.echoActive = true;
          this.echoHarmful = true;
          if (newer && older && newer.t > older.t) {
            const alpha = (targetTime - older.t) / (newer.t - older.t);
            this.echoPos.lerpVectors(older.pos, newer.pos, alpha);
            this.echoYaw = newer.yaw;
          } else {
            this.echoPos.copy(sample.pos);
            this.echoYaw = sample.yaw;
          }

          this.echoBodyMat.opacity = 0.78;
          this.echoRingMat.color.setHex(0xff2a6d);
          this.echoRingMat.opacity = 0.75 + Math.sin(this.echoClock * 10) * 0.15;
          this._updateEchoVisuals(dt, sample.walkCycle, sample.grounded);

          if (Math.random() < dt * 14) {
            particles.spawnTrail(this.echoPos, 0x9333ea);
          }

          const dx = this.pos.x - this.echoPos.x;
          const dz = this.pos.z - this.echoPos.z;
          const horizDist = Math.hypot(dx, dz);
          const vertOverlap = Math.abs((this.pos.y + this.height * 0.5) - (this.echoPos.y + this.height * 0.5));

          if (horizDist < this.radius * 1.65 && vertOverlap < this.height * 0.85) {
            particles.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.75, 0)), 0xff2a6d, 20, 7.5, 0.5, 10);
            particles.spawnRing(this.echoPos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xa855f7, 0.4, 2.8, 0.4);
            if (levelManager.isInfiniteTower) {
              levelManager.triggerTowerDeath(this, particles, audio);
            } else {
              this.respawn(particles, audio, true, true);
            }
            triggerShake(0.34);
            return;
          }
        }
      }
    } else if (this.echoActive || this.echoCount > 0) {
      this.echoClock = 0;
      this.echoHead = 0;
      this.echoCount = 0;
      this.echoActive = false;
      this.echoHarmful = false;
      if (this.echoRoot) this.echoRoot.visible = false;
    }

    // 10. Aggiornamento grafica personaggio & ombra a terra
    this._updateVisuals(dt);
    this._updateDropShadow(levelManager.solids);
  }

  _canStepOnto(targetTopY, solids, ignoreSolid) {
    const r = this.radius * 0.9;
    const minY = targetTopY + 0.02;
    const maxY = targetTopY + this.height;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (s === ignoreSolid || s.disabled) continue;
      const b = s.box;
      if (
        this.pos.x + r > b.minX &&
        this.pos.x - r < b.maxX &&
        this.pos.z + r > b.minZ &&
        this.pos.z - r < b.maxZ &&
        maxY > b.minY &&
        minY < b.maxY
      ) {
        return false;
      }
    }
    return true;
  }

  _resolveHorizontal(axis, solids) {
    const r = this.radius;
    const minY = this.pos.y + 0.08;
    const maxY = this.pos.y + this.height - 0.04;

    for (let i = 0; i < solids.length; i++) {
      const solid = solids[i];
      if (solid.disabled) continue;
      const b = solid.box;
      if (maxY <= b.minY || minY >= b.maxY) continue;

      if (
        this.pos.x + r > b.minX &&
        this.pos.x - r < b.maxX &&
        this.pos.z + r > b.minZ &&
        this.pos.z - r < b.maxZ
      ) {
        // Ledge Forgiveness: salita morbida dello scalino se i piedi sfiorano il bordo superiore
        const stepHeight = b.maxY - this.pos.y;
        if (
          stepHeight > 0 &&
          stepHeight <= 0.34 &&
          this.vel.y <= 4.5 &&
          !this.isPounding &&
          this._canStepOnto(b.maxY, solids, solid)
        ) {
          this.pos.y = b.maxY + 0.002;
          if (this.vel.y < 0) this.vel.y = 0;
          continue;
        }

        if (axis === 'x') {
          if (this.vel.x > 0) {
            this.pos.x = b.minX - r;
          } else if (this.vel.x < 0) {
            this.pos.x = b.maxX + r;
          } else {
            const penL = (this.pos.x + r) - b.minX;
            const penR = b.maxX - (this.pos.x - r);
            this.pos.x += penL < penR ? -penL : penR;
          }
          this.vel.x = 0;
        } else {
          if (this.vel.z > 0) {
            this.pos.z = b.minZ - r;
          } else if (this.vel.z < 0) {
            this.pos.z = b.maxZ + r;
          } else {
            const penF = (this.pos.z + r) - b.minZ;
            const penB = b.maxZ - (this.pos.z - r);
            this.pos.z += penF < penB ? -penF : penB;
          }
          this.vel.z = 0;
        }
      }
    }
  }

  _resolveVertical(solids) {
    const r = this.radius * 0.94;
    let landedOn = null;

    for (let i = 0; i < solids.length; i++) {
      if (solids[i].disabled) continue;
      const plat = solids[i];
      const b = plat.box;
      if (this.pos.x + r <= b.minX || this.pos.x - r >= b.maxX) continue;
      if (this.pos.z + r <= b.minZ || this.pos.z - r >= b.maxZ) continue;

      if (this.pos.y < b.maxY && this.pos.y + this.height > b.minY) {
        if (this.vel.y <= 0 && this.pos.y >= b.maxY - 0.65) {
          this.pos.y = b.maxY;
          this.vel.y = 0;
          landedOn = plat;
        } else if (this.vel.y > 0 && this.pos.y + this.height <= b.minY + 0.65) {
          this.pos.y = b.minY - this.height;
          this.vel.y = 0;
        }
      }
    }
    return landedOn;
  }

  _checkJumpPads(jumpPads) {
    const r = this.radius;
    for (let i = 0; i < jumpPads.length; i++) {
      const pad = jumpPads[i];
      const b = pad.box;
      if (
        this.vel.y <= 3.0 &&
        this.pos.x + r > b.minX &&
        this.pos.x - r < b.maxX &&
        this.pos.z + r > b.minZ &&
        this.pos.z - r < b.maxZ &&
        this.pos.y >= pad.topY - 0.55 &&
        this.pos.y <= pad.topY + 0.45
      ) {
        return pad;
      }
    }
    return null;
  }

  _updateVisuals(dt) {
    this.root.position.copy(this.pos);
    this.visual.rotation.y = this.facingYaw;

    this.squash.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 12));
    this.visual.scale.copy(this.squash);

    const hSpeed = Math.hypot(this.vel.x, this.vel.z);

    const targetLean = this.dashTimer > 0 ? 0.35 : Math.min(0.18, hSpeed * 0.015);
    if (!this.isPounding) {
      this.visual.rotation.x = THREE.MathUtils.lerp(this.visual.rotation.x, targetLean, Math.min(1, dt * 12));
    }

    if (this.grounded && hSpeed > 0.6) {
      this.walkCycle += dt * hSpeed * 1.45;
      const swing = Math.sin(this.walkCycle) * 0.72;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.85;
      this.rightArm.rotation.x = swing * 0.85;
      this.visual.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.07;
    } else if (!this.grounded) {
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0.35, dt * 10);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -0.35, dt * 10);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -2.2, dt * 8);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -2.2, dt * 8);
      this.visual.position.y = 0;
    } else {
      const idle = Math.sin(performance.now() * 0.004) * 0.04;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 12);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 12);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, idle, dt * 10);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -idle, dt * 10);
      this.visual.position.y = 0;
    }

    this.dashShield.visible = this.dashInvulnTimer > 0.05;
    if (this.dashShield.visible) {
      this.dashShield.rotation.y += dt * 8;
      this.dashShield.rotation.x += dt * 5;
    }
  }

  _updateDropShadow(solids) {
    let bestY = -Infinity;
    for (let i = 0; i < solids.length; i++) {
      if (solids[i].disabled) continue;
      const b = solids[i].box;
      if (
        this.pos.x >= b.minX - 0.15 &&
        this.pos.x <= b.maxX + 0.15 &&
        this.pos.z >= b.minZ - 0.15 &&
        this.pos.z <= b.maxZ + 0.15 &&
        b.maxY <= this.pos.y + 0.1
      ) {
        if (b.maxY > bestY) bestY = b.maxY;
      }
    }

    if (bestY > -Infinity) {
      const dist = Math.max(0, this.pos.y - bestY);
      this.dropShadow.visible = dist < 18;
      this.dropShadow.position.set(this.pos.x, bestY + 0.03, this.pos.z);
      const scale = Math.max(0.35, 1 - dist * 0.055);
      this.dropShadow.scale.setScalar(scale);
      this.dropShadow.material.opacity = Math.max(0.08, 0.44 - dist * 0.028);
    } else {
      this.dropShadow.visible = false;
    }
  }
}