/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 1 — KHỐI 5: ĐẢO KHO BÁU VOXEL 3D
 * Stylized Roblox/Minecraft 3D Engine: Sunny Tropical Ocean, Voxel Heroes,
 * 6 Voxel Treasure Islands, Bridge-Building Action & Sea Bosses + Audio Synth
 * ============================================================================ */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. BRIGHT TROPICAL ADVENTURE WEB AUDIO SYNTHESIZER
  // ==========================================================================
  class VoxelAudio {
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
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    note(freq, dur, type, vol, endFreq, delay) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol || 0.14, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    splash(vol, delay) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const len = Math.floor(ctx.sampleRate * 0.25);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(950, now);
      filt.frequency.exponentialRampToValueAtTime(2200, now + 0.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.16, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      src.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    }

    playClick() { this.note(620, 0.06, 'sine', 0.09, 860); }

    playBlockPlace(isGold) {
      // Crisp Minecraft/Roblox wooden-crystal block pop + chime
      this.note(320, 0.08, 'square', 0.1, 520);
      this.note(isGold ? 880 : 660, 0.18, 'triangle', 0.14, isGold ? 1320 : 880, 0.05);
      if (isGold) this.note(1320, 0.25, 'sine', 0.13, 1760, 0.12);
    }

    playWaveBreak() {
      this.splash(0.24, 0);
      this.note(784, 0.14, 'triangle', 0.15, 1175, 0.02);
      this.note(1175, 0.24, 'sine', 0.14, 1568, 0.09);
    }

    playTsunamiHit() {
      this.splash(0.28, 0);
      this.note(190, 0.3, 'sawtooth', 0.16, 65);
    }

    playShield() {
      this.note(523, 0.14, 'triangle', 0.15, 784);
      this.note(784, 0.2, 'sine', 0.13, 1046, 0.06);
    }

    playUltimate(gender) {
      const seq = gender === 'female' ? [523, 659, 784, 1046, 1318, 1568] : [392, 523, 659, 784, 1046, 1318];
      seq.forEach((f, i) => this.note(f, 0.24, i % 2 === 0 ? 'triangle' : 'sine', 0.14, f * 1.05, i * 0.06));
      this.splash(0.24, 0.32);
    }

    playTick(urgent) {
      this.note(urgent ? 940 : 680, 0.05, 'sine', urgent ? 0.1 : 0.05);
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.note(f, 0.34, 'triangle', 0.15, null, i * 0.095);
      });
    }

    playChestOpen() {
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
        this.note(f, 0.3, 'sine', 0.14, null, i * 0.07);
      });
    }

    playDefeat() {
      [440, 392, 349.23, 293.66].forEach((f, i) => {
        this.note(f, 0.34, 'triangle', 0.12, f * 0.94, i * 0.14);
      });
    }
  }

  // ==========================================================================
  // 2. VOXEL PRIMITIVE HELPERS
  // ==========================================================================
  function vMat(color, rough, metal, emissive, emInt, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: rough != null ? rough : 0.42,
      metalness: metal != null ? metal : 0.12,
      emissive: emissive || 0x000000,
      emissiveIntensity: emInt || 0
    }, extra || {}));
  }

  function vBox(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (x != null) m.position.set(x, y || 0, z || 0);
    return m;
  }

  // ==========================================================================
  // 3. STYLIZED VOXEL 3D HERO BUILDER (GRADE 5: MINH KHÔI & NGỌC HÂN)
  // ==========================================================================
  function buildVoxelHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group();
    const parts = {};

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    parts.bodyPivot = bodyPivot;

    // Bright sunny aura ring under feet
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.96, 4),
      new THREE.MeshBasicMaterial({ color: isMale ? 0x0284c7 : 0xf43f5e, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 4;
    ring.position.y = 0.04;
    root.add(ring);
    parts.baseRing = ring;

    if (isMale) {
      // ====================================================================
      // NAM: KỴ SĨ KHỐI LẬP PHƯƠNG — MINH KHÔI (Dũng mãnh, Roblox/Voxel Style)
      // ====================================================================
      const blueArmor = vMat(0x2563eb, 0.3, 0.35, 0x0ea5e9, 0.12);
      const cyanTrim = vMat(0x22d3ee, 0.2, 0.25, 0x22d3ee, 0.65);
      const goldMat = vMat(0xf59e0b, 0.25, 0.65, 0xfbbf24, 0.25);
      const darkPants = vMat(0x1e293b, 0.6, 0.15);
      const skinMat = vMat(0xfcd5b5, 0.65, 0.02);
      const hairMat = vMat(0x1e1b4b, 0.55, 0.08);
      const eyeWhite = vMat(0xffffff, 0.2, 0);
      const eyePupil = vMat(0x0f172a, 0.2, 0);

      // Legs
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.22, 0.78, 0);
      leftLeg.add(
        vBox(0.32, 0.52, 0.34, darkPants, 0, -0.26, 0),
        vBox(0.35, 0.28, 0.38, blueArmor, 0, -0.64, 0.02)
      );
      const rightLeg = leftLeg.clone();
      rightLeg.position.x = 0.22;
      bodyPivot.add(leftLeg, rightLeg);
      parts.leftLeg = leftLeg;
      parts.rightLeg = rightLeg;

      // Heroic Voxel Torso
      const torso = new THREE.Group();
      torso.position.y = 1.32;
      torso.add(
        vBox(0.82, 0.96, 0.48, blueArmor, 0, 0, 0),
        vBox(0.56, 0.44, 0.52, goldMat, 0, 0.14, 0.02),
        vBox(0.24, 0.24, 0.56, cyanTrim, 0, 0.14, 0.03),
        vBox(0.86, 0.16, 0.52, goldMat, 0, -0.38, 0)
      );
      bodyPivot.add(torso);
      parts.torso = torso;

      // Expressive Voxel Head
      const head = new THREE.Group();
      head.position.set(0, 0.86, 0);
      head.add(
        vBox(0.68, 0.68, 0.68, skinMat, 0, 0, 0),
        // Confident blocky eyes
        vBox(0.14, 0.14, 0.04, eyeWhite, -0.15, 0.04, 0.34),
        vBox(0.08, 0.1, 0.05, eyePupil, -0.14, 0.04, 0.35),
        vBox(0.14, 0.14, 0.04, eyeWhite, 0.15, 0.04, 0.34),
        vBox(0.08, 0.1, 0.05, eyePupil, 0.14, 0.04, 0.35),
        // Confident smile
        vBox(0.2, 0.05, 0.04, vMat(0x9a3412, 0.5, 0), 0, -0.16, 0.34),
        // Heroic spiky Voxel hair
        vBox(0.74, 0.24, 0.74, hairMat, 0, 0.32, -0.02),
        vBox(0.74, 0.44, 0.24, hairMat, 0, 0.1, -0.28),
        vBox(0.18, 0.22, 0.18, hairMat, -0.22, 0.48, 0.1),
        vBox(0.22, 0.28, 0.2, hairMat, 0.04, 0.52, 0.14),
        vBox(0.16, 0.2, 0.16, hairMat, 0.26, 0.46, 0.04),
        // Golden explorer visor headband
        vBox(0.75, 0.1, 0.75, goldMat, 0, 0.22, 0.01),
        vBox(0.16, 0.16, 0.1, cyanTrim, 0, 0.24, 0.36)
      );
      torso.add(head);
      parts.head = head;

      // Left Arm + Voxel Square Shield
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.58, 0.34, 0);
      leftArm.add(
        vBox(0.32, 0.32, 0.36, t >= 2 ? goldMat : blueArmor, 0, 0, 0),
        vBox(0.28, 0.68, 0.28, blueArmor, 0, -0.42, 0),
        vBox(0.14, 0.66, 0.66, blueArmor, -0.18, -0.52, 0.12),
        vBox(0.16, 0.42, 0.42, goldMat, -0.2, -0.52, 0.12),
        vBox(0.18, 0.2, 0.2, cyanTrim, -0.22, -0.52, 0.12)
      );
      torso.add(leftArm);
      parts.leftArm = leftArm;

      // Right Arm + DIAMOND VOXEL GREATSWORD!
      const rightArm = new THREE.Group();
      rightArm.position.set(0.58, 0.34, 0);
      rightArm.add(
        vBox(0.32, 0.32, 0.36, t >= 2 ? goldMat : blueArmor, 0, 0, 0),
        vBox(0.28, 0.68, 0.28, blueArmor, 0, -0.42, 0)
      );

      const sword = new THREE.Group();
      sword.position.set(0.05, -0.72, 0.18);
      sword.rotation.x = Math.PI * 0.35;
      const bladeM = t >= 3 ? vMat(0xfbbf24, 0.15, 0.45, 0xf59e0b, 0.95) : cyanTrim;
      sword.add(
        vBox(0.12, 0.38, 0.12, darkPants, 0, 0, 0),
        vBox(0.56, 0.14, 0.18, goldMat, 0, 0.22, 0),
        // Stepped voxel diamond blade
        vBox(0.24, 1.25, 0.1, bladeM, 0, 0.9, 0),
        vBox(0.16, 0.24, 0.1, bladeM, 0, 1.62, 0),
        vBox(0.09, 0.14, 0.1, vMat(0xffffff, 0.1, 0, 0xffffff, 0.8), 0, 1.78, 0)
      );
      rightArm.add(sword);
      torso.add(rightArm);
      parts.rightArm = rightArm;
      parts.weapon = sword;

      // TIER 2+: Royal Voxel Cape
      if (t >= 2) {
        const cape = vBox(0.86, 1.25, 0.08, vMat(0xef4444, 0.5, 0.1, 0xdc2626, 0.15), 0, -0.15, -0.32);
        cape.rotation.x = 0.2;
        torso.add(cape);
        parts.cape = cape;
      }

      // TIER 3+: Diamond Crystal Voxel Wings
      if (t >= 3) {
        const wings = new THREE.Group();
        wings.position.set(0, 0.2, -0.34);
        [-1, 1].forEach((s) => {
          wings.add(
            vBox(0.65, 0.24, 0.1, cyanTrim, s * 0.56, 0.25, 0),
            vBox(0.82, 0.22, 0.1, goldMat, s * 0.72, 0.0, 0),
            vBox(0.52, 0.2, 0.1, cyanTrim, s * 0.5, -0.24, 0)
          );
        });
        torso.add(wings);
        parts.wings = wings;
      }

      // TIER 4: Diamond Crown + Voxel Baby Dragon Pet!
      if (t >= 4) {
        const crown = new THREE.Group();
        crown.position.set(0, 0.65, 0);
        crown.add(
          vBox(0.54, 0.12, 0.54, goldMat, 0, 0, 0),
          vBox(0.14, 0.22, 0.14, cyanTrim, 0, 0.15, 0.2),
          vBox(0.12, 0.16, 0.12, goldMat, -0.2, 0.12, 0.2),
          vBox(0.12, 0.16, 0.12, goldMat, 0.2, 0.12, 0.2)
        );
        head.add(crown);

        const pet = new THREE.Group();
        pet.add(
          vBox(0.38, 0.28, 0.44, vMat(0x10b981, 0.3, 0.15, 0x34d399, 0.3), 0, 0, 0),
          vBox(0.28, 0.24, 0.28, vMat(0x34d399, 0.3, 0.1), 0, 0.18, 0.26),
          vBox(0.42, 0.08, 0.22, goldMat, -0.34, 0.1, -0.04),
          vBox(0.42, 0.08, 0.22, goldMat, 0.34, 0.1, -0.04)
        );
        pet.position.set(-1.18, 2.25, 0.25);
        root.add(pet);
        parts.pet = pet;
      }
    } else {
      // ====================================================================
      // NỮ: CÔNG CHÚA PHA LÊ ĐẢO XANH — NGỌC HÂN (Thông minh, xinh đẹp)
      // ====================================================================
      const pearlWhite = vMat(0xf8fafc, 0.35, 0.12);
      const aquaDress = vMat(0x06b6d4, 0.28, 0.22, 0x22d3ee, 0.2);
      const coralPink = vMat(0xf472b6, 0.28, 0.25, 0xf472b6, 0.35);
      const goldMat = vMat(0xfbbf24, 0.22, 0.65, 0xf59e0b, 0.3);
      const skinMat = vMat(0xffe4d6, 0.6, 0.02);
      const hairMat = vMat(0x312e81, 0.45, 0.12);
      const eyeWhite = vMat(0xffffff, 0.2, 0);
      const eyePupil = vMat(0x0284c7, 0.1, 0.2, 0x38bdf8, 0.4);

      // Legs
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.17, 0.76, 0);
      leftLeg.add(
        vBox(0.24, 0.48, 0.24, pearlWhite, 0, -0.24, 0),
        vBox(0.26, 0.26, 0.3, aquaDress, 0, -0.62, 0.02)
      );
      const rightLeg = leftLeg.clone();
      rightLeg.position.x = 0.17;
      bodyPivot.add(leftLeg, rightLeg);
      parts.leftLeg = leftLeg;
      parts.rightLeg = rightLeg;

      // Graceful Voxel Dress & Bodice
      const torso = new THREE.Group();
      torso.position.y = 1.3;
      torso.add(
        vBox(0.68, 0.68, 0.42, pearlWhite, 0, 0.12, 0),
        vBox(0.84, 0.36, 0.64, aquaDress, 0, -0.32, 0),
        vBox(0.98, 0.24, 0.74, coralPink, 0, -0.56, 0),
        vBox(0.72, 0.12, 0.46, goldMat, 0, -0.14, 0),
        vBox(0.2, 0.2, 0.48, coralPink, 0, 0.16, 0.02)
      );
      bodyPivot.add(torso);
      parts.torso = torso;

      // Cute Radiant Voxel Head + Ponytail + Starfish Crown
      const head = new THREE.Group();
      head.position.set(0, 0.84, 0);
      head.add(
        vBox(0.64, 0.64, 0.64, skinMat, 0, 0, 0),
        // Sparkling sapphire eyes + cute rosy cheeks
        vBox(0.15, 0.15, 0.04, eyeWhite, -0.14, 0.04, 0.32),
        vBox(0.09, 0.11, 0.05, eyePupil, -0.14, 0.04, 0.33),
        vBox(0.15, 0.15, 0.04, eyeWhite, 0.14, 0.04, 0.32),
        vBox(0.09, 0.11, 0.05, eyePupil, 0.14, 0.04, 0.33),
        vBox(0.1, 0.05, 0.04, coralPink, -0.22, -0.07, 0.32),
        vBox(0.1, 0.05, 0.04, coralPink, 0.22, -0.07, 0.32),
        vBox(0.16, 0.05, 0.04, vMat(0xe11d48, 0.4, 0), 0, -0.16, 0.32),
        // Flowing Voxel hair + side locks + back ponytail
        vBox(0.7, 0.24, 0.7, hairMat, 0, 0.28, -0.02),
        vBox(0.7, 0.56, 0.22, hairMat, 0, 0.02, -0.28),
        vBox(0.14, 0.44, 0.16, hairMat, -0.32, -0.06, 0.04),
        vBox(0.14, 0.44, 0.16, hairMat, 0.32, -0.06, 0.04),
        vBox(0.28, 0.68, 0.24, hairMat, 0, -0.26, -0.44),
        // Starfish Gold Circlet
        vBox(0.68, 0.09, 0.68, goldMat, 0, 0.26, 0.02),
        vBox(0.18, 0.18, 0.1, t >= 2 ? coralPink : aquaDress, 0, 0.34, 0.33)
      );
      torso.add(head);
      parts.head = head;

      // Left Arm + Floating Star Gem
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.48, 0.3, 0);
      leftArm.add(
        vBox(0.24, 0.62, 0.24, pearlWhite, 0, -0.3, 0),
        vBox(0.2, 0.2, 0.2, aquaDress, -0.06, -0.68, 0.18)
      );
      torso.add(leftArm);
      parts.leftArm = leftArm;

      // Right Arm + STARFISH CRYSTAL VOXEL STAFF!
      const rightArm = new THREE.Group();
      rightArm.position.set(0.48, 0.3, 0);
      rightArm.add(vBox(0.24, 0.62, 0.24, pearlWhite, 0, -0.3, 0));

      const staff = new THREE.Group();
      staff.position.set(0.08, -0.58, 0.16);
      staff.add(vBox(0.1, 2.05, 0.1, goldMat, 0, 0.32, 0));
      const starTop = new THREE.Group();
      starTop.position.y = 1.48;
      starTop.add(
        vBox(0.42, 0.16, 0.16, coralPink, 0, 0, 0),
        vBox(0.16, 0.42, 0.16, coralPink, 0, 0, 0),
        vBox(0.24, 0.24, 0.24, vMat(0x22d3ee, 0.1, 0.2, 0x38bdf8, 1.2), 0, 0, 0)
      );
      staff.add(starTop);
      parts.weaponSpin = starTop;
      rightArm.add(staff);
      torso.add(rightArm);
      parts.rightArm = rightArm;
      parts.weapon = staff;

      // TIER 2+: Flowing Coral-Aqua Ribbon Halo
      if (t >= 2) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(0.84, 0.06, 6, 16, Math.PI * 1.3),
          coralPink
        );
        rib.position.set(0, 0.1, -0.14);
        rib.rotation.z = -0.5;
        torso.add(rib);
        parts.cape = rib;
      }

      // TIER 3+: Voxel Crystal Butterfly Wings
      if (t >= 3) {
        const wings = new THREE.Group();
        wings.position.set(0, 0.18, -0.28);
        const wAqua = vMat(0x67e8f9, 0.15, 0.2, 0x22d3ee, 0.85, { transparent: true, opacity: 0.82 });
        const wPink = vMat(0xf9a8d4, 0.15, 0.2, 0xf472b6, 0.85, { transparent: true, opacity: 0.82 });
        [-1, 1].forEach((s) => {
          wings.add(
            vBox(0.74, 0.46, 0.08, wAqua, s * 0.62, 0.24, 0),
            vBox(0.54, 0.34, 0.08, wPink, s * 0.48, -0.2, 0)
          );
        });
        torso.add(wings);
        parts.wings = wings;
      }

      // TIER 4: Rainbow Arch + Crystal Dolphin Pet!
      if (t >= 4) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(0.92, 0.055, 6, 20, Math.PI),
          goldMat
        );
        arch.position.set(0, 0.55, -0.35);
        torso.add(arch);

        const pet = new THREE.Group();
        pet.add(
          vBox(0.28, 0.24, 0.58, vMat(0x38bdf8, 0.15, 0.25, 0x38bdf8, 0.7), 0, 0, 0),
          vBox(0.18, 0.14, 0.22, vMat(0xbae6fd, 0.2, 0.1), 0, -0.02, 0.36),
          vBox(0.46, 0.08, 0.16, coralPink, 0, 0.02, -0.32),
          vBox(0.08, 0.22, 0.16, aquaDress, 0, 0.18, -0.02)
        );
        pet.position.set(1.18, 2.25, 0.25);
        root.add(pet);
        parts.pet = pet;
      }
    }

    root.userData = { gender, tier: t, parts };
    return root;
  }

  // ==========================================================================
  // 4. VOXEL SEA BOSSES (CRAB, MECHA-SHARK, GIANT KRAKEN OCTOPUS!)
  // ==========================================================================
  function buildVoxelSeaBoss(kind, accentHex) {
    const root = new THREE.Group();
    const parts = {};
    const mainC = accentHex || (kind === 'kraken' ? 0x9333ea : (kind === 'shark' ? 0x0284c7 : 0xef4444));
    const mainM = vMat(mainC, 0.35, 0.18, mainC, 0.22);
    const goldM = vMat(0xfbbf24, 0.25, 0.6, 0xf59e0b, 0.3);
    const eyeW = vMat(0xfef08a, 0.1, 0, 0xfef08a, 0.9);
    const eyeB = vMat(0x0f172a, 0.2, 0);

    const pivot = new THREE.Group();
    root.add(pivot);
    parts.pivot = pivot;

    if (kind === 'kraken') {
      // Giant Voxel Treasure Kraken Octopus!
      pivot.add(
        vBox(1.8, 1.65, 1.6, mainM, 0, 1.9, 0),
        vBox(1.4, 0.5, 1.2, mainM, 0, 2.9, 0),
        // Golden Pirate Crown!
        vBox(0.95, 0.26, 0.95, goldM, 0, 3.25, 0),
        vBox(0.24, 0.35, 0.24, vMat(0xef4444, 0.2, 0.2, 0xef4444, 0.6), 0, 3.52, 0.32),
        // Glowing fierce eyes
        vBox(0.36, 0.28, 0.12, eyeW, -0.42, 1.95, 0.8),
        vBox(0.16, 0.18, 0.15, eyeB, -0.42, 1.95, 0.84),
        vBox(0.36, 0.28, 0.12, eyeW, 0.42, 1.95, 0.8),
        vBox(0.16, 0.18, 0.15, eyeB, 0.42, 1.95, 0.84)
      );
      // 6 Wriggling Voxel Tentacles
      parts.tentacles = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tent = new THREE.Group();
        tent.position.set(Math.cos(a) * 0.95, 0.95, Math.sin(a) * 0.85);
        tent.add(
          vBox(0.36, 0.85, 0.36, mainM, 0, -0.3, 0),
          vBox(0.28, 0.55, 0.28, goldM, Math.cos(a) * 0.25, -0.75, Math.sin(a) * 0.25)
        );
        pivot.add(tent);
        parts.tentacles.push(tent);
      }
    } else if (kind === 'shark') {
      // Armored Voxel Sea Shark
      pivot.add(
        vBox(1.3, 1.15, 2.2, mainM, 0, 1.5, 0),
        vBox(1.1, 0.38, 1.8, vMat(0xf8fafc, 0.4, 0.05), 0, 0.95, 0.1),
        vBox(0.2, 0.85, 0.7, mainM, 0, 2.35, -0.2),
        vBox(0.28, 0.22, 0.1, eyeW, -0.45, 1.72, 1.08),
        vBox(0.28, 0.22, 0.1, eyeW, 0.45, 1.72, 1.08),
        vBox(0.95, 0.22, 0.2, vMat(0xffffff, 0.3, 0), 0, 1.18, 1.1)
      );
    } else {
      // Giant Voxel Stone Crab
      pivot.add(
        vBox(1.75, 0.95, 1.25, mainM, 0, 1.2, 0),
        vBox(0.24, 0.35, 0.24, eyeW, -0.45, 1.85, 0.45),
        vBox(0.24, 0.35, 0.24, eyeW, 0.45, 1.85, 0.45),
        // Big Voxel Claws
        vBox(0.65, 0.55, 0.65, goldM, -1.25, 1.35, 0.55),
        vBox(0.65, 0.55, 0.65, goldM, 1.25, 1.35, 0.55)
      );
    }

    root.userData = { kind, parts };
    return root;
  }

  // ==========================================================================
  // 5. 6 TROPICAL VOXEL TREASURE ISLANDS (WORLD MAP)
  // ==========================================================================
  function buildVoxelIsland3D(theme, idx) {
    const g = new THREE.Group();
    const sandM = vMat(0xfde68a, 0.72, 0.02);
    const grassM = vMat(theme.grass || 0x22c55e, 0.65, 0.04);
    const rockM = vMat(0x78716c, 0.8, 0.05);
    const accM = vMat(theme.color || 0x38bdf8, 0.25, 0.25, theme.color || 0x38bdf8, 0.45);
    const goldM = vMat(0xf59e0b, 0.25, 0.6, 0xfbbf24, 0.35);

    // Stepped Voxel Island Base
    g.add(
      vBox(4.4, 0.7, 4.4, sandM, 0, 0.1, 0),
      vBox(3.6, 0.55, 3.6, grassM, 0, 0.68, 0),
      vBox(3.1, 1.1, 3.1, rockM, 0, -0.75, 0)
    );

    const landmark = new THREE.Group();
    landmark.position.y = 0.96;

    if (theme.landmark === 'palm') {
      // Voxel Palm Tree + Floating Golden Decimal Cube
      const trunkM = vMat(0x92400e, 0.75, 0.05);
      landmark.add(
        vBox(0.35, 1.8, 0.35, trunkM, -0.8, 0.9, -0.6),
        vBox(1.5, 0.28, 0.45, grassM, -0.8, 1.85, -0.6),
        vBox(0.45, 0.28, 1.5, grassM, -0.8, 1.85, -0.6),
        vBox(0.85, 0.85, 0.85, goldM, 0.55, 1.2, 0.3)
      );
    } else if (theme.landmark === 'volcano') {
      const lavaM = vMat(0xf97316, 0.2, 0.1, 0xef4444, 1.2);
      landmark.add(
        vBox(2.4, 0.8, 2.4, rockM, 0, 0.4, 0),
        vBox(1.6, 0.9, 1.6, rockM, 0, 1.25, 0),
        vBox(0.9, 0.45, 0.9, lavaM, 0, 1.85, 0)
      );
    } else if (theme.landmark === 'pyramid') {
      landmark.add(
        vBox(2.5, 0.55, 2.5, sandM, 0, 0.28, 0),
        vBox(1.8, 0.55, 1.8, goldM, 0, 0.83, 0),
        vBox(1.1, 0.55, 1.1, sandM, 0, 1.38, 0),
        vBox(0.5, 0.55, 0.5, accM, 0, 1.93, 0)
      );
    } else if (theme.landmark === 'rubik') {
      const colors = [0xef4444, 0x3b82f6, 0xfbbf24, 0x10b981, 0xa855f7, 0x06b6d4];
      for (let x = -1; x <= 1; x++) {
        for (let y = 0; y <= 2; y++) {
          for (let z = -1; z <= 1; z++) {
            if (Math.abs(x) + Math.abs(z) === 0 && y === 1) continue;
            const cm = vMat(colors[Math.abs(x + y * 2 + z * 3) % colors.length], 0.3, 0.2);
            landmark.add(vBox(0.5, 0.5, 0.5, cm, x * 0.56, 0.3 + y * 0.56, z * 0.56));
          }
        }
      }
    } else if (theme.landmark === 'harbor') {
      // Voxel Red-White Lighthouse
      const redM = vMat(0xef4444, 0.4, 0.1);
      const whtM = vMat(0xf8fafc, 0.4, 0.1);
      landmark.add(
        vBox(0.95, 0.6, 0.95, redM, 0, 0.3, 0),
        vBox(0.85, 0.6, 0.85, whtM, 0, 0.9, 0),
        vBox(0.75, 0.6, 0.75, redM, 0, 1.5, 0),
        vBox(0.65, 0.55, 0.65, vMat(0xfef08a, 0.1, 0, 0xfbbf24, 1.4), 0, 2.08, 0),
        vBox(0.85, 0.28, 0.85, redM, 0, 2.48, 0)
      );
    } else {
      // Treasure Cove with Rainbow Arch & Chest
      const rainbow = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xa855f7];
      rainbow.forEach((rc, i) => {
        const a = (i / 4) * Math.PI;
        landmark.add(vBox(0.42, 0.42, 0.42, vMat(rc, 0.2, 0.2, rc, 0.6), Math.cos(a) * 1.15, 0.4 + Math.sin(a) * 1.35, -0.3));
      });
      landmark.add(vBox(1.1, 0.75, 0.75, goldM, 0, 0.4, 0.4));
    }

    g.add(landmark);
    g.userData = { idx, landmark, baseY: 0 };
    return g;
  }

  // ==========================================================================
  // 6. MAIN TROPICAL VOXEL 3D ENGINE (VoxelWorld3D)
  // ==========================================================================
  class VoxelWorld3D {
    constructor(containerEl) {
      this.el = containerEl;
      this.mode = 'hero'; // 'hero' | 'map' | 'bridge' | 'victory'
      this.clock = new THREE.Clock();
      this.elapsed = 0;

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(containerEl.clientWidth || window.innerWidth, containerEl.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      containerEl.innerHTML = '';
      containerEl.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x38bdf8);
      this.scene.fog = new THREE.FogExp2(0x7dd3fc, 0.015);

      this.camera = new THREE.PerspectiveCamera(48, (containerEl.clientWidth || window.innerWidth) / (containerEl.clientHeight || window.innerHeight), 0.1, 200);
      this.camera.position.set(0, 3.2, 7.0);
      this.camTarget = new THREE.Vector3(0, 1.4, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.2, 7.0);
      this.camGoalLook = new THREE.Vector3(0, 1.4, 0);

      // Sunny Tropical Lighting
      this.scene.add(new THREE.AmbientLight(0xe0f2fe, 0.95));
      const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
      sun.position.set(10, 18, 12);
      this.scene.add(sun);
      const bounce = new THREE.DirectionalLight(0x22d3ee, 0.55);
      bounce.position.set(-8, 4, -6);
      this.scene.add(bounce);

      this.buildOceanAndClouds();

      this.heroStage = new THREE.Group();
      this.mapStage = new THREE.Group();
      this.bridgeStage = new THREE.Group();
      this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.heroStage, this.mapStage, this.bridgeStage, this.victoryStage, this.fxGroup);

      this.buildHeroDock();
      this.buildVictoryBeach();

      // Dynamic state
      this.particles = [];
      this.projectiles = [];
      this.islands = [];
      this.bridgeBlocks = [];
      this.selectedIslandIdx = 0;
      this.onIslandClick = null;

      this.heroModel = null;
      this.bridgeHero = null;
      this.bridgeBoss = null;
      this.tsunamiWave = null;
      this.heroJump = null;
      this.heroTargetPos = new THREE.Vector3(-5.5, 0.45, 0);
      this.bossHitT = 0;
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.cineTimer = 0;
      this.heroYaw = 0;
      this.isDragging = false;
      this.lastX = 0;

      this.chestOpened = false;
      this.chestAngle = 0;
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();

      this.bindEvents();
      this.animate();
    }

    buildOceanAndClouds() {
      // Animated Tropical Ocean Surface
      const oceanGeo = new THREE.PlaneGeometry(240, 240, 36, 36);
      oceanGeo.rotateX(-Math.PI / 2);
      const oceanMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.22,
        roughness: 0.25,
        metalness: 0.15,
        flatShading: true
      });
      this.ocean = new THREE.Mesh(oceanGeo, oceanMat);
      this.ocean.position.y = -0.65;
      this.scene.add(this.ocean);

      // Fluffy Voxel Clouds floating overhead
      this.clouds = [];
      const cloudM = vMat(0xffffff, 0.9, 0, 0xe0f2fe, 0.15);
      for (let i = 0; i < 16; i++) {
        const c = new THREE.Group();
        c.add(
          vBox(3.4, 0.85, 1.8, cloudM, 0, 0, 0),
          vBox(2.0, 0.7, 1.5, cloudM, 0.4, 0.6, 0.1),
          vBox(1.6, 0.55, 1.3, cloudM, -1.2, -0.1, -0.2)
        );
        c.position.set((Math.random() - 0.5) * 85, 11 + Math.random() * 7, -18 - Math.random() * 45);
        this.scene.add(c);
        this.clouds.push(c);
      }

      // Bright Sun Block in sky
      const sunCube = vBox(4.2, 4.2, 4.2, vMat(0xfef08a, 0.1, 0, 0xfde047, 1.4), 24, 22, -48);
      this.scene.add(sunCube);
    }

    buildHeroDock() {
      const sandM = vMat(0xfde68a, 0.72, 0.02);
      const grassM = vMat(0x22c55e, 0.65, 0.04);
      const woodM = vMat(0xb45309, 0.75, 0.05);
      this.heroStage.add(
        vBox(3.8, 0.5, 3.8, sandM, 0, -0.45, 0),
        vBox(3.2, 0.35, 3.2, grassM, 0, -0.08, 0),
        // Cute palm tree in corner
        vBox(0.32, 2.2, 0.32, woodM, -1.65, 1.1, -1.35),
        vBox(1.6, 0.3, 0.5, grassM, -1.65, 2.25, -1.35),
        vBox(0.5, 0.3, 1.6, grassM, -1.65, 2.25, -1.35),
        // Decorative treasure chest on right
        vBox(0.85, 0.55, 0.55, vMat(0xf59e0b, 0.3, 0.5), 1.35, 0.36, -1.1)
      );
    }

    buildVictoryBeach() {
      const sandM = vMat(0xfde68a, 0.7, 0.02);
      const woodM = vMat(0x92400e, 0.65, 0.1);
      const goldM = vMat(0xf59e0b, 0.22, 0.75, 0xfbbf24, 0.35);
      const gemM = vMat(0x22d3ee, 0.1, 0.2, 0x38bdf8, 1.4);

      this.victoryStage.add(vBox(4.8, 0.6, 4.8, sandM, 0, -0.3, 0));

      const chest = new THREE.Group();
      chest.position.y = 0.02;
      chest.add(
        vBox(2.0, 1.0, 1.3, woodM, 0, 0.5, 0),
        vBox(2.1, 0.16, 1.38, goldM, 0, 0.16, 0),
        vBox(2.1, 0.16, 1.38, goldM, 0, 0.92, 0),
        vBox(0.32, 0.32, 0.18, gemM, 0, 0.92, 0.68)
      );

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 1.0, -0.65);
      lidPivot.add(
        vBox(2.04, 0.45, 1.34, woodM, 0, 0.22, 0.65),
        vBox(2.12, 0.16, 1.4, goldM, 0, 0.42, 0.65)
      );
      chest.add(lidPivot);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.9, 7, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      beam.position.y = 4.0;
      beam.visible = false;
      chest.add(beam);

      const lootCube = vBox(0.65, 0.65, 0.65, gemM, 0, 1.85, 0);
      lootCube.visible = false;
      chest.add(lootCube);

      this.vChest = chest;
      this.vLid = lidPivot;
      this.vBeam = beam;
      this.vLoot = lootCube;
      this.victoryStage.add(chest);
    }

    setMode(mode) {
      this.mode = mode;
      this.heroStage.visible = mode === 'hero';
      this.mapStage.visible = mode === 'map';
      this.bridgeStage.visible = mode === 'bridge';
      this.victoryStage.visible = mode === 'victory';

      if (mode === 'hero') {
        this.camGoalPos.set(0, 2.25, 6.0);
        this.camGoalLook.set(0, 1.35, 0);
      } else if (mode === 'map') {
        this.focusIsland(this.selectedIslandIdx || 0);
      } else if (mode === 'bridge') {
        this.camGoalPos.set(0, 4.8, 11.4);
        this.camGoalLook.set(0.2, 1.3, 0);
      } else if (mode === 'victory') {
        this.chestOpened = false;
        this.chestAngle = 0;
        this.vLid.rotation.x = 0;
        this.vBeam.visible = false;
        this.vLoot.visible = false;
        this.camGoalPos.set(0, 2.6, 5.5);
        this.camGoalLook.set(0, 1.0, 0);
      }
    }

    setPreviewHero(gender, tier) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildVoxelHero3D(gender, tier);
      this.heroModel.position.set(0, 0.1, 0);
      this.heroStage.add(this.heroModel);
      this.spawnVoxelBurst(new THREE.Vector3(0, 1.4, 0), gender === 'female' ? 0xf472b6 : 0x22d3ee, 22, 0.18);
    }

    triggerPreviewJump(isUlt) {
      if (!this.heroModel) return;
      this.heroJump = { target: this.heroModel, startY: 0.1, t: 0, big: !!isUlt };
      this.spawnVoxelBurst(new THREE.Vector3(0, 1.6, 0.4), isUlt ? 0xfbbf24 : 0x22d3ee, isUlt ? 45 : 22, 0.22);
      this.shake(isUlt ? 0.28 : 0.14, 0.28);
    }

    // Build 6-Island Voxel Archipelago Map
    buildArchipelago(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.islands = [];
      const spacing = 7.4;
      const span = (chapters.length - 1) * spacing;

      chapters.forEach((ch, idx) => {
        const isl = buildVoxelIsland3D(ch.theme, idx);
        const x = idx * spacing - span / 2;
        const z = Math.sin(idx * 1.1) * 2.5;
        isl.position.set(x, 0, z);
        isl.userData.chapterIdx = idx;
        this.mapStage.add(isl);
        this.islands.push(isl);

        // Stepped wooden-gold voxel stepping stones between islands
        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2;
          const nz = Math.sin((idx + 1) * 1.1) * 2.5;
          for (let s = 1; s <= 4; s++) {
            const f = s / 5;
            const bx = x + (nx - x) * f;
            const bz = z + (nz - z) * f;
            const plank = vBox(0.75, 0.22, 0.75, vMat(0xf59e0b, 0.4, 0.2), bx, -0.2, bz);
            this.mapStage.add(plank);
          }
        }
      });

      this.selectedIslandIdx = Math.min(this.selectedIslandIdx, Math.max(0, chapters.length - 1));
      if (this.mode === 'map') this.focusIsland(this.selectedIslandIdx);
    }

    focusIsland(idx) {
      if (!this.islands.length) return;
      const s = Math.max(0, Math.min(this.islands.length - 1, idx));
      this.selectedIslandIdx = s;
      const t = this.islands[s];
      this.camGoalPos.set(t.position.x, 5.2, t.position.z + 10.6);
      this.camGoalLook.set(t.position.x, 1.0, t.position.z);
    }

    // ======================================================================
    // SIGNATURE GRADE 5 ARENA: VOXEL BRIDGE BUILDING + SEA BOSS + TSUNAMI!
    // ======================================================================
    setupBridgeArena(gender, tier, totalSteps, bossKind, accentHex) {
      while (this.bridgeStage.children.length) this.bridgeStage.remove(this.bridgeStage.children[0]);
      this.bridgeBlocks = [];
      this.totalSteps = Math.max(3, totalSteps || 5);

      const sandM = vMat(0xfde68a, 0.7, 0.02);
      const grassM = vMat(0x22c55e, 0.65, 0.04);
      const woodM = vMat(0xb45309, 0.75, 0.05);

      // Left Starting Pier
      const startX = -6.0;
      this.bridgeStage.add(
        vBox(2.6, 0.9, 3.2, sandM, startX, -0.25, 0),
        vBox(2.2, 0.35, 2.6, grassM, startX, 0.35, 0),
        vBox(0.28, 1.8, 0.28, woodM, startX - 0.9, 1.2, -1.0),
        vBox(1.2, 0.25, 0.5, grassM, startX - 0.9, 2.1, -1.0)
      );

      // Right Boss Treasure Island
      const endX = 5.8;
      this.bridgeStage.add(
        vBox(3.6, 1.0, 4.0, sandM, endX, -0.2, 0),
        vBox(3.0, 0.4, 3.4, grassM, endX, 0.42, 0),
        vBox(0.95, 0.65, 0.65, vMat(0xf59e0b, 0.25, 0.6), endX + 1.1, 0.95, -1.1)
      );

      // Ghost placeholder markers for each Voxel Bridge Block slot
      const span = (endX - 2.0) - (startX + 1.5);
      const stepW = span / this.totalSteps;
      this.slotCoords = [];
      for (let i = 0; i < this.totalSteps; i++) {
        const sx = (startX + 1.5) + stepW * (i + 0.5);
        this.slotCoords.push(sx);
        const ghost = new THREE.Mesh(
          new THREE.BoxGeometry(stepW * 0.86, 0.12, 1.65),
          new THREE.MeshBasicMaterial({ color: 0xbae6fd, wireframe: true, transparent: true, opacity: 0.45 })
        );
        ghost.position.set(sx, 0.25, 0);
        this.bridgeStage.add(ghost);
      }

      // Hero on Starting Pier
      this.bridgeHero = buildVoxelHero3D(gender, tier);
      this.bridgeHero.position.set(startX, 0.55, 0);
      this.bridgeHero.rotation.y = Math.PI * 0.5;
      this.heroTargetPos.set(startX, 0.55, 0);
      this.bridgeStage.add(this.bridgeHero);

      // Sea Boss on Right Island
      this.bridgeBoss = buildVoxelSeaBoss(bossKind || 'kraken', accentHex);
      this.bridgeBoss.position.set(endX - 0.2, 0.62, 0);
      this.bridgeBoss.rotation.y = -Math.PI * 0.5;
      this.bridgeStage.add(this.bridgeBoss);

      // Menacing Voxel Tsunami Wave (creeps from back ocean toward the bridge!)
      const waveG = new THREE.Group();
      const waveM = vMat(0x0369a1, 0.2, 0.1, 0x0284c7, 0.4, { transparent: true, opacity: 0.85 });
      const foamM = vMat(0xe0f2fe, 0.3, 0, 0xffffff, 0.35);
      waveG.add(
        vBox(9.5, 2.2, 1.3, waveM, 0, 0.7, 0),
        vBox(9.6, 0.55, 0.9, foamM, 0, 1.9, 0.35)
      );
      waveG.position.set(0, -0.3, -9.5);
      this.tsunamiWave = waveG;
      this.bridgeStage.add(waveG);
    }

    setWaveThreat(timeRatio) {
      if (!this.tsunamiWave) return;
      // Moves closer to z = -1.8 as timeRatio approaches 0!
      const danger = 1 - Math.max(0, Math.min(1, timeRatio));
      this.tsunamiWave.position.z = -10.5 + danger * 8.4;
      this.tsunamiWave.scale.y = 0.65 + danger * 0.85;
    }

    // Build a Voxel Bridge Block, leap Hero forward, and blast the Sea Boss!
    buildBridgeStep(stepIdx, opts) {
      const o = opts || {};
      const sx = this.slotCoords[Math.min(stepIdx, this.slotCoords.length - 1)] || 0;
      const blockColor = o.ultimate ? 0xf472b6 : (o.gold ? 0xfbbf24 : 0x10b981);
      const topColor = o.ultimate ? 0x38bdf8 : (o.gold ? 0xfef08a : 0x34d399);
      const w = Math.max(1.0, (7.6 / this.totalSteps) * 0.88);

      const block = new THREE.Group();
      block.add(
        vBox(w, 0.55, 1.7, vMat(blockColor, 0.25, 0.25, blockColor, o.gold || o.ultimate ? 0.55 : 0.15), 0, 0, 0),
        vBox(w * 0.92, 0.18, 1.55, vMat(topColor, 0.2, 0.15), 0, 0.34, 0)
      );
      block.position.set(sx, 3.6, 0);
      block.userData = { targetY: 0.22 };
      this.bridgeStage.add(block);
      this.bridgeBlocks.push(block);

      // Splash & sparkle burst when block lands
      this.spawnVoxelBurst(new THREE.Vector3(sx, 0.4, 0), topColor, o.gold || o.ultimate ? 36 : 18, 0.22);

      // Leap Hero onto the new block!
      if (this.bridgeHero) {
        this.heroTargetPos.set(sx, 0.64, 0);
        this.heroJump = { target: this.bridgeHero, startY: 0.64, t: 0, big: !!o.ultimate };
      }

      // Fire projectile at Sea Boss!
      if (this.bridgeBoss) {
        const from = new THREE.Vector3(sx + 0.5, 1.9, 0);
        const to = this.bridgeBoss.position.clone().add(new THREE.Vector3(0, 1.6, 0));
        const col = o.ultimate ? 0xfbbf24 : (this.bridgeHero && this.bridgeHero.userData.gender === 'female' ? 0xf472b6 : 0x22d3ee);
        this.spawnProjectile(from, to, col, o.ultimate ? 0.45 : 0.28);
        if (o.ultimate) {
          this.cineTimer = 1.25;
          for (let k = 0; k < 5; k++) {
            this.spawnProjectile(to.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 6 + k, (Math.random() - 0.5) * 2)), to, k % 2 === 0 ? 0xfbbf24 : 0x38bdf8, 0.32);
          }
        }
        setTimeout(() => {
          this.bossHitT = 1.0;
          this.spawnVoxelBurst(to, col, o.gold || o.ultimate ? 52 : 26, 0.26);
          this.shake(o.ultimate ? 0.42 : (o.gold ? 0.24 : 0.12), 0.28);
        }, 180);
      }
    }

    playTsunamiSplash(blocked) {
      if (this.bridgeHero) {
        const p = this.bridgeHero.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        this.spawnVoxelBurst(p, blocked ? 0x38bdf8 : 0x0ea5e9, 36, 0.24);
        this.shake(blocked ? 0.16 : 0.34, 0.32);
      }
    }

    openVictoryChest() {
      if (this.chestOpened) return;
      this.chestOpened = true;
      this.vBeam.visible = true;
      this.vLoot.visible = true;
      this.spawnVoxelBurst(new THREE.Vector3(0, 1.4, 0), 0xfbbf24, 65, 0.28);
      this.spawnVoxelBurst(new THREE.Vector3(0, 1.4, 0), 0x22d3ee, 35, 0.24);
      this.shake(0.22, 0.3);
    }

    spawnVoxelBurst(origin, colorHex, count, speed) {
      const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      const mat = vMat(colorHex, 0.2, 0.2, colorHex, 0.7);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, 0.35 + Math.random() * 0.9, Math.random() - 0.5).normalize().multiplyScalar((0.45 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m);
        this.particles.push({ mesh: m, vel: v, life: 0.65 + Math.random() * 0.45 });
      }
    }

    spawnProjectile(from, to, colorHex, size) {
      const m = vBox(size, size, size, vMat(colorHex, 0.1, 0.2, colorHex, 1.4), from.x, from.y, from.z);
      this.fxGroup.add(m);
      this.projectiles.push({ mesh: m, from: from.clone(), to: to.clone(), t: 0, color: colorHex });
    }

    shake(mag, dur) {
      this.shakeMag = Math.max(this.shakeMag, mag);
      this.shakeTime = Math.max(this.shakeTime, dur);
    }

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
        this.lastX = e.clientX;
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
        const dx = e.clientX - this.lastX;
        this.lastX = e.clientX;
        if (this.mode === 'hero') this.heroYaw += dx * 0.014;
      });
      window.addEventListener('pointerup', () => { this.isDragging = false; });
    }

    animateHero(rig, dt) {
      if (!rig) return;
      const p = rig.userData.parts;
      const t = this.elapsed;
      p.bodyPivot.position.y = Math.sin(t * 3.0) * 0.06;
      p.rightArm.rotation.x = Math.sin(t * 2.5) * 0.1;
      p.leftArm.rotation.x = -Math.sin(t * 2.5) * 0.1;
      if (p.weaponSpin) p.weaponSpin.rotation.z += dt * 2.5;
      if (p.pet) {
        p.pet.position.y = 2.2 + Math.sin(t * 3.8) * 0.22;
        p.pet.rotation.y = Math.sin(t * 1.6) * 0.45;
      }
      if (p.baseRing) p.baseRing.rotation.z += dt * 0.9;
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      // Animate Ocean Waves gently
      if (this.ocean) {
        const pos = this.ocean.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          pos.setY(i, Math.sin(x * 0.18 + this.elapsed * 2.0) * 0.22 + Math.cos(z * 0.18 + this.elapsed * 1.6) * 0.18);
        }
        pos.needsUpdate = true;
      }

      // Drift fluffy Voxel clouds
      this.clouds.forEach((c, idx) => {
        c.position.x += dt * (0.45 + (idx % 3) * 0.22);
        if (c.position.x > 46) c.position.x = -46;
      });

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.35;
        this.heroModel.rotation.y = this.heroYaw;
        this.animateHero(this.heroModel, dt);
      } else if (this.mode === 'map') {
        this.islands.forEach((isl, idx) => {
          isl.position.y = Math.sin(this.elapsed * 1.6 + idx * 1.1) * 0.16;
          const s = idx === this.selectedIslandIdx ? 1.1 : 0.96;
          isl.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'bridge') {
        // Animate Bridge Blocks dropping cleanly into place
        this.bridgeBlocks.forEach((b) => {
          b.position.y += (b.userData.targetY - b.position.y) * Math.min(1, dt * 11);
        });

        // Animate Hero moving forward & leaping!
        if (this.bridgeHero) {
          this.bridgeHero.position.x += (this.heroTargetPos.x - this.bridgeHero.position.x) * Math.min(1, dt * 6);
          this.animateHero(this.bridgeHero, dt);
        }

        // Animate Sea Boss wriggling
        if (this.bridgeBoss) {
          const bp = this.bridgeBoss.userData.parts;
          bp.pivot.position.y = Math.sin(this.elapsed * 2.4) * 0.16;
          if (bp.tentacles) {
            bp.tentacles.forEach((tn, idx) => {
              tn.rotation.z = Math.sin(this.elapsed * 4 + idx) * 0.22;
            });
          }
          if (this.bossHitT > 0) {
            this.bossHitT = Math.max(0, this.bossHitT - dt * 3.2);
            bp.pivot.rotation.z = -Math.sin(this.bossHitT * Math.PI) * 0.3;
          } else {
            bp.pivot.rotation.z = 0;
          }
        }
      } else if (this.mode === 'victory' && this.vChest) {
        this.vChest.rotation.y = Math.sin(this.elapsed * 0.9) * 0.25;
        if (this.chestOpened && this.chestAngle < 1.7) {
          this.chestAngle = Math.min(1.7, this.chestAngle + dt * 4.5);
          this.vLid.rotation.x = -this.chestAngle;
        }
        if (this.vLoot && this.vLoot.visible) {
          this.vLoot.rotation.y += dt * 2.5;
          this.vLoot.rotation.x += dt * 1.5;
          this.vLoot.position.y = 1.85 + Math.sin(this.elapsed * 3.4) * 0.18;
        }
      }

      // Hero Jump Arc
      if (this.heroJump) {
        this.heroJump.t += dt * (this.heroJump.big ? 1.5 : 2.5);
        const s = Math.sin(Math.min(1, this.heroJump.t) * Math.PI);
        this.heroJump.target.position.y = this.heroJump.startY + s * (this.heroJump.big ? 2.0 : 1.15);
        if (this.heroJump.t >= 1) {
          this.heroJump.target.position.y = this.heroJump.startY;
          this.heroJump = null;
        }
      }

      // Particles & Projectiles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel);
        pt.vel.y -= dt * 0.28;
        pt.mesh.rotation.x += dt * 6;
        pt.mesh.rotation.y += dt * 5;
        pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.t += dt * 4.8;
        if (pr.t >= 1) {
          this.spawnVoxelBurst(pr.to, pr.color, 14, 0.18);
          this.fxGroup.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t);
        pr.mesh.position.y += Math.sin(pr.t * Math.PI) * 1.1;
        pr.mesh.rotation.x += dt * 9;
        pr.mesh.rotation.y += dt * 9;
      }

      // Camera smooth tracking + Ultimate orbit + Shake
      if (this.cineTimer > 0 && this.mode === 'bridge') {
        this.cineTimer -= dt;
        const a = (1.25 - this.cineTimer) * 2.4;
        this.camera.position.lerp(new THREE.Vector3(Math.sin(a) * 9, 5.5, Math.cos(a) * 9), dt * 6);
        this.camTarget.lerp(new THREE.Vector3(1.0, 1.5, 0), dt * 6);
      } else {
        this.camera.position.lerp(this.camGoalPos, dt * 4.4);
        this.camTarget.lerp(this.camGoalLook, dt * 4.4);
      }
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        const m = this.shakeMag * Math.max(0, this.shakeTime);
        this.camera.position.x += (Math.random() - 0.5) * m;
        this.camera.position.y += (Math.random() - 0.5) * m;
      }
      this.camera.lookAt(this.camTarget);
      this.renderer.render(this.scene, this.camera);
    }
  }

  global.VoxelAudio = VoxelAudio;
  global.VoxelWorld3D = VoxelWorld3D;
})(window);
