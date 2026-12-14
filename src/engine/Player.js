import * as THREE from 'three';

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

        // Ground Pound (Schianto)
        this.isPounding = false;
        this.poundWindup = 0;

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

        this._buildMesh();
        this._buildDropShadow();
      }

      _buildMesh() {
        this.root = new THREE.Group();
        this.visual = new THREE.Group();
        this.root.add(this.visual);

        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fc, roughness: 0.35, metalness: 0.15 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0xffb83d, roughness: 0.3, metalness: 0.65 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x222a3e, roughness: 0.5, metalness: 0.3 });
        const glowMat = new THREE.MeshStandardMaterial({
          color: 0x38e8ff,
          emissive: 0x1fc8ff,
          emissiveIntensity: 1.4,
          roughness: 0.2
        });

        // Torso
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.62, 12), bodyMat);
        torso.position.y = 0.72;
        torso.castShadow = true;
        this.visual.add(torso);

        // Cintura / Collarino dorato
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 8, 16), trimMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 1.02;
        collar.castShadow = true;
        this.visual.add(collar);

        // Nucleo energetico sul petto
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat);
        core.position.set(0, 0.78, 0.27);
        this.visual.add(core);

        // Zaino propulsore
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), darkMat);
        pack.position.set(0, 0.78, -0.26);
        pack.castShadow = true;
        this.visual.add(pack);

        const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.14, 8), trimMat);
        nozzleL.position.set(-0.09, 0.58, -0.28);
        this.visual.add(nozzleL);

        const nozzleR = nozzleL.clone();
        nozzleR.position.x = 0.09;
        this.visual.add(nozzleR);

        // Testa
        this.head = new THREE.Group();
        this.head.position.y = 1.24;
        const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), bodyMat);
        headMesh.castShadow = true;
        this.head.add(headMesh);

        // Visiera luminosa
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.16), glowMat);
        visor.position.set(0, 0.02, 0.17);
        this.head.add(visor);

        // Cresta solare sull'elmo
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.28), trimMat);
        crest.position.set(0, 0.2, -0.02);
        crest.castShadow = true;
        this.head.add(crest);
        this.visual.add(this.head);

        // Braccia
        const armGeo = new THREE.CapsuleGeometry(0.075, 0.3, 6, 8);
        this.leftArm = new THREE.Group();
        this.leftArm.position.set(-0.33, 0.95, 0);
        const lArmMesh = new THREE.Mesh(armGeo, darkMat);
        lArmMesh.position.y = -0.18;
        lArmMesh.castShadow = true;
        this.leftArm.add(lArmMesh);
        this.visual.add(this.leftArm);

        this.rightArm = new THREE.Group();
        this.rightArm.position.set(0.33, 0.95, 0);
        const rArmMesh = new THREE.Mesh(armGeo, darkMat);
        rArmMesh.position.y = -0.18;
        rArmMesh.castShadow = true;
        this.rightArm.add(rArmMesh);
        this.visual.add(this.rightArm);

        // Gambe
        const legGeo = new THREE.CapsuleGeometry(0.09, 0.28, 6, 8);
        this.leftLeg = new THREE.Group();
        this.leftLeg.position.set(-0.14, 0.44, 0);
        const lLegMesh = new THREE.Mesh(legGeo, darkMat);
        lLegMesh.position.y = -0.22;
        lLegMesh.castShadow = true;
        this.leftLeg.add(lLegMesh);
        this.visual.add(this.leftLeg);

        this.rightLeg = new THREE.Group();
        this.rightLeg.position.set(0.14, 0.44, 0);
        const rLegMesh = new THREE.Mesh(legGeo, darkMat);
        rLegMesh.position.y = -0.22;
        rLegMesh.castShadow = true;
        this.rightLeg.add(rLegMesh);
        this.visual.add(this.rightLeg);

        // Aura scudo durante il Dash (invulnerabilità)
        this.dashShield = new THREE.Mesh(
          new THREE.SphereGeometry(0.86, 16, 14),
          new THREE.MeshBasicMaterial({
            color: 0x38e8ff,
            transparent: true,
            opacity: 0.28,
            wireframe: true
          })
        );
        this.dashShield.position.y = 0.78;
        this.dashShield.visible = false;
        this.root.add(this.dashShield);

        this.scene.add(this.root);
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

      setSpawn(vec3) {
        this.spawnPoint.copy(vec3);
      }

      respawn(particles, audio, playSound = false) {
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
          particles.spawnRing(this.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0x38e8ff, 0.4, 2.0, 0.25);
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
          if (this.dashTrailAcc >= 0.025) {
            this.dashTrailAcc = 0;
            particles.spawnTrail(this.pos, 0x38e8ff);
          }
          if (this.dashTimer <= 0) {
            // Slancio residuo morbido alla fine del dash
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
            particles.spawnTrail(this.pos, 0xffca4b);
          }
        } else {
          // Movimento orizzontale arcade con accelerazione/attrito
          // Superficie su cui poggia il giocatore ('normal' | 'ice' | 'snow')
          const surface = (this.grounded && this.currentPlatform?.surface) || 'normal';
          if (this.grounded) {
            this.lastGroundSurface = surface;
          } else if (this.coyoteTimer <= 0) {
            this.lastGroundSurface = 'normal';
          }

          let effectiveMaxSpeed = this.maxSpeed;
          let accel = this.grounded ? this.groundAccel : this.airAccel;
          let friction = this.grounded ? this.groundFriction : this.airDrag;

          if (this.grounded) {
            if (surface === 'ice') {
              // Ghiaccio: velocità massima più alta, poca aderenza e lunga scivolata
              effectiveMaxSpeed = this.maxSpeed * 1.18;
              accel = 20;
              friction = 5.5;
            } else if (surface === 'snow') {
              // Neve alta: movimento rallentato e arresto immediato
              effectiveMaxSpeed = this.maxSpeed * 0.56;
              accel = 46;
              friction = 85;
            }
          }

          if (hasMoveInput) {
            const targetVX = wishDir.x * effectiveMaxSpeed;
            const targetVZ = wishDir.z * effectiveMaxSpeed;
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

            // Rotazione morbida verso la direzione di marcia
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

          // Scia particellare su ghiaccio e neve quando il personaggio si muove a terra
          if (this.grounded && (surface === 'ice' || surface === 'snow')) {
            const hSpeed = Math.hypot(this.vel.x, this.vel.z);
            if (hSpeed > 2.2 && Math.random() < dt * 16) {
              particles.spawnTrail(this.pos, surface === 'ice' ? 0xaef4ff : 0xffffff);
            }
          }

          // Salto (Coyote Time + Jump Buffering) & Doppio Salto
          if (this.jumpBufferTimer > 0) {
            if (this.coyoteTimer > 0) {
              const isSnowJump = surface === 'snow' || this.lastGroundSurface === 'snow';
              this.vel.y = isSnowJump ? this.jumpForce * 0.68 : this.jumpForce;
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
              this.vel.y = this.doubleJumpForce;
              this.canDoubleJump = false;
              this.jumpBufferTimer = 0;
              this.fromJumpPad = false;
              this.squash.set(0.72, 1.36, 0.72);
              audio.playDoubleJump();
              particles.spawnRing(this.pos.clone().add(new THREE.Vector3(0, 0.1, 0)), 0x38e8ff, 0.45, 2.3, 0.34);
              particles.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.1, 0)), 0x38e8ff, 8, 4.2, 0.32, 6);
            }
          }

          // Salto a lunghezza variabile (rilasciando Spazio si accorcia il salto)
          if (!input.isJumpHeld() && this.vel.y > 4.5 && !this.fromJumpPad) {
            this.vel.y *= Math.pow(0.28, dt * 9);
          }

          // Gravità
          const g = this.vel.y < 0 ? this.fallGravity : this.gravity;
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
          // Asse X
          this.pos.x += this.vel.x * subDt;
          this._resolveHorizontal('x', levelManager.solids);

          // Asse Z
          this.pos.z += this.vel.z * subDt;
          this._resolveHorizontal('z', levelManager.solids);

          // Asse Y
          this.pos.y += this.vel.y * subDt;
          const yHit = this._resolveVertical(levelManager.solids);
          if (yHit) {
            landedThisFrame = true;
            landedPlatform = yHit;
          }

          // Controllo Jump Pad (trigger volumetrico morbido senza ostacolo laterale)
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
            this.visual.rotation.x = 0;
            this.squash.set(1.5, 0.55, 1.5);
            audio.playGroundPoundImpact();
            particles.spawnRing(this.pos.clone().add(new THREE.Vector3(0, 0.12, 0)), 0xffca4b, 0.6, 3.6, 0.38);
            particles.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), 0xffca4b, 16, 8, 0.45, 14);
            triggerShake(0.36);
          } else if (!wasGrounded) {
            this.squash.set(1.24, 0.78, 1.24);
          }
        } else {
          this.currentPlatform = null;
        }

        // 8. Controllo caduta nel vuoto
        if (this.pos.y < levelManager.killY) {
          this.respawn(particles, audio, true);
          triggerShake(0.25);
          return;
        }

        // 9. Controllo pericoli (barre rotanti)
        if (this.dashInvulnTimer <= 0 && levelManager.checkHazards(this.pos, this.radius, this.height)) {
          particles.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xff4e6a, 18, 7, 0.5, 12);
          this.respawn(particles, audio, true);
          triggerShake(0.32);
          return;
        }

        // 10. Aggiornamento grafica personaggio & ombra a terra
        this._updateVisuals(dt);
        this._updateDropShadow(levelManager.solids);
      }

      _resolveHorizontal(axis, solids) {
        const r = this.radius;
        const minY = this.pos.y + 0.08;
        const maxY = this.pos.y + this.height - 0.04;

        for (let i = 0; i < solids.length; i++) {
          const b = solids[i].box;
          if (maxY <= b.minY || minY >= b.maxY) continue;

          if (
            this.pos.x + r > b.minX &&
            this.pos.x - r < b.maxX &&
            this.pos.z + r > b.minZ &&
            this.pos.z - r < b.maxZ
          ) {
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

        // Recupero elastico squash & stretch
        this.squash.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 12));
        this.visual.scale.copy(this.squash);

        const hSpeed = Math.hypot(this.vel.x, this.vel.z);

        // Inclinazione dinamica in corsa o dash
        const targetLean = this.dashTimer > 0 ? 0.35 : Math.min(0.18, hSpeed * 0.015);
        if (!this.isPounding) {
          this.visual.rotation.x = THREE.MathUtils.lerp(this.visual.rotation.x, targetLean, Math.min(1, dt * 12));
        }

        // Animazione arti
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
          // Respiro idle
          const idle = Math.sin(performance.now() * 0.004) * 0.04;
          this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 12);
          this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 12);
          this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, idle, dt * 10);
          this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -idle, dt * 10);
          this.visual.position.y = 0;
        }

        // Scudo visivo Dash
        this.dashShield.visible = this.dashInvulnTimer > 0.05;
        if (this.dashShield.visible) {
          this.dashShield.rotation.y += dt * 8;
          this.dashShield.rotation.x += dt * 5;
        }
      }

      _updateDropShadow(solids) {
        let bestY = -Infinity;
        for (let i = 0; i < solids.length; i++) {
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
