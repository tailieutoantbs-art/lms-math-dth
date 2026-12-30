/* ============================================================================
 * TBS ODYSSEY 3D — THREE.JS 3D GRAPHICS, HERO RIGS, BOSSES, ISLANDS & AUDIO
 * Built for VUI HỌC TOÁN TBS (Zero-install WebGL, works on file:// & http(s)://)
 * ============================================================================ */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. PROCEDURAL WEB AUDIO SYNTHESIZER (Zero external audio files needed)
  // ==========================================================================
  class OdysseyAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    tone(freq, dur, type, vol, freqEnd, delay) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    noise(dur, vol, delay, filterFreq) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 1200, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }

    playClick() {
      this.tone(540, 0.07, 'triangle', 0.08, 760);
    }

    playSlash(isCrit) {
      this.noise(0.18, isCrit ? 0.28 : 0.18, 0, isCrit ? 2200 : 1400);
      this.tone(isCrit ? 520 : 340, 0.22, 'sawtooth', isCrit ? 0.16 : 0.11, 95);
      if (isCrit) {
        this.tone(880, 0.28, 'triangle', 0.15, 1760, 0.06);
        this.tone(1320, 0.32, 'sine', 0.12, 660, 0.12);
      }
    }

    playMagic(isCrit) {
      this.tone(660, 0.18, 'sine', 0.12, 1320);
      this.tone(990, 0.24, 'triangle', 0.11, 1980, 0.06);
      if (isCrit) {
        this.tone(1480, 0.35, 'sine', 0.14, 2220, 0.1);
        this.noise(0.15, 0.18, 0.08, 3200);
      }
    }

    playShieldBreak(idx) {
      const base = 520 + (idx || 0) * 140;
      this.tone(base, 0.15, 'triangle', 0.14, base * 1.5);
      this.noise(0.12, 0.16, 0.02, 2600);
    }

    playParry() {
      this.tone(1100, 0.12, 'square', 0.14, 1650);
      this.tone(1650, 0.28, 'triangle', 0.16, 2200, 0.05);
      this.noise(0.12, 0.2, 0, 3500);
    }

    playHitTaken() {
      this.tone(150, 0.28, 'sawtooth', 0.2, 48);
      this.noise(0.24, 0.22, 0, 420);
    }

    playShieldBlock() {
      this.tone(420, 0.18, 'triangle', 0.16, 840);
      this.tone(840, 0.22, 'sine', 0.12, 630, 0.07);
    }

    playUltimate(gender) {
      // Dramatic charge up + mega blast
      this.tone(220, 0.45, 'sawtooth', 0.14, 880);
      this.tone(330, 0.45, 'triangle', 0.12, 1320, 0.05);
      if (gender === 'male') {
        this.noise(0.5, 0.34, 0.42, 900);
        this.tone(180, 0.65, 'sawtooth', 0.24, 42, 0.42);
        this.tone(520, 0.5, 'square', 0.14, 110, 0.45);
      } else {
        for (let i = 0; i < 6; i++) {
          this.tone(880 + i * 170, 0.26, 'sine', 0.12, 1760 + i * 120, 0.36 + i * 0.07);
        }
        this.noise(0.45, 0.24, 0.45, 2800);
      }
    }

    playBossEnrage() {
      this.tone(110, 0.7, 'sawtooth', 0.22, 55);
      this.tone(165, 0.65, 'square', 0.14, 72, 0.1);
      this.noise(0.55, 0.25, 0.08, 350);
    }

    playTick(urgent) {
      this.tone(urgent ? 880 : 620, 0.05, 'sine', urgent ? 0.1 : 0.05, urgent ? 440 : 520);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.tone(n, 0.35, 'triangle', 0.15, n * 1.01, i * 0.11);
        this.tone(n * 0.5, 0.35, 'sine', 0.09, null, i * 0.11);
      });
    }

    playChestOpen() {
      const arp = [523.25, 659.25, 783.99, 987.77, 1318.5, 1567.98];
      arp.forEach((n, i) => {
        this.tone(n, 0.32, 'sine', 0.14, null, i * 0.065);
      });
    }

    playLevelUp() {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, i) => {
        this.tone(n, 0.38, 'triangle', 0.14, null, i * 0.085);
      });
    }

    playDefeat() {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        this.tone(n, 0.38, 'sawtooth', 0.11, n * 0.94, i * 0.15);
      });
    }
  }

  // ==========================================================================
  // 2. MATERIAL HELPERS & PROCEDURAL 3D HERO BUILDERS
  // ==========================================================================
  function matStd(color, metalness, roughness, emissive, emissiveIntensity, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color,
      metalness: metalness != null ? metalness : 0.35,
      roughness: roughness != null ? roughness : 0.35,
      emissive: emissive || 0x000000,
      emissiveIntensity: emissiveIntensity || 0
    }, extra || {}));
  }

  function matGlow(color, opacity) {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: opacity != null && opacity < 1,
      opacity: opacity != null ? opacity : 1,
      side: THREE.DoubleSide
    });
  }

  /**
   * Builds an articulated 3D Hero rig (Male: Kỵ Sĩ Hùng Phong | Female: Tinh Linh Minh Châu)
   * tier: 1..4 (progressively adds cape/crown, energy wings, sacred halo + orbiting companion)
   */
  function buildHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const root = new THREE.Group();
    const parts = {};
    const isMale = gender !== 'female';

    // Shadow / Aura base disc
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1.05, 32),
      matGlow(isMale ? 0x38bdf8 : 0xf472b6, 0.55)
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.03;
    root.add(baseRing);
    parts.baseRing = baseRing;

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    parts.bodyPivot = bodyPivot;

    if (isMale) {
      // ====================================================================
      // MALE HERO: KỴ SĨ LƯỢNG TỬ — HÙNG PHONG (Dũng mãnh, uy lực)
      // ====================================================================
      const armorBlue = matStd(0x1d4ed8, 0.72, 0.22, 0x0ea5e9, 0.18);
      const armorDark = matStd(0x0f172a, 0.65, 0.35);
      const goldTrim = matStd(0xf59e0b, 0.85, 0.18, 0xfbbf24, 0.25);
      const cyanCore = matStd(0x38bdf8, 0.2, 0.1, 0x38bdf8, 1.35);
      const skinMat = matStd(0xf2c6a0, 0.05, 0.62);
      const hairMat = matStd(0x111827, 0.15, 0.55);

      // Legs
      const legGeo = new THREE.BoxGeometry(0.32, 0.92, 0.34);
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.24, 0.95, 0);
      const llMesh = new THREE.Mesh(legGeo, armorDark);
      llMesh.position.y = -0.45;
      const lGreave = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.38), armorBlue);
      lGreave.position.y = -0.68;
      const lKnee = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), goldTrim);
      lKnee.position.set(0, -0.42, 0.19);
      leftLeg.add(llMesh, lGreave, lKnee);
      bodyPivot.add(leftLeg);
      parts.leftLeg = leftLeg;

      const rightLeg = leftLeg.clone();
      rightLeg.position.x = 0.24;
      bodyPivot.add(rightLeg);
      parts.rightLeg = rightLeg;

      // Torso (broad V-tapered heroic chestplate)
      const torso = new THREE.Group();
      torso.position.y = 1.48;
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.36, 0.98, 6), armorBlue);
      chest.scale.set(1.08, 1, 0.72);
      torso.add(chest);

      // Gold chest V-crest & glowing reactor core
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.44), goldTrim);
      chestPlate.position.set(0, 0.16, 0.12);
      torso.add(chestPlate);

      const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), cyanCore);
      coreGem.position.set(0, 0.16, 0.36);
      torso.add(coreGem);
      parts.coreGem = coreGem;

      // Heroic belt
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.52), goldTrim);
      belt.position.set(0, -0.42, 0);
      torso.add(belt);

      bodyPivot.add(torso);
      parts.torso = torso;

      // Head + Heroic Hair + Battle Visor Crest
      const head = new THREE.Group();
      head.position.set(0, 0.74, 0);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 16), skinMat);
      face.scale.set(0.95, 1.05, 0.95);
      head.add(face);

      // Determined eyes (glowing cyan focus)
      const eyeMat = matGlow(0x38bdf8, 1);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.05), eyeMat);
      eyeL.position.set(-0.1, 0.03, 0.28);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.1;
      head.add(eyeL, eyeR);

      // Spiky dynamic anime-hero hair + golden brow crest
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.335, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      hairCap.position.y = 0.05;
      head.add(hairCap);

      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), hairMat);
        spike.position.set(i * 0.11, 0.27 - Math.abs(i) * 0.03, -0.05 + (i === 0 ? 0.12 : 0));
        spike.rotation.z = -i * 0.25;
        spike.rotation.x = -0.35;
        head.add(spike);
      }

      const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 8, 24, Math.PI), goldTrim);
      browBand.position.set(0, 0.12, 0.04);
      browBand.rotation.x = 0.15;
      head.add(browBand);

      const helmCrest = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), cyanCore);
      helmCrest.position.set(0, 0.22, 0.31);
      helmCrest.rotation.x = 0.3;
      head.add(helmCrest);

      torso.add(head);
      parts.head = head;

      // Left Arm + Energy Buckler Shield
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.68, 0.32, 0);
      const lShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(t >= 2 ? 0.28 : 0.22), t >= 2 ? goldTrim : armorBlue);
      leftArm.add(lShoulder);
      const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.24), armorBlue);
      lArmMesh.position.y = -0.4;
      leftArm.add(lArmMesh);

      // Holographic forearm buckler
      const buckler = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.08, 6), matStd(0x0284c7, 0.6, 0.2, 0x38bdf8, 0.65));
      buckler.rotation.z = Math.PI / 2;
      buckler.position.set(-0.18, -0.52, 0.14);
      const bucklerRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 6), goldTrim);
      bucklerRim.rotation.y = Math.PI / 2;
      bucklerRim.position.copy(buckler.position);
      leftArm.add(buckler, bucklerRim);
      torso.add(leftArm);
      parts.leftArm = leftArm;

      // Right Arm + PLASMA-CRYSTAL GREATSWORD
      const rightArm = new THREE.Group();
      rightArm.position.set(0.68, 0.32, 0);
      const rShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(t >= 2 ? 0.28 : 0.22), t >= 2 ? goldTrim : armorBlue);
      rightArm.add(rShoulder);
      const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.24), armorBlue);
      rArmMesh.position.y = -0.4;
      rightArm.add(rArmMesh);

      const weapon = new THREE.Group();
      weapon.position.set(0.05, -0.76, 0.18);
      weapon.rotation.x = Math.PI * 0.32;

      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8), armorDark);
      const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.16), goldTrim);
      crossguard.position.y = 0.22;

      const bladeColor = t >= 3 ? 0xfbbf24 : 0x38bdf8;
      const bladeMat = matStd(bladeColor, 0.3, 0.1, bladeColor, t >= 3 ? 1.5 : 1.15);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.75, 0.06), bladeMat);
      blade.position.y = 1.12;
      const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 4), bladeMat);
      bladeTip.position.y = 2.18;
      bladeTip.rotation.y = Math.PI / 4;

      // Rotating mathematical geometry ring around the blade
      const bladeRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), goldTrim);
      bladeRing.position.y = 0.85;
      bladeRing.rotation.x = Math.PI / 2;
      weapon.add(hilt, crossguard, blade, bladeTip, bladeRing);
      parts.weaponSpin = bladeRing;

      rightArm.add(weapon);
      torso.add(rightArm);
      parts.rightArm = rightArm;
      parts.weapon = weapon;

      // TIER 2+: Flowing Heroic Energy Cape
      if (t >= 2) {
        const cape = new THREE.Mesh(
          new THREE.PlaneGeometry(1.12, 1.65, 4, 6),
          matStd(0x1e40af, 0.2, 0.5, 0x2563eb, 0.45, { side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
        );
        cape.position.set(0, -0.25, -0.36);
        cape.rotation.x = 0.16;
        torso.add(cape);
        parts.cape = cape;
      }

      // TIER 3+: Dual Golden-Cyan Energy Wings
      if (t >= 3) {
        const wings = new THREE.Group();
        wings.position.set(0, 0.22, -0.34);
        const wingMat = matStd(0x38bdf8, 0.2, 0.15, 0x38bdf8, 1.2, { transparent: true, opacity: 0.82, side: THREE.DoubleSide });
        const goldWingMat = matStd(0xfbbf24, 0.7, 0.2, 0xf59e0b, 0.85);
        [-1, 1].forEach((side) => {
          const wGroup = new THREE.Group();
          for (let f = 0; f < 3; f++) {
            const feather = new THREE.Mesh(new THREE.ConeGeometry(0.16 - f * 0.02, 1.35 - f * 0.22, 4), f === 0 ? goldWingMat : wingMat);
            feather.position.set(side * (0.65 + f * 0.28), 0.35 - f * 0.24, -0.1);
            feather.rotation.z = -side * (0.82 + f * 0.28);
            wGroup.add(feather);
          }
          wings.add(wGroup);
        });
        torso.add(wings);
        parts.wings = wings;
      }

      // TIER 4: Sacred Geometry Halo + Orbiting Quantum Dragon Companion
      if (t >= 4) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.032, 8, 36), matGlow(0xfbbf24, 0.92));
        halo.position.set(0, 0.45, -0.45);
        torso.add(halo);
        parts.halo = halo;

        const comp = new THREE.Group();
        const drakeBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), matStd(0xfbbf24, 0.8, 0.15, 0xf59e0b, 0.9));
        const drakeWingL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 3), cyanCore);
        drakeWingL.position.set(-0.24, 0.05, 0);
        drakeWingL.rotation.z = 1.2;
        const drakeWingR = drakeWingL.clone();
        drakeWingR.position.x = 0.24;
        drakeWingR.rotation.z = -1.2;
        comp.add(drakeBody, drakeWingL, drakeWingR);
        comp.position.set(-1.15, 2.35, 0.2);
        root.add(comp);
        parts.companion = comp;
      }
    } else {
      // ====================================================================
      // FEMALE HERO: TINH LINH TRÍ TUỆ — MINH CHÂU (Thông minh, xinh đẹp)
      // ====================================================================
      const robeWhite = matStd(0xf8fafc, 0.22, 0.28, 0xbae6fd, 0.15);
      const sapphireMat = matStd(0x2563eb, 0.55, 0.2, 0x38bdf8, 0.35);
      const roseGold = matStd(0xf472b6, 0.78, 0.2, 0xfbbf24, 0.35);
      const crystalMat = matStd(0x22d3ee, 0.15, 0.08, 0x38bdf8, 1.35, { transparent: true, opacity: 0.92 });
      const skinMat = matStd(0xfde2d2, 0.04, 0.58);
      const hairMat = matStd(0x1e1b4b, 0.25, 0.42, 0x312e81, 0.18);

      // Graceful legs + flowing layered arcane skirt
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.17, 0.92, 0);
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.9, 10), robeWhite);
      ll.position.y = -0.44;
      const bootL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.38, 10), sapphireMat);
      bootL.position.y = -0.72;
      leftLeg.add(ll, bootL);
      bodyPivot.add(leftLeg);
      parts.leftLeg = leftLeg;

      const rightLeg = leftLeg.clone();
      rightLeg.position.x = 0.17;
      bodyPivot.add(rightLeg);
      parts.rightLeg = rightLeg;

      // Torso + Flared Celestial Dress
      const torso = new THREE.Group();
      torso.position.y = 1.46;

      const skirtOuter = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.05, 16, 1, true), sapphireMat);
      skirtOuter.position.y = -0.58;
      skirtOuter.material = skirtOuter.material.clone();
      skirtOuter.material.side = THREE.DoubleSide;
      torso.add(skirtOuter);

      const skirtInner = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.96, 16), robeWhite);
      skirtInner.position.y = -0.55;
      torso.add(skirtInner);

      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.26, 0.72, 12), robeWhite);
      bodice.position.y = 0.1;
      torso.add(bodice);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 24), roseGold);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.38;
      torso.add(collar);

      const starBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), crystalMat);
      starBrooch.position.set(0, 0.2, 0.31);
      torso.add(starBrooch);
      parts.coreGem = starBrooch;

      bodyPivot.add(torso);
      parts.torso = torso;

      // Graceful Head + Flowing Hair + Starlight Circlet
      const head = new THREE.Group();
      head.position.set(0, 0.72, 0);

      const face = new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 18), skinMat);
      face.scale.set(0.92, 1.02, 0.94);
      head.add(face);

      // Luminous intelligent eyes
      const eyeMat = matGlow(0x38bdf8, 1);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
      eyeL.position.set(-0.095, 0.02, 0.255);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.095;
      head.add(eyeL, eyeR);

      // Elegant layered hair + flowing ponytail/locks
      const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
      hairTop.position.y = 0.04;
      head.add(hairTop);

      const hairBack = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 12), hairMat);
      hairBack.position.set(0, -0.34, -0.2);
      hairBack.rotation.x = 0.24;
      head.add(hairBack);

      [-1, 1].forEach((s) => {
        const lock = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.56, 8), hairMat);
        lock.position.set(s * 0.24, -0.14, 0.08);
        lock.rotation.z = s * 0.14;
        head.add(lock);
      });

      // Starlight Tiara / Circlet (upgraded on Tier 2+)
      const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.026, 8, 24, Math.PI), roseGold);
      tiara.position.set(0, 0.15, 0.05);
      head.add(tiara);

      const tiaraGem = new THREE.Mesh(new THREE.OctahedronGeometry(t >= 2 ? 0.11 : 0.075), crystalMat);
      tiaraGem.position.set(0, 0.25, 0.28);
      head.add(tiaraGem);

      torso.add(head);
      parts.head = head;

      // Left Arm (casting hand with floating geometric prism)
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.46, 0.3, 0);
      const lSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.68, 10), robeWhite);
      lSleeve.position.y = -0.34;
      leftArm.add(lSleeve);
      const palmOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12), crystalMat);
      palmOrb.position.set(-0.08, -0.72, 0.18);
      leftArm.add(palmOrb);
      torso.add(leftArm);
      parts.leftArm = leftArm;

      // Right Arm + CELESTIAL POLYHEDRON STAFF
      const rightArm = new THREE.Group();
      rightArm.position.set(0.46, 0.3, 0);
      const rSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.68, 10), robeWhite);
      rSleeve.position.y = -0.34;
      rightArm.add(rSleeve);

      const weapon = new THREE.Group();
      weapon.position.set(0.14, -0.68, 0.16);
      weapon.rotation.z = -0.12;

      const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 2.35, 10), roseGold);
      staffShaft.position.y = 0.35;
      weapon.add(staffShaft);

      const staffHead = new THREE.Group();
      staffHead.position.y = 1.66;
      const staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), crystalMat);
      const orbit1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 28), roseGold);
      const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.018, 8, 28), matGlow(0x38bdf8, 0.85));
      orbit2.rotation.x = Math.PI / 2.4;
      orbit2.rotation.y = Math.PI / 3;
      staffHead.add(staffCrystal, orbit1, orbit2);
      weapon.add(staffHead);
      parts.weaponSpin = staffHead;

      rightArm.add(weapon);
      torso.add(rightArm);
      parts.rightArm = rightArm;
      parts.weapon = weapon;

      // TIER 2+: Flowing Iridescent Energy Ribbons
      if (t >= 2) {
        const ribbons = new THREE.Group();
        const ribMat = matStd(0x38bdf8, 0.2, 0.1, 0xf472b6, 0.75, { transparent: true, opacity: 0.75, side: THREE.DoubleSide });
        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 6, 36, Math.PI * 1.25), ribMat);
        arc.position.set(0, 0.1, -0.12);
        arc.rotation.z = -0.45;
        arc.rotation.x = 0.28;
        ribbons.add(arc);
        torso.add(ribbons);
        parts.cape = ribbons;
      }

      // TIER 3+: Translucent Crystal-Prism Fairy/Valkyrie Wings
      if (t >= 3) {
        const wings = new THREE.Group();
        wings.position.set(0, 0.18, -0.26);
        const wingCrystal = matStd(0x67e8f9, 0.25, 0.08, 0x38bdf8, 1.15, { transparent: true, opacity: 0.72, side: THREE.DoubleSide });
        const wingPink = matStd(0xf472b6, 0.25, 0.1, 0xf472b6, 0.95, { transparent: true, opacity: 0.68, side: THREE.DoubleSide });
        [-1, 1].forEach((side) => {
          const upper = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), wingCrystal);
          upper.scale.set(1.6, 0.55, 0.1);
          upper.position.set(side * 0.85, 0.35, -0.05);
          upper.rotation.z = side * 0.42;
          const lower = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), wingPink);
          lower.scale.set(1.3, 0.45, 0.1);
          lower.position.set(side * 0.65, -0.22, -0.08);
          lower.rotation.z = -side * 0.35;
          wings.add(upper, lower);
        });
        torso.add(wings);
        parts.wings = wings;
      }

      // TIER 4: Constellation Halo + Orbiting Starlight Phoenix Companion
      if (t >= 4) {
        const halo = new THREE.Group();
        halo.position.set(0, 0.48, -0.38);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.025, 8, 36), matGlow(0xf472b6, 0.88));
        halo.add(ring);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), matGlow(0xfef08a, 1));
          star.position.set(Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0);
          halo.add(star);
        }
        torso.add(halo);
        parts.halo = halo;

        const comp = new THREE.Group();
        const bird = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), matStd(0xf472b6, 0.5, 0.1, 0xfbbf24, 1.1));
        const bwL = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.24), matGlow(0x38bdf8, 0.85));
        bwL.position.set(-0.28, 0.05, 0);
        bwL.rotation.z = 0.35;
        const bwR = bwL.clone();
        bwR.position.x = 0.28;
        bwR.rotation.z = -0.35;
        comp.add(bird, bwL, bwR);
        comp.position.set(1.15, 2.38, 0.2);
        root.add(comp);
        parts.companion = comp;
      }
    }

    root.userData = { gender, tier: t, parts };
    return root;
  }

  // ==========================================================================
  // 3. PROCEDURAL 3D ENEMY & BOSS BUILDER (with 4-Layer Shield Rings!)
  // ==========================================================================
  function buildEnemy3D(kind, accentHex, isBoss) {
    const root = new THREE.Group();
    const parts = {};
    const accent = accentHex || (isBoss ? 0xf97316 : 0xa855f7);
    const scale = isBoss ? 1.55 : (kind === 'elite' ? 1.22 : 0.96);

    const darkStone = matStd(0x1e1b2e, 0.55, 0.42, accent, 0.15);
    const brightCore = matStd(accent, 0.25, 0.12, accent, 1.45);
    const crimsonEye = matGlow(0xfef08a, 1);

    const bodyPivot = new THREE.Group();
    bodyPivot.scale.setScalar(scale);
    root.add(bodyPivot);
    parts.bodyPivot = bodyPivot;

    if (isBoss) {
      // Colossal Crystal-Volcanic Overlord Boss
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85), darkStone);
      torso.position.y = 1.65;
      torso.scale.set(1.15, 1.25, 0.95);
      bodyPivot.add(torso);
      parts.torso = torso;

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), brightCore);
      core.position.set(0, 1.65, 0.58);
      bodyPivot.add(core);
      parts.core = core;

      // Crown / Horns
      for (let i = -1; i <= 1; i += 2) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 5), brightCore);
        horn.position.set(i * 0.62, 2.65, 0.05);
        horn.rotation.z = -i * 0.35;
        bodyPivot.add(horn);
      }
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.48), darkStone);
      head.position.set(0, 2.48, 0.12);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.1), crimsonEye);
      eyeL.position.set(-0.18, 2.52, 0.52);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.18;
      bodyPivot.add(head, eyeL, eyeR);

      // Floating colossal gauntlets
      const armL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42), darkStone);
      armL.position.set(-1.38, 1.62, 0.25);
      const armR = armL.clone();
      armR.position.x = 1.38;
      bodyPivot.add(armL, armR);
      parts.armL = armL;
      parts.armR = armR;

      // Boss Rage Ring (shown when Boss enters Phase 2 Enrage!)
      const rageRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.06, 8, 40),
        matGlow(0xef4444, 0.92)
      );
      rageRing.position.y = 1.65;
      rageRing.visible = false;
      bodyPivot.add(rageRing);
      parts.rageRing = rageRing;
    } else if (kind === 'elite') {
      // Runic Prism Golem
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.82), darkStone);
      body.position.y = 1.52;
      body.scale.set(1.0, 1.35, 0.9);
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34), brightCore);
      core.position.set(0, 1.55, 0.45);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.12), crimsonEye);
      eye.position.set(0, 1.98, 0.55);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 0.34), brightCore);
      armL.position.set(-1.05, 1.48, 0.15);
      const armR = armL.clone();
      armR.position.x = 1.05;
      bodyPivot.add(body, core, eye, armL, armR);
      parts.torso = body;
      parts.core = core;
      parts.armL = armL;
      parts.armR = armR;
    } else {
      // Geometric Sentinel Guardian
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.74), darkStone);
      body.position.y = 1.45;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 28), brightCore);
      ring.position.y = 1.45;
      ring.rotation.x = Math.PI / 2.5;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), brightCore);
      eye.position.set(0, 1.48, 0.62);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), crimsonEye);
      pupil.position.set(0, 1.48, 0.8);
      bodyPivot.add(body, ring, eye, pupil);
      parts.torso = body;
      parts.core = eye;
      parts.orbitRing = ring;
    }

    // 4-Layer Energy Shield Rings (used for TF Đúng/Sai 4-ý Shield-Break questions!)
    const shieldGroup = new THREE.Group();
    shieldGroup.position.y = 1.65 * scale;
    const shieldRings = [];
    const shieldColors = [0x38bdf8, 0x2dd4bf, 0xfbbf24, 0xf472b6];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(1.18 * scale + i * 0.14, 0.042, 8, 6),
        matGlow(shieldColors[i], 0.82)
      );
      r.rotation.x = (i * Math.PI) / 4;
      r.rotation.y = (i * Math.PI) / 5;
      r.visible = false;
      shieldGroup.add(r);
      shieldRings.push(r);
    }
    root.add(shieldGroup);
    parts.shieldRings = shieldRings;

    // Telegraph Attack Ring on floor (shrinks as timer runs down!)
    const telegraph = new THREE.Mesh(
      new THREE.RingGeometry(1.05 * scale, 1.24 * scale, 36),
      matGlow(0xef4444, 0.65)
    );
    telegraph.rotation.x = -Math.PI / 2;
    telegraph.position.y = 0.05;
    root.add(telegraph);
    parts.telegraph = telegraph;

    root.userData = { kind, isBoss, accent, parts, enraged: false };
    return root;
  }

  // ==========================================================================
  // 4. 3D FLOATING ISLANDS BUILDER (FOR OVERWORLD CAMPAIGN MAP)
  // ==========================================================================
  function buildIsland3D(chapterTheme, index, total) {
    const group = new THREE.Group();
    const color = chapterTheme.color || 0x38bdf8;
    const secColor = chapterTheme.secondary || 0xf59e0b;

    // Floating rocky island underside
    const rockMat = matStd(0x1e293b, 0.25, 0.78);
    const topMat = matStd(chapterTheme.ground || 0x0f3b52, 0.3, 0.45, color, 0.22);
    const glowMat = matStd(color, 0.2, 0.12, color, 1.2);
    const goldMat = matStd(secColor, 0.75, 0.2, secColor, 0.55);

    const baseCone = new THREE.Mesh(new THREE.ConeGeometry(2.35, 3.1, 7), rockMat);
    baseCone.rotation.x = Math.PI;
    baseCone.position.y = -1.55;
    group.add(baseCone);

    const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.2, 0.42, 7), topMat);
    topPlate.position.y = 0.1;
    group.add(topPlate);

    // Glowing rim around island
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.06, 6, 28), matGlow(color, 0.78));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.32;
    group.add(rim);

    // Chapter-specific 3D Landmark on top of the island!
    const landmark = new THREE.Group();
    landmark.position.y = 0.35;
    const style = chapterTheme.landmark || 'citadel';

    if (style === 'oxyz') {
      // Glowing 3D XYZ Coordinate Axes Citadel
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.65, 2.3, 6), matStd(0x1d4ed8, 0.7, 0.2, 0x38bdf8, 0.3));
      spire.position.y = 1.15;
      landmark.add(spire);
      const axX = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), matGlow(0x38bdf8, 0.95));
      axX.rotation.z = Math.PI / 2;
      axX.position.y = 1.5;
      const axY = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), matGlow(0xfbbf24, 0.95));
      axY.rotation.x = Math.PI / 2;
      axY.position.y = 1.5;
      const axZ = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), matGlow(0xf472b6, 0.95));
      axZ.position.y = 1.8;
      landmark.add(axX, axY, axZ);
    } else if (style === 'trig') {
      // Emerald Crystal Forest + Rotating Unit Circle
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 8, 32), glowMat);
      ring.position.y = 1.45;
      landmark.add(ring);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const crys = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.2 + (i % 2) * 0.5, 5), glowMat);
        crys.position.set(Math.cos(a) * 1.15, 0.6, Math.sin(a) * 1.15);
        landmark.add(crys);
      }
    } else if (style === 'dice') {
      // Giant Floating Crystal Icosahedron (Probability)
      const dice = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95), glowMat);
      dice.position.y = 1.65;
      const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.06), new THREE.MeshBasicMaterial({ color: 0xfef08a, wireframe: true }));
      wire.position.y = 1.65;
      landmark.add(dice, wire);
    } else if (style === 'derivative') {
      // Infinite Derivative Tower + Spiral Wave
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.82, 2.5, 8), matStd(0x7c2d12, 0.6, 0.25, 0xf97316, 0.45));
      tower.position.y = 1.25;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), goldMat);
      orb.position.y = 2.85;
      const spiral = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.06, 8, 32), glowMat);
      spiral.position.y = 1.4;
      spiral.rotation.x = 0.6;
      landmark.add(tower, orb, spiral);
    } else if (style === 'stats') {
      // Glowing 3D Histogram Crystal Pillars
      const heights = [0.85, 1.65, 2.35, 1.35, 0.95];
      heights.forEach((h, idx) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.36, h, 0.36), idx === 2 ? goldMat : glowMat);
        bar.position.set((idx - 2) * 0.52, h / 2, 0);
        landmark.add(bar);
      });
    } else {
      // Combinatorics / Logic Crystal Monolith & Cube Matrix
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), glowMat);
      cube.position.y = 1.55;
      cube.rotation.set(0.6, 0.7, 0.2);
      const outer = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45), new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true }));
      outer.position.y = 1.55;
      outer.rotation.copy(cube.rotation);
      landmark.add(cube, outer);
    }

    group.add(landmark);
    group.userData = { index, landmark, rim, baseY: 0, color };
    return group;
  }

  // ==========================================================================
  // 5. MAIN 3D SCENE DIRECTOR (Odyssey3D)
  // ==========================================================================
  class Odyssey3D {
    constructor(containerEl) {
      this.el = containerEl;
      this.mode = 'hero'; // 'hero' | 'map' | 'combat' | 'victory'
      this.clock = new THREE.Clock();
      this.elapsed = 0;

      // Renderer
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(containerEl.clientWidth || window.innerWidth, containerEl.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.18;
      containerEl.innerHTML = '';
      containerEl.appendChild(this.renderer.domElement);

      // Scene & Camera
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x050918);
      this.scene.fog = new THREE.FogExp2(0x050918, 0.022);

      this.camera = new THREE.PerspectiveCamera(48, (containerEl.clientWidth || window.innerWidth) / (containerEl.clientHeight || window.innerHeight), 0.1, 220);
      this.camera.position.set(0, 3.2, 8.5);
      this.camTarget = new THREE.Vector3(0, 1.6, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.2, 8.5);
      this.camGoalLook = new THREE.Vector3(0, 1.6, 0);

      // Lights
      this.ambient = new THREE.AmbientLight(0x93c5fd, 0.85);
      this.scene.add(this.ambient);

      this.dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
      this.dirLight.position.set(6, 12, 8);
      this.scene.add(this.dirLight);

      this.rimLight = new THREE.PointLight(0x38bdf8, 2.2, 28);
      this.rimLight.position.set(-5, 5, -4);
      this.scene.add(this.rimLight);

      this.goldLight = new THREE.PointLight(0xf59e0b, 1.8, 24);
      this.goldLight.position.set(5, 4, 4);
      this.scene.add(this.goldLight);

      // Starfield Nebula Background (always visible)
      this.buildStarfield();

      // Mode Containers
      this.heroStage = new THREE.Group();
      this.mapStage = new THREE.Group();
      this.combatStage = new THREE.Group();
      this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.heroStage, this.mapStage, this.combatStage, this.victoryStage, this.fxGroup);

      // Build Hero Stage Pedestal & Victory Chest
      this.buildHeroPedestal();
      this.buildCombatArenaBase();
      this.buildVictoryChest();

      // Dynamic state
      this.particles = [];
      this.projectiles = [];
      this.shockwaves = [];
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.hitStopTimer = 0;
      this.cineTimer = 0;
      this.cineMode = null;

      this.heroModel = null;
      this.combatHero = null;
      this.combatEnemy = null;
      this.heroAnim = { state: 'idle', t: 0 };
      this.enemyAnim = { state: 'idle', t: 0 };
      this.heroDragYaw = 0;
      this.isDragging = false;
      this.lastPointerX = 0;

      // Map islands & raycaster
      this.islands = [];
      this.selectedIslandIdx = 0;
      this.onIslandClick = null;
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();

      // Chest animation
      this.chestOpened = false;
      this.chestLidAngle = 0;

      this.bindEvents();
      this.animate();
    }

    buildStarfield() {
      const count = 1100;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      const cols = new Float32Array(count * 3);
      const palette = [new THREE.Color(0x38bdf8), new THREE.Color(0xfef08a), new THREE.Color(0xc084fc), new THREE.Color(0xffffff)];
      for (let i = 0; i < count; i++) {
        const r = 35 + Math.random() * 85;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = r * Math.cos(phi) * 0.65 + 8;
        pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        const c = palette[i % palette.length];
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const mat = new THREE.PointsMaterial({ size: 0.38, vertexColors: true, transparent: true, opacity: 0.85 });
      this.stars = new THREE.Points(geo, mat);
      this.scene.add(this.stars);
    }

    buildHeroPedestal() {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 2.05, 0.38, 12),
        matStd(0x0f172a, 0.72, 0.28, 0x1d4ed8, 0.25)
      );
      ped.position.y = -0.2;
      const runeOuter = new THREE.Mesh(new THREE.RingGeometry(1.85, 2.02, 48), matGlow(0x38bdf8, 0.65));
      runeOuter.rotation.x = -Math.PI / 2;
      runeOuter.position.y = 0.01;
      const runeInner = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.38, 6), matGlow(0xfbbf24, 0.75));
      runeInner.rotation.x = -Math.PI / 2;
      runeInner.position.y = 0.02;
      this.heroPedestalRings = [runeOuter, runeInner];
      this.heroStage.add(ped, runeOuter, runeInner);

      // Decorative floating background crystals
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const c = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.28 + (i % 2) * 0.14),
          matStd(i % 2 === 0 ? 0x38bdf8 : 0xf59e0b, 0.3, 0.15, i % 2 === 0 ? 0x38bdf8 : 0xf59e0b, 0.85)
        );
        c.position.set(Math.cos(a) * 3.8, 1.2 + (i % 3) * 0.85, Math.sin(a) * 2.5 - 2.2);
        this.heroStage.add(c);
      }
    }

    buildCombatArenaBase() {
      // Glowing circular floating arena deck
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(8.5, 7.2, 0.7, 16),
        matStd(0x0b1228, 0.55, 0.38, 0x1e3a8a, 0.25)
      );
      deck.position.y = -0.36;
      this.combatStage.add(deck);
      this.arenaDeck = deck;

      // Glowing grid rings on arena floor
      const r1 = new THREE.Mesh(new THREE.RingGeometry(7.9, 8.2, 48), matGlow(0x38bdf8, 0.65));
      r1.rotation.x = -Math.PI / 2;
      r1.position.y = 0.02;
      const r2 = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.35, 32), matGlow(0xfbbf24, 0.38));
      r2.rotation.x = -Math.PI / 2;
      r2.position.y = 0.02;
      this.arenaRing = r1;
      this.combatStage.add(r1, r2);

      // 6 Floating crystal pillars around arena perimeter
      this.arenaPillars = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const pGroup = new THREE.Group();
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 6), matStd(0x1e293b, 0.6, 0.3));
        col.position.y = 1.8;
        const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), matStd(0x38bdf8, 0.2, 0.1, 0x38bdf8, 1.25));
        topGem.position.y = 4.1;
        pGroup.add(col, topGem);
        pGroup.position.set(Math.cos(a) * 8.1, 0, Math.sin(a) * 6.4 - 1.2);
        pGroup.userData = { topGem };
        this.arenaPillars.push(pGroup);
        this.combatStage.add(pGroup);
      }
    }

    buildVictoryChest() {
      const g = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.4, 12), matStd(0x1e293b, 0.7, 0.25, 0xf59e0b, 0.3));
      ped.position.y = -0.2;
      g.add(ped);

      const chestGroup = new THREE.Group();
      chestGroup.position.y = 0.05;
      const bodyMat = matStd(0x1d4ed8, 0.65, 0.25, 0x2563eb, 0.25);
      const goldMat = matStd(0xf59e0b, 0.88, 0.16, 0xfbbf24, 0.45);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 1.25), bodyMat);
      base.position.y = 0.52;
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, 1.32), goldMat);
      band1.position.y = 0.15;
      const band2 = band1.clone();
      band2.position.y = 0.96;
      const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), matStd(0x38bdf8, 0.2, 0.1, 0x38bdf8, 1.5));
      lock.position.set(0, 0.92, 0.68);
      chestGroup.add(base, band1, band2, lock);

      // Hinged Lid
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 1.04, -0.62);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.63, 1.92, 12, 1, false, 0, Math.PI), bodyMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.set(0, 0, 0.62);
      const lidBand = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.32), goldMat);
      lidBand.position.set(0, 0.04, 0.62);
      lidPivot.add(lid, lidBand);
      chestGroup.add(lidPivot);

      // Glowing loot beam inside chest
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.78, 6.5, 16, 1, true),
        matGlow(0xfde047, 0.42)
      );
      beam.position.y = 3.8;
      beam.visible = false;
      chestGroup.add(beam);

      const lootGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), matStd(0xfef08a, 0.3, 0.08, 0xfbbf24, 1.6));
      lootGem.position.y = 1.85;
      lootGem.visible = false;
      chestGroup.add(lootGem);

      g.add(chestGroup);
      this.chestGroup = chestGroup;
      this.chestLidPivot = lidPivot;
      this.chestBeam = beam;
      this.chestLootGem = lootGem;
      this.victoryStage.add(g);
    }

    setMode(mode) {
      this.mode = mode;
      this.heroStage.visible = mode === 'hero';
      this.mapStage.visible = mode === 'map';
      this.combatStage.visible = mode === 'combat';
      this.victoryStage.visible = mode === 'victory';

      // Reset sky tint unless enraged
      if (mode !== 'combat') {
        this.setAtmosphere(0x050918, 0x38bdf8);
      }

      if (mode === 'hero') {
        this.camGoalPos.set(0, 2.35, 6.2);
        this.camGoalLook.set(0, 1.65, 0);
      } else if (mode === 'map') {
        this.focusIsland(this.selectedIslandIdx || 0);
      } else if (mode === 'combat') {
        this.camGoalPos.set(0, 3.6, 10.6);
        this.camGoalLook.set(0, 1.75, -0.4);
      } else if (mode === 'victory') {
        this.chestOpened = false;
        this.chestLidAngle = 0;
        this.chestLidPivot.rotation.x = 0;
        this.chestBeam.visible = false;
        this.chestLootGem.visible = false;
        this.camGoalPos.set(0, 2.8, 5.4);
        this.camGoalLook.set(0, 1.15, 0);
      }
    }

    setAtmosphere(bgHex, accentHex) {
      this.scene.background.setHex(bgHex);
      this.scene.fog.color.setHex(bgHex);
      if (accentHex) {
        this.rimLight.color.setHex(accentHex);
        if (this.arenaRing) this.arenaRing.material.color.setHex(accentHex);
        if (this.arenaPillars) {
          this.arenaPillars.forEach((p) => {
            if (p.userData.topGem) {
              p.userData.topGem.material.color.setHex(accentHex);
              p.userData.topGem.material.emissive.setHex(accentHex);
            }
          });
        }
      }
    }

    // Update Hero Preview model on Pedestal
    setPreviewHero(gender, tier) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildHero3D(gender, tier);
      this.heroModel.position.set(0, 0, 0);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), gender === 'female' ? 0xf472b6 : 0x38bdf8, 28, 0.16);
    }

    triggerPreviewMove(isUltimate) {
      if (!this.heroModel) return;
      const g = this.heroModel.userData.gender;
      this.heroAnim = { state: isUltimate ? 'ultimate' : 'attack', t: 0 };
      const col = isUltimate ? 0xfbbf24 : (g === 'female' ? 0xf472b6 : 0x38bdf8);
      this.spawnShockwave(new THREE.Vector3(0, 0.12, 0), col, isUltimate ? 4.5 : 2.6);
      this.spawnBurst(new THREE.Vector3(0, 1.7, 0.6), col, isUltimate ? 55 : 26, 0.22);
      this.shake(isUltimate ? 0.35 : 0.16, isUltimate ? 0.45 : 0.22);
    }

    // Populate 3D Floating Islands Map from current Grade's Chapters
    buildWorldMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.islands = [];

      const n = chapters.length || 1;
      const spacing = 6.6;
      const totalSpan = (n - 1) * spacing;

      chapters.forEach((ch, idx) => {
        const isl = buildIsland3D(ch.theme, idx, n);
        const x = idx * spacing - totalSpan / 2;
        const z = Math.sin(idx * 1.15) * 2.4;
        const y = Math.cos(idx * 0.9) * 0.7;
        isl.position.set(x, y, z);
        isl.userData.baseY = y;
        isl.userData.chapterIdx = idx;
        this.mapStage.add(isl);
        this.islands.push(isl);

        // Glowing golden-cyan light bridge to next island
        if (idx < n - 1) {
          const nx = (idx + 1) * spacing - totalSpan / 2;
          const nz = Math.sin((idx + 1) * 1.15) * 2.4;
          const ny = Math.cos((idx + 1) * 0.9) * 0.7;
          const p1 = new THREE.Vector3(x, y + 0.2, z);
          const p2 = new THREE.Vector3(nx, ny + 0.2, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5);
          mid.y += 0.9;
          const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 20, 0.11, 6, false),
            matGlow(0xfbbf24, 0.65)
          );
          this.mapStage.add(tube);
        }
      });

      this.selectedIslandIdx = Math.min(this.selectedIslandIdx, Math.max(0, n - 1));
      if (this.mode === 'map') this.focusIsland(this.selectedIslandIdx);
    }

    focusIsland(idx) {
      if (!this.islands.length) return;
      const safe = Math.max(0, Math.min(this.islands.length - 1, idx));
      this.selectedIslandIdx = safe;
      const target = this.islands[safe];
      this.camGoalPos.set(target.position.x, target.position.y + 4.8, target.position.z + 10.5);
      this.camGoalLook.set(target.position.x, target.position.y + 1.0, target.position.z);
    }

    // Setup Combat Entities
    setupCombat(heroGender, heroTier, enemyKind, themeColor, isBoss, bgHex) {
      if (this.combatHero) this.combatStage.remove(this.combatHero);
      if (this.combatEnemy) this.combatStage.remove(this.combatEnemy);

      this.setAtmosphere(bgHex || 0x050918, themeColor || 0x38bdf8);

      this.combatHero = buildHero3D(heroGender, heroTier);
      this.combatHero.position.set(-3.3, 0, 0.4);
      this.combatHero.rotation.y = Math.PI * 0.42;
      this.combatStage.add(this.combatHero);

      this.combatEnemy = buildEnemy3D(enemyKind, themeColor, isBoss);
      this.combatEnemy.position.set(3.4, 0, -0.2);
      this.combatEnemy.rotation.y = -Math.PI * 0.42;
      this.combatStage.add(this.combatEnemy);

      this.heroAnim = { state: 'idle', t: 0 };
      this.enemyAnim = { state: 'spawn', t: 0 };
      this.spawnBurst(this.combatEnemy.position.clone().add(new THREE.Vector3(0, 1.8, 0)), themeColor || 0xa855f7, 36, 0.22);
    }

    setEnemyShields(count) {
      if (!this.combatEnemy) return;
      const rings = this.combatEnemy.userData.parts.shieldRings || [];
      rings.forEach((r, i) => {
        r.visible = i < count;
      });
    }

    shatterEnemyShield(index) {
      if (!this.combatEnemy) return;
      const rings = this.combatEnemy.userData.parts.shieldRings || [];
      if (rings[index]) {
        rings[index].visible = false;
        const p = this.combatEnemy.position.clone().add(new THREE.Vector3(0, 1.8, 0));
        this.spawnBurst(p, rings[index].material.color.getHex(), 32, 0.24);
        this.spawnShockwave(p, rings[index].material.color.getHex(), 3.2);
        this.shake(0.18, 0.2);
      }
    }

    setEnemyTelegraph(ratio) {
      if (!this.combatEnemy) return;
      const tel = this.combatEnemy.userData.parts.telegraph;
      if (!tel) return;
      const clamped = Math.max(0.15, Math.min(1.15, ratio));
      tel.scale.setScalar(clamped);
      tel.material.opacity = ratio < 0.25 ? 0.95 : 0.45 + (1 - ratio) * 0.45;
    }

    triggerBossEnrage() {
      if (!this.combatEnemy) return;
      this.combatEnemy.userData.enraged = true;
      const parts = this.combatEnemy.userData.parts;
      if (parts.rageRing) parts.rageRing.visible = true;
      this.setAtmosphere(0x1f0710, 0xef4444);
      const p = this.combatEnemy.position.clone().add(new THREE.Vector3(0, 2.0, 0));
      this.spawnShockwave(p, 0xef4444, 6.5);
      this.spawnBurst(p, 0xf97316, 70, 0.32);
      this.shake(0.45, 0.65);
    }

    // Hero attacks Enemy (Normal, Crit, Clutch Parry, or Ultimate!)
    playHeroAttack(opts) {
      const o = opts || {};
      if (!this.combatHero || !this.combatEnemy) return;
      const isMale = this.combatHero.userData.gender !== 'female';
      const isUlt = !!o.ultimate;
      const isCrit = !!o.crit;
      const isParry = !!o.parry;

      this.heroAnim = { state: isUlt ? 'ultimate' : 'attack', t: 0 };
      const startPos = this.combatHero.position.clone().add(new THREE.Vector3(0.6, 1.8, 0));
      const targetPos = this.combatEnemy.position.clone().add(new THREE.Vector3(0, 1.8, 0));
      const color = isUlt ? 0xfbbf24 : (isParry ? 0x2dd4bf : (isMale ? 0x38bdf8 : 0xf472b6));

      if (isUlt) {
        this.cineTimer = 1.45;
        this.cineMode = isMale ? 'ult_male' : 'ult_female';
        // Dramatic meteor rain or colossal sky sword pillar
        if (isMale) {
          this.spawnSkyPillar(targetPos, 0xfbbf24);
          this.spawnShockwave(new THREE.Vector3(targetPos.x, 0.1, targetPos.z), 0x38bdf8, 7.2);
          this.spawnBurst(targetPos, 0xfbbf24, 95, 0.36);
        } else {
          for (let m = 0; m < 8; m++) {
            const from = targetPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 8 + m * 1.1, (Math.random() - 0.5) * 3));
            this.spawnProjectile(from, targetPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.0, 0)), m % 2 === 0 ? 0x38bdf8 : 0xf472b6, 0.28, true);
          }
          this.spawnShockwave(new THREE.Vector3(targetPos.x, 0.1, targetPos.z), 0xf472b6, 7.2);
        }
        this.hitStopTimer = 0.085;
        this.shake(0.55, 0.72);
        this.enemyAnim = { state: 'hit', t: 0 };
      } else {
        this.spawnProjectile(startPos, targetPos, color, isCrit ? 0.34 : 0.22, isCrit);
        setTimeout(() => {
          if (!this.combatEnemy) return;
          this.enemyAnim = { state: 'hit', t: 0 };
          this.spawnBurst(targetPos, color, isCrit ? 58 : 30, isCrit ? 0.28 : 0.18);
          this.spawnShockwave(targetPos, color, isCrit ? 4.4 : 2.6);
          if (isCrit || isParry) this.hitStopTimer = 0.06;
          this.shake(isCrit ? 0.34 : 0.15, isCrit ? 0.32 : 0.18);
        }, 170);
      }
    }

    playEnemyAttack(blocked) {
      if (!this.combatHero || !this.combatEnemy) return;
      this.enemyAnim = { state: 'attack', t: 0 };
      const startPos = this.combatEnemy.position.clone().add(new THREE.Vector3(-0.6, 1.8, 0));
      const targetPos = this.combatHero.position.clone().add(new THREE.Vector3(0, 1.6, 0));
      this.spawnProjectile(startPos, targetPos, 0xef4444, 0.26, false);
      setTimeout(() => {
        if (!this.combatHero) return;
        if (blocked) {
          this.spawnShockwave(targetPos, 0x38bdf8, 3.2);
          this.spawnBurst(targetPos, 0x38bdf8, 36, 0.2);
        } else {
          this.heroAnim = { state: 'hit', t: 0 };
          this.spawnBurst(targetPos, 0xef4444, 34, 0.22);
          this.shake(0.32, 0.35);
        }
      }, 220);
    }

    playEnemyDefeat() {
      if (!this.combatEnemy) return;
      const p = this.combatEnemy.position.clone().add(new THREE.Vector3(0, 1.8, 0));
      this.enemyAnim = { state: 'die', t: 0 };
      this.spawnShockwave(p, 0xfbbf24, 6.2);
      this.spawnBurst(p, 0xfbbf24, 80, 0.34);
      this.spawnBurst(p, 0x38bdf8, 50, 0.28);
      this.shake(0.42, 0.55);
    }

    openVictoryChest() {
      if (this.chestOpened) return;
      this.chestOpened = true;
      this.chestBeam.visible = true;
      this.chestLootGem.visible = true;
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), 0xfde047, 85, 0.3);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), 0x38bdf8, 45, 0.26);
      this.spawnShockwave(new THREE.Vector3(0, 0.15, 0), 0xfbbf24, 5.2);
      this.shake(0.22, 0.32);
    }

    // FX Spawners
    spawnBurst(origin, colorHex, count, speed) {
      const geo = new THREE.OctahedronGeometry(0.11);
      const mat = matGlow(colorHex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(origin);
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
        const spd = (0.4 + Math.random() * 0.9) * (speed || 0.2);
        this.fxGroup.add(m);
        this.particles.push({ mesh: m, vel: dir.multiplyScalar(spd), life: 0.55 + Math.random() * 0.45, maxLife: 1.0 });
      }
    }

    spawnProjectile(from, to, colorHex, radius, isBig) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius || 0.22),
        matStd(colorHex, 0.2, 0.08, colorHex, 1.6)
      );
      m.position.copy(from);
      this.fxGroup.add(m);
      this.projectiles.push({ mesh: m, from: from.clone(), to: to.clone(), t: 0, speed: isBig ? 4.4 : 5.4, color: colorHex });
    }

    spawnShockwave(origin, colorHex, maxScale) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 0.58, 32),
        matGlow(colorHex, 0.9)
      );
      ring.position.copy(origin);
      ring.rotation.x = -Math.PI / 2;
      this.fxGroup.add(ring);
      this.shockwaves.push({ mesh: ring, t: 0, maxScale: maxScale || 3.5 });
    }

    spawnSkyPillar(targetPos, colorHex) {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.35, 18, 16, 1, true),
        matGlow(colorHex, 0.78)
      );
      pillar.position.set(targetPos.x, 9, targetPos.z);
      this.fxGroup.add(pillar);
      this.shockwaves.push({ mesh: pillar, t: 0, maxScale: 1.8, isPillar: true });
    }

    shake(intensity, duration) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    // Input & Resize
    bindEvents() {
      const dom = this.renderer.domElement;
      window.addEventListener('resize', () => {
        const w = this.el.clientWidth || window.innerWidth;
        const h = this.el.clientHeight || window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      });

      dom.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.lastPointerX = e.clientX;
        if (this.mode === 'map' && this.islands.length) {
          const rect = dom.getBoundingClientRect();
          this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const hits = this.raycaster.intersectObjects(this.islands, true);
          if (hits.length) {
            let obj = hits[0].object;
            while (obj && obj.parent && obj.parent !== this.mapStage) obj = obj.parent;
            if (obj && typeof obj.userData.chapterIdx === 'number') {
              this.focusIsland(obj.userData.chapterIdx);
              if (typeof this.onIslandClick === 'function') this.onIslandClick(obj.userData.chapterIdx);
            }
          }
        }
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastPointerX;
        this.lastPointerX = e.clientX;
        if (this.mode === 'hero') {
          this.heroDragYaw += dx * 0.012;
        }
      });

      window.addEventListener('pointerup', () => { this.isDragging = false; });
    }

    updateHeroRig(rig, anim, dt, baseX) {
      if (!rig) return;
      const p = rig.userData.parts;
      const t = this.elapsed;

      // Idle breathing & floating
      p.bodyPivot.position.y = Math.sin(t * 2.6) * 0.07;
      if (p.weaponSpin) p.weaponSpin.rotation.y += dt * 2.8;
      if (p.wings) p.wings.scale.x = 1 + Math.sin(t * 4.2) * 0.06;
      if (p.halo) p.halo.rotation.z += dt * 0.9;
      if (p.cape) p.cape.rotation.x = 0.16 + Math.sin(t * 3.5) * 0.08;
      if (p.baseRing) p.baseRing.rotation.z -= dt * 0.8;
      if (p.companion) {
        p.companion.position.y = 2.32 + Math.sin(t * 3.2) * 0.22;
        p.companion.rotation.y = t * 1.4;
      }

      // Action states
      if (anim.state === 'attack') {
        anim.t += dt * 2.4;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        if (baseX != null) rig.position.x = baseX + s * 2.4;
        p.rightArm.rotation.x = -s * 1.85;
        p.leftArm.rotation.x = -s * 0.7;
        p.bodyPivot.position.y += s * 0.65;
        if (anim.t >= 1) {
          anim.state = 'idle';
          anim.t = 0;
          if (baseX != null) rig.position.x = baseX;
          p.rightArm.rotation.x = 0;
          p.leftArm.rotation.x = 0;
        }
      } else if (anim.state === 'ultimate') {
        anim.t += dt * 1.15;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        p.bodyPivot.position.y += s * 1.65;
        p.rightArm.rotation.x = -s * 2.3;
        p.leftArm.rotation.x = -s * 1.9;
        if (baseX != null) rig.position.x = baseX + s * 1.8;
        if (anim.t >= 1) {
          anim.state = 'idle';
          anim.t = 0;
          if (baseX != null) rig.position.x = baseX;
          p.rightArm.rotation.x = 0;
          p.leftArm.rotation.x = 0;
        }
      } else if (anim.state === 'hit') {
        anim.t += dt * 3.2;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        if (baseX != null) rig.position.x = baseX - s * 0.9;
        p.torso.rotation.z = s * 0.35;
        if (anim.t >= 1) {
          anim.state = 'idle';
          anim.t = 0;
          if (baseX != null) rig.position.x = baseX;
          p.torso.rotation.z = 0;
        }
      } else {
        p.rightArm.rotation.x = Math.sin(t * 2.2) * 0.08;
        p.leftArm.rotation.x = -Math.sin(t * 2.2) * 0.08;
      }
    }

    updateEnemyRig(rig, anim, dt) {
      if (!rig) return;
      const p = rig.userData.parts;
      const t = this.elapsed;

      const baseScale = rig.userData.enraged ? 1.16 : 1.0;
      rig.scale.lerp(new THREE.Vector3(baseScale, baseScale, baseScale), dt * 4);

      p.bodyPivot.position.y = Math.sin(t * 2.1 + 1.2) * 0.14;
      if (p.core) p.core.rotation.y += dt * (rig.userData.enraged ? 4.2 : 1.8);
      if (p.orbitRing) p.orbitRing.rotation.z += dt * 1.9;
      if (p.rageRing && p.rageRing.visible) {
        p.rageRing.rotation.z -= dt * 3.5;
        p.rageRing.rotation.x = Math.sin(t * 3) * 0.4;
      }
      if (p.armL) p.armL.position.y = 1.55 + Math.sin(t * 3) * 0.16;
      if (p.armR) p.armR.position.y = 1.55 - Math.sin(t * 3) * 0.16;
      if (p.shieldRings) {
        p.shieldRings.forEach((r, idx) => {
          if (r.visible) {
            r.rotation.x += dt * (1.2 + idx * 0.35);
            r.rotation.y -= dt * (0.9 + idx * 0.25);
          }
        });
      }

      if (anim.state === 'hit') {
        anim.t += dt * 3.5;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        rig.position.x = 3.4 + s * 0.85;
        p.bodyPivot.rotation.z = -s * 0.28;
        if (anim.t >= 1) {
          anim.state = 'idle';
          anim.t = 0;
          rig.position.x = 3.4;
          p.bodyPivot.rotation.z = 0;
        }
      } else if (anim.state === 'attack') {
        anim.t += dt * 2.6;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        rig.position.x = 3.4 - s * 1.65;
        if (anim.t >= 1) {
          anim.state = 'idle';
          anim.t = 0;
          rig.position.x = 3.4;
        }
      } else if (anim.state === 'die') {
        anim.t += dt * 1.6;
        const shrink = Math.max(0.01, 1 - anim.t);
        rig.scale.setScalar(shrink);
        rig.rotation.y += dt * 7;
      } else if (anim.state === 'spawn') {
        anim.t += dt * 2.5;
        const s = Math.min(1, anim.t);
        rig.scale.setScalar(0.2 + s * 0.8);
        if (anim.t >= 1) { anim.state = 'idle'; anim.t = 0; }
      }
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const rawDt = Math.min(this.clock.getDelta(), 0.05);

      // Hit-stop freeze frame for crunchy impact!
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= rawDt;
        this.renderer.render(this.scene, this.camera);
        return;
      }

      const dt = rawDt;
      this.elapsed += dt;

      if (this.stars) this.stars.rotation.y += dt * 0.018;

      // Mode updates
      if (this.mode === 'hero') {
        if (!this.isDragging) this.heroDragYaw += dt * 0.32;
        if (this.heroModel) {
          this.heroModel.rotation.y = this.heroDragYaw;
          this.updateHeroRig(this.heroModel, this.heroAnim, dt, null);
        }
        if (this.heroPedestalRings) {
          this.heroPedestalRings[0].rotation.z += dt * 0.35;
          this.heroPedestalRings[1].rotation.z -= dt * 0.65;
        }
      } else if (this.mode === 'map') {
        this.islands.forEach((isl, idx) => {
          isl.position.y = isl.userData.baseY + Math.sin(this.elapsed * 1.4 + idx * 1.1) * 0.25;
          if (isl.userData.landmark) isl.userData.landmark.rotation.y += dt * 0.45;
          const isSel = idx === this.selectedIslandIdx;
          const targetS = isSel ? 1.12 : 0.96;
          isl.scale.lerp(new THREE.Vector3(targetS, targetS, targetS), dt * 5);
        });
      } else if (this.mode === 'combat') {
        this.updateHeroRig(this.combatHero, this.heroAnim, dt, -3.3);
        this.updateEnemyRig(this.combatEnemy, this.enemyAnim, dt);
        this.arenaPillars.forEach((p, idx) => {
          p.userData.topGem.rotation.y += dt * 1.5;
          p.userData.topGem.position.y = 4.1 + Math.sin(this.elapsed * 2 + idx) * 0.2;
        });
      } else if (this.mode === 'victory') {
        if (this.chestGroup) {
          this.chestGroup.rotation.y = Math.sin(this.elapsed * 0.8) * 0.25;
          if (this.chestOpened && this.chestLidAngle < 1.75) {
            this.chestLidAngle = Math.min(1.75, this.chestLidAngle + dt * 4.2);
            this.chestLidPivot.rotation.x = -this.chestLidAngle;
          }
          if (this.chestLootGem && this.chestLootGem.visible) {
            this.chestLootGem.rotation.y += dt * 2.6;
            this.chestLootGem.position.y = 1.85 + Math.sin(this.elapsed * 3.2) * 0.18;
          }
        }
      }

      // Update Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.fxGroup.remove(pt.mesh);
          this.particles.splice(i, 1);
          continue;
        }
        pt.mesh.position.add(pt.vel);
        pt.vel.y -= dt * 0.18;
        pt.mesh.rotation.x += dt * 5;
        pt.mesh.rotation.y += dt * 4;
        const s = Math.max(0.01, pt.life / pt.maxLife);
        pt.mesh.scale.setScalar(s);
      }

      // Update Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.t += dt * pr.speed;
        if (pr.t >= 1) {
          this.spawnBurst(pr.to, pr.color, 18, 0.18);
          this.fxGroup.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t);
        pr.mesh.position.y += Math.sin(pr.t * Math.PI) * 0.85;
        pr.mesh.rotation.x += dt * 10;
        pr.mesh.rotation.y += dt * 12;
      }

      // Update Shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.t += dt * (sw.isPillar ? 1.15 : 2.3);
        if (sw.t >= 1) {
          this.fxGroup.remove(sw.mesh);
          this.shockwaves.splice(i, 1);
          continue;
        }
        const s = 0.4 + sw.t * sw.maxScale;
        if (sw.isPillar) {
          sw.mesh.scale.set(1.2 - sw.t * 0.9, 1, 1.2 - sw.t * 0.9);
        } else {
          sw.mesh.scale.setScalar(s);
        }
        sw.mesh.material.opacity = Math.max(0, (1 - sw.t) * 0.85);
      }

      // Camera smooth tracking + Ultimate cinematic orbit + Screen shake
      if (this.cineTimer > 0 && this.mode === 'combat') {
        this.cineTimer -= dt;
        const angle = (1.45 - this.cineTimer) * 2.1;
        const cx = Math.sin(angle) * 7.8;
        const cz = Math.cos(angle) * 7.8;
        this.camera.position.lerp(new THREE.Vector3(cx, 4.4, cz), dt * 6);
        this.camTarget.lerp(new THREE.Vector3(0.4, 2.0, 0), dt * 6);
      } else {
        this.camera.position.lerp(this.camGoalPos, dt * 4.2);
        this.camTarget.lerp(this.camGoalLook, dt * 4.2);
      }

      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        const mag = this.shakeIntensity * Math.max(0, this.shakeTime);
        this.camera.position.x += (Math.random() - 0.5) * mag;
        this.camera.position.y += (Math.random() - 0.5) * mag;
      }

      this.camera.lookAt(this.camTarget);
      this.renderer.render(this.scene, this.camera);
    }
  }

  global.OdysseyAudio = OdysseyAudio;
  global.Odyssey3D = Odyssey3D;
})(window);
