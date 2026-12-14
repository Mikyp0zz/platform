import * as THREE from 'three';

export class ParticleSystem {
      constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.rings = [];
        this.boxGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
        this.ringGeo = new THREE.TorusGeometry(0.6, 0.06, 8, 24);
        this.ringGeo.rotateX(Math.PI / 2);
      }

      spawnBurst(pos, color, count = 12, speed = 5, life = 0.45, gravity = 10) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
        for (let i = 0; i < count; i++) {
          const mesh = new THREE.Mesh(this.boxGeo, mat.clone());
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

      spawnTrail(pos, color = 0x38e8ff) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 });
        const mesh = new THREE.Mesh(this.boxGeo, mat);
        mesh.position.set(
          pos.x + (Math.random() - 0.5) * 0.45,
          pos.y + 0.55 + (Math.random() - 0.5) * 0.55,
          pos.z + (Math.random() - 0.5) * 0.45
        );
        const scale = 0.9 + Math.random() * 0.7;
        mesh.scale.setScalar(scale);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vel: new THREE.Vector3(0, 0.6, 0),
          life: 0.25,
          maxLife: 0.25,
          gravity: 0,
          baseScale: scale
        });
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
