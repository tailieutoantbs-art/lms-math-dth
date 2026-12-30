/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 2 — KHỐI 6: VƯƠNG QUỐC NGUYÊN TỐ CỔ ĐẠI 3D
 * Genshin-Style Stylized Anime Fantasy Engine: Golden-Hour Ancient Sanctuaries,
 * Lôi Phong & Thủy Tiên 3D Rigs, 4 Elemental Reactions (Vaporize / Overload /
 * Electro-Charged / Swirl) & Elemental Fantasy Audio Synthesizer
 * ============================================================================ */
(function (global) {
  'use strict';

  const ELEM_HEX = {
    pyro: 0xf97316,
    hydro: 0x06b6d4,
    electro: 0xa855f7,
    anemo: 0x10b981
  };

  // ==========================================================================
  // 1. FANTASY HARP & ELEMENTAL WEB AUDIO SYNTHESIZER
  // ==========================================================================
  class ElementalAudio {
    constructor() { this.ctx = null; this.muted = false; }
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
    toggleMute() { this.muted = !this.muted; return this.muted; }

    tone(f, dur, type, vol, endF, delay) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, now);
      if (endF) o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol || 0.13, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + dur + 0.02);
    }

    burstNoise(dur, vol, freq, delay) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq || 1500, now);
      const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.18, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(ctx.destination);
      src.start(now);
    }

    playClick() { this.tone(680, 0.07, 'sine', 0.08, 920); }
    playElementSelect(el) {
      const f = { pyro: 440, hydro: 587, electro: 740, anemo: 880 }[el] || 660;
      this.tone(f, 0.14, 'triangle', 0.1, f * 1.25);
    }
    playElementCast(el, isCrit) {
      if (el === 'pyro') { this.burstNoise(0.22, 0.22, 650, 0); this.tone(280, 0.24, 'sawtooth', 0.13, 110); }
      else if (el === 'hydro') { this.tone(520, 0.2, 'sine', 0.13, 1040); this.burstNoise(0.18, 0.14, 1800, 0.04); }
      else if (el === 'electro') { this.tone(920, 0.16, 'sawtooth', 0.12, 240); this.burstNoise(0.15, 0.2, 3200, 0.02); }
      else { this.burstNoise(0.28, 0.18, 2200, 0); this.tone(660, 0.24, 'triangle', 0.11, 1320); }
      if (isCrit) this.tone(1320, 0.28, 'sine', 0.13, 1980, 0.08);
    }
    playReaction(kind) {
      // Big crunchy Genshin-style Elemental Reaction boom + chime!
      this.burstNoise(0.38, 0.28, kind === 'overload' ? 520 : 1900, 0.04);
      const notes = kind === 'overload' ? [220, 440, 880, 1108] : [523, 659, 987, 1318];
      notes.forEach((n, i) => this.tone(n, 0.3, i === 0 ? 'sawtooth' : 'triangle', 0.14, n * 1.15, i * 0.045));
    }
    playUltimate(gender) {
      const seq = gender === 'female' ? [523, 659, 784, 1046, 1318, 1568, 2093] : [220, 330, 440, 659, 880, 1318];
      seq.forEach((n, i) => this.tone(n, 0.34, i % 2 === 0 ? 'triangle' : 'sine', 0.14, n * 1.04, i * 0.06));
      this.burstNoise(0.5, 0.28, gender === 'female' ? 2400 : 750, 0.32);
    }
    playHitTaken() { this.tone(160, 0.28, 'sawtooth', 0.18, 52); this.burstNoise(0.22, 0.2, 420, 0); }
    playShield() { this.tone(587, 0.16, 'triangle', 0.14, 880); this.tone(880, 0.22, 'sine', 0.12, 1175, 0.06); }
    playTick(u) { this.tone(u ? 960 : 660, 0.05, 'sine', u ? 0.1 : 0.05); }
    playVictory() {
      // Fantasy harp arpeggio
      [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5].forEach((n, i) => this.tone(n, 0.42, 'triangle', 0.14, null, i * 0.085));
    }
    playChestOpen() {
      [587.33, 739.99, 880, 1174.66, 1479.98, 1760].forEach((n, i) => this.tone(n, 0.36, 'sine', 0.13, null, i * 0.06));
    }
    playDefeat() { [392, 349.23, 311.13, 261.63].forEach((n, i) => this.tone(n, 0.36, 'triangle', 0.12, n * 0.94, i * 0.14)); }
  }

  function fMat(color, metal, rough, emissive, emInt, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color, metalness: metal != null ? metal : 0.3, roughness: rough != null ? rough : 0.35,
      emissive: emissive || 0x000000, emissiveIntensity: emInt || 0
    }, extra || {}));
  }
  function gMat(color, op) {
    return new THREE.MeshBasicMaterial({ color, transparent: op != null && op < 1, opacity: op != null ? op : 1, side: THREE.DoubleSide });
  }

  // ==========================================================================
  // 2. GENSHIN-STYLE 3D HERO BUILDER (LÔI PHONG & THỦY TIÊN)
  // ==========================================================================
  function buildElementalHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group();
    const parts = {};

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    parts.bodyPivot = bodyPivot;

    // Sacred Elemental Magic Circle under feet
    const circle = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.1, 32),
      gMat(isMale ? 0xa855f7 : 0x06b6d4, 0.62)
    );
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = 0.03;
    root.add(circle);
    parts.baseRing = circle;

    if (isMale) {
      // ====================================================================
      // NAM: DŨNG SĨ LÔI KIẾM — LÔI PHONG (Electro Claymore Fantasy Knight)
      // ====================================================================
      const tunicIndigo = fMat(0x312e81, 0.45, 0.32, 0x4f46e5, 0.18);
      const electroPurple = fMat(0xa855f7, 0.25, 0.12, 0xa855f7, 1.25);
      const goldMat = fMat(0xf59e0b, 0.8, 0.2, 0xfbbf24, 0.28);
      const darkBoot = fMat(0x1e1b4b, 0.5, 0.4);
      const skinMat = fMat(0xf5cbb0, 0.04, 0.62);
      const hairMat = fMat(0x1e1b4b, 0.2, 0.45, 0x4c1d95, 0.2);

      // Legs
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.22, 0.94, 0);
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.9, 10), darkBoot); l1.position.y = -0.45;
      const lGreave = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.45, 8), tunicIndigo); lGreave.position.y = -0.68;
      leftLeg.add(l1, lGreave);
      const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.22;
      bodyPivot.add(leftLeg, rightLeg);
      parts.leftLeg = leftLeg; parts.rightLeg = rightLeg;

      // Torso + Electro Chest Crest + Coat Tails
      const torso = new THREE.Group();
      torso.position.y = 1.48;
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.34, 0.96, 8), tunicIndigo);
      chest.scale.set(1.1, 1, 0.72);
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.42), goldMat); sash.position.set(0, 0.14, 0.1);
      const electroCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), electroPurple); electroCore.position.set(0, 0.14, 0.34);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.5), goldMat); belt.position.y = -0.42;
      torso.add(chest, sash, electroCore, belt);
      bodyPivot.add(torso);
      parts.torso = torso;

      // Heroic Anime Head + Flowing Spiky Violet-Black Hair + Thunder Crest
      const head = new THREE.Group();
      head.position.set(0, 0.75, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), skinMat));
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.036, 0.05), gMat(0xc084fc, 1)); eL.position.set(-0.1, 0.03, 0.27);
      const eR = eL.clone(); eR.position.x = 0.1;
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat); hairCap.position.y = 0.05;
      head.add(eL, eR, hairCap);
      for (let i = -2; i <= 2; i++) {
        const lock = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 5), hairMat);
        lock.position.set(i * 0.11, 0.28 - Math.abs(i) * 0.03, -0.05 + (i === 0 ? 0.1 : 0));
        lock.rotation.z = -i * 0.24; lock.rotation.x = -0.35;
        head.add(lock);
      }
      const thunderCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), electroPurple);
      thunderCrest.position.set(0, 0.24, 0.31);
      head.add(thunderCrest);
      torso.add(head);
      parts.head = head;

      // Left Arm (with floating Electro Sigil)
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.62, 0.3, 0);
      const ls = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), t >= 2 ? goldMat : tunicIndigo);
      const la = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.78, 8), tunicIndigo); la.position.y = -0.4;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), electroPurple); orb.position.set(-0.08, -0.82, 0.18);
      leftArm.add(ls, la, orb);
      torso.add(leftArm);
      parts.leftArm = leftArm;

      // Right Arm + ELECTRO CLAYMORE (ĐẠI KIẾM SẤM SÉT!)
      const rightArm = new THREE.Group();
      rightArm.position.set(0.62, 0.3, 0);
      const rs = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), t >= 2 ? goldMat : tunicIndigo);
      const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.78, 8), tunicIndigo); ra.position.y = -0.4;
      rightArm.add(rs, ra);

      const claymore = new THREE.Group();
      claymore.position.set(0.05, -0.74, 0.18);
      claymore.rotation.x = Math.PI * 0.3;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 8), darkBoot);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.18), goldMat); guard.position.y = 0.24;
      const bladeM = t >= 3 ? fMat(0xfbbf24, 0.35, 0.1, 0xf59e0b, 1.35) : electroPurple;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.85, 0.07), bladeM); blade.position.y = 1.2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), bladeM); tip.position.y = 2.32; tip.rotation.y = Math.PI / 4;
      const boltRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.028, 8, 24), goldMat);
      boltRing.position.y = 0.9; boltRing.rotation.x = Math.PI / 2;
      claymore.add(hilt, guard, blade, tip, boltRing);
      parts.weaponSpin = boltRing;
      rightArm.add(claymore);
      torso.add(rightArm);
      parts.rightArm = rightArm;

      // TIER 2+: Flowing Violet Electro Cape
      if (t >= 2) {
        const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.65), fMat(0x5b21b6, 0.2, 0.4, 0x7c3aed, 0.45, { side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
        cape.position.set(0, -0.25, -0.34); cape.rotation.x = 0.18;
        torso.add(cape); parts.cape = cape;
      }
      // TIER 3+: Electro-Gold Energy Blade Wings
      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.2, -0.34);
        [-1, 1].forEach((s) => {
          for (let f = 0; f < 3; f++) {
            const b = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.35 - f * 0.2, 4), f === 0 ? goldMat : electroPurple);
            b.position.set(s * (0.65 + f * 0.26), 0.35 - f * 0.24, -0.08);
            b.rotation.z = -s * (0.8 + f * 0.26);
            wings.add(b);
          }
        });
        torso.add(wings); parts.wings = wings;
      }
      // TIER 4: 4-Element Sacred Ring + Electro Spirit Wolf Companion!
      if (t >= 4) {
        const halo = new THREE.Group(); halo.position.set(0, 0.42, -0.44);
        halo.add(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.03, 8, 36), gMat(0xfbbf24, 0.9)));
        [ELEM_HEX.pyro, ELEM_HEX.hydro, ELEM_HEX.electro, ELEM_HEX.anemo].forEach((c, i) => {
          const a = (i / 4) * Math.PI * 2;
          const orb4 = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), fMat(c, 0.2, 0.1, c, 1.4));
          orb4.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0);
          halo.add(orb4);
        });
        torso.add(halo); parts.halo = halo;

        // Electro Spirit Wolf
        const wolf = new THREE.Group();
        wolf.add(
          new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.56), electroPurple),
          (() => { const hd = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 5), goldMat); hd.rotation.x = Math.PI / 2; hd.position.set(0, 0.14, 0.36); return hd; })()
        );
        wolf.position.set(-1.22, 2.25, 0.2);
        root.add(wolf); parts.pet = wolf;
      }
    } else {
      // ====================================================================
      // NỮ: PHÁP SƯ THỦY TINH — THỦY TIÊN (Hydro-Crystal Fantasy Archmage)
      // ====================================================================
      const pearlMat = fMat(0xf8fafc, 0.2, 0.28, 0xe0f2fe, 0.18);
      const hydroBlue = fMat(0x0284c7, 0.45, 0.18, 0x38bdf8, 0.45);
      const crystalAqua = fMat(0x22d3ee, 0.15, 0.08, 0x06b6d4, 1.35, { transparent: true, opacity: 0.9 });
      const goldMat = fMat(0xfbbf24, 0.78, 0.18, 0xf59e0b, 0.35);
      const skinMat = fMat(0xfde4d6, 0.04, 0.58);
      const hairMat = fMat(0x1e3a8a, 0.25, 0.38, 0x3b82f6, 0.22);

      const leftLeg = new THREE.Group(); leftLeg.position.set(-0.16, 0.9, 0);
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.88, 10), pearlMat); ll.position.y = -0.44;
      leftLeg.add(ll);
      const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.16;
      bodyPivot.add(leftLeg, rightLeg);
      parts.leftLeg = leftLeg; parts.rightLeg = rightLeg;

      const torso = new THREE.Group(); torso.position.y = 1.46;
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.08, 18), hydroBlue); skirt.position.y = -0.58;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.96, 18), pearlMat); inner.position.y = -0.54;
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.72, 14), pearlMat); bodice.position.y = 0.1;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.05, 8, 24), goldMat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.38;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), crystalAqua); gem.position.set(0, 0.2, 0.31);
      torso.add(skirt, inner, bodice, collar, gem);
      bodyPivot.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.72, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 18), skinMat));
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), gMat(0x38bdf8, 1)); eL.position.set(-0.095, 0.02, 0.255);
      const eR = eL.clone(); eR.position.x = 0.095;
      const hTop = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat); hTop.position.y = 0.04;
      const hBack = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.12, 14), hairMat); hBack.position.set(0, -0.36, -0.2); hBack.rotation.x = 0.22;
      const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 8, 24, Math.PI), goldMat); tiara.position.set(0, 0.16, 0.05);
      const tGem = new THREE.Mesh(new THREE.OctahedronGeometry(t >= 2 ? 0.12 : 0.08), crystalAqua); tGem.position.set(0, 0.27, 0.28);
      head.add(eL, eR, hTop, hBack, tiara, tGem);
      torso.add(head); parts.head = head;

      const leftArm = new THREE.Group(); leftArm.position.set(-0.44, 0.3, 0);
      const ls = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 10), pearlMat); ls.position.y = -0.34;
      leftArm.add(ls);
      const rightArm = new THREE.Group(); rightArm.position.set(0.44, 0.3, 0);
      const rs = ls.clone(); rightArm.add(rs);
      torso.add(leftArm, rightArm);
      parts.leftArm = leftArm; parts.rightArm = rightArm;

      // Orbiting 4-Element Crystal Catalyst Orbs!
      const catalysts = new THREE.Group();
      catalysts.position.set(0, 0.25, 0);
      [ELEM_HEX.pyro, ELEM_HEX.hydro, ELEM_HEX.electro, ELEM_HEX.anemo].forEach((c, i) => {
        const a = (i / 4) * Math.PI * 2;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), fMat(c, 0.2, 0.08, c, 1.4));
        orb.position.set(Math.cos(a) * 0.92, Math.sin(i * 1.5) * 0.16, Math.sin(a) * 0.92);
        catalysts.add(orb);
      });
      torso.add(catalysts);
      parts.weaponSpin = catalysts;

      if (t >= 2) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 36, Math.PI * 1.3), crystalAqua);
        rib.position.set(0, 0.12, -0.1); rib.rotation.z = -0.45;
        torso.add(rib); parts.cape = rib;
      }
      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.18, -0.26);
        [-1, 1].forEach((s) => {
          const w1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.56), crystalAqua);
          w1.scale.set(1.65, 0.55, 0.1); w1.position.set(s * 0.86, 0.34, -0.04); w1.rotation.z = s * 0.42;
          const w2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), fMat(0x818cf8, 0.2, 0.1, 0x818cf8, 0.95, { transparent: true, opacity: 0.72 }));
          w2.scale.set(1.3, 0.45, 0.1); w2.position.set(s * 0.65, -0.2, -0.06); w2.rotation.z = -s * 0.35;
          wings.add(w1, w2);
        });
        torso.add(wings); parts.wings = wings;
      }
      if (t >= 4) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.028, 8, 36), gMat(0x38bdf8, 0.9));
        halo.position.set(0, 0.48, -0.38);
        torso.add(halo); parts.halo = halo;

        // Crystal Spirit Fox
        const fox = new THREE.Group();
        fox.add(
          new THREE.Mesh(new THREE.OctahedronGeometry(0.22), crystalAqua),
          (() => { const tl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 6), pearlMat); tl.position.set(0, 0.08, -0.26); tl.rotation.x = -0.9; return tl; })()
        );
        fox.position.set(1.22, 2.28, 0.2);
        root.add(fox); parts.pet = fox;
      }
    }

    root.userData = { gender, tier: t, parts };
    return root;
  }

  // ==========================================================================
  // 3. ANCIENT RUIN ELEMENTAL GOLEM / BOSS BUILDER (with Aura Sigil Overhead!)
  // ==========================================================================
  function buildElementalBoss3D(accentHex, isBoss) {
    const root = new THREE.Group();
    const parts = {};
    const s = isBoss ? 1.48 : 1.08;
    const marble = fMat(0x334155, 0.45, 0.52, accentHex, 0.18);
    const gold = fMat(0xf59e0b, 0.8, 0.2, 0xfbbf24, 0.35);
    const coreM = fMat(accentHex, 0.2, 0.1, accentHex, 1.5);

    const pivot = new THREE.Group();
    pivot.scale.setScalar(s);
    root.add(pivot);
    parts.pivot = pivot;

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 1.35, 6), marble);
    torso.position.y = 1.55;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), coreM);
    core.position.set(0, 1.55, 0.52);
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 8, 24), gold);
    crownRing.position.y = 2.45; crownRing.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), marble); head.position.y = 2.48;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.12), gMat(0xfef08a, 1)); eye.position.set(0, 2.48, 0.38);

    const armL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38), marble); armL.position.set(-1.28, 1.55, 0.18);
    const armR = armL.clone(); armR.position.x = 1.28;
    pivot.add(torso, core, crownRing, head, eye, armL, armR);
    parts.core = core; parts.armL = armL; parts.armR = armR; parts.crownRing = crownRing;

    // Floating Elemental Aura Sigil overhead (shows infused Pyro/Hydro/Electro/Anemo!)
    const auraGroup = new THREE.Group();
    auraGroup.position.y = 3.15 * s;
    const auraGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36), fMat(0xffffff, 0.1, 0.08, 0xffffff, 1.6));
    const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 8, 24), gMat(0xffffff, 0.9));
    auraGroup.add(auraGem, auraRing);
    auraGroup.visible = false;
    root.add(auraGroup);
    parts.auraGroup = auraGroup;
    parts.auraGem = auraGem;
    parts.auraRing = auraRing;

    // Floor aura ring
    const floorAura = new THREE.Mesh(new THREE.RingGeometry(1.15 * s, 1.38 * s, 32), gMat(accentHex, 0.55));
    floorAura.rotation.x = -Math.PI / 2; floorAura.position.y = 0.05;
    root.add(floorAura);
    parts.floorAura = floorAura;

    root.userData = { parts, isBoss };
    return root;
  }

  // ==========================================================================
  // 4. 7 ANCIENT ELEMENTAL SANCTUARY ISLANDS (WORLD MAP)
  // ==========================================================================
  function buildSanctuaryIsland3D(theme, idx) {
    const g = new THREE.Group();
    const c = theme.color || 0xa855f7;
    const marble = fMat(0xe2e8f0, 0.25, 0.45);
    const moss = fMat(theme.ground || 0x15803d, 0.15, 0.65, c, 0.15);
    const rock = fMat(0x334155, 0.2, 0.78);
    const glow = fMat(c, 0.2, 0.1, c, 1.3);
    const gold = fMat(0xf59e0b, 0.78, 0.2, 0xfbbf24, 0.4);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.35, 3.0, 8), rock); cone.rotation.x = Math.PI; cone.position.y = -1.5;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.25, 0.42, 8), moss); top.position.y = 0.12;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.44, 0.06, 6, 32), gMat(c, 0.8)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.34;
    g.add(cone, top, rim);

    const lm = new THREE.Group(); lm.position.y = 0.35;
    if (theme.landmark === 'electro') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const ob = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.1, 4), glow);
        ob.position.set(Math.cos(a) * 0.9, 1.05, Math.sin(a) * 0.9);
        lm.add(ob);
      }
    } else if (theme.landmark === 'fireice') {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.72), fMat(0xf97316, 0.2, 0.1, 0xf97316, 1.4)); f.position.set(-0.75, 1.35, 0);
      const ic = new THREE.Mesh(new THREE.OctahedronGeometry(0.72), fMat(0x38bdf8, 0.2, 0.1, 0x38bdf8, 1.4)); ic.position.set(0.75, 1.35, 0);
      lm.add(f, ic);
    } else if (theme.landmark === 'windtree') {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 1.8, 8), fMat(0x78350f, 0.1, 0.8)); tr.position.y = 0.9;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15), glow); crown.position.y = 2.15;
      lm.add(tr, crown);
    } else if (theme.landmark === 'waterfall') {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.18, 8, 24, Math.PI), marble); arch.position.y = 0.8;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), glow); orb.position.y = 1.45;
      lm.add(arch, orb);
    } else if (theme.landmark === 'lotus') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 5), glow);
        p.position.set(Math.cos(a) * 0.65, 0.75, Math.sin(a) * 0.65); p.rotation.z = -Math.cos(a) * 0.55; p.rotation.x = Math.sin(a) * 0.55;
        lm.add(p);
      }
      const center = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), gold); center.position.y = 1.25;
      lm.add(center);
    } else if (theme.landmark === 'marble') {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.85, 8), marble);
        col.position.set(Math.cos(a) * 1.1, 0.92, Math.sin(a) * 1.1);
        lm.add(col);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.85, 4), gold); roof.position.y = 2.25; roof.rotation.y = Math.PI / 4;
      lm.add(roof);
    } else {
      // Astrolabe
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 32), gold); r1.position.y = 1.5;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 32), glow); r2.position.y = 1.5; r2.rotation.x = Math.PI / 2.2;
      lm.add(r1, r2);
    }

    g.add(lm);
    g.userData = { idx, landmark: lm, baseY: 0 };
    return g;
  }

  // ==========================================================================
  // 5. MAIN ELEMENTAL FANTASY 3D DIRECTOR (ElementalWorld3D)
  // ==========================================================================
  class ElementalWorld3D {
    constructor(el) {
      this.el = el;
      this.mode = 'hero';
      this.clock = new THREE.Clock();
      this.elapsed = 0;

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.18;
      el.innerHTML = '';
      el.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x162447);
      this.scene.fog = new THREE.FogExp2(0x1f3666, 0.017);

      this.camera = new THREE.PerspectiveCamera(48, (el.clientWidth || window.innerWidth) / (el.clientHeight || window.innerHeight), 0.1, 200);
      this.camera.position.set(0, 3.0, 6.8);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.0, 6.8);
      this.camGoalLook = new THREE.Vector3(0, 1.5, 0);

      // Golden-Hour Magical Lighting
      this.scene.add(new THREE.AmbientLight(0xc7d2fe, 0.92));
      const sun = new THREE.DirectionalLight(0xfef3c7, 1.45);
      sun.position.set(8, 14, 9);
      this.scene.add(sun);
      this.elemLight = new THREE.PointLight(0xa855f7, 2.2, 26);
      this.elemLight.position.set(-5, 5, -3);
      this.scene.add(this.elemLight);
      const goldRim = new THREE.PointLight(0xfbbf24, 1.8, 24);
      goldRim.position.set(5, 4, 4);
      this.scene.add(goldRim);

      this.buildManaSky();

      this.heroStage = new THREE.Group();
      this.mapStage = new THREE.Group();
      this.combatStage = new THREE.Group();
      this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.heroStage, this.mapStage, this.combatStage, this.victoryStage, this.fxGroup);

      this.buildHeroSanctuary();
      this.buildCombatSanctuary();
      this.buildVictoryAltar();

      this.particles = [];
      this.projectiles = [];
      this.shockwaves = [];
      this.islands = [];
      this.selectedIslandIdx = 0;
      this.onIslandClick = null;

      this.heroModel = null;
      this.combatHero = null;
      this.combatBoss = null;
      this.heroAnim = { state: 'idle', t: 0 };
      this.bossAnim = { state: 'idle', t: 0 };
      this.shakeT = 0; this.shakeM = 0; this.hitStop = 0; this.cineT = 0;
      this.heroYaw = 0; this.isDragging = false; this.lastX = 0;
      this.chestOpened = false; this.chestAngle = 0;
      this.raycaster = new THREE.Raycaster(); this.pointer = new THREE.Vector2();

      this.bindEvents();
      this.animate();
    }

    buildManaSky() {
      // Rising golden-emerald-violet fantasy mana fireflies!
      const cnt = 900;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(cnt * 3);
      const col = new Float32Array(cnt * 3);
      const pal = [new THREE.Color(0xfef08a), new THREE.Color(0x67e8f9), new THREE.Color(0xd8b4fe), new THREE.Color(0x6ee7b7)];
      for (let i = 0; i < cnt; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 90;
        pos[i * 3 + 1] = -6 + Math.random() * 44;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
        const c = pal[i % pal.length];
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      this.fireflies = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.34, vertexColors: true, transparent: true, opacity: 0.88 }));
      this.scene.add(this.fireflies);
    }

    buildHeroSanctuary() {
      const marble = fMat(0xe2e8f0, 0.25, 0.4);
      const gold = fMat(0xf59e0b, 0.78, 0.2, 0xfbbf24, 0.35);
      const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.25, 0.4, 12), marble); altar.position.y = -0.2;
      const rune = new THREE.Mesh(new THREE.RingGeometry(1.95, 2.15, 36), gMat(0xfbbf24, 0.75)); rune.rotation.x = -Math.PI / 2; rune.position.y = 0.02;
      this.heroStage.add(altar, rune);
      this.heroAltarRing = rune;

      // 4 Floating Elemental Crystals around Pedestal
      const elems = [ELEM_HEX.pyro, ELEM_HEX.hydro, ELEM_HEX.electro, ELEM_HEX.anemo];
      elems.forEach((c, i) => {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), fMat(c, 0.2, 0.1, c, 1.3));
        crys.position.set(Math.cos(a) * 3.3, 1.5 + (i % 2) * 0.5, Math.sin(a) * 2.2 - 1.5);
        this.heroStage.add(crys);
      });
    }

    buildCombatSanctuary() {
      const stone = fMat(0x1e293b, 0.3, 0.5, 0x3b82f6, 0.18);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 7.2, 0.7, 16), stone); deck.position.y = -0.35;
      const ring = new THREE.Mesh(new THREE.RingGeometry(7.9, 8.2, 48), gMat(0xfbbf24, 0.65)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
      this.combatStage.add(deck, ring);

      // 4 Ancient Elemental Obelisks around the Sanctuary Arena
      this.arenaObelisks = [];
      const elems = [ELEM_HEX.pyro, ELEM_HEX.hydro, ELEM_HEX.electro, ELEM_HEX.anemo];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        const grp = new THREE.Group();
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.6, 6), fMat(0xcbd5e1, 0.2, 0.5)); col.position.y = 1.8;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), fMat(elems[i], 0.2, 0.1, elems[i], 1.4)); gem.position.y = 4.25;
        grp.add(col, gem);
        grp.position.set(Math.cos(a) * 8.0, 0, Math.sin(a) * 6.0 - 1.2);
        grp.userData = { gem };
        this.arenaObelisks.push(grp);
        this.combatStage.add(grp);
      }
    }

    buildVictoryAltar() {
      const marble = fMat(0xe2e8f0, 0.25, 0.4);
      const gold = fMat(0xf59e0b, 0.85, 0.18, 0xfbbf24, 0.45);
      const purple = fMat(0x5b21b6, 0.5, 0.25, 0x7c3aed, 0.35);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.7, 0.42, 12), marble); ped.position.y = -0.2;
      this.victoryStage.add(ped);

      const chest = new THREE.Group(); chest.position.y = 0.04;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.25), purple); base.position.y = 0.5;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 1.32), gold); band.position.y = 0.92;
      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 1.0, -0.62);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.92, 12, 1, false, 0, Math.PI), purple);
      lid.rotation.z = Math.PI / 2; lid.position.set(0, 0, 0.62);
      lidPivot.add(lid);

      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.85, 7, 16, 1, true), gMat(0xfef08a, 0.45));
      beam.position.y = 3.9; beam.visible = false;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48), fMat(0xc084fc, 0.2, 0.08, 0xa855f7, 1.6));
      gem.position.y = 1.85; gem.visible = false;
      chest.add(base, band, lidPivot, beam, gem);
      this.vChest = chest; this.vLid = lidPivot; this.vBeam = beam; this.vGem = gem;
      this.victoryStage.add(chest);
    }

    setMode(m) {
      this.mode = m;
      this.heroStage.visible = m === 'hero';
      this.mapStage.visible = m === 'map';
      this.combatStage.visible = m === 'combat';
      this.victoryStage.visible = m === 'victory';
      if (m === 'hero') { this.camGoalPos.set(0, 2.35, 6.2); this.camGoalLook.set(0, 1.6, 0); }
      else if (m === 'map') { this.focusIsland(this.selectedIslandIdx || 0); }
      else if (m === 'combat') { this.camGoalPos.set(0, 3.6, 10.6); this.camGoalLook.set(0, 1.7, -0.4); }
      else if (m === 'victory') {
        this.chestOpened = false; this.chestAngle = 0; this.vLid.rotation.x = 0;
        this.vBeam.visible = false; this.vGem.visible = false;
        this.camGoalPos.set(0, 2.8, 5.4); this.camGoalLook.set(0, 1.1, 0);
      }
    }

    setPreviewHero(gender, tier) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildElementalHero3D(gender, tier);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), gender === 'female' ? 0x06b6d4 : 0xa855f7, 26, 0.18);
    }

    triggerPreviewCast(isUlt) {
      this.heroAnim = { state: isUlt ? 'ultimate' : 'attack', t: 0 };
      const c = isUlt ? 0xfbbf24 : (this.heroModel && this.heroModel.userData.gender === 'female' ? 0x06b6d4 : 0xa855f7);
      this.spawnShockwave(new THREE.Vector3(0, 0.1, 0), c, isUlt ? 4.5 : 2.6);
      this.spawnBurst(new THREE.Vector3(0, 1.7, 0.5), c, isUlt ? 52 : 24, 0.22);
      this.shake(isUlt ? 0.32 : 0.14, 0.32);
    }

    buildSanctuaryMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.islands = [];
      const spacing = 6.7;
      const span = (chapters.length - 1) * spacing;
      chapters.forEach((ch, idx) => {
        const isl = buildSanctuaryIsland3D(ch.theme, idx);
        const x = idx * spacing - span / 2;
        const z = Math.sin(idx * 1.15) * 2.5;
        const y = Math.cos(idx * 0.9) * 0.65;
        isl.position.set(x, y, z);
        isl.userData.baseY = y;
        isl.userData.chapterIdx = idx;
        this.mapStage.add(isl);
        this.islands.push(isl);

        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2;
          const nz = Math.sin((idx + 1) * 1.15) * 2.5;
          const ny = Math.cos((idx + 1) * 0.9) * 0.65;
          const p1 = new THREE.Vector3(x, y + 0.25, z);
          const p2 = new THREE.Vector3(nx, ny + 0.25, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y += 1.0;
          const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, mid, p2), 20, 0.1, 6, false), gMat(0x34d399, 0.68));
          this.mapStage.add(tube);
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
      this.camGoalPos.set(t.position.x, t.position.y + 4.8, t.position.z + 10.5);
      this.camGoalLook.set(t.position.x, t.position.y + 1.0, t.position.z);
    }

    setupCombat(gender, tier, accentHex, isBoss) {
      if (this.combatHero) this.combatStage.remove(this.combatHero);
      if (this.combatBoss) this.combatStage.remove(this.combatBoss);
      this.elemLight.color.setHex(accentHex || 0xa855f7);

      this.combatHero = buildElementalHero3D(gender, tier);
      this.combatHero.position.set(-3.3, 0, 0.4);
      this.combatHero.rotation.y = Math.PI * 0.42;
      this.combatStage.add(this.combatHero);

      this.combatBoss = buildElementalBoss3D(accentHex || 0xa855f7, isBoss);
      this.combatBoss.position.set(3.4, 0, -0.2);
      this.combatBoss.rotation.y = -Math.PI * 0.42;
      this.combatStage.add(this.combatBoss);

      this.heroAnim = { state: 'idle', t: 0 };
      this.bossAnim = { state: 'idle', t: 0 };
    }

    setBossAura(elemKey) {
      if (!this.combatBoss) return;
      const p = this.combatBoss.userData.parts;
      if (!elemKey || !ELEM_HEX[elemKey]) {
        p.auraGroup.visible = false;
        return;
      }
      const hex = ELEM_HEX[elemKey];
      p.auraGroup.visible = true;
      p.auraGem.material.color.setHex(hex);
      p.auraGem.material.emissive.setHex(hex);
      p.auraRing.material.color.setHex(hex);
      p.floorAura.material.color.setHex(hex);
    }

    playElementalStrike(elemKey, opts) {
      const o = opts || {};
      if (!this.combatHero || !this.combatBoss) return;
      const hex = ELEM_HEX[elemKey] || 0xfbbf24;
      this.heroAnim = { state: o.ultimate ? 'ultimate' : 'attack', t: 0 };
      const from = this.combatHero.position.clone().add(new THREE.Vector3(0.5, 1.8, 0));
      const to = this.combatBoss.position.clone().add(new THREE.Vector3(0, 1.8, 0));

      if (o.ultimate) {
        this.cineT = 1.4;
        [ELEM_HEX.pyro, ELEM_HEX.hydro, ELEM_HEX.electro, ELEM_HEX.anemo].forEach((c, idx) => {
          const dropFrom = to.clone().add(new THREE.Vector3((idx - 1.5) * 1.4, 8 + idx, 0));
          this.spawnProjectile(dropFrom, to, c, 0.34);
          this.spawnShockwave(new THREE.Vector3(to.x, 0.12 + idx * 0.15, to.z), c, 6.2);
        });
        this.spawnBurst(to, 0xfbbf24, 90, 0.35);
        this.hitStop = 0.08;
        this.shake(0.5, 0.65);
        this.bossAnim = { state: 'hit', t: 0 };
      } else {
        this.spawnProjectile(from, to, hex, o.reaction ? 0.36 : 0.24);
        setTimeout(() => {
          if (!this.combatBoss) return;
          this.bossAnim = { state: 'hit', t: 0 };
          this.spawnBurst(to, hex, o.reaction ? 72 : 30, o.reaction ? 0.3 : 0.2);
          this.spawnShockwave(new THREE.Vector3(to.x, 0.1, to.z), hex, o.reaction ? 5.6 : 2.8);
          if (o.reaction) {
            const secHex = ELEM_HEX[o.prevElem] || 0xfbbf24;
            this.spawnBurst(to, secHex, 48, 0.32);
            this.spawnShockwave(to, secHex, 4.4);
            this.hitStop = 0.065;
            this.shake(0.42, 0.45);
          } else if (o.crit) {
            this.hitStop = 0.05;
            this.shake(0.24, 0.25);
          } else {
            this.shake(0.14, 0.16);
          }
        }, 170);
      }
    }

    playEnemyAttack(blocked) {
      if (!this.combatHero || !this.combatBoss) return;
      this.bossAnim = { state: 'attack', t: 0 };
      const from = this.combatBoss.position.clone().add(new THREE.Vector3(-0.6, 1.8, 0));
      const to = this.combatHero.position.clone().add(new THREE.Vector3(0, 1.6, 0));
      this.spawnProjectile(from, to, 0xef4444, 0.26);
      setTimeout(() => {
        if (blocked) {
          this.spawnShockwave(to, 0xa855f7, 3.2);
          this.spawnBurst(to, 0xa855f7, 34, 0.2);
        } else {
          this.heroAnim = { state: 'hit', t: 0 };
          this.spawnBurst(to, 0xef4444, 34, 0.22);
          this.shake(0.32, 0.34);
        }
      }, 210);
    }

    openVictoryChest() {
      if (this.chestOpened) return;
      this.chestOpened = true;
      this.vBeam.visible = true;
      this.vGem.visible = true;
      [ELEM_HEX.pyro, ELEM_HEX.hydro, ELEM_HEX.electro, ELEM_HEX.anemo].forEach((c) => {
        this.spawnBurst(new THREE.Vector3(0, 1.5, 0), c, 24, 0.28);
      });
      this.spawnShockwave(new THREE.Vector3(0, 0.15, 0), 0xfbbf24, 5.2);
      this.shake(0.22, 0.3);
    }

    spawnBurst(origin, hex, count, speed) {
      const geo = new THREE.OctahedronGeometry(0.11);
      const mat = gMat(hex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar((0.4 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m);
        this.particles.push({ mesh: m, vel: v, life: 0.6 + Math.random() * 0.45 });
      }
    }

    spawnProjectile(from, to, hex, r) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(r || 0.24), fMat(hex, 0.2, 0.08, hex, 1.6));
      m.position.copy(from);
      this.fxGroup.add(m);
      this.projectiles.push({ mesh: m, from: from.clone(), to: to.clone(), t: 0, color: hex });
    }

    spawnShockwave(origin, hex, maxScale) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.58, 32), gMat(hex, 0.9));
      ring.position.copy(origin); ring.rotation.x = -Math.PI / 2;
      this.fxGroup.add(ring);
      this.shockwaves.push({ mesh: ring, t: 0, maxScale: maxScale || 3.5 });
    }

    shake(m, d) { this.shakeM = Math.max(this.shakeM, m); this.shakeT = Math.max(this.shakeT, d); }

    bindEvents() {
      const dom = this.renderer.domElement;
      window.addEventListener('resize', () => {
        const w = this.el.clientWidth || window.innerWidth, h = this.el.clientHeight || window.innerHeight;
        this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h);
      });
      dom.addEventListener('pointerdown', (e) => {
        this.isDragging = true; this.lastX = e.clientX;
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
              if (this.onIslandClick) this.onIslandClick(obj.userData.chapterIdx);
            }
          }
        }
      });
      window.addEventListener('pointermove', (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastX; this.lastX = e.clientX;
        if (this.mode === 'hero') this.heroYaw += dx * 0.013;
      });
      window.addEventListener('pointerup', () => { this.isDragging = false; });
    }

    updateHeroRig(rig, anim, dt, baseX) {
      if (!rig) return;
      const p = rig.userData.parts, t = this.elapsed;
      p.bodyPivot.position.y = Math.sin(t * 2.6) * 0.08;
      if (p.weaponSpin) p.weaponSpin.rotation.y += dt * 2.2;
      if (p.halo) p.halo.rotation.z += dt * 0.9;
      if (p.baseRing) p.baseRing.rotation.z -= dt * 0.7;
      if (p.pet) { p.pet.position.y = 2.25 + Math.sin(t * 3.4) * 0.22; p.pet.rotation.y = t * 1.2; }

      if (anim.state === 'attack') {
        anim.t += dt * 2.5;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        if (baseX != null) rig.position.x = baseX + s * 2.2;
        p.rightArm.rotation.x = -s * 1.85; p.bodyPivot.position.y += s * 0.6;
        if (anim.t >= 1) { anim.state = 'idle'; anim.t = 0; if (baseX != null) rig.position.x = baseX; p.rightArm.rotation.x = 0; }
      } else if (anim.state === 'ultimate') {
        anim.t += dt * 1.15;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        p.bodyPivot.position.y += s * 1.6; p.rightArm.rotation.x = -s * 2.2; p.leftArm.rotation.x = -s * 1.9;
        if (anim.t >= 1) { anim.state = 'idle'; anim.t = 0; p.rightArm.rotation.x = 0; p.leftArm.rotation.x = 0; }
      } else if (anim.state === 'hit') {
        anim.t += dt * 3.2;
        const s = Math.sin(Math.min(1, anim.t) * Math.PI);
        if (baseX != null) rig.position.x = baseX - s * 0.85;
        if (anim.t >= 1) { anim.state = 'idle'; anim.t = 0; if (baseX != null) rig.position.x = baseX; }
      }
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const rawDt = Math.min(this.clock.getDelta(), 0.05);
      if (this.hitStop > 0) { this.hitStop -= rawDt; this.renderer.render(this.scene, this.camera); return; }
      const dt = rawDt;
      this.elapsed += dt;

      if (this.fireflies) {
        this.fireflies.rotation.y += dt * 0.025;
        this.fireflies.position.y = Math.sin(this.elapsed * 0.5) * 0.6;
      }

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.34;
        this.heroModel.rotation.y = this.heroYaw;
        this.updateHeroRig(this.heroModel, this.heroAnim, dt, null);
        if (this.heroAltarRing) this.heroAltarRing.rotation.z += dt * 0.5;
      } else if (this.mode === 'map') {
        this.islands.forEach((isl, idx) => {
          isl.position.y = isl.userData.baseY + Math.sin(this.elapsed * 1.5 + idx) * 0.24;
          if (isl.userData.landmark) isl.userData.landmark.rotation.y += dt * 0.45;
          const s = idx === this.selectedIslandIdx ? 1.12 : 0.96;
          isl.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'combat') {
        this.updateHeroRig(this.combatHero, this.heroAnim, dt, -3.3);
        if (this.combatBoss) {
          const bp = this.combatBoss.userData.parts;
          bp.pivot.position.y = Math.sin(this.elapsed * 2.2) * 0.14;
          bp.core.rotation.y += dt * 2.0;
          bp.crownRing.rotation.z += dt * 1.4;
          if (bp.auraGroup.visible) {
            bp.auraGem.rotation.y += dt * 3.0;
            bp.auraRing.rotation.x += dt * 2.2;
          }
          if (this.bossAnim.state === 'hit') {
            this.bossAnim.t += dt * 3.5;
            const s = Math.sin(Math.min(1, this.bossAnim.t) * Math.PI);
            this.combatBoss.position.x = 3.4 + s * 0.8;
            if (this.bossAnim.t >= 1) { this.bossAnim.state = 'idle'; this.bossAnim.t = 0; this.combatBoss.position.x = 3.4; }
          } else if (this.bossAnim.state === 'attack') {
            this.bossAnim.t += dt * 2.6;
            const s = Math.sin(Math.min(1, this.bossAnim.t) * Math.PI);
            this.combatBoss.position.x = 3.4 - s * 1.5;
            if (this.bossAnim.t >= 1) { this.bossAnim.state = 'idle'; this.bossAnim.t = 0; this.combatBoss.position.x = 3.4; }
          }
        }
        this.arenaObelisks.forEach((ob, i) => {
          ob.userData.gem.rotation.y += dt * 1.6;
          ob.userData.gem.position.y = 4.25 + Math.sin(this.elapsed * 2.2 + i) * 0.22;
        });
      } else if (this.mode === 'victory' && this.vChest) {
        this.vChest.rotation.y = Math.sin(this.elapsed * 0.8) * 0.25;
        if (this.chestOpened && this.chestAngle < 1.75) {
          this.chestAngle = Math.min(1.75, this.chestAngle + dt * 4.2);
          this.vLid.rotation.x = -this.chestAngle;
        }
        if (this.vGem && this.vGem.visible) {
          this.vGem.rotation.y += dt * 2.6;
          this.vGem.position.y = 1.85 + Math.sin(this.elapsed * 3.2) * 0.18;
        }
      }

      // FX loops
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel); pt.vel.y -= dt * 0.16; pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i]; pr.t += dt * 5.2;
        if (pr.t >= 1) { this.spawnBurst(pr.to, pr.color, 18, 0.18); this.fxGroup.remove(pr.mesh); this.projectiles.splice(i, 1); continue; }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t);
        pr.mesh.position.y += Math.sin(pr.t * Math.PI) * 0.9;
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i]; sw.t += dt * 2.2;
        if (sw.t >= 1) { this.fxGroup.remove(sw.mesh); this.shockwaves.splice(i, 1); continue; }
        sw.mesh.scale.setScalar(0.4 + sw.t * sw.maxScale);
        sw.mesh.material.opacity = Math.max(0, (1 - sw.t) * 0.85);
      }

      if (this.cineT > 0 && this.mode === 'combat') {
        this.cineT -= dt;
        const a = (1.4 - this.cineT) * 2.1;
        this.camera.position.lerp(new THREE.Vector3(Math.sin(a) * 7.8, 4.4, Math.cos(a) * 7.8), dt * 6);
        this.camTarget.lerp(new THREE.Vector3(0.4, 2.0, 0), dt * 6);
      } else {
        this.camera.position.lerp(this.camGoalPos, dt * 4.2);
        this.camTarget.lerp(this.camGoalLook, dt * 4.2);
      }
      if (this.shakeT > 0) {
        this.shakeT -= dt;
        const m = this.shakeM * Math.max(0, this.shakeT);
        this.camera.position.x += (Math.random() - 0.5) * m;
        this.camera.position.y += (Math.random() - 0.5) * m;
      }
      this.camera.lookAt(this.camTarget);
      this.renderer.render(this.scene, this.camera);
    }
  }

  global.ElementalAudio = ElementalAudio;
  global.ElementalWorld3D = ElementalWorld3D;
})(window);
