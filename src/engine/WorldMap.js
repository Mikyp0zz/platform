import * as THREE from 'three';

export class WorldMap {
  constructor(scene, sunLight, hemiLight, skyMat, domElement, items = [], onSelect, gemOptions = {}) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.skyMat = skyMat;
    this.domElement = domElement;
    this.items = items;
    this.onSelect = onSelect; // callback(index, launch)

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.visible = true;
    this.exploreMode = false;
    this.time = 0;
    this.selectedIndex = 0;
    this.hoveredIndex = -1;

    this.nodes = [];
    this.hitTargets = [];
    this.pathStones = [];
    this.clouds = [];
    this.collectedAccountGems = gemOptions.collectedGems ?? 0;
    this.totalPossibleGems = gemOptions.totalPossibleGems ?? 165;
    this.getGemProgress = typeof gemOptions.getGemProgress === 'function' ? gemOptions.getGemProgress : null;
    this.onLockedClick = typeof gemOptions.onLockedClick === 'function' ? gemOptions.onLockedClick : null;

    // Adattatore compatibile con Player.update() per viaggiare di persona nella mappa
    this.exploreWorld = {
      solids: [],
      jumpPads: [],
      killY: -6.5,
      isInfiniteTower: false,
      checkHazards: () => false,
      getActiveEchoConfig: () => null
    };
    this._dynamicColliders = [];
    this.portalTriggerCooldown = 0;

    // Camera e input mappa
    this.camTarget = new THREE.Vector3();
    this.camPos = new THREE.Vector3(0, 14, 22);
    this.orbitYaw = 0;
    this.exploreYaw = 0;
    this.explorePitch = 0.36;
    this._exploreLook = new THREE.Vector3();
    this._exploreCamPos = new THREE.Vector3();

    this.isDragging = false;
    this._downX = 0;
    this._downY = 0;
    this._lastX = 0;
    this._lastY = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-99, -99);

    this._buildSeaAndClouds();
    this._buildNodes();
    this._buildPawn();
    this._bindEvents();

    if (this.nodes.length > 0) {
      const startPos = this.nodes[0].islandPos;
      this.pawnPos = startPos.clone();
      this.pawn.position.copy(this.pawnPos);
      this.camTarget.copy(startPos);
    } else {
      this.pawnPos = new THREE.Vector3();
    }
  }

  applyEnvironment() {
    this.skyMat.uniforms.topColor.value.setHex(0x2563b8);
    this.skyMat.uniforms.bottomColor.value.setHex(0xffdfa8);
    this.scene.fog = new THREE.FogExp2(0xd8e8f8, 0.0045);
    this.sunLight.color.setHex(0xfff4dc);
    this.hemiLight.color.setHex(0xa8d8ff);
    this.hemiLight.groundColor.setHex(0x5c7a99);
  }

  setVisible(flag) {
    this.visible = flag;
    this.group.visible = flag;
    if (!flag) {
      this.hoveredIndex = -1;
      this.isDragging = false;
      this.domElement.style.cursor = 'default';
    } else {
      this.applyEnvironment();
      this._refreshLabels();
    }
  }

  setExploreMode(enabled, player = null) {
    this.exploreMode = Boolean(enabled);
    this.portalTriggerCooldown = 0.85;

    if (this.exploreMode) {
      this.hoveredIndex = -1;
      this.domElement.style.cursor = 'grab';
      if (this.pawn) this.pawn.visible = false;

      if (player) {
        const node = this.nodes[this.selectedIndex] || this.nodes[0];
        const spawn = node
          ? new THREE.Vector3(node.group.position.x, node.group.position.y + 0.65, node.group.position.z + 1.45)
          : new THREE.Vector3(0, 1, 0);

        player.setMutator('none');
        player.setSpawn(spawn);
        player.respawn(null, null, false, false);
        player.facingYaw = Math.PI;
        player.root.visible = true;
        player.dropShadow.visible = true;

        this.exploreYaw = 0;
        this.explorePitch = 0.36;
        this._exploreLook.set(player.pos.x, player.pos.y + 1.35, player.pos.z);
        this._exploreCamPos.set(player.pos.x, player.pos.y + 4.4, player.pos.z + 7.8);
      }
    } else {
      if (player) {
        player.root.visible = false;
        player.dropShadow.visible = false;
        player.vel.set(0, 0, 0);
      }
      const node = this.nodes[this.selectedIndex];
      if (node && this.pawn) {
        this.pawnPos.copy(node.islandPos);
        this.pawn.position.copy(this.pawnPos);
        this.pawn.visible = true;
      }
      this.orbitYaw = THREE.MathUtils.clamp(this.orbitYaw, -0.65, 0.65);
    }
  }

  getExploreCameraYaw() {
    return this.exploreYaw;
  }

  setGemProgress(collected, total) {
    this.collectedAccountGems = collected;
    if (typeof total === 'number' && total > 0) this.totalPossibleGems = total;
    this._refreshLabels();
  }

  _getCurrentGems() {
    if (this.getGemProgress) {
      const res = this.getGemProgress();
      if (res && typeof res.collected === 'number') {
        this.collectedAccountGems = res.collected;
        if (typeof res.total === 'number') this.totalPossibleGems = res.total;
      }
    }
    return { collected: this.collectedAccountGems, total: this.totalPossibleGems };
  }

  isNodeLocked(index) {
    const node = this.nodes[index];
    if (!node || !node.data?.isInfiniteTower) return false;
    const { collected, total } = this._getCurrentGems();
    return collected < total;
  }

  selectNode(index, emit = true) {
    if (index < 0 || index >= this.nodes.length) return;
    this.selectedIndex = index;
    this._refreshLabels();
    if (emit && this.onSelect) {
      this.onSelect(this.selectedIndex, false);
    }
  }

  stepSelection(dir) {
    if (this.nodes.length === 0) return;
    const next = (this.selectedIndex + dir + this.nodes.length) % this.nodes.length;
    this.selectNode(next, true);
  }

  launchSelected() {
    if (this.nodes.length === 0) return;
    if (this.isNodeLocked(this.selectedIndex)) {
      const { collected, total } = this._getCurrentGems();
      this._refreshLabels();
      if (this.onLockedClick) {
        this.onLockedClick(collected, total);
      }
      return;
    }
    if (this.onSelect) {
      this.onSelect(this.selectedIndex, true);
    }
  }

  _registerDynamicSolid({ getCenter, size, surface = 'normal' }) {
    const c = getCenter();
    const solid = {
      disabled: false,
      surface,
      size: new THREE.Vector3(size[0], size[1], size[2]),
      delta: new THREE.Vector3(),
      prevCenter: c.clone(),
      box: {
        minX: c.x - size[0] * 0.5,
        maxX: c.x + size[0] * 0.5,
        minY: c.y - size[1] * 0.5,
        maxY: c.y + size[1] * 0.5,
        minZ: c.z - size[2] * 0.5,
        maxZ: c.z + size[2] * 0.5
      }
    };
    this.exploreWorld.solids.push(solid);
    this._dynamicColliders.push({ solid, getCenter });
    return solid;
  }

  _syncExploreColliders() {
    for (let i = 0; i < this._dynamicColliders.length; i++) {
      const entry = this._dynamicColliders[i];
      const s = entry.solid;
      const c = entry.getCenter();

      s.delta.subVectors(c, s.prevCenter);
      s.prevCenter.copy(c);

      const hx = s.size.x * 0.5;
      const hy = s.size.y * 0.5;
      const hz = s.size.z * 0.5;
      s.box.minX = c.x - hx;
      s.box.maxX = c.x + hx;
      s.box.minY = c.y - hy;
      s.box.maxY = c.y + hy;
      s.box.minZ = c.z - hz;
      s.box.maxZ = c.z + hz;
    }
  }

  _buildSeaAndClouds() {
    // Mare di nuvole / oceano luminoso sotto l'arcipelago
    const seaGeo = new THREE.PlaneGeometry(260, 260, 24, 24);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x3b82c4,
      roughness: 0.35,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88
    });
    this.sea = new THREE.Mesh(seaGeo, seaMat);
    this.sea.position.y = -4.2;
    this.sea.receiveShadow = true;
    this.group.add(this.sea);

    // Nuvole decorative attorno alle isole
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      transparent: true,
      opacity: 0.65
    });

    for (let i = 0; i < 16; i++) {
      const cloud = new THREE.Group();
      const angle = (i / 16) * Math.PI * 2;
      const radius = 26 + (i % 4) * 11;
      const cx = Math.cos(angle) * radius;
      const cy = 6 + (i % 3) * 3.5;
      const cz = Math.sin(angle) * radius;
      cloud.position.set(cx, cy, cz);

      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(
          new THREE.BoxGeometry(3.8 + p * 1.1, 1.2, 2.8),
          cloudMat
        );
        puff.position.set((p - 1) * 2.2, (p % 2) * 0.4, (p % 2) * 0.6);
        cloud.add(puff);
      }

      this.group.add(cloud);
      this.clouds.push({ mesh: cloud, baseY: cy, phase: i * 0.9 });
    }
  }

  _buildNodes() {
    const count = this.items.length;
    const spacingX = 11.5;
    const startX = -((count - 1) * spacingX) / 2;

    this.items.forEach((item, idx) => {
      const theme = item.theme || {};
      const stoneColor = theme.stone ?? 0xece7dc;
      const trimColor = theme.trim ?? 0x4bbf8a;
      const accentColor = theme.moving ?? 0x38e8ff;

      const t = count > 1 ? idx / (count - 1) : 0.5;
      const x = startX + idx * spacingX;
      const z = Math.sin(t * Math.PI) * -6.5 + (idx % 2 === 0 ? 1.8 : -1.8);
      const isTower = Boolean(item.isInfiniteTower);
      const y = idx * 0.55 + (isTower ? 2.6 : 0);
      const islandScale = isTower ? 1.22 : 1.0;

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(x, y, z);

      const stoneMat = new THREE.MeshStandardMaterial({ color: stoneColor, roughness: 0.7, metalness: 0.1 });
      const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.35, metalness: 0.4 });
      const underMat = new THREE.MeshStandardMaterial({ color: 0x262d3f, roughness: 0.85 });

      // Isola principale (cilindro + bordo + cono inferiore)
      const islandTop = new THREE.Mesh(
        new THREE.CylinderGeometry(3.1 * islandScale, 2.7 * islandScale, 1.1, 12),
        stoneMat
      );
      islandTop.castShadow = true;
      islandTop.receiveShadow = true;
      nodeGroup.add(islandTop);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(3.25 * islandScale, 3.25 * islandScale, 0.28, 12),
        trimMat
      );
      rim.position.y = 0.48;
      rim.receiveShadow = true;
      nodeGroup.add(rim);

      const bottomCone = new THREE.Mesh(
        new THREE.ConeGeometry(2.65 * islandScale, 3.4, 8),
        underMat
      );
      bottomCone.rotation.x = Math.PI;
      bottomCone.position.y = -2.2;
      nodeGroup.add(bottomCone);

      const portalMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 1.1,
        roughness: 0.25,
        metalness: 0.6
      });

      let portalLocalOffset = new THREE.Vector3(0, 1.95, 0);

      if (isTower) {
        // Guglia verticale monumentale che svetta sopra gli altri mondi
        const spireMat = new THREE.MeshStandardMaterial({
          color: 0xf8f5ec,
          roughness: 0.35,
          metalness: 0.25
        });
        const spireGoldMat = new THREE.MeshStandardMaterial({
          color: 0xffd166,
          emissive: 0xff9f1c,
          emissiveIntensity: 0.65,
          metalness: 0.8,
          roughness: 0.2
        });
        const tiers = [
          { rTop: 1.4, rBot: 1.9, h: 3.2, y: 2.1 },
          { rTop: 1.0, rBot: 1.4, h: 3.4, y: 5.3 },
          { rTop: 0.55, rBot: 1.0, h: 3.6, y: 8.6 },
          { rTop: 0.05, rBot: 0.52, h: 2.8, y: 11.7 }
        ];
        tiers.forEach((tr, tIdx) => {
          const seg = new THREE.Mesh(
            new THREE.CylinderGeometry(tr.rTop, tr.rBot, tr.h, 8),
            spireMat
          );
          seg.position.y = tr.y;
          seg.castShadow = true;
          nodeGroup.add(seg);

          const band = new THREE.Mesh(
            new THREE.TorusGeometry(tr.rBot * 1.04, 0.08, 8, 24),
            spireGoldMat
          );
          band.rotation.x = Math.PI / 2;
          band.position.y = tr.y - tr.h * 0.45 + tIdx * 0.05;
          nodeGroup.add(band);
        });

        // Portale d'ingresso alla base della Torre per chi viaggia a piedi
        const baseGate = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1, 10, 32), portalMat);
        baseGate.position.set(0, 1.85, 2.55);
        nodeGroup.add(baseGate);
        portalLocalOffset.set(0, 1.85, 2.55);
      } else {
        for (let p = 0; p < 3; p++) {
          const ang = (p / 3) * Math.PI * 2 + idx;
          const pillarH = 0.7 + ((idx + p) % 3) * 0.45;
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, pillarH, 0.55), trimMat);
          pillar.position.set(Math.cos(ang) * 2.25, 0.6 + pillarH / 2, Math.sin(ang) * 2.25);
          pillar.castShadow = true;
          nodeGroup.add(pillar);
        }
      }

      const portalRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.1, 10, 32),
        portalMat
      );
      portalRing.position.y = isTower ? 13.8 : 1.95;
      nodeGroup.add(portalRing);

      const labelSprite = this._createLabelSprite(idx, item, idx === this.selectedIndex);
      labelSprite.position.set(0, isTower ? 16.0 : 4.1, 0);
      nodeGroup.add(labelSprite);

      // Collider invisibile leggermente più ampio per facilitare il click col mouse
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(3.5 * islandScale, 3.5 * islandScale, 4.2, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 1.4;
      hitMesh.userData.nodeIndex = idx;
      nodeGroup.add(hitMesh);
      this.hitTargets.push(hitMesh);

      this.group.add(nodeGroup);

      // Due rettangoli incrociati approssimano la piattaforma circolare senza angoli invisibili
      const wMajor = 5.8 * islandScale;
      const wMinor = 4.0 * islandScale;
      const deckSurface = theme.moving === 0x7ee8ff ? 'ice' : 'normal';

      this._registerDynamicSolid({
        getCenter: () => new THREE.Vector3(nodeGroup.position.x, nodeGroup.position.y - 0.18, nodeGroup.position.z),
        size: [wMajor, 1.6, wMinor],
        surface: deckSurface
      });
      this._registerDynamicSolid({
        getCenter: () => new THREE.Vector3(nodeGroup.position.x, nodeGroup.position.y - 0.18, nodeGroup.position.z),
        size: [wMinor, 1.6, wMajor],
        surface: deckSurface
      });

      this.nodes.push({
        index: idx,
        data: item,
        group: nodeGroup,
        portalRing,
        portalLocalOffset,
        labelSprite,
        baseY: y,
        islandPos: new THREE.Vector3(x, y + 0.65, z)
      });
    });

    // Ponti di pietre fluttuanti camminabili tra un mondo e il successivo
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38e8ff,
      emissiveIntensity: 0.35,
      roughness: 0.4
    });

    for (let i = 0; i < this.nodes.length - 1; i++) {
      const a = this.nodes[i].islandPos;
      const b = this.nodes[i + 1].islandPos;
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const f = s / (steps + 1);
        const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.66, 0.32, 8), bridgeMat);
        stone.castShadow = true;
        stone.receiveShadow = true;
        const pos = new THREE.Vector3().lerpVectors(a, b, f);
        pos.y += Math.sin(f * Math.PI) * 0.45 - 0.18;
        stone.position.copy(pos);
        this.group.add(stone);

        this._registerDynamicSolid({
          getCenter: () => new THREE.Vector3(stone.position.x, stone.position.y - 0.04, stone.position.z),
          size: [1.45, 0.4, 1.45],
          surface: 'normal'
        });

        this.pathStones.push({ mesh: stone, baseY: pos.y, phase: i * 1.5 + s * 0.6 });
      }
    }
  }

  _buildPawn() {
    // Segnaposto giocatore in modalità panoramica
    this.pawn = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe4e483, roughness: 0.3, metalness: 0.2 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffb83d, roughness: 0.3, metalness: 0.65 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x38e8ff,
      emissive: 0x1fc8ff,
      emissiveIntensity: 1.5
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.7, 12), bodyMat);
    body.position.y = 0.55;
    body.castShadow = true;
    this.pawn.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), bodyMat);
    head.position.y = 1.12;
    head.castShadow = true;
    this.pawn.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.18), glowMat);
    visor.position.set(0, 1.14, 0.2);
    this.pawn.add(visor);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    this.pawn.add(ring);

    this.group.add(this.pawn);
  }

  _createLabelSprite(index, item, isSelected) {
    const isTower = Boolean(item?.isInfiniteTower);
    const { collected, total } = this._getCurrentGems();
    const locked = isTower && collected < total;

    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 152;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = locked
      ? 'rgba(28, 12, 24, 0.95)'
      : isSelected
        ? 'rgba(18, 28, 54, 0.96)'
        : 'rgba(10, 15, 30, 0.94)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 528, 120, 26);
    ctx.fill();

    ctx.lineWidth = isSelected ? 6 : 3;
    ctx.strokeStyle = locked
      ? '#ff4e6a'
      : isSelected
        ? '#ffca4b'
        : 'rgba(56, 232, 255, 0.55)';
    ctx.stroke();

    const num = String(index + 1).padStart(2, '0');
    ctx.fillStyle = locked ? '#ff7b93' : isSelected ? '#ffca4b' : '#38e8ff';
    ctx.font = 'bold 25px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      locked ? `🔒 MONDO ${num} SIGILLATO` : `MONDO ${num}`,
      280,
      56
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = locked ? 'bold 25px system-ui, sans-serif' : 'bold 33px system-ui, sans-serif';
    ctx.fillText(
      locked
        ? `RACCOGLI TUTTE LE GEMME: ${collected} / ${total}`
        : String(item.name || '').toUpperCase(),
      280,
      104
    );

    const tex = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      fog: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 10;
    sprite.scale.set(5.9, 1.6, 1);
    return sprite;
  }

  _refreshLabels() {
    this.nodes.forEach((node, idx) => {
      const selected = idx === this.selectedIndex || (!this.exploreMode && idx === this.hoveredIndex);
      const oldMap = node.labelSprite.material.map;
      const fresh = this._createLabelSprite(idx, node.data, selected);
      node.labelSprite.material.map = fresh.material.map;
      node.labelSprite.material.needsUpdate = true;
      if (oldMap) oldMap.dispose();
      fresh.material.dispose();
    });
  }

  _updatePointer(e) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  _pickNode(camera) {
    this.raycaster.setFromCamera(this.pointer, camera);
    const hits = this.raycaster.intersectObjects(this.hitTargets, false);
    if (hits.length > 0) {
      return hits[0].object.userData.nodeIndex;
    }
    return -1;
  }

  _bindEvents() {
    this.domElement.addEventListener('pointermove', (e) => {
      if (!this.visible) return;
      this._updatePointer(e);

      if (this.isDragging) {
        const dx = e.clientX - this._lastX;
        const dy = e.clientY - this._lastY;
        this._lastX = e.clientX;
        this._lastY = e.clientY;

        if (this.exploreMode) {
          this.exploreYaw -= dx * 0.0065;
          this.explorePitch = THREE.MathUtils.clamp(this.explorePitch + dy * 0.005, 0.1, 1.08);
        } else {
          this.orbitYaw = THREE.MathUtils.clamp(this.orbitYaw - dx * 0.005, -0.65, 0.65);
        }
      }
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      if (!this.visible || e.button !== 0) return;
      this._updatePointer(e);
      this.isDragging = true;
      this._downX = e.clientX;
      this._downY = e.clientY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      if (this.exploreMode) {
        this.domElement.style.cursor = 'grabbing';
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.visible || !this.isDragging) return;
      this.isDragging = false;

      if (this.exploreMode) {
        this.domElement.style.cursor = 'grab';
        return;
      }

      const moved = Math.hypot(e.clientX - this._downX, e.clientY - this._downY);
      if (moved < 6 && this.hoveredIndex >= 0) {
        if (this.hoveredIndex === this.selectedIndex) {
          this.launchSelected();
        } else {
          this.selectNode(this.hoveredIndex, true);
        }
      }
    });
  }

  update(dt, camera, player = null) {
    if (!this.visible) return;
    this.time += dt;
    this.portalTriggerCooldown = Math.max(0, this.portalTriggerCooldown - dt);

    // Hover detection solo in vista panoramica
    if (!this.exploreMode) {
      const hitIdx = this._pickNode(camera);
      if (hitIdx !== this.hoveredIndex) {
        this.hoveredIndex = hitIdx;
        this.domElement.style.cursor = hitIdx >= 0 ? 'pointer' : 'grab';
        this._refreshLabels();
      }
    }

    // Animazione isole e portali
    this.nodes.forEach((node, idx) => {
      const isSelected = idx === this.selectedIndex;
      node.group.position.y = node.baseY + Math.sin(this.time * 1.6 + idx * 1.1) * 0.22;
      node.portalRing.rotation.y += dt * (isSelected ? 2.4 : 0.9);
      const targetScale = isSelected ? 1.25 : 0.95;
      const curScale = node.portalRing.scale.x;
      node.portalRing.scale.setScalar(THREE.MathUtils.lerp(curScale, targetScale, Math.min(1, dt * 10)));
    });

    // Pietre ponte
    this.pathStones.forEach((s) => {
      s.mesh.position.y = s.baseY + Math.sin(this.time * 2.2 + s.phase) * 0.12;
    });

    // Aggiorna i collider AABB per la fisica del personaggio
    this._syncExploreColliders();

    // Nuvole
    this.clouds.forEach((c) => {
      c.mesh.position.y = c.baseY + Math.sin(this.time * 0.6 + c.phase) * 0.35;
    });

    if (this.exploreMode && player) {
      // Selezione automatica dell'isola più vicina al personaggio
      let nearestIdx = -1;
      let nearestDist = 4.6;
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        const distXZ = Math.hypot(player.pos.x - n.group.position.x, player.pos.z - n.group.position.z);
        if (distXZ < nearestDist) {
          nearestDist = distXZ;
          nearestIdx = i;
        }
      }

      if (nearestIdx >= 0 && nearestIdx !== this.selectedIndex) {
        this.selectNode(nearestIdx, true);
        const n = this.nodes[nearestIdx];
        player.setSpawn(new THREE.Vector3(n.group.position.x, n.group.position.y + 0.65, n.group.position.z + 1.45));
      }

      // Ingresso automatico nel mondo toccando il portale dell'isola
      const activeNode = this.nodes[this.selectedIndex];
      if (activeNode && this.portalTriggerCooldown <= 0) {
        const portalX = activeNode.group.position.x + activeNode.portalLocalOffset.x;
        const portalY = activeNode.group.position.y + activeNode.portalLocalOffset.y;
        const portalZ = activeNode.group.position.z + activeNode.portalLocalOffset.z;
        const playerCenterY = player.pos.y + 0.75;

        if (Math.hypot(player.pos.x - portalX, playerCenterY - portalY, player.pos.z - portalZ) < 1.55) {
          this.portalTriggerCooldown = 1.4;
          player.vel.set(0, 0, 0);
          this.launchSelected();
          return;
        }
      }

      // Camera orbitale 360° centrata sul personaggio
      const desiredLook = new THREE.Vector3(player.pos.x, player.pos.y + 1.35, player.pos.z);
      this._exploreLook.lerp(desiredLook, Math.min(1, dt * 14));

      const camDist = 8.4;
      const desiredCam = new THREE.Vector3(
        this._exploreLook.x + Math.sin(this.exploreYaw) * Math.cos(this.explorePitch) * camDist,
        this._exploreLook.y + Math.sin(this.explorePitch) * camDist,
        this._exploreLook.z + Math.cos(this.exploreYaw) * Math.cos(this.explorePitch) * camDist
      );
      this._exploreCamPos.lerp(desiredCam, Math.min(1, dt * 12));

      camera.position.copy(this._exploreCamPos);
      camera.lookAt(this._exploreLook);
      this.camTarget.copy(this._exploreLook);
      return;
    }

    // Movimento fluido del segnaposto giocatore verso l'isola selezionata (modalità panoramica)
    const targetNode = this.nodes[this.selectedIndex];
    if (targetNode) {
      const dest = targetNode.islandPos;
      this.pawnPos.lerp(dest, Math.min(1, dt * 7.5));
      const dist = this.pawnPos.distanceTo(dest);
      const hop = Math.min(1.4, dist * 0.35);

      this.pawn.position.set(
        this.pawnPos.x,
        targetNode.group.position.y + 0.65 + hop + Math.sin(this.time * 4) * 0.08,
        this.pawnPos.z
      );
      this.pawn.rotation.y += dt * 1.8;

      const desiredTarget = new THREE.Vector3(
        this.pawnPos.x * 0.72,
        targetNode.group.position.y + 1.4,
        this.pawnPos.z * 0.5
      );
      this.camTarget.lerp(desiredTarget, Math.min(1, dt * 5));

      const desiredCamPos = new THREE.Vector3(
        this.camTarget.x + Math.sin(this.orbitYaw) * 18,
        this.camTarget.y + 11.5,
        this.camTarget.z + Math.cos(this.orbitYaw) * 18
      );
      this.camPos.lerp(desiredCamPos, Math.min(1, dt * 5));

      camera.position.copy(this.camPos);
      camera.lookAt(this.camTarget);
    }
  }
}