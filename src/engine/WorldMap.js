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

    // Camera e input mappa
    this.camTarget = new THREE.Vector3();
    this.camPos = new THREE.Vector3(0, 14, 22);
    this.orbitYaw = 0;
    this.isDragging = false;
    this._downX = 0;
    this._downY = 0;
    this._lastX = 0;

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

      // Disposizione ad arco panoramico facile da espandere aggiungendo altri mondi
      const t = count > 1 ? idx / (count - 1) : 0.5;
      const x = startX + idx * spacingX;
      const z = Math.sin(t * Math.PI) * -6.5 + (idx % 2 === 0 ? 1.8 : -1.8);
      const isTower = Boolean(item.isInfiniteTower);
      const y = idx * 0.55 + (isTower ? 2.6 : 0);

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(x, y, z);

      const stoneMat = new THREE.MeshStandardMaterial({ color: stoneColor, roughness: 0.7, metalness: 0.1 });
      const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.35, metalness: 0.4 });
      const underMat = new THREE.MeshStandardMaterial({ color: 0x262d3f, roughness: 0.85 });

      // Isola principale (cilindro + bordo + cono inferiore)
      const islandTop = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 2.7, 1.1, 12), stoneMat);
      islandTop.castShadow = true;
      islandTop.receiveShadow = true;
      nodeGroup.add(islandTop);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 0.28, 12), trimMat);
      rim.position.y = 0.48;
      rim.receiveShadow = true;
      nodeGroup.add(rim);

      const bottomCone = new THREE.Mesh(new THREE.ConeGeometry(2.65, 3.4, 8), underMat);
      bottomCone.rotation.x = Math.PI;
      bottomCone.position.y = -2.2;
      nodeGroup.add(bottomCone);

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
          { rTop: 1.55, rBot: 2.15, h: 3.2, y: 2.1 },
          { rTop: 1.05, rBot: 1.5, h: 3.4, y: 5.3 },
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
      } else {
        for (let p = 0; p < 3; p++) {
          const ang = (p / 3) * Math.PI * 2 + idx;
          const pillarH = 0.7 + ((idx + p) % 3) * 0.45;
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, pillarH, 0.55), trimMat);
          pillar.position.set(Math.cos(ang) * 2.15, 0.6 + pillarH / 2, Math.sin(ang) * 2.15);
          pillar.castShadow = true;
          nodeGroup.add(pillar);
        }
      }
      
      const portalMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 1.1,
        roughness: 0.25,
        metalness: 0.6
      });
      const portalRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.1, 10, 32),
        portalMat
      );

      portalRing.position.y = isTower ? 13.8 : 1.95;
      nodeGroup.add(portalRing);

      const labelSprite = this._createLabelSprite(idx, item, idx === this.selectedIndex);
      labelSprite.position.set(0, isTower ? 16.0 : 4.1, 0);
      nodeGroup.add(labelSprite);

      // Piccoli dettagli scenografici sull'isola
      for (let p = 0; p < 3; p++) {
        const ang = (p / 3) * Math.PI * 2 + idx;
        const pillarH = 0.7 + ((idx + p) % 3) * 0.45;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, pillarH, 0.55), trimMat);
        pillar.position.set(Math.cos(ang) * 2.15, 0.6 + pillarH / 2, Math.sin(ang) * 2.15);
        pillar.castShadow = true;
        nodeGroup.add(pillar);
      }

      // Collider invisibile leggermente più ampio per facilitare il click col mouse
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(3.5, 3.5, 4.2, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 1.4;
      hitMesh.userData.nodeIndex = idx;
      nodeGroup.add(hitMesh);
      this.hitTargets.push(hitMesh);

      this.group.add(nodeGroup);

      this.nodes.push({
        index: idx,
        data: item,
        group: nodeGroup,
        portalRing,
        labelSprite,
        baseY: y,
        islandPos: new THREE.Vector3(x, y + 0.65, z)
      });
    });

    // Ponti di pietre fluttuanti tra un mondo e il successivo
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
        const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.25, 8), bridgeMat);
        const pos = new THREE.Vector3().lerpVectors(a, b, f);
        pos.y += Math.sin(f * Math.PI) * 0.45 - 0.2;
        stone.position.copy(pos);
        this.group.add(stone);
        this.pathStones.push({ mesh: stone, baseY: pos.y, phase: i * 1.5 + s * 0.6 });
      }
    }
  }

  _buildPawn() {
    // Segnaposto giocatore che viaggia tra le isole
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
      const selected = idx === this.selectedIndex || idx === this.hoveredIndex;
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
        this._lastX = e.clientX;
        this.orbitYaw = THREE.MathUtils.clamp(this.orbitYaw - dx * 0.005, -0.65, 0.65);
      }
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      if (!this.visible || e.button !== 0) return;
      this._updatePointer(e);
      this.isDragging = true;
      this._downX = e.clientX;
      this._downY = e.clientY;
      this._lastX = e.clientX;
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.visible || !this.isDragging) return;
      this.isDragging = false;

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

  update(dt, camera) {
    if (!this.visible) return;
    this.time += dt;

    // Hover detection
    const hitIdx = this._pickNode(camera);
    if (hitIdx !== this.hoveredIndex) {
      this.hoveredIndex = hitIdx;
      this.domElement.style.cursor = hitIdx >= 0 ? 'pointer' : 'grab';
      this._refreshLabels();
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

    // Nuvole
    this.clouds.forEach((c) => {
      c.mesh.position.y = c.baseY + Math.sin(this.time * 0.6 + c.phase) * 0.35;
    });

    // Movimento fluido del segnaposto giocatore verso l'isola selezionata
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

      // Camera centrata sull'isola selezionata con vista panoramica sui mondi vicini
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