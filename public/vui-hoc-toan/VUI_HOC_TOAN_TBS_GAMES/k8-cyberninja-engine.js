/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 4 — KHỐI 8: HỌC VIỆN CYBER-NINJA NEO-TOKYO 3D
 * Anime Cyber-Dojo Engine: Neon Torii Gates, Holographic Sakura Petals,
 * Lâm Phong & Linh Nhi 3D Rigs, Live 3D Shadow Clones (Ảnh Phân Thân) & X-Slash
 * ============================================================================ */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CYBER-KATANA, SHURIKEN & SYNTH-SHAMISEN AUDIO SYNTHESIZER
  // ==========================================================================
  class NinjaAudio {
    constructor() { this.ctx = null; this.muted = false; }
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; this.ctx = new AC(); }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    toggleMute() { this.muted = !this.muted; return this.muted; }

    tone(f, dur, type, vol, endF, delay) {
      const ctx = this.ensure(); if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sawtooth';
      o.frequency.setValueAtTime(f, now);
      if (endF) o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol || 0.12, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + dur + 0.02);
    }

    sliceNoise(dur, vol, freq, delay) {
      const ctx = this.ensure(); if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'highpass'; flt.frequency.setValueAtTime(freq || 1800, now);
      const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.2, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(ctx.destination);
      src.start(now);
    }

    playClick() { this.tone(720, 0.05, 'triangle', 0.08, 1080); }
    playCloneSpawn() {
      this.sliceNoise(0.14, 0.16, 2600, 0);
      this.tone(440, 0.14, 'sine', 0.12, 880);
      this.tone(880, 0.18, 'triangle', 0.11, 1320, 0.05);
    }
    playKatanaSlash(clones, isCrit) {
      const hits = 1 + (clones || 0);
      for (let i = 0; i < hits; i++) {
        const d = i * 0.085;
        this.sliceNoise(0.14, isCrit ? 0.28 : 0.2, 2400 + i * 400, d);
        this.tone(860 + i * 220, 0.15, 'sawtooth', 0.11, 180, d);
      }
      if (isCrit) this.tone(1568, 0.26, 'sine', 0.13, 2349, 0.12);
    }
    playUltimate() {
      this.tone(330, 0.35, 'sawtooth', 0.13, 1320);
      for (let i = 0; i < 6; i++) {
        this.sliceNoise(0.15, 0.28, 2200 + i * 350, 0.22 + i * 0.08);
        this.tone(1200 - i * 110, 0.18, 'square', 0.1, 220, 0.22 + i * 0.08);
      }
    }
    playSubstitute() {
      this.sliceNoise(0.18, 0.18, 1600, 0);
      this.tone(520, 0.14, 'triangle', 0.12, 310);
      this.tone(660, 0.16, 'sine', 0.11, 990, 0.06);
    }
    playHitTaken() { this.tone(145, 0.28, 'sawtooth', 0.19, 44); this.sliceNoise(0.2, 0.2, 500, 0); }
    playTick(u) { this.tone(u ? 1020 : 660, 0.05, 'square', u ? 0.09 : 0.04); }
    // Japanese Pentatonic Victory Fanfare (D - E - F# - A - B - D)
    playVictory() { [587.33, 659.25, 739.99, 880, 987.77, 1174.66].forEach((n, i) => this.tone(n, 0.34, 'triangle', 0.14, null, i * 0.085)); }
    playChestOpen() { [587.33, 880, 1174.66, 1479.98, 1760].forEach((n, i) => this.tone(n, 0.3, 'sine', 0.13, null, i * 0.065)); }
    playDefeat() { [440, 392, 329.63, 293.66].forEach((n, i) => this.tone(n, 0.36, 'sawtooth', 0.1, n * 0.94, i * 0.14)); }
  }

  function nMat(color, metal, rough, emissive, emInt, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color, metalness: metal != null ? metal : 0.5, roughness: rough != null ? rough : 0.3,
      emissive: emissive || 0x000000, emissiveIntensity: emInt || 0
    }, extra || {}));
  }
  function gMat(color, op) {
    return new THREE.MeshBasicMaterial({ color, transparent: op != null && op < 1, opacity: op != null ? op : 1, side: THREE.DoubleSide });
  }

  // Helper: Glowing Red Neon Torii Gate!
  function buildToriiGate(scale, colorHex) {
    const g = new THREE.Group();
    const red = nMat(colorHex || 0xf43f5e, 0.4, 0.25, colorHex || 0xf43f5e, 0.85);
    const blk = nMat(0x0f172a, 0.7, 0.3);
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 8), red); pL.position.set(-1.6, 2.1, 0);
    const pR = pL.clone(); pR.position.x = 1.6;
    const top1 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 0.36), blk); top1.position.y = 4.25;
    const top2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 0.3), red); top2.position.y = 3.98;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 0.26), red); mid.position.y = 3.35;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.32), nMat(0x22d3ee, 0.2, 0.1, 0x22d3ee, 1.3)); plaque.position.y = 3.66;
    g.add(pL, pR, top1, top2, mid, plaque);
    if (scale) g.scale.setScalar(scale);
    return g;
  }

  // ==========================================================================
  // 2. CYBER-NINJA 3D HERO BUILDER (LÂM PHONG & LINH NHI + HOLOGRAM CLONES!)
  // ==========================================================================
  function buildCyberNinja3D(gender, tier, isClone) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group();
    const parts = {};
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    parts.bodyPivot = bodyPivot;

    const cloneCol = isMale ? 0x22d3ee : 0xf472b6;
    const holo = isClone ? { transparent: true, opacity: 0.48 } : {};

    const obsidian = isClone ? gMat(cloneCol, 0.45) : nMat(0x0f172a, 0.65, 0.32);
    const crimson = isClone ? gMat(cloneCol, 0.55) : nMat(0xf43f5e, 0.3, 0.15, 0xf43f5e, 1.2);
    const cyan = isClone ? gMat(cloneCol, 0.6) : nMat(0x22d3ee, 0.25, 0.1, 0x22d3ee, 1.35);
    const sakura = isClone ? gMat(cloneCol, 0.55) : nMat(0xf472b6, 0.3, 0.15, 0xf472b6, 1.15);
    const silver = isClone ? gMat(cloneCol, 0.48) : nMat(0xe2e8f0, 0.7, 0.22);
    const skin = isClone ? gMat(cloneCol, 0.45) : nMat(0xf5d0b8, 0.04, 0.6);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 6), gMat(isMale ? 0xf43f5e : 0xf472b6, isClone ? 0.4 : 0.72));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
    root.add(ring); parts.baseRing = ring;

    if (isMale) {
      // NAM: SAMURAI LƯỢNG TỬ — LÂM PHONG (Song Kiếm Katana Laser!)
      const leftLeg = new THREE.Group(); leftLeg.position.set(-0.22, 0.94, 0);
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.9, 8), obsidian); ll.position.y = -0.45;
      leftLeg.add(ll);
      const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.22;
      bodyPivot.add(leftLeg, rightLeg);

      const torso = new THREE.Group(); torso.position.y = 1.48;
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.34, 0.96, 6), obsidian); chest.scale.set(1.08, 1, 0.72);
      const neonV = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.44), crimson); neonV.position.set(0, 0.14, 0.08);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.15, 0.5), cyan); belt.position.y = -0.42;
      torso.add(chest, neonV, belt);
      bodyPivot.add(torso); parts.torso = torso;

      // Head + Cyber Samurai Visor + Kabuto Horns
      const head = new THREE.Group(); head.position.set(0, 0.74, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 14), skin));
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.12), cyan); visor.position.set(0, 0.04, 0.25);
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), obsidian); helm.position.y = 0.05;
      // V-shaped Cyber Samurai Crest
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 4), crimson); hornL.position.set(-0.14, 0.36, 0.26); hornL.rotation.z = 0.55;
      const hornR = hornL.clone(); hornR.position.x = 0.14; hornR.rotation.z = -0.55;
      head.add(visor, helm, hornL, hornR);
      torso.add(head);

      // Left Arm + Cyan Laser Katana
      const leftArm = new THREE.Group(); leftArm.position.set(-0.62, 0.3, 0);
      const ls = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.36), t >= 2 ? crimson : obsidian);
      const la = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.74, 8), obsidian); la.position.y = -0.38;
      const katL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 0.04), cyan); katL.position.set(-0.05, -0.75, 0.75); katL.rotation.x = Math.PI * 0.42;
      leftArm.add(ls, la, katL); torso.add(leftArm); parts.leftArm = leftArm;

      // Right Arm + Crimson Laser Katana
      const rightArm = new THREE.Group(); rightArm.position.set(0.62, 0.3, 0);
      const rs = ls.clone(); const ra = la.clone();
      const katR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 0.04), crimson); katR.position.set(0.05, -0.75, 0.78); katR.rotation.x = Math.PI * 0.42;
      rightArm.add(rs, ra, katR); torso.add(rightArm); parts.rightArm = rightArm;

      if (!isClone && t >= 2) {
        const scarf = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.5), crimson);
        scarf.position.set(0.28, -0.15, -0.35); scarf.rotation.x = 0.28; scarf.rotation.z = -0.18;
        torso.add(scarf); parts.scarf = scarf;
      }
      if (!isClone && t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.22, -0.34);
        [-1, 1].forEach((s) => {
          for (let f = 0; f < 3; f++) {
            const b = new THREE.Mesh(new THREE.BoxGeometry(1.15 - f * 0.2, 0.14, 0.05), f % 2 === 0 ? crimson : cyan);
            b.position.set(s * (0.72 + f * 0.2), 0.32 - f * 0.25, 0); b.rotation.z = s * (0.35 - f * 0.25);
            wings.add(b);
          }
        });
        torso.add(wings); parts.wings = wings;
      }
      if (!isClone && t >= 4) {
        const moonHalo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 8, 36), gMat(0xf43f5e, 0.92));
        moonHalo.position.set(0, 0.42, -0.45); torso.add(moonHalo); parts.halo = moonHalo;
        const panther = new THREE.Group();
        panther.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.58), obsidian), (() => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.08), crimson); e.position.set(0, 0.06, 0.3); return e; })());
        panther.position.set(-1.25, 2.25, 0.2); root.add(panther); parts.pet = panther;
      }
    } else {
      // NỮ: KUNOICHI ÁNH SÁNG — LINH NHI (Phi Tiêu Pha Lê & Quạt Quang Phổ!)
      const leftLeg = new THREE.Group(); leftLeg.position.set(-0.16, 0.9, 0);
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.88, 10), obsidian); ll.position.y = -0.44; leftLeg.add(ll);
      const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.16;
      bodyPivot.add(leftLeg, rightLeg);

      const torso = new THREE.Group(); torso.position.y = 1.46;
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.98, 16), isClone ? gMat(cloneCol, 0.45) : nMat(0x1e1b4b, 0.45, 0.28, 0xf472b6, 0.2)); skirt.position.y = -0.54;
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.72, 12), silver); bodice.position.y = 0.1;
      const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.22, 12), sakura); obi.position.y = -0.18;
      torso.add(skirt, bodice, obi);
      bodyPivot.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.72, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 16), skin));
      if (!isClone) {
        const eL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), gMat(0xf472b6, 1)); eL.position.set(-0.095, 0.02, 0.255);
        const eR = eL.clone(); eR.position.x = 0.095; head.add(eL, eR);
      }
      const hTop = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), obsidian); hTop.position.y = 0.04;
      const pony = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 10), obsidian); pony.position.set(0, -0.25, -0.35); pony.rotation.x = 0.45;
      const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), sakura); pin.position.set(0.22, 0.24, 0.14);
      head.add(hTop, pony, pin);
      torso.add(head);

      const leftArm = new THREE.Group(); leftArm.position.set(-0.44, 0.3, 0);
      const ls = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.64, 10), silver); ls.position.y = -0.32; leftArm.add(ls);
      const rightArm = new THREE.Group(); rightArm.position.set(0.44, 0.3, 0);
      const rs = ls.clone(); rightArm.add(rs);
      torso.add(leftArm, rightArm); parts.leftArm = leftArm; parts.rightArm = rightArm;

      // Giant Spinning Neon Crystal Shuriken behind / beside hand!
      const shuriken = new THREE.Group(); shuriken.position.set(0.75, 0.2, 0.3);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 3), k % 2 === 0 ? sakura : cyan);
        blade.position.set(Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0); blade.rotation.z = a - Math.PI / 2;
        shuriken.add(blade);
      }
      torso.add(shuriken); parts.weaponSpin = shuriken;

      if (!isClone && t >= 2) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 6, 32, Math.PI * 1.25), sakura);
        rib.position.set(0, 0.1, -0.1); rib.rotation.z = -0.45; torso.add(rib);
      }
      if (!isClone && t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.18, -0.28);
        [-1, 1].forEach((s) => {
          const w1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.52), sakura); w1.scale.set(1.65, 0.5, 0.08); w1.position.set(s * 0.85, 0.3, 0); w1.rotation.z = s * 0.4;
          const w2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), cyan); w2.scale.set(1.3, 0.42, 0.08); w2.position.set(s * 0.65, -0.2, 0); w2.rotation.z = -s * 0.32;
          wings.add(w1, w2);
        });
        torso.add(wings); parts.wings = wings;
      }
      if (!isClone && t >= 4) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.03, 8, 6), gMat(0xf472b6, 0.92));
        halo.position.set(0, 0.46, -0.4); torso.add(halo); parts.halo = halo;
        // Holographic Laser Origami Crane!
        const crane = new THREE.Group();
        crane.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.18), cyan), (() => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.24), sakura); return w; })());
        crane.position.set(1.22, 2.35, 0.2); root.add(crane); parts.pet = crane;
      }
    }

    root.userData = { gender, tier: t, isClone: !!isClone, parts };
    return root;
  }

  // ==========================================================================
  // 3. MECHA-SHOGUN CYBER BOSS BUILDER
  // ==========================================================================
  function buildMechaShogun3D(accentHex, isBoss) {
    const root = new THREE.Group();
    const parts = {};
    const s = isBoss ? 1.48 : 1.1;
    const dark = nMat(0x18181b, 0.72, 0.32, accentHex, 0.18);
    const glow = nMat(accentHex || 0xf43f5e, 0.25, 0.1, accentHex || 0xf43f5e, 1.45);
    const gold = nMat(0xfbbf24, 0.8, 0.2, 0xf59e0b, 0.35);

    const pivot = new THREE.Group(); pivot.scale.setScalar(s); root.add(pivot); parts.pivot = pivot;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.6, 1.45, 6), dark); body.position.y = 1.6;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), glow); core.position.set(0, 1.6, 0.56);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), dark); helm.position.y = 2.55;
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 16, Math.PI), gold); crest.position.set(0, 2.85, 0.22); crest.rotation.z = Math.PI;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.12), gMat(0xfef08a, 1)); eye.position.set(0, 2.55, 0.42);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), dark); armL.position.set(-1.15, 1.6, 0.15);
    const armR = armL.clone(); armR.position.x = 1.15;
    const odachi = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.06), glow); odachi.position.set(1.25, 1.6, 0.7); odachi.rotation.x = 0.5;
    pivot.add(body, core, helm, crest, eye, armL, armR, odachi);
    parts.core = core;

    root.userData = { parts, isBoss };
    return root;
  }

  // ==========================================================================
  // 4. 8 NEO-TOKYO CYBER-DOJO DISTRICTS (WORLD MAP)
  // ==========================================================================
  function buildDojoIsland3D(theme, idx) {
    const g = new THREE.Group();
    const c = theme.color || 0xf43f5e;
    const dark = nMat(0x0f172a, 0.65, 0.35);
    const glow = nMat(c, 0.25, 0.1, c, 1.35);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.0, 0.5, 6), dark); base.position.y = 0.1;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.06, 6, 6), gMat(c, 0.9)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.35;
    g.add(base, rim);

    const lm = new THREE.Group(); lm.position.y = 0.36;
    if (idx % 3 === 0) {
      lm.add(buildToriiGate(0.58, c));
    } else if (idx % 3 === 1) {
      // Twin Crossed Giant Neon Katanas!
      const k1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.06), glow); k1.position.y = 1.35; k1.rotation.z = 0.45;
      const k2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.06), nMat(0x22d3ee, 0.2, 0.1, 0x22d3ee, 1.3)); k2.position.y = 1.35; k2.rotation.z = -0.45;
      lm.add(k1, k2);
    } else {
      // Holographic Neon Pagoda / Pyramid Shrine
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.1, 4), dark); p1.position.y = 0.6; p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.0, 4), glow); p2.position.y = 1.55; p2.rotation.y = Math.PI / 4;
      lm.add(p1, p2);
    }
    g.add(lm);
    g.userData = { idx, landmark: lm, baseY: 0 };
    return g;
  }

  // ==========================================================================
  // 5. MAIN NEO-TOKYO CYBER-NINJA 3D DIRECTOR (CyberNinjaWorld3D)
  // ==========================================================================
  class CyberNinjaWorld3D {
    constructor(el) {
      this.el = el; this.mode = 'hero'; this.clock = new THREE.Clock(); this.elapsed = 0;

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;
      el.innerHTML = ''; el.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0b0516);
      this.scene.fog = new THREE.FogExp2(0x140826, 0.017);

      this.camera = new THREE.PerspectiveCamera(48, (el.clientWidth || window.innerWidth) / (el.clientHeight || window.innerHeight), 0.1, 220);
      this.camera.position.set(0, 3.0, 6.8);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.0, 6.8);
      this.camGoalLook = new THREE.Vector3(0, 1.5, 0);

      this.scene.add(new THREE.AmbientLight(0xfbcfe8, 0.72));
      const key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(6, 12, 8); this.scene.add(key);
      const neonR = new THREE.PointLight(0xf43f5e, 2.4, 30); neonR.position.set(-5, 5, -3); this.scene.add(neonR);
      const neonC = new THREE.PointLight(0x22d3ee, 2.0, 28); neonC.position.set(5, 4, 4); this.scene.add(neonC);

      this.buildCyberMoonAndSakura();

      this.heroStage = new THREE.Group();
      this.mapStage = new THREE.Group();
      this.dojoStage = new THREE.Group();
      this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.heroStage, this.mapStage, this.dojoStage, this.victoryStage, this.fxGroup);

      this.buildHeroDojoPad();
      this.buildDojoArenaBase();
      this.buildVictoryShrine();

      this.particles = []; this.slashes = []; this.islands = []; this.clones = [];
      this.selectedIslandIdx = 0; this.onIslandClick = null;
      this.heroModel = null; this.dojoHero = null; this.dojoBoss = null;
      this.heroDash = 0; this.bossHit = 0; this.shakeT = 0; this.shakeM = 0; this.hitStop = 0; this.cineT = 0;
      this.heroYaw = 0; this.isDragging = false; this.lastX = 0;
      this.chestOpened = false; this.chestAngle = 0;
      this.raycaster = new THREE.Raycaster(); this.pointer = new THREE.Vector2();

      this.bindEvents();
      this.animate();
    }

    buildCyberMoonAndSakura() {
      // Giant Glowing Neon Crimson-Pink Moon in background sky!
      const moon = new THREE.Mesh(new THREE.CircleGeometry(14, 40), gMat(0xf43f5e, 0.25));
      moon.position.set(0, 14, -62);
      const moonRing = new THREE.Mesh(new THREE.RingGeometry(14.2, 14.8, 48), gMat(0xf472b6, 0.65));
      moonRing.position.set(0, 14, -61.8);
      this.scene.add(moon, moonRing);

      // Drifting Holographic Neon Sakura Petals!
      const cnt = 550;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 60;
        pos[i * 3 + 1] = Math.random() * 28;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 55;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.sakura = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xf472b6, size: 0.3, transparent: true, opacity: 0.85 }));
      this.scene.add(this.sakura);
    }

    buildHeroDojoPad() {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 0.38, 6), nMat(0x0f172a, 0.7, 0.3)); pad.position.y = -0.2;
      const rim = new THREE.Mesh(new THREE.RingGeometry(1.95, 2.15, 6), gMat(0xf43f5e, 0.85)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.02;
      const torii = buildToriiGate(1.05, 0xf43f5e); torii.position.set(0, 0, -3.2);
      this.heroStage.add(pad, rim, torii);
      this.heroRim = rim;
    }

    buildDojoArenaBase() {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 11), nMat(0x090d1a, 0.65, 0.32)); deck.position.y = -0.32;
      const grid = new THREE.GridHelper(16, 16, 0xf43f5e, 0x22d3ee); grid.position.y = 0.01;
      const gate = buildToriiGate(1.65, 0xf43f5e); gate.position.set(0, 0, -5.2);
      this.dojoStage.add(deck, grid, gate);
    }

    buildVictoryShrine() {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.7, 0.4, 6), nMat(0x0f172a, 0.7, 0.25)); ped.position.y = -0.2;
      this.victoryStage.add(ped);
      const box = new THREE.Group(); box.position.y = 0.04;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.0, 1.25), nMat(0x18181b, 0.7, 0.25)); body.position.y = 0.5;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.16, 1.32), nMat(0xf43f5e, 0.3, 0.15, 0xf43f5e, 1.0)); trim.position.y = 0.92;
      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 1.0, -0.62);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.4, 1.28), nMat(0x18181b, 0.7, 0.25)); lid.position.set(0, 0.2, 0.62);
      lidPivot.add(lid);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.85, 7, 16, 1, true), gMat(0xf472b6, 0.48)); beam.position.y = 3.9; beam.visible = false;
      const scroll = new THREE.Mesh(new THREE.OctahedronGeometry(0.46), nMat(0x22d3ee, 0.2, 0.08, 0x22d3ee, 1.6)); scroll.position.y = 1.9; scroll.visible = false;
      box.add(body, trim, lidPivot, beam, scroll);
      this.vChest = box; this.vLid = lidPivot; this.vBeam = beam; this.vGem = scroll;
      this.victoryStage.add(box);
    }

    setMode(m) {
      this.mode = m;
      this.heroStage.visible = m === 'hero';
      this.mapStage.visible = m === 'map';
      this.dojoStage.visible = m === 'dojo';
      this.victoryStage.visible = m === 'victory';
      if (m === 'hero') { this.camGoalPos.set(0, 2.35, 6.2); this.camGoalLook.set(0, 1.6, 0); }
      else if (m === 'map') { this.focusIsland(this.selectedIslandIdx || 0); }
      else if (m === 'dojo') { this.camGoalPos.set(0, 3.6, 10.6); this.camGoalLook.set(0, 1.7, -0.4); }
      else if (m === 'victory') {
        this.chestOpened = false; this.chestAngle = 0; this.vLid.rotation.x = 0;
        this.vBeam.visible = false; this.vGem.visible = false;
        this.camGoalPos.set(0, 2.8, 5.4); this.camGoalLook.set(0, 1.1, 0);
      }
    }

    setPreviewHero(gender, tier) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildCyberNinja3D(gender, tier, false);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), gender === 'female' ? 0xf472b6 : 0xf43f5e, 26, 0.18);
    }

    triggerPreviewSlash(isUlt) {
      this.spawnXSlash(new THREE.Vector3(0, 1.6, 0.6), isUlt ? 0x22d3ee : 0xf43f5e, isUlt ? 3.2 : 1.9);
      this.spawnBurst(new THREE.Vector3(0, 1.6, 0.6), isUlt ? 0xf472b6 : 0x22d3ee, isUlt ? 50 : 24, 0.22);
      this.shake(isUlt ? 0.34 : 0.14, 0.3);
    }

    buildDojoMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.islands = [];
      const spacing = 6.7, span = (chapters.length - 1) * spacing;
      chapters.forEach((ch, idx) => {
        const isl = buildDojoIsland3D(ch.theme, idx);
        const x = idx * spacing - span / 2, z = Math.sin(idx * 1.15) * 2.5, y = Math.cos(idx * 0.9) * 0.6;
        isl.position.set(x, y, z); isl.userData.baseY = y; isl.userData.chapterIdx = idx;
        this.mapStage.add(isl); this.islands.push(isl);
        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2, nz = Math.sin((idx + 1) * 1.15) * 2.5, ny = Math.cos((idx + 1) * 0.9) * 0.6;
          const p1 = new THREE.Vector3(x, y + 0.3, z), p2 = new THREE.Vector3(nx, ny + 0.3, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y += 1.0;
          this.mapStage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, mid, p2), 20, 0.09, 6, false), gMat(0xf43f5e, 0.72)));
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

    setupDojoCombat(gender, tier, accentHex, isBoss) {
      if (this.dojoHero) this.dojoStage.remove(this.dojoHero);
      if (this.dojoBoss) this.dojoStage.remove(this.dojoBoss);
      this.clones.forEach((c) => this.dojoStage.remove(c));
      this.clones = [];

      this.dojoHero = buildCyberNinja3D(gender, tier, false);
      this.dojoHero.position.set(-3.2, 0, 0.4);
      this.dojoHero.rotation.y = Math.PI * 0.42;
      this.dojoStage.add(this.dojoHero);

      // Pre-build 2 Holographic Shadow Clones (visible based on combo!)
      const offsets = [[-4.4, 0, -1.3], [-4.4, 0, 2.0]];
      offsets.forEach((pos) => {
        const cl = buildCyberNinja3D(gender, tier, true);
        cl.position.set(pos[0], pos[1], pos[2]);
        cl.rotation.y = Math.PI * 0.42;
        cl.visible = false;
        cl.userData.homeX = pos[0];
        this.dojoStage.add(cl);
        this.clones.push(cl);
      });

      this.dojoBoss = buildMechaShogun3D(accentHex, isBoss);
      this.dojoBoss.position.set(3.4, 0, -0.2);
      this.dojoBoss.rotation.y = -Math.PI * 0.42;
      this.dojoStage.add(this.dojoBoss);
    }

    setCloneCount(cnt) {
      this.clones.forEach((cl, i) => {
        const show = i < cnt;
        if (show && !cl.visible) {
          this.spawnBurst(cl.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x22d3ee, 24, 0.2);
        }
        cl.visible = show;
      });
    }

    playShadowSlash(cloneCount, opts) {
      const o = opts || {};
      if (!this.dojoHero || !this.dojoBoss) return;
      this.heroDash = 1.0;
      const target = this.dojoBoss.position.clone().add(new THREE.Vector3(0, 1.8, 0));
      const col = o.ultimate ? 0xfbbf24 : (this.dojoHero.userData.gender === 'female' ? 0xf472b6 : 0xf43f5e);

      if (o.ultimate) {
        this.cineT = 1.35;
        for (let i = 0; i < 4; i++) {
          setTimeout(() => {
            this.spawnXSlash(target.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.0, 0.4)), i % 2 === 0 ? 0xf43f5e : 0x22d3ee, 3.8);
            this.spawnBurst(target, i % 2 === 0 ? 0xf472b6 : 0xfbbf24, 34, 0.34);
          }, i * 110);
        }
        this.bossHit = 1.4; this.hitStop = 0.08; this.shake(0.5, 0.62);
      } else {
        const hits = 1 + (cloneCount || 0);
        for (let i = 0; i < hits; i++) {
          setTimeout(() => {
            this.bossHit = 1.0;
            this.spawnXSlash(target.clone().add(new THREE.Vector3(0, (i - 0.5) * 0.4, 0.4)), i === 0 ? col : 0x22d3ee, o.crit ? 3.2 : 2.3);
            this.spawnBurst(target, i === 0 ? col : 0x22d3ee, 28, 0.24);
            if (i === hits - 1) {
              if (o.crit || cloneCount >= 2) this.hitStop = 0.06;
              this.shake(o.crit ? 0.34 : 0.16, 0.28);
            }
          }, 110 + i * 100);
        }
      }
    }

    playBossCounter(blocked) {
      if (!this.dojoHero) return;
      const p = this.dojoHero.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.spawnXSlash(p, blocked ? 0x22d3ee : 0xef4444, 2.2);
      this.spawnBurst(p, blocked ? 0x22d3ee : 0xef4444, 34, 0.22);
      this.shake(blocked ? 0.16 : 0.36, 0.34);
    }

    openVictoryChest() {
      if (this.chestOpened) return;
      this.chestOpened = true; this.vBeam.visible = true; this.vGem.visible = true;
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), 0xf472b6, 55, 0.3);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), 0x22d3ee, 45, 0.26);
      this.shake(0.22, 0.3);
    }

    spawnXSlash(origin, hex, len) {
      const grp = new THREE.Group(); grp.position.copy(origin);
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(len || 2.5, 0.12, 0.08), gMat(hex, 0.95)); m1.rotation.z = 0.72;
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(len || 2.5, 0.12, 0.08), gMat(0xffffff, 0.95)); m2.rotation.z = -0.72;
      grp.add(m1, m2);
      this.fxGroup.add(grp);
      this.slashes.push({ mesh: grp, t: 0 });
    }

    spawnBurst(origin, hex, count, speed) {
      const geo = new THREE.OctahedronGeometry(0.11);
      const mat = gMat(hex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).normalize().multiplyScalar((0.45 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m); this.particles.push({ mesh: m, vel: v, life: 0.58 + Math.random() * 0.42 });
      }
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

    animateHero(rig, dt) {
      if (!rig) return;
      const p = rig.userData.parts, t = this.elapsed;
      p.bodyPivot.position.y = Math.sin(t * 2.8) * 0.07;
      if (p.weaponSpin) p.weaponSpin.rotation.z += dt * 4.5;
      if (p.halo) p.halo.rotation.z += dt * 0.9;
      if (p.baseRing) p.baseRing.rotation.z -= dt * 0.85;
      if (p.pet) { p.pet.position.y = 2.25 + Math.sin(t * 3.6) * 0.22; p.pet.rotation.y = t * 1.4; }
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const rawDt = Math.min(this.clock.getDelta(), 0.05);
      if (this.hitStop > 0) { this.hitStop -= rawDt; this.renderer.render(this.scene, this.camera); return; }
      const dt = rawDt;
      this.elapsed += dt;

      // Fall neon sakura petals gently
      if (this.sakura) {
        const pos = this.sakura.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - dt * 1.4;
          let x = pos.getX(i) + Math.sin(this.elapsed + i) * dt * 0.6;
          if (y < -2) y = 26;
          pos.setY(i, y); pos.setX(i, x);
        }
        pos.needsUpdate = true;
      }

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.34;
        this.heroModel.rotation.y = this.heroYaw;
        this.animateHero(this.heroModel, dt);
        if (this.heroRim) this.heroRim.rotation.z += dt * 0.5;
      } else if (this.mode === 'map') {
        this.islands.forEach((isl, idx) => {
          isl.position.y = isl.userData.baseY + Math.sin(this.elapsed * 1.5 + idx) * 0.22;
          const s = idx === this.selectedIslandIdx ? 1.12 : 0.96;
          isl.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'dojo') {
        if (this.heroDash > 0) {
          this.heroDash = Math.max(0, this.heroDash - dt * 2.8);
          const s = Math.sin(this.heroDash * Math.PI);
          if (this.dojoHero) this.dojoHero.position.x = -3.2 + s * 4.8;
          this.clones.forEach((cl) => { if (cl.visible) cl.position.x = cl.userData.homeX + s * 5.2; });
        } else {
          if (this.dojoHero) this.dojoHero.position.x = -3.2;
          this.clones.forEach((cl) => { cl.position.x = cl.userData.homeX; });
        }
        this.animateHero(this.dojoHero, dt);
        this.clones.forEach((cl) => { if (cl.visible) this.animateHero(cl, dt); });
        if (this.dojoBoss) {
          this.dojoBoss.userData.parts.core.rotation.y += dt * 2.4;
          if (this.bossHit > 0) {
            this.bossHit = Math.max(0, this.bossHit - dt * 3.5);
            this.dojoBoss.position.x = 3.4 + Math.sin(this.bossHit * Math.PI) * 0.9;
          } else this.dojoBoss.position.x = 3.4;
        }
      } else if (this.mode === 'victory' && this.vChest) {
        this.vChest.rotation.y = Math.sin(this.elapsed * 0.8) * 0.25;
        if (this.chestOpened && this.chestAngle < 1.75) { this.chestAngle = Math.min(1.75, this.chestAngle + dt * 4.2); this.vLid.rotation.x = -this.chestAngle; }
        if (this.vGem && this.vGem.visible) { this.vGem.rotation.y += dt * 2.8; this.vGem.position.y = 1.9 + Math.sin(this.elapsed * 3.2) * 0.18; }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel); pt.vel.y -= dt * 0.16; pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const sl = this.slashes[i]; sl.t += dt * 3.2;
        if (sl.t >= 1) { this.fxGroup.remove(sl.mesh); this.slashes.splice(i, 1); continue; }
        sl.mesh.scale.setScalar(0.7 + sl.t * 0.8);
        sl.mesh.children.forEach((ch) => { ch.material.opacity = Math.max(0, 1 - sl.t); });
      }

      if (this.cineT > 0 && this.mode === 'dojo') {
        this.cineT -= dt;
        const a = (1.35 - this.cineT) * 2.2;
        this.camera.position.lerp(new THREE.Vector3(Math.sin(a) * 8, 4.4, Math.cos(a) * 8), dt * 6);
        this.camTarget.lerp(new THREE.Vector3(0.5, 1.9, 0), dt * 6);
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

  global.NinjaAudio = NinjaAudio;
  global.CyberNinjaWorld3D = CyberNinjaWorld3D;
})(window);
