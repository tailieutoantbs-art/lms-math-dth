/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 3 — KHỐI 7: HẢI TẶC BẦU TRỜI & BÁNH RĂNG 3D
 * Steampunk Sky-Airship Engine: Golden Sunset Clouds, Giant Clockwork Gears,
 * Hải Đăng & Thảo Vy 3D Rigs, Live 3D Airship Broadside Combat & Audio Synth
 * ============================================================================ */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. STEAMPUNK CANNON, STEAM-HISS & BRASS BELL AUDIO SYNTHESIZER
  // ==========================================================================
  class SteampunkAudio {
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
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(f, now);
      if (endF) o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol || 0.14, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + dur + 0.02);
    }

    noise(dur, vol, freq, delay) {
      const ctx = this.ensure(); if (!ctx) return;
      const now = ctx.currentTime + (delay || 0);
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq || 900, now);
      const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.2, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(ctx.destination);
      src.start(now);
    }

    playClick() { this.tone(540, 0.06, 'triangle', 0.09, 720); }
    playSteamHiss() { this.noise(0.22, 0.14, 3200, 0); }
    playCannon(isCrit) {
      // Deep brass cannon boom + metallic clang!
      this.tone(isCrit ? 170 : 140, 0.34, 'sawtooth', isCrit ? 0.24 : 0.18, 38);
      this.noise(0.32, isCrit ? 0.32 : 0.24, 520, 0);
      if (isCrit) {
        this.tone(784, 0.22, 'triangle', 0.14, 1175, 0.09);
        this.noise(0.18, 0.2, 2400, 0.12);
      }
    }
    playRepair() {
      this.tone(440, 0.14, 'sine', 0.12, 660);
      this.tone(660, 0.2, 'triangle', 0.14, 880, 0.07);
    }
    playBroadsideUlt() {
      this.noise(0.25, 0.18, 2800, 0);
      for (let i = 0; i < 6; i++) {
        this.tone(160 - i * 10, 0.25, 'sawtooth', 0.18, 42, 0.14 + i * 0.11);
        this.noise(0.24, 0.26, 600, 0.14 + i * 0.11);
      }
    }
    playHullHit() { this.tone(125, 0.35, 'sawtooth', 0.22, 36); this.noise(0.3, 0.25, 380, 0); }
    playShield() { this.tone(520, 0.18, 'square', 0.11, 780); this.noise(0.16, 0.14, 2600, 0.02); }
    playTick(u) { this.tone(u ? 980 : 620, 0.05, 'triangle', u ? 0.1 : 0.05); }
    playVictory() { [392, 493.88, 587.33, 783.99, 987.77].forEach((n, i) => this.tone(n, 0.36, 'triangle', 0.14, null, i * 0.095)); }
    playChestOpen() { [523, 659, 784, 1046, 1318].forEach((n, i) => this.tone(n, 0.32, 'sine', 0.14, null, i * 0.07)); }
    playDefeat() { [349, 311, 277, 233].forEach((n, i) => this.tone(n, 0.35, 'sawtooth', 0.11, n * 0.94, i * 0.14)); }
  }

  function sMat(color, metal, rough, emissive, emInt, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color, metalness: metal != null ? metal : 0.55, roughness: rough != null ? rough : 0.35,
      emissive: emissive || 0x000000, emissiveIntensity: emInt || 0
    }, extra || {}));
  }
  function gMat(color, op) {
    return new THREE.MeshBasicMaterial({ color, transparent: op != null && op < 1, opacity: op != null ? op : 1, side: THREE.DoubleSide });
  }

  // Helper: Procedural Brass Clockwork Gear Mesh!
  function buildGearMesh(radius, thickness, teeth, mat) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness * 0.7, 8, 28), mat);
    g.add(ring);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 1.4, 10), mat);
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.85, thickness * 0.65, thickness * 0.6), mat);
      spoke.rotation.z = (i / 4) * Math.PI;
      g.add(spoke);
    }
    const n = teeth || 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.22, radius * 0.26, thickness), mat);
      tooth.position.set(Math.cos(a) * (radius + radius * 0.14), Math.sin(a) * (radius + radius * 0.14), 0);
      tooth.rotation.z = a;
      g.add(tooth);
    }
    return g;
  }

  // ==========================================================================
  // 2. STEAMPUNK 3D HEROES (HẢI ĐĂNG & THẢO VY)
  // ==========================================================================
  function buildSteampunkHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group();
    const parts = {};
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    parts.bodyPivot = bodyPivot;

    const brass = sMat(0xd97706, 0.85, 0.22, 0xf59e0b, 0.22);
    const copper = sMat(0xb45309, 0.78, 0.28);
    const aether = sMat(0x22d3ee, 0.2, 0.1, 0x06b6d4, 1.35);

    const baseGear = buildGearMesh(0.92, 0.08, 10, brass);
    baseGear.rotation.x = Math.PI / 2;
    baseGear.position.y = 0.05;
    root.add(baseGear);
    parts.baseGear = baseGear;

    if (isMale) {
      // NAM: THUYỀN TRƯỞNG KHÔNG TẶC CƠ KHÍ — HẢI ĐĂNG
      const coatMat = sMat(0x7f1d1d, 0.25, 0.55, 0x991b1b, 0.12);
      const leather = sMat(0x451a03, 0.3, 0.65);
      const skin = sMat(0xf2c6a0, 0.05, 0.62);
      const hair = sMat(0x1c1917, 0.15, 0.55);

      const leftLeg = new THREE.Group(); leftLeg.position.set(-0.22, 0.92, 0);
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.9, 10), leather); ll.position.y = -0.45;
      leftLeg.add(ll);
      const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.22;
      bodyPivot.add(leftLeg, rightLeg);

      const torso = new THREE.Group(); torso.position.y = 1.48;
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 1.0, 8), coatMat); chest.scale.set(1.08, 1, 0.74);
      const straps = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 0.48), brass); straps.position.y = 0.12;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12), aether); core.rotation.x = Math.PI / 2; core.position.set(0, 0.14, 0.35);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.54), brass); belt.position.y = -0.42;
      torso.add(chest, straps, core, belt);
      bodyPivot.add(torso); parts.torso = torso;

      // Head + Brass Aviator Goggles + Captain Tricorne Hat (Tier 2+)
      const head = new THREE.Group(); head.position.set(0, 0.74, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), skin));
      const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hair); hCap.position.y = 0.05;
      head.add(hCap);
      // Iconic Brass Goggles on forehead!
      const gogL = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), brass); gogL.position.set(-0.11, 0.16, 0.28);
      const gogR = gogL.clone(); gogR.position.x = 0.11;
      const lensL = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), aether); lensL.position.set(-0.11, 0.16, 0.29);
      const lensR = lensL.clone(); lensR.position.x = 0.11;
      head.add(gogL, gogR, lensL, lensR);

      if (t >= 2) {
        // Sky-Captain Hat
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.08, 6), leather); brim.position.y = 0.28;
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.34, 6), coatMat); crown.position.y = 0.44;
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 5), brass); feather.position.set(0.3, 0.52, 0); feather.rotation.z = -0.45;
        head.add(brim, crown, feather);
      }
      torso.add(head);

      // Left Arm + Brass Hand-Cannon
      const leftArm = new THREE.Group(); leftArm.position.set(-0.64, 0.3, 0);
      const ls = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), brass);
      const la = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.76, 8), coatMat); la.position.y = -0.38;
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.68, 10), copper);
      cannon.rotation.x = Math.PI / 2; cannon.position.set(-0.08, -0.68, 0.32);
      leftArm.add(ls, la, cannon); torso.add(leftArm); parts.leftArm = leftArm;

      // Right Arm + Aether Steam Saber
      const rightArm = new THREE.Group(); rightArm.position.set(0.64, 0.3, 0);
      const rs = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), brass);
      const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.76, 8), coatMat); ra.position.y = -0.38;
      const saber = new THREE.Group(); saber.position.set(0.05, -0.74, 0.2); saber.rotation.x = Math.PI * 0.32;
      saber.add(
        new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.44, 8), leather),
        (() => { const gd = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 16, Math.PI), brass); gd.position.set(0, 0.15, 0.12); return gd; })(),
        (() => { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 0.06), t >= 3 ? brass : aether); bl.position.y = 1.05; return bl; })()
      );
      rightArm.add(rs, ra, saber); torso.add(rightArm); parts.rightArm = rightArm;

      if (t >= 3) {
        // Mechanical Brass Steam Wings!
        const wings = new THREE.Group(); wings.position.set(0, 0.2, -0.36);
        [-1, 1].forEach((s) => {
          for (let f = 0; f < 3; f++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1 - f * 0.2, 0.18, 0.06), f === 0 ? brass : copper);
            blade.position.set(s * (0.7 + f * 0.22), 0.3 - f * 0.26, -0.05);
            blade.rotation.z = s * (0.28 - f * 0.24);
            wings.add(blade);
          }
        });
        torso.add(wings); parts.wings = wings;
      }
      if (t >= 4) {
        const backGear = buildGearMesh(0.95, 0.08, 12, brass);
        backGear.position.set(0, 0.35, -0.48);
        torso.add(backGear); parts.halo = backGear;

        // Clockwork Brass Eagle Companion!
        const eagle = new THREE.Group();
        eagle.add(
          new THREE.Mesh(new THREE.OctahedronGeometry(0.22), brass),
          (() => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.26), copper); w.position.y = 0.08; return w; })()
        );
        eagle.position.set(-1.25, 2.35, 0.2);
        root.add(eagle); parts.pet = eagle;
      }
    } else {
      // NỮ: HOA TIÊU THIÊN VĂN — THẢO VY
      const ivory = sMat(0xfef3c7, 0.15, 0.42);
      const teal = sMat(0x0f766e, 0.4, 0.28, 0x14b8a6, 0.18);
      const skin = sMat(0xfde4d6, 0.04, 0.58);
      const hair = sMat(0x451a03, 0.25, 0.45);

      const leftLeg = new THREE.Group(); leftLeg.position.set(-0.16, 0.9, 0);
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.88, 10), ivory); ll.position.y = -0.44;
      leftLeg.add(ll);
      const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.16;
      bodyPivot.add(leftLeg, rightLeg);

      const torso = new THREE.Group(); torso.position.y = 1.46;
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.05, 16), teal); skirt.position.y = -0.56;
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.72, 12), ivory); bodice.position.y = 0.1;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 24), brass); collar.rotation.x = Math.PI / 2; collar.position.y = 0.36;
      const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), aether); brooch.position.set(0, 0.18, 0.31);
      torso.add(skirt, bodice, collar, brooch);
      bodyPivot.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.72, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 18), skin));
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), gMat(0x22d3ee, 1)); eL.position.set(-0.095, 0.02, 0.255);
      const eR = eL.clone(); eR.position.x = 0.095;
      const hTop = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), hair); hTop.position.y = 0.04;
      const hBack = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 12), hair); hBack.position.set(0, -0.34, -0.2); hBack.rotation.x = 0.24;
      // Chic Steampunk Navigator Cap!
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.18, 12), teal); cap.position.set(0.08, 0.32, 0); cap.rotation.z = -0.22;
      const capRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 20), brass); capRim.position.set(0.08, 0.24, 0); capRim.rotation.x = Math.PI / 2; capRim.rotation.y = -0.22;
      head.add(eL, eR, hTop, hBack, cap, capRim);
      torso.add(head);

      const leftArm = new THREE.Group(); leftArm.position.set(-0.44, 0.3, 0);
      const ls = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.66, 10), ivory); ls.position.y = -0.33; leftArm.add(ls);
      const rightArm = new THREE.Group(); rightArm.position.set(0.44, 0.3, 0);
      const rs = ls.clone(); rightArm.add(rs);
      torso.add(leftArm, rightArm); parts.leftArm = leftArm; parts.rightArm = rightArm;

      // Floating 3D Brass Celestial Astrolabe Compass!
      const compass = new THREE.Group(); compass.position.set(0.75, 0.22, 0.32);
      const c1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 24), brass);
      const c2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 24), aether); c2.rotation.x = Math.PI / 2;
      const cGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), aether);
      compass.add(c1, c2, cGem);
      torso.add(compass); parts.weaponSpin = compass;

      if (t >= 2) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.048, 6, 32, Math.PI * 1.25), aether);
        rib.position.set(0, 0.1, -0.1); rib.rotation.z = -0.45; torso.add(rib);
      }
      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.18, -0.28);
        [-1, 1].forEach((s) => {
          const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 0.05), brass);
          w1.position.set(s * 0.72, 0.25, 0); w1.rotation.z = s * 0.36;
          const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.05), aether);
          w2.position.set(s * 0.6, -0.15, 0); w2.rotation.z = -s * 0.22;
          wings.add(w1, w2);
        });
        torso.add(wings); parts.wings = wings;
      }
      if (t >= 4) {
        const halo = buildGearMesh(0.88, 0.06, 12, brass);
        halo.position.set(0, 0.42, -0.42); torso.add(halo); parts.halo = halo;
        // Clockwork Golden Owl Companion!
        const owl = new THREE.Group();
        owl.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), brass), (() => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.08), aether); e.position.set(0, 0.06, 0.19); return e; })());
        owl.position.set(1.22, 2.35, 0.2); root.add(owl); parts.pet = owl;
      }
    }

    root.userData = { gender, tier: t, parts };
    return root;
  }

  // ==========================================================================
  // 3. 3D STEAMPUNK SKY-AIRSHIP BUILDER (PLAYER & ENEMY DREADNOUGHT!)
  // ==========================================================================
  function buildAirship3D(isEnemy, accentHex) {
    const ship = new THREE.Group();
    const parts = {};
    const wood = sMat(isEnemy ? 0x27272a : 0x78350f, 0.25, 0.7);
    const trim = sMat(isEnemy ? 0xdc2626 : 0xf59e0b, 0.8, 0.22, isEnemy ? 0xef4444 : 0xfbbf24, 0.28);
    const balloonC = isEnemy ? 0x450a0a : (accentHex || 0x0f766e);
    const balloonM = sMat(balloonC, 0.2, 0.52, balloonC, 0.18);
    const aether = sMat(isEnemy ? 0xf97316 : 0x22d3ee, 0.2, 0.1, isEnemy ? 0xef4444 : 0x06b6d4, 1.3);

    // Hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.65), wood);
    hull.position.y = 0.5;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 4), trim);
    bow.rotation.z = isEnemy ? Math.PI / 2 : -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.position.set(isEnemy ? -2.2 : 2.2, 0.55, 0);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 1.75), trim);
    rail.position.y = 1.02;
    ship.add(hull, bow, rail);

    // Dirigible Balloon Overhead
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(1.55, 18, 14), balloonM);
    balloon.scale.set(1.75, 0.78, 0.85);
    balloon.position.set(0, 3.65, 0);
    const bBand = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 8, 24), trim);
    bBand.rotation.y = Math.PI / 2;
    bBand.position.set(0, 3.65, 0);
    ship.add(balloon, bBand);

    // Support cables
    [-1.1, 1.1].forEach((cx) => {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), trim);
      cable.position.set(cx, 2.1, 0);
      ship.add(cable);
    });

    // Twin Spinning Rear Propellers!
    const propGroup = new THREE.Group();
    propGroup.position.set(isEnemy ? 1.95 : -1.95, 0.65, 0);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.24), trim);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 1.4), trim);
    propGroup.add(blade1, blade2);
    ship.add(propGroup);
    parts.propeller = propGroup;

    // 3 Brass Broadside Cannons
    for (let i = -1; i <= 1; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.75, 8), trim);
      c.rotation.z = Math.PI / 2;
      c.position.set(isEnemy ? -1.4 : 1.4, 0.85, i * 0.55);
      ship.add(c);
    }

    // Glowing Aether Engine Orb
    const engine = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), aether);
    engine.position.set(isEnemy ? 1.7 : -1.7, 0.55, 0);
    ship.add(engine);

    // Enemy 3-Layer Brass Hull Armor Plates (visible shield bars!)
    if (isEnemy) {
      parts.armorRings = [];
      for (let k = 0; k < 3; k++) {
        const ar = new THREE.Mesh(new THREE.TorusGeometry(2.35 + k * 0.22, 0.06, 8, 28), gMat(0xfbbf24, 0.8));
        ar.position.y = 1.65;
        ar.rotation.y = Math.PI / 2 + k * 0.2;
        ship.add(ar);
        parts.armorRings.push(ar);
      }
    }

    ship.userData = { parts, isEnemy };
    return ship;
  }

  // ==========================================================================
  // 4. 8 STEAMPUNK SKY-ISLANDS (WORLD MAP)
  // ==========================================================================
  function buildSteampunkIsland3D(theme, idx) {
    const g = new THREE.Group();
    const brass = sMat(0xd97706, 0.82, 0.25, 0xf59e0b, 0.22);
    const copper = sMat(0x92400e, 0.72, 0.35);
    const rock = sMat(0x292524, 0.2, 0.82);
    const glow = sMat(theme.color || 0x22d3ee, 0.2, 0.1, theme.color || 0x22d3ee, 1.3);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.0, 8), rock); cone.rotation.x = Math.PI; cone.position.y = -1.5;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.2, 0.42, 8), copper); deck.position.y = 0.1;
    const gearBase = buildGearMesh(2.45, 0.12, 14, brass); gearBase.rotation.x = Math.PI / 2; gearBase.position.y = 0.32;
    g.add(cone, deck, gearBase);

    const lm = new THREE.Group(); lm.position.y = 0.35;
    if (theme.landmark === 'gears') {
      const g1 = buildGearMesh(1.15, 0.14, 12, brass); g1.position.set(-0.3, 1.5, 0);
      const g2 = buildGearMesh(0.75, 0.12, 10, glow); g2.position.set(0.95, 1.25, 0.2);
      lm.add(g1, g2);
    } else if (theme.landmark === 'airship') {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 2.2, 8), brass); mast.position.y = 1.1;
      const blimp = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 12), glow); blimp.scale.set(1.6, 0.75, 0.8); blimp.position.set(0.4, 2.3, 0);
      lm.add(mast, blimp);
    } else if (theme.landmark === 'scales') {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.0, 8), brass); post.position.y = 1.0;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), brass); bar.position.y = 2.0;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.18, 12), glow); pL.position.set(-1.1, 1.45, 0);
      const pR = pL.clone(); pR.position.x = 1.1;
      lm.add(post, bar, pL, pR);
    } else if (theme.landmark === 'prism') {
      const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 3), glow); pr.position.y = 1.1;
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.3, 3), new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true })); wire.position.y = 1.1;
      lm.add(pr, wire);
    } else {
      // Clockwork Compass / Furnace Tower
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.82, 2.1, 8), copper); tower.position.y = 1.05;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), glow); orb.position.y = 2.55;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), brass); ring.position.y = 2.55;
      lm.add(tower, orb, ring);
    }

    g.add(lm);
    g.userData = { idx, landmark: lm, gearBase, baseY: 0 };
    return g;
  }

  // ==========================================================================
  // 5. MAIN STEAMPUNK 3D DIRECTOR (SteampunkWorld3D)
  // ==========================================================================
  class SteampunkWorld3D {
    constructor(el) {
      this.el = el;
      this.mode = 'hero';
      this.clock = new THREE.Clock();
      this.elapsed = 0;

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.16;
      el.innerHTML = '';
      el.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x28140d);
      this.scene.fog = new THREE.FogExp2(0x3f1d11, 0.016);

      this.camera = new THREE.PerspectiveCamera(48, (el.clientWidth || window.innerWidth) / (el.clientHeight || window.innerHeight), 0.1, 220);
      this.camera.position.set(0, 3.0, 6.8);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.0, 6.8);
      this.camGoalLook = new THREE.Vector3(0, 1.5, 0);

      // Warm Amber Sunset + Cyan Aether Lighting
      this.scene.add(new THREE.AmbientLight(0xfde68a, 0.85));
      const sunset = new THREE.DirectionalLight(0xfdba74, 1.55);
      sunset.position.set(10, 12, 8);
      this.scene.add(sunset);
      const aetherLight = new THREE.PointLight(0x22d3ee, 2.0, 28);
      aetherLight.position.set(-5, 5, 4);
      this.scene.add(aetherLight);

      this.buildSunsetCloudsAndGears();

      this.heroStage = new THREE.Group();
      this.mapStage = new THREE.Group();
      this.airshipStage = new THREE.Group();
      this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.heroStage, this.mapStage, this.airshipStage, this.victoryStage, this.fxGroup);

      this.buildHeroDock();
      this.buildVictoryVault();

      this.particles = []; this.projectiles = []; this.islands = [];
      this.selectedIslandIdx = 0; this.onIslandClick = null;
      this.heroModel = null; this.playerShip = null; this.enemyShip = null; this.shipHero = null;
      this.playerRecoil = 0; this.enemyRecoil = 0;
      this.shakeT = 0; this.shakeM = 0; this.cineT = 0;
      this.heroYaw = 0; this.isDragging = false; this.lastX = 0;
      this.chestOpened = false; this.chestAngle = 0;
      this.raycaster = new THREE.Raycaster(); this.pointer = new THREE.Vector2();

      this.bindEvents();
      this.animate();
    }

    buildSunsetCloudsAndGears() {
      // Sea of warm amber sunset clouds below!
      this.clouds = [];
      const cloudM = sMat(0xf59e0b, 0.05, 0.85, 0xd97706, 0.22, { transparent: true, opacity: 0.72 });
      for (let i = 0; i < 24; i++) {
        const c = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 + Math.random() * 2.5), cloudM);
        c.scale.set(2.2, 0.65, 1.4);
        c.position.set((Math.random() - 0.5) * 95, -5.5 - Math.random() * 5, (Math.random() - 0.5) * 75);
        this.scene.add(c);
        this.clouds.push(c);
      }

      // Giant distant brass clockwork gears rotating in the sky!
      this.skyGears = [];
      const gM = sMat(0xb45309, 0.7, 0.35, 0x92400e, 0.25);
      for (let i = 0; i < 4; i++) {
        const gear = buildGearMesh(5.5 + i * 2.2, 0.35, 16, gM);
        gear.position.set((i - 1.5) * 18, 9 + (i % 2) * 5, -36 - i * 4);
        this.scene.add(gear);
        this.skyGears.push(gear);
      }
    }

    buildHeroDock() {
      const brass = sMat(0xd97706, 0.8, 0.25);
      const wood = sMat(0x78350f, 0.2, 0.75);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 0.42, 12), wood); ped.position.y = -0.2;
      const gRing = buildGearMesh(2.05, 0.1, 14, brass); gRing.rotation.x = Math.PI / 2; gRing.position.y = 0.02;
      this.heroStage.add(ped, gRing);
      this.heroPedGear = gRing;
    }

    buildVictoryVault() {
      const brass = sMat(0xf59e0b, 0.85, 0.18, 0xd97706, 0.35);
      const wood = sMat(0x78350f, 0.3, 0.6);
      const aether = sMat(0x22d3ee, 0.2, 0.08, 0x06b6d4, 1.6);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.7, 0.42, 12), brass); ped.position.y = -0.2;
      this.victoryStage.add(ped);

      const chest = new THREE.Group(); chest.position.y = 0.04;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 1.3), wood); base.position.y = 0.52;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.18, 1.36), brass); trim.position.y = 0.94;
      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 1.04, -0.65);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.02, 12, 1, false, 0, Math.PI), wood);
      lid.rotation.z = Math.PI / 2; lid.position.set(0, 0, 0.65);
      lidPivot.add(lid);

      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 7, 16, 1, true), gMat(0xfef08a, 0.45));
      beam.position.y = 3.9; beam.visible = false;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48), aether); gem.position.y = 1.9; gem.visible = false;
      chest.add(base, trim, lidPivot, beam, gem);
      this.vChest = chest; this.vLid = lidPivot; this.vBeam = beam; this.vGem = gem;
      this.victoryStage.add(chest);
    }

    setMode(m) {
      this.mode = m;
      this.heroStage.visible = m === 'hero';
      this.mapStage.visible = m === 'map';
      this.airshipStage.visible = m === 'airship';
      this.victoryStage.visible = m === 'victory';
      if (m === 'hero') { this.camGoalPos.set(0, 2.35, 6.2); this.camGoalLook.set(0, 1.55, 0); }
      else if (m === 'map') { this.focusIsland(this.selectedIslandIdx || 0); }
      else if (m === 'airship') { this.camGoalPos.set(0, 4.2, 12.6); this.camGoalLook.set(0, 2.0, 0); }
      else if (m === 'victory') {
        this.chestOpened = false; this.chestAngle = 0; this.vLid.rotation.x = 0;
        this.vBeam.visible = false; this.vGem.visible = false;
        this.camGoalPos.set(0, 2.8, 5.5); this.camGoalLook.set(0, 1.1, 0);
      }
    }

    setPreviewHero(gender, tier) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildSteampunkHero3D(gender, tier);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), 0xfbbf24, 24, 0.18);
    }

    triggerPreviewMove(isUlt) {
      this.spawnBurst(new THREE.Vector3(0, 1.7, 0.5), isUlt ? 0x22d3ee : 0xf59e0b, isUlt ? 48 : 22, 0.22);
      this.shake(isUlt ? 0.32 : 0.14, 0.3);
    }

    buildSkyMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.islands = [];
      const spacing = 6.8, span = (chapters.length - 1) * spacing;
      chapters.forEach((ch, idx) => {
        const isl = buildSteampunkIsland3D(ch.theme, idx);
        const x = idx * spacing - span / 2, z = Math.sin(idx * 1.15) * 2.5, y = Math.cos(idx * 0.9) * 0.65;
        isl.position.set(x, y, z); isl.userData.baseY = y; isl.userData.chapterIdx = idx;
        this.mapStage.add(isl); this.islands.push(isl);
        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2, nz = Math.sin((idx + 1) * 1.15) * 2.5, ny = Math.cos((idx + 1) * 0.9) * 0.65;
          const p1 = new THREE.Vector3(x, y + 0.3, z), p2 = new THREE.Vector3(nx, ny + 0.3, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y += 1.0;
          this.mapStage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, mid, p2), 20, 0.1, 6, false), gMat(0xfbbf24, 0.7)));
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
      this.camGoalPos.set(t.position.x, t.position.y + 4.8, t.position.z + 10.6);
      this.camGoalLook.set(t.position.x, t.position.y + 1.0, t.position.z);
    }

    setupAirshipBattle(gender, tier, accentHex) {
      while (this.airshipStage.children.length) this.airshipStage.remove(this.airshipStage.children[0]);
      this.playerShip = buildAirship3D(false, accentHex);
      this.playerShip.position.set(-4.3, 0.3, 0.3);
      this.airshipStage.add(this.playerShip);

      this.shipHero = buildSteampunkHero3D(gender, tier);
      this.shipHero.scale.setScalar(0.75);
      this.shipHero.position.set(1.0, 1.02, 0);
      this.shipHero.rotation.y = Math.PI * 0.48;
      this.playerShip.add(this.shipHero);

      this.enemyShip = buildAirship3D(true, accentHex);
      this.enemyShip.position.set(4.4, 0.5, -0.3);
      this.airshipStage.add(this.enemyShip);
    }

    setEnemyArmorCount(cnt) {
      if (!this.enemyShip) return;
      (this.enemyShip.userData.parts.armorRings || []).forEach((r, i) => { r.visible = i < cnt; });
    }

    fireBroadside(ammoKey, opts) {
      const o = opts || {};
      if (!this.playerShip || !this.enemyShip) return;
      const from = this.playerShip.position.clone().add(new THREE.Vector3(1.8, 1.0, 0));
      const to = this.enemyShip.position.clone().add(new THREE.Vector3(-0.5, 1.4, 0));
      const hex = o.ultimate ? 0xfbbf24 : (ammoKey === 'aether' ? 0x22d3ee : (ammoKey === 'repair' ? 0x10b981 : 0xf97316));

      this.playerRecoil = 1.0;
      if (o.ultimate) {
        this.cineT = 1.35;
        for (let i = 0; i < 7; i++) {
          setTimeout(() => {
            this.spawnProjectile(from.clone().add(new THREE.Vector3(0, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.4)), to.clone().add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5) * 1.2, 0)), i % 2 === 0 ? 0xfbbf24 : 0x22d3ee, 0.36);
          }, i * 95);
        }
        setTimeout(() => { this.enemyRecoil = 1.4; this.spawnBurst(to, 0xfbbf24, 75, 0.34); this.shake(0.45, 0.55); }, 320);
      } else {
        this.spawnProjectile(from, to, hex, o.crit ? 0.34 : 0.24);
        if (ammoKey === 'repair') this.spawnBurst(this.playerShip.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 0x10b981, 28, 0.2);
        setTimeout(() => {
          this.enemyRecoil = o.crit ? 1.2 : 0.7;
          this.spawnBurst(to, hex, o.crit ? 52 : 28, o.crit ? 0.28 : 0.2);
          this.shake(o.crit ? 0.32 : 0.14, 0.26);
        }, 190);
      }
    }

    fireEnemyCannon(blocked) {
      if (!this.playerShip || !this.enemyShip) return;
      const from = this.enemyShip.position.clone().add(new THREE.Vector3(-1.8, 1.0, 0));
      const to = this.playerShip.position.clone().add(new THREE.Vector3(0.4, 1.2, 0));
      this.enemyRecoil = 0.8;
      this.spawnProjectile(from, to, 0xef4444, 0.28);
      setTimeout(() => {
        if (blocked) {
          this.spawnBurst(to, 0x22d3ee, 34, 0.22);
        } else {
          this.playerRecoil = 1.3;
          this.spawnBurst(to, 0xef4444, 38, 0.24);
          this.shake(0.35, 0.36);
        }
      }, 210);
    }

    openVictoryChest() {
      if (this.chestOpened) return;
      this.chestOpened = true; this.vBeam.visible = true; this.vGem.visible = true;
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), 0xfbbf24, 70, 0.3);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), 0x22d3ee, 40, 0.25);
      this.shake(0.22, 0.3);
    }

    spawnBurst(origin, hex, count, speed) {
      const geo = new THREE.DodecahedronGeometry(0.12);
      const mat = gMat(hex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).normalize().multiplyScalar((0.45 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m); this.particles.push({ mesh: m, vel: v, life: 0.6 + Math.random() * 0.45 });
      }
    }

    spawnProjectile(from, to, hex, r) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r || 0.24, 10, 10), sMat(hex, 0.3, 0.1, hex, 1.5));
      m.position.copy(from); this.fxGroup.add(m);
      this.projectiles.push({ mesh: m, from: from.clone(), to: to.clone(), t: 0, color: hex });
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
      p.bodyPivot.position.y = Math.sin(t * 2.5) * 0.06;
      if (p.baseGear) p.baseGear.rotation.z += dt * 0.55;
      if (p.weaponSpin) p.weaponSpin.rotation.y += dt * 2.4;
      if (p.halo) p.halo.rotation.z -= dt * 0.7;
      if (p.pet) { p.pet.position.y = 2.3 + Math.sin(t * 3.4) * 0.22; p.pet.rotation.y = Math.sin(t * 1.4) * 0.4; }
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      this.clouds.forEach((c, i) => { c.position.x -= dt * (0.6 + (i % 3) * 0.35); if (c.position.x < -50) c.position.x = 50; });
      this.skyGears.forEach((g, i) => { g.rotation.z += dt * (i % 2 === 0 ? 0.14 : -0.11); });

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.34;
        this.heroModel.rotation.y = this.heroYaw;
        this.animateHero(this.heroModel, dt);
        if (this.heroPedGear) this.heroPedGear.rotation.z -= dt * 0.4;
      } else if (this.mode === 'map') {
        this.islands.forEach((isl, idx) => {
          isl.position.y = isl.userData.baseY + Math.sin(this.elapsed * 1.4 + idx) * 0.22;
          if (isl.userData.gearBase) isl.userData.gearBase.rotation.z += dt * 0.35;
          if (isl.userData.landmark) isl.userData.landmark.rotation.y += dt * 0.38;
          const s = idx === this.selectedIslandIdx ? 1.12 : 0.96;
          isl.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'airship') {
        if (this.playerShip) {
          this.playerShip.position.y = 0.3 + Math.sin(this.elapsed * 1.9) * 0.28;
          this.playerShip.userData.parts.propeller.rotation.x += dt * 12;
          if (this.playerRecoil > 0) {
            this.playerRecoil = Math.max(0, this.playerRecoil - dt * 3.2);
            this.playerShip.rotation.z = Math.sin(this.playerRecoil * Math.PI) * 0.16;
          } else this.playerShip.rotation.z = Math.sin(this.elapsed * 1.5) * 0.03;
          this.animateHero(this.shipHero, dt);
        }
        if (this.enemyShip) {
          this.enemyShip.position.y = 0.5 + Math.cos(this.elapsed * 1.7) * 0.3;
          this.enemyShip.userData.parts.propeller.rotation.x -= dt * 10;
          (this.enemyShip.userData.parts.armorRings || []).forEach((r, idx) => { if (r.visible) r.rotation.x += dt * (1.2 + idx * 0.3); });
          if (this.enemyRecoil > 0) {
            this.enemyRecoil = Math.max(0, this.enemyRecoil - dt * 3.0);
            this.enemyShip.rotation.z = -Math.sin(this.enemyRecoil * Math.PI) * 0.22;
          } else this.enemyShip.rotation.z = Math.cos(this.elapsed * 1.4) * 0.03;
        }
      } else if (this.mode === 'victory' && this.vChest) {
        this.vChest.rotation.y = Math.sin(this.elapsed * 0.8) * 0.25;
        if (this.chestOpened && this.chestAngle < 1.75) { this.chestAngle = Math.min(1.75, this.chestAngle + dt * 4.2); this.vLid.rotation.x = -this.chestAngle; }
        if (this.vGem && this.vGem.visible) { this.vGem.rotation.y += dt * 2.5; this.vGem.position.y = 1.9 + Math.sin(this.elapsed * 3.2) * 0.18; }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel); pt.vel.y -= dt * 0.18; pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i]; pr.t += dt * 4.6;
        if (pr.t >= 1) { this.spawnBurst(pr.to, pr.color, 18, 0.2); this.fxGroup.remove(pr.mesh); this.projectiles.splice(i, 1); continue; }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t);
        pr.mesh.position.y += Math.sin(pr.t * Math.PI) * 1.65;
      }

      if (this.cineT > 0 && this.mode === 'airship') {
        this.cineT -= dt;
        const a = (1.35 - this.cineT) * 2.0;
        this.camera.position.lerp(new THREE.Vector3(Math.sin(a) * 10, 5.2, Math.cos(a) * 10), dt * 5);
        this.camTarget.lerp(new THREE.Vector3(0.5, 2.0, 0), dt * 5);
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

  global.SteampunkAudio = SteampunkAudio;
  global.SteampunkWorld3D = SteampunkWorld3D;
})(window);
