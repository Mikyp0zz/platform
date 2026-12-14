import * as THREE from 'three';

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.rings = [];

    this.boxGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    this.octaGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.diamondGeo = new THREE.OctahedronGeometry(0.13, 0);
    this.diamondGeo.scale(0.75, 1.45, 0.75);

    this.ringGeo = new THREE.TorusGeometry(0.6, 0.06, 8, 24);
    this.ringGeo.rotateX(Math.PI / 2);
  }

  _getGeometry(shape = 'box') {
    if (shape === 'octahedron') return this.octaGeo;
    if (shape === 'diamond') return this.diamondGeo;
    return this.boxGeo;
  }

  _pickColor(colorOrList, rainbow = false) {
    if (rainbow) {
      const hue = ((performance.now() * 0.00085) + Math.random() * 0.18) % 1;
      return new THREE.Color().setHSL(hue, 0.92, 0.62);
    }
    if (Array.isArray(colorOrList)) {
      return colorOrList[Math.floor(Math.random() * colorOrList.length)];
    }
    return colorOrList;
  }

  spawnBurst(pos, color, count = 12, speed = 5, life = 0.45, gravity = 10, shape = 'box', rainbow = false) {
    const geo = this._getGeometry(shape);
    for (let i = 0; i < count; i++) {
      const c = this._pickColor(color, rainbow);
      const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.7;
      const spd = speed * (0.4 + Math.random() * 0.7);
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.sin(phi) * spd,
        Math.cos(phi) * spd * 0.9 + 1.5,
        Math.sin(theta) * Math.sin(phi) * spd
      );
      const scale = 0.6 + Math.random() * 0.9;
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life, maxLife: life, gravity, baseScale: scale });
    }
  }

  spawnRing(pos, color = 0x38e8ff, startScale = 0.5, endScale = 2.6, life = 0.35) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(startScale);
    this.scene.add(mesh);
    this.rings.push({ mesh, life, maxLife: life, startScale, endScale });
  }

  spawnTrail(pos, color = 0x38e8ff, options = null) {
    const shape = options?.shape || 'box';
    const rainbow = Boolean(options?.rainbow);
    const palette = options?.colors || color;
    const c = this._pickColor(palette, rainbow);
    const geo = this._getGeometry(shape);

    const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(
      pos.x + (Math.random() - 0.5) * 0.45,
      pos.y + 0.55 + (Math.random() - 0.5) * 0.55,
      pos.z + (Math.random() - 0.5) * 0.45
    );
    const scaleMult = options?.scale ?? 1.0;
    const scale = (0.85 + Math.random() * 0.65) * scaleMult;
    const life = options?.life ?? 0.25;
    const vy = options?.vy ?? 0.6;

    mesh.scale.setScalar(scale);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.35, vy, (Math.random() - 0.5) * 0.35),
      life,
      maxLife: life,
      gravity: 0,
      baseScale: scale
    });
  }

  spawnCustomTrail(pos, trailSkin) {
    if (!trailSkin) {
      this.spawnTrail(pos, 0x38e8ff);
      return;
    }
    this.spawnTrail(pos, trailSkin.colors, {
      shape: trailSkin.shape,
      rainbow: trailSkin.rainbow,
      colors: trailSkin.colors,
      scale: trailSkin.scale,
      life: trailSkin.life,
      vy: trailSkin.vy
    });
  }

  spawnDoubleJumpEffect(pos, djSkin) {
    const feetPos = pos.clone().add(new THREE.Vector3(0, 0.1, 0));
    if (!djSkin) {
      this.spawnRing(feetPos, 0x38e8ff, 0.45, 2.3, 0.34);
      this.spawnBurst(feetPos, 0x38e8ff, 8, 4.2, 0.32, 6);
      return;
    }

    this.spawnRing(feetPos, djSkin.ringColor, 0.45, 2.4, 0.35);
    if (djSkin.secondaryRingColor) {
      this.spawnRing(
        feetPos.clone().add(new THREE.Vector3(0, 0.14, 0)),
        djSkin.secondaryRingColor,
        0.3,
        1.75,
        0.28
      );
    }
    this.spawnBurst(
      feetPos,
      djSkin.particleColors,
      djSkin.particleCount ?? 9,
      4.4,
      0.34,
      6,
      djSkin.shape || 'box'
    );
  }

  spawnStompTrail(pos, stompSkin) {
    if (!stompSkin) {
      this.spawnTrail(pos, 0xffca4b);
      return;
    }
    this.spawnTrail(pos, stompSkin.trailColors, {
      shape: stompSkin.shape || 'box',
      colors: stompSkin.trailColors,
      scale: 1.15,
      life: 0.22,
      vy: 1.4
    });
  }

  spawnStompImpact(pos, stompSkin) {
    const groundRingPos = pos.clone().add(new THREE.Vector3(0, 0.12, 0));
    const burstPos = pos.clone().add(new THREE.Vector3(0, 0.15, 0));

    if (!stompSkin) {
      this.spawnRing(groundRingPos, 0xffca4b, 0.6, 3.6, 0.38);
      this.spawnBurst(burstPos, 0xffca4b, 16, 8, 0.45, 14);
      return;
    }

    this.spawnRing(groundRingPos, stompSkin.ringColor, 0.6, 3.75, 0.4);
    if (stompSkin.secondaryRingColor) {
      this.spawnRing(
        groundRingPos.clone().add(new THREE.Vector3(0, 0.08, 0)),
        stompSkin.secondaryRingColor,
        0.35,
        2.55,
        0.32
      );
    }
    this.spawnBurst(
      burstPos,
      stompSkin.particleColors,
      18,
      8.2,
      0.46,
      14,
      stompSkin.shape || 'box'
    );
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 4;
      const t = p.life / p.maxLife;
      p.mesh.material.opacity = t;
      p.mesh.scale.setScalar(p.baseScale * t);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - progress, 3);
      const s = THREE.MathUtils.lerp(r.startScale, r.endScale, eased);
      r.mesh.scale.set(s, 1, s);
      r.mesh.material.opacity = (1 - progress) * 0.9;
    }
  }

  clear() {
    this.particles.forEach((p) => {
      this.scene.remove(p.mesh);
      p.mesh.material.dispose();
    });
    this.rings.forEach((r) => {
      this.scene.remove(r.mesh);
      r.mesh.material.dispose();
    });
    this.particles = [];
    this.rings = [];
  }
}