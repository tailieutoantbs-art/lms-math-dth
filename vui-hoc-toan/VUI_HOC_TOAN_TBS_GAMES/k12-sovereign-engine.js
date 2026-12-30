/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 8 — KHỐI 12: THỢ SĂN HẠNG S & VƯƠNG MIỆN THỦ KHOA 3D
 * Solo Leveling / Dark-Gold AAA Mythic Engine: Obsidian-Gold Monarch Dungeon,
 * ARISE! Summoned 3D Spirit Army (0-3 Guardians), 4-Layer Monarch Seal (TF),
 * Boss Phase 2 Enrage, Hoàng Nam (Chiến Thần Hắc Kim) & Phương Uyên (Nữ Hoàng Tinh Tú)
 * ============================================================================ */
(function (global) {
  'use strict';

  class SovereignAudio {
    constructor() { this.ctx = null; this.muted = false; }
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; this.ctx = new AC(); }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    toggleMute() { this.muted = !this.muted; return this.muted; }
    tone(f, d, type, vol, endF, delay) {
      const ctx = this.ensure(); if (!ctx) return;
      const now = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sawtooth'; o.frequency.setValueAtTime(f, now);
      if (endF) o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), now + d);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol || 0.13, now + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + d + 0.02);
    }
    playClick() { this.tone(660, 0.055, 'triangle', 0.08, 990); }
    playMonarchStrike(spirits) {
      this.tone(240, 0.22, 'sawtooth', 0.16, 720);
      for (let i = 0; i < (spirits || 0); i++) {
        this.tone(480 + i * 160, 0.16, 'triangle', 0.11, 1280 + i * 180, 0.07 + i * 0.06);
      }
    }
    playArise() {
      // Deep Resonant "ARISE!" Monarch Chord
      [110, 164.8, 220, 329.6, 440, 659.25].forEach((n, i) => this.tone(n, 0.48, i < 2 ? 'sawtooth' : 'triangle', 0.12, n * 1.06, i * 0.05));
    }
    playEnrage() { this.tone(130, 0.55, 'sawtooth', 0.18, 65); this.tone(260, 0.45, 'square', 0.12, 110, 0.1); }
    playUltimate() {
      this.tone(110, 0.55, 'sawtooth', 0.18, 880);
      [440, 554.37, 659.25, 880, 1108.7, 1318.5].forEach((n, i) => this.tone(n, 0.34, 'triangle', 0.14, n * 1.12, 0.15 + i * 0.065));
    }
    playShield() { this.tone(520, 0.2, 'sine', 0.14, 1040); }
    playHitTaken() { this.tone(150, 0.32, 'sawtooth', 0.2, 42); }
    playTick(u) { this.tone(u ? 1020 : 640, 0.05, 'square', u ? 0.1 : 0.05); }
    playVictory() { [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98].forEach((n, i) => this.tone(n, 0.42, 'triangle', 0.14, null, i * 0.085)); }
    playDefeat() { [293, 261, 220, 174].forEach((n, i) => this.tone(n, 0.4, 'sawtooth', 0.12, n * 0.92, i * 0.15)); }
  }

  function mMat(c, m, r, e, ei) {
    return new THREE.MeshStandardMaterial({ color: c, metalness: m != null ? m : 0.72, roughness: r != null ? r : 0.22, emissive: e || 0, emissiveIntensity: ei || 0 });
  }
  function gMat(c, op) {
    return new THREE.MeshBasicMaterial({ color: c, transparent: op != null && op < 1, opacity: op != null ? op : 1, side: THREE.DoubleSide });
  }

  // S-RANK SOVEREIGN HEROES (HOÀNG NAM & PHƯƠNG UYÊN)
  function buildSovereignHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group(), parts = {}, bp = new THREE.Group();
    root.add(bp); parts.bp = bp;

    const obsidian = mMat(0x111018, 0.78, 0.25);
    const gold = mMat(0xfbbf24, 0.88, 0.14, 0xf59e0b, 0.55);
    const violet = mMat(0x9333ea, 0.25, 0.1, 0xa855f7, 1.55);
    const royalBlue = mMat(0x1e1b4b, 0.65, 0.28);
    const skin = mMat(0xf6d0b6, 0.04, 0.58);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 32), gMat(isMale ? 0xa855f7 : 0xfbbf24, 0.88));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; root.add(ring); parts.baseRing = ring;

    if (isMale) {
      // NAM: CHIẾN THẦN HẮC KIM — HOÀNG NAM
      const ll = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.94, 0.32), obsidian); ll.position.set(-0.22, 0.47, 0);
      const rl = ll.clone(); rl.position.x = 0.22; bp.add(ll, rl);

      const torso = new THREE.Group(); torso.position.y = 1.5;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.04, 0.56), obsidian);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 0.6), t >= 2 ? gold : mMat(0x312e81, 0.7, 0.25)); goldTrim.position.y = 0.16;
      const monarchCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), violet); monarchCore.position.set(0, 0.18, 0.32);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.38, 0.06), obsidian); cape.position.set(0, -0.18, -0.34); cape.rotation.x = 0.12;
      torso.add(chest, goldTrim, monarchCore, cape); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.8, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 14), skin));
      const hair = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.46, 8), obsidian); hair.position.set(0, 0.24, -0.02);
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.08), violet); eyes.position.set(0, 0.05, 0.27);
      head.add(hair, eyes);
      if (t >= 2) {
        const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 8, 20), gold); circlet.rotation.x = Math.PI / 2; circlet.position.y = 0.18;
        head.add(circlet);
      }
      torso.add(head);

      const la = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.8, 0.24), obsidian); la.position.set(-0.62, -0.04, 0.06); torso.add(la);
      const ra = new THREE.Group(); ra.position.set(0.62, 0.28, 0);
      ra.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.8, 0.24), obsidian));
      // Obsidian-Gold Dragon Greatsword
      const sword = new THREE.Group(); sword.position.set(0.08, -0.34, 0.4); sword.rotation.x = 0.42;
      sword.add(
        new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8), gold),
        (() => { const g = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.14), gold); g.position.y = 0.2; return g; })(),
        (() => { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 0.07), obsidian); bl.position.y = 1.15; return bl; })(),
        (() => { const eg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.03), t >= 3 ? gold : violet); eg.position.y = 1.15; return eg; })()
      );
      ra.add(sword); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.24, -0.38);
        [-1, 1].forEach((s) => {
          const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.32, 0.05), violet); w1.position.set(s * 0.88, 0.3, 0); w1.rotation.z = s * 0.38;
          const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.2, 0.06), gold); w2.position.set(s * 0.72, -0.05, 0); w2.rotation.z = s * 0.18;
          wings.add(w1, w2);
        });
        torso.add(wings);
      }
      if (t >= 4) {
        // Shadow Dragon Companion
        const drg = new THREE.Group();
        drg.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.26), violet), new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20), gold));
        [-1, 1].forEach((s) => {
          const wg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.04), obsidian); wg.position.set(s * 0.36, 0.08, 0); wg.rotation.z = s * 0.42; drg.add(wg);
        });
        drg.position.set(-1.35, 2.45, 0.2); root.add(drg); parts.pet = drg;
      }
    } else {
      // NỮ: NỮ HOÀNG TINH TÚ TỐI THƯỢNG — PHƯƠNG UYÊN
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.88, 10), gold); ll.position.set(-0.16, 0.45, 0);
      const rl = ll.clone(); rl.position.x = 0.16; bp.add(ll, rl);

      const torso = new THREE.Group(); torso.position.y = 1.48;
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.27, 0.88, 14), obsidian);
      const goldBust = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 8, 22), gold); goldBust.rotation.x = Math.PI / 2; goldBust.position.y = 0.2;
      const gown = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.96, 16), t >= 2 ? royalBlue : obsidian); gown.position.y = -0.56;
      const hem = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 24), gold); hem.rotation.x = Math.PI / 2; hem.position.y = -1.0;
      torso.add(bodice, goldBust, gown, hem); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.74, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 16), skin));
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.7), obsidian); hair.position.y = 0.04;
      const longH = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.25, 10), obsidian); longH.position.set(0, -0.38, -0.28); longH.rotation.x = 0.32;
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 20), gold); crown.rotation.x = Math.PI / 2.2; crown.position.y = 0.3;
      const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), violet); crownGem.position.set(0, 0.38, 0.22);
      head.add(hair, longH, crown, crownGem); torso.add(head);

      const ra = new THREE.Group(); ra.position.set(0.48, 0.24, 0);
      ra.add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.68, 8), obsidian));
      // Sovereign Starlight Scepter
      const scepter = new THREE.Group(); scepter.position.set(0.12, -0.1, 0.22);
      scepter.add(
        new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.1, 8), gold),
        (() => { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), gold); gem.position.y = 1.24; return gem; })(),
        (() => { const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 22), violet); halo.position.y = 1.24; return halo; })()
      );
      ra.add(scepter); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.24, -0.3);
        [-1, 1].forEach((s) => {
          const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.36, 0.04), gold); w1.position.set(s * 0.92, 0.3, 0); w1.rotation.z = s * 0.38;
          const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 0.04), violet); w2.position.set(s * 0.72, -0.06, 0); w2.rotation.z = s * 0.16;
          wings.add(w1, w2);
        });
        torso.add(wings);
      }
      if (t >= 4) {
        const seraph = new THREE.Group();
        seraph.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22), gold), new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 8, 20), violet));
        seraph.position.set(1.32, 2.45, 0.2); root.add(seraph); parts.pet = seraph;
      }
    }
    root.userData = { gender, tier: t, parts };
    return root;
  }

  class SovereignWorld3D {
    constructor(el) {
      this.el = el; this.mode = 'hero'; this.clock = new THREE.Clock(); this.elapsed = 0;
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      el.innerHTML = ''; el.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x09070d);
      this.scene.fog = new THREE.FogExp2(0x120a1f, 0.014);
      this.camera = new THREE.PerspectiveCamera(48, (el.clientWidth || window.innerWidth) / (el.clientHeight || window.innerHeight), 0.1, 240);
      this.camera.position.set(0, 3.0, 6.8);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.0, 6.8);
      this.camGoalLook = new THREE.Vector3(0, 1.5, 0);

      this.scene.add(new THREE.AmbientLight(0xe9d5ff, 0.72));
      const goldL = new THREE.DirectionalLight(0xfef3c7, 1.55); goldL.position.set(8, 16, 10); this.scene.add(goldL);
      const vioL = new THREE.PointLight(0xa855f7, 2.6, 36); vioL.position.set(-6, 5, 4); this.scene.add(vioL);

      this.bgGroup = new THREE.Group();
      this.heroStage = new THREE.Group(); this.mapStage = new THREE.Group();
      this.arenaStage = new THREE.Group(); this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.bgGroup, this.heroStage, this.mapStage, this.arenaStage, this.victoryStage, this.fxGroup);

      this.buildBackdrop();
      this.buildStages();

      this.particles = []; this.projectiles = []; this.gates = []; this.sealRings = [];
      if (!Array.isArray(this.spirits)) this.spirits = [];
      this.selectedGateIdx = 0; this.onGateClick = null;
      this.heroModel = null; this.arenaHero = null; this.arenaBoss = null;
      this.bossEnraged = false; this.spiritCount = 0;
      this.shakeT = 0; this.shakeM = 0; this.cineT = 0;
      this.heroYaw = 0; this.isDragging = false; this.lastX = 0;
      this.raycaster = new THREE.Raycaster(); this.pointer = new THREE.Vector2();

      this.bindEvents(); this.animate();
    }

    buildBackdrop() {
      // Giant Monarch Gate Arch + Obsidian Pillars + Rising Gold-Violet Embers
      const arch = new THREE.Mesh(new THREE.TorusGeometry(13, 0.65, 10, 40, Math.PI), mMat(0x1e162e, 0.75, 0.25, 0xa855f7, 0.6));
      arch.position.set(0, 0, -24); this.bgGroup.add(arch);
      const portal = new THREE.Mesh(new THREE.CircleGeometry(12.2, 32, 0, Math.PI), gMat(0x7e22ce, 0.16));
      portal.position.set(0, 0, -24.2); this.bgGroup.add(portal);

      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 15, 1.4), mMat(0x14101d, 0.7, 0.3));
        p.position.set(i * 6.5, 6, -18 - Math.abs(i) * 2);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.6), mMat(0xfbbf24, 0.85, 0.15, 0xf59e0b, 0.6));
        cap.position.set(i * 6.5, 13.6, -18 - Math.abs(i) * 2);
        this.bgGroup.add(p, cap);
      }

      const pts = [];
      for (let i = 0; i < 280; i++) pts.push((Math.random() - 0.5) * 65, Math.random() * 24 - 2, (Math.random() - 0.5) * 45 - 8);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      this.embers = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.2, transparent: true, opacity: 0.8 }));
      this.bgGroup.add(this.embers);
    }

    buildStages() {
      // Hero Stage Obsidian-Gold Altar
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.42, 8), mMat(0x14101f, 0.75, 0.25)); pad.position.y = -0.21;
      const rim = new THREE.Mesh(new THREE.RingGeometry(2.22, 2.42, 8), gMat(0xfbbf24, 0.92)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.02;
      this.heroStage.add(pad, rim); this.heroRim = rim;

      // Arena Stage: Sovereign Dungeon Temple Floor
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 11.8, 0.55, 8), mMat(0x120d1d, 0.7, 0.3)); floor.position.y = -0.3;
      const goldRing = new THREE.Mesh(new THREE.RingGeometry(11.6, 12.1, 32), gMat(0xfbbf24, 0.85)); goldRing.rotation.x = -Math.PI / 2; goldRing.position.y = 0.02;
      const runeRing = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.5, 8), gMat(0xa855f7, 0.65)); runeRing.rotation.x = -Math.PI / 2; runeRing.position.y = 0.03;
      this.arenaStage.add(floor, goldRing, runeRing);

      // 3 Summoned Shadow-Gold Spirit Guardians ("ARISE / TRỖI DẬY!")
      this.spirits = [];
      const offsets = [[-5.1, 1.9, -1.5], [-4.8, 2.3, 2.0], [-5.8, 2.7, 0.3]];
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Group();
        sp.add(
          new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.15, 6), mMat(0x1e1038, 0.5, 0.2, 0xa855f7, 1.3)),
          (() => { const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), mMat(0xfbbf24, 0.3, 0.1, 0xfbbf24, 1.4)); h.position.y = 0.72; return h; })(),
          (() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 18), gMat(0xa855f7, 0.9)); r.rotation.x = Math.PI / 2; r.position.y = 0.2; return r; })()
        );
        sp.position.set(offsets[i][0], offsets[i][1], offsets[i][2]);
        sp.userData = { baseY: offsets[i][1] };
        sp.visible = false;
        this.arenaStage.add(sp);
        this.spirits.push(sp);
      }

      // Victory Stage: Giant Floating Sovereign Golden Crown!
      const vPad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.42, 8), mMat(0x14101f, 0.75, 0.25)); vPad.position.y = -0.21;
      const crown = new THREE.Group(); crown.position.set(0, 1.65, -0.3);
      crown.add(
        new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 0.55, 8, 1, true), mMat(0xfbbf24, 0.9, 0.12, 0xf59e0b, 0.6)),
        (() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.07, 8, 32), gMat(0xa855f7, 0.9)); r.rotation.x = Math.PI / 2; return r; })()
      );
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.65, 5), mMat(0xfbbf24, 0.9, 0.12, 0xfbbf24, 0.7));
        spike.position.set(Math.cos(ang) * 1.02, 0.52, Math.sin(ang) * 1.02);
        crown.add(spike);
      }
      this.vCrown = crown;
      this.victoryStage.add(vPad, crown);
    }

    setMode(m) {
      this.mode = m;
      this.heroStage.visible = m === 'hero'; this.mapStage.visible = m === 'map';
      this.arenaStage.visible = m === 'arena'; this.victoryStage.visible = m === 'victory';
      if (m === 'hero') { this.camGoalPos.set(0, 2.4, 6.2); this.camGoalLook.set(0, 1.55, 0); }
      else if (m === 'map') { this.focusGate(this.selectedGateIdx || 0); }
      else if (m === 'arena') { this.camGoalPos.set(0, 4.5, 11.6); this.camGoalLook.set(0, 1.65, 0); }
      else if (m === 'victory') { this.camGoalPos.set(0, 2.9, 6.2); this.camGoalLook.set(0, 1.5, -0.2); }
    }

    setPreviewHero(g, t) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildSovereignHero3D(g, t);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), g === 'female' ? 0xfbbf24 : 0xa855f7, 26, 0.18);
    }
    triggerPreviewMove(isUlt) {
      this.spawnBurst(new THREE.Vector3(0, 1.5, 1.2), isUlt ? 0xfbbf24 : 0xa855f7, isUlt ? 54 : 24, 0.25);
      this.shake(isUlt ? 0.34 : 0.15, 0.28);
    }

    buildDungeonMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.gates = [];
      const spacing = 7.6, span = (chapters.length - 1) * spacing;
      chapters.forEach((ch, idx) => {
        const gt = new THREE.Group();
        const col = ch.theme.color || 0xfbbf24;
        gt.add(
          new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.2, 0.55, 8), mMat(0x161124, 0.72, 0.28)),
          (() => { const a = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.22, 8, 28, Math.PI), mMat(0xfbbf24, 0.85, 0.15, col, 0.65)); a.position.y = 0.28; return a; })(),
          (() => { const p = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24, 0, Math.PI), gMat(col, 0.52)); p.position.y = 0.28; return p; })(),
          (() => { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), mMat(0xfbbf24, 0.3, 0.1, 0xfbbf24, 1.4)); gem.position.y = 2.6; return gem; })()
        );
        const x = idx * spacing - span / 2, z = Math.sin(idx * 1.15) * 2.2, y = Math.cos(idx * 0.85) * 0.5;
        gt.position.set(x, y, z); gt.userData = { baseY: y, chapterIdx: idx };
        this.mapStage.add(gt); this.gates.push(gt);
        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2, nz = Math.sin((idx + 1) * 1.15) * 2.2, ny = Math.cos((idx + 1) * 0.85) * 0.5;
          const p1 = new THREE.Vector3(x, y + 0.3, z), p2 = new THREE.Vector3(nx, ny + 0.3, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y += 1.0;
          this.mapStage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, mid, p2), 20, 0.09, 6, false), gMat(0xfbbf24, 0.78)));
        }
      });
      this.selectedGateIdx = Math.min(this.selectedGateIdx, Math.max(0, chapters.length - 1));
      if (this.mode === 'map') this.focusGate(this.selectedGateIdx);
    }

    focusGate(idx) {
      if (!this.gates.length) return;
      const s = Math.max(0, Math.min(this.gates.length - 1, idx));
      this.selectedGateIdx = s; const t = this.gates[s];
      this.camGoalPos.set(t.position.x, t.position.y + 4.4, t.position.z + 10.6);
      this.camGoalLook.set(t.position.x, t.position.y + 1.2, t.position.z);
    }

    setupArena(gender, tier, accentHex, isBoss) {
      if (this.arenaHero) this.arenaStage.remove(this.arenaHero);
      if (this.arenaBoss) this.arenaStage.remove(this.arenaBoss);

      this.arenaHero = buildSovereignHero3D(gender, tier);
      this.arenaHero.position.set(-3.4, 0, 0.4);
      this.arenaHero.rotation.y = Math.PI * 0.45;
      this.arenaStage.add(this.arenaHero);

      // Dark-Gold Monarch Raid Boss + 4-Layer Seal Rings
      const boss = new THREE.Group();
      const s = isBoss ? 1.48 : 1.15;
      const col = accentHex || 0xf43f5e;
      const bodyMat = mMat(0x1a1025, 0.75, 0.25, col, 0.45);
      boss.add(
        (() => { const b = new THREE.Mesh(new THREE.OctahedronGeometry(1.05), bodyMat); b.position.y = 2.0; return b; })(),
        (() => { const cr = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.09, 8, 16), mMat(0xfbbf24, 0.85, 0.15, 0xfbbf24, 0.8)); cr.rotation.x = Math.PI / 2; cr.position.y = 3.0; return cr; })(),
        (() => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), mMat(col, 0.2, 0.1, col, 1.7)); eye.position.set(0, 2.0, 0.72); return eye; })()
      );
      this.sealRings = [];
      const rCols = [0xfbbf24, 0xa855f7, 0x38bdf8, 0xf43f5e];
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.45 + i * 0.24, 0.06, 8, 28), gMat(rCols[i], 0.88));
        r.position.y = 2.0; r.rotation.x = i * 0.6; r.rotation.y = i * 0.8; r.visible = false;
        boss.add(r); this.sealRings.push(r);
      }
      boss.scale.setScalar(s);
      boss.userData = { baseScale: s, bodyMat };
      boss.position.set(3.5, 0, -0.2);
      boss.rotation.y = -Math.PI * 0.45;
      this.arenaBoss = boss;
      this.arenaStage.add(boss);
      this.bossEnraged = false;
      this.setSpiritCount(0);
    }

    setSealRings(count) { this.sealRings.forEach((r, idx) => { r.visible = idx < count; }); }
    setSpiritCount(count) {
      this.spiritCount = Math.max(0, Math.min(3, count || 0));
      this.spirits.forEach((sp, idx) => {
        const wasVis = sp.visible;
        sp.visible = idx < this.spiritCount;
        if (sp.visible && !wasVis) this.spawnBurst(sp.position, 0xa855f7, 26, 0.22);
      });
    }
    setBossEnraged(enraged) {
      this.bossEnraged = !!enraged;
      if (this.arenaBoss) {
        const sc = this.arenaBoss.userData.baseScale * (enraged ? 1.18 : 1.0);
        this.arenaBoss.scale.setScalar(sc);
        if (enraged) {
          this.arenaBoss.userData.bodyMat.emissive.setHex(0xef4444);
          this.arenaBoss.userData.bodyMat.emissiveIntensity = 1.25;
          this.spawnBurst(this.arenaBoss.position.clone().add(new THREE.Vector3(0, 2, 0)), 0xef4444, 55, 0.3);
          this.shake(0.35, 0.45);
        }
      }
    }

    fireSovereignStrike(opts) {
      const o = opts || {};
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaHero.position.clone().add(new THREE.Vector3(0.6, 1.65, 0));
      const to = this.arenaBoss.position.clone().add(new THREE.Vector3(0, 2.0, 0));
      const col = o.ultimate ? 0xfbbf24 : 0xa855f7;
      if (o.ultimate) {
        this.cineT = 1.45;
        for (let i = 0; i < 6; i++) {
          this.spawnProjectile(from.clone().add(new THREE.Vector3(0, (i - 2.5) * 0.35, 0)), to, i % 2 === 0 ? 0xfbbf24 : 0xa855f7, 0.36);
        }
        setTimeout(() => { this.spawnBurst(to, 0xfbbf24, 90, 0.38); this.shake(0.48, 0.58); }, 240);
      } else {
        this.spawnProjectile(from, to, col, 0.28);
        // Summoned Spirit Army fires synchronized follow-up bolts!
        for (let i = 0; i < this.spiritCount; i++) {
          const sp = this.spirits && this.spirits[i];
          if (!sp) continue;
          const spPos = sp.position.clone();
          setTimeout(() => this.spawnProjectile(spPos, to, 0xfbbf24, 0.18), 70 + i * 75);
        }
        setTimeout(() => { this.spawnBurst(to, col, 40 + this.spiritCount * 14, 0.26); this.shake(0.2, 0.26); }, 150);
      }
    }

    fireBossCounter(blocked) {
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaBoss.position.clone().add(new THREE.Vector3(-0.6, 2.0, 0));
      const to = this.arenaHero.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.spawnProjectile(from, to, 0xef4444, 0.28);
      setTimeout(() => { this.spawnBurst(to, blocked ? 0xfbbf24 : 0xef4444, 38, 0.24); this.shake(blocked ? 0.14 : 0.38, 0.34); }, 180);
    }

    spawnBurst(origin, hex, count, speed) {
      const geo = new THREE.OctahedronGeometry(0.13), mat = gMat(hex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.08, Math.random() - 0.5).normalize().multiplyScalar((0.4 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m); this.particles.push({ mesh: m, vel: v, life: 0.65 + Math.random() * 0.4 });
      }
    }
    spawnProjectile(from, to, hex, r) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(r || 0.24), mMat(hex, 0.2, 0.1, hex, 1.75));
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
        if (this.mode === 'map' && this.gates.length) {
          const rect = dom.getBoundingClientRect();
          this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const hits = this.raycaster.intersectObjects(this.gates, true);
          if (hits.length) {
            let obj = hits[0].object; while (obj && obj.parent && obj.parent !== this.mapStage) obj = obj.parent;
            if (obj && typeof obj.userData.chapterIdx === 'number') { this.focusGate(obj.userData.chapterIdx); if (this.onGateClick) this.onGateClick(obj.userData.chapterIdx); }
          }
        }
      });
      window.addEventListener('pointermove', (e) => { if (!this.isDragging) return; const dx = e.clientX - this.lastX; this.lastX = e.clientX; if (this.mode === 'hero') this.heroYaw += dx * 0.013; });
      window.addEventListener('pointerup', () => { this.isDragging = false; });
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05); this.elapsed += dt;

      if (this.embers) this.embers.rotation.y += dt * 0.03;

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.34;
        this.heroModel.rotation.y = this.heroYaw;
        this.heroModel.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.5) * 0.07;
        if (this.heroModel.userData.parts.pet) this.heroModel.userData.parts.pet.position.y = 2.45 + Math.sin(this.elapsed * 3.5) * 0.16;
        if (this.heroRim) this.heroRim.rotation.z -= dt * 0.35;
      } else if (this.mode === 'map') {
        this.gates.forEach((gt, idx) => {
          gt.position.y = gt.userData.baseY + Math.sin(this.elapsed * 1.4 + idx) * 0.22;
          const s = idx === this.selectedGateIdx ? 1.14 : 0.94; gt.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'arena') {
        if (this.arenaHero) this.arenaHero.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.6) * 0.06;
        if (this.arenaBoss) this.arenaBoss.rotation.y -= dt * (this.bossEnraged ? 1.1 : 0.4);
        this.sealRings.forEach((r, i) => { if (r.visible) { r.rotation.x += dt * (1.2 + i * 0.3); r.rotation.y -= dt * (1.0 + i * 0.25); } });
        this.spirits.forEach((sp, i) => { if (sp.visible) { sp.position.y = sp.userData.baseY + Math.sin(this.elapsed * 3.2 + i * 1.4) * 0.22; sp.rotation.y += dt * 1.8; } });
      } else if (this.mode === 'victory' && this.vCrown) {
        this.vCrown.rotation.y += dt * 1.25;
        this.vCrown.position.y = 1.65 + Math.sin(this.elapsed * 2.4) * 0.2;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel); pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i]; pr.t += dt * 6.4;
        if (pr.t >= 1) { this.spawnBurst(pr.to, pr.color, 18, 0.22); this.fxGroup.remove(pr.mesh); this.projectiles.splice(i, 1); continue; }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t); pr.mesh.rotation.x += dt * 8;
      }

      if (this.cineT > 0 && this.mode === 'arena') {
        this.cineT -= dt; const a = (1.45 - this.cineT) * 2.2;
        this.camera.position.lerp(new THREE.Vector3(Math.sin(a) * 8.8, 5.2, Math.cos(a) * 8.8), dt * 6);
        this.camTarget.lerp(new THREE.Vector3(0.5, 1.9, 0), dt * 6);
      } else {
        this.camera.position.lerp(this.camGoalPos, dt * 4.2);
        this.camTarget.lerp(this.camGoalLook, dt * 4.2);
      }
      if (this.shakeT > 0) {
        this.shakeT -= dt; const m = this.shakeM * Math.max(0, this.shakeT);
        this.camera.position.x += (Math.random() - 0.5) * m; this.camera.position.y += (Math.random() - 0.5) * m;
      }
      this.camera.lookAt(this.camTarget);
      this.renderer.render(this.scene, this.camera);
    }
  }

  global.SovereignAudio = SovereignAudio;
  global.SovereignWorld3D = SovereignWorld3D;
})(window);
