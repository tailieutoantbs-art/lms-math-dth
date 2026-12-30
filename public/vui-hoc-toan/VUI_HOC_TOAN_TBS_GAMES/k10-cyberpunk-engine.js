/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 6 — KHỐI 10: ĐÔ THỊ CYBERPUNK 2099 3D
 * Synthwave Neon Skyscrapers, 4-Layer 3D Firewall Rings (TF Đúng/Sai),
 * Overclock 200% Mode, Gia Bảo (Cyber-Blade) & Bảo Ngọc (Neon Crystal Hacker)
 * ============================================================================ */
(function (global) {
  'use strict';

  class CyberAudio {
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
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol || 0.12, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + d + 0.02);
    }
    playClick() { this.tone(880, 0.045, 'square', 0.06, 1320); }
    playHackStrike(overclock) {
      this.tone(overclock ? 520 : 360, 0.16, 'sawtooth', 0.14, overclock ? 1560 : 980);
      this.tone(overclock ? 1040 : 720, 0.14, 'triangle', 0.12, 1760, 0.04);
    }
    playFirewallBreak(count) {
      for (let i = 0; i < Math.max(1, count || 4); i++) {
        this.tone(440 + i * 180, 0.14, 'square', 0.11, 1320 + i * 200, i * 0.07);
      }
    }
    playOverclock() {
      [220, 330, 440, 660, 880].forEach((n, i) => this.tone(n, 0.18, 'sawtooth', 0.1, n * 1.12, i * 0.05));
    }
    playUltimate() {
      this.tone(180, 0.45, 'sawtooth', 0.16, 1280);
      [523, 659, 784, 1046, 1568].forEach((n, i) => this.tone(n, 0.25, 'square', 0.12, n * 1.2, 0.18 + i * 0.07));
    }
    playShield() { this.tone(600, 0.18, 'sine', 0.13, 1200); }
    playHitTaken() { this.tone(180, 0.28, 'sawtooth', 0.18, 52); this.tone(110, 0.24, 'square', 0.12, 42, 0.06); }
    playTick(u) { this.tone(u ? 1120 : 700, 0.05, 'square', u ? 0.1 : 0.05); }
    playVictory() { [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.14, null, i * 0.08)); }
    playDefeat() { [330, 293, 246, 196].forEach((n, i) => this.tone(n, 0.36, 'sawtooth', 0.11, n * 0.92, i * 0.14)); }
  }

  function cMat(c, m, r, e, ei) {
    return new THREE.MeshStandardMaterial({ color: c, metalness: m != null ? m : 0.65, roughness: r != null ? r : 0.25, emissive: e || 0, emissiveIntensity: ei || 0 });
  }
  function bMat(c, op) {
    return new THREE.MeshBasicMaterial({ color: c, transparent: op != null && op < 1, opacity: op != null ? op : 1, side: THREE.DoubleSide });
  }

  // CYBERPUNK 2099 HEROES (GIA BẢO & BẢO NGỌC)
  function buildCyberHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group(), parts = {}, bp = new THREE.Group();
    root.add(bp); parts.bp = bp;

    const dark = cMat(0x0f172a, 0.72, 0.28);
    const cyan = cMat(0x22d3ee, 0.2, 0.1, 0x06b6d4, 1.55);
    const mag = cMat(0xf43f5e, 0.2, 0.1, 0xe879f9, 1.5);
    const neonPink = cMat(0xe879f9, 0.25, 0.1, 0xd946ef, 1.55);
    const gold = cMat(0xfbbf24, 0.8, 0.18, 0xf59e0b, 0.45);
    const white = cMat(0xf8fafc, 0.4, 0.22);
    const skin = cMat(0xf5cfb6, 0.04, 0.58);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.1, 6), bMat(isMale ? 0x22d3ee : 0xe879f9, 0.85));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; root.add(ring); parts.baseRing = ring;

    if (isMale) {
      // NAM: KỴ SĨ CYBER-BLADE — GIA BẢO
      const ll = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.3), dark); ll.position.set(-0.22, 0.46, 0);
      const rl = ll.clone(); rl.position.x = 0.22;
      const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.32), cyan); stripL.position.set(-0.22, 0.46, 0);
      const stripR = stripL.clone(); stripR.position.x = 0.22;
      bp.add(ll, rl, stripL, stripR);

      const torso = new THREE.Group(); torso.position.y = 1.48;
      const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.0, 0.52), dark);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.58), t >= 2 ? cyan : neonPink); collar.position.y = 0.42;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), cyan); core.position.set(0, 0.12, 0.28);
      torso.add(jacket, collar, core); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.78, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), skin));
      const hair = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.45, 7), dark); hair.position.set(0, 0.24, -0.02);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.14), cyan); visor.position.set(0, 0.05, 0.25);
      head.add(hair, visor); torso.add(head);

      const la = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.24), dark); la.position.set(-0.6, -0.04, 0.06); torso.add(la);
      const ra = new THREE.Group(); ra.position.set(0.6, 0.26, 0);
      ra.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.24), dark));
      // Glowing Neon Cyber-Blade
      const blade = new THREE.Group(); blade.position.set(0.06, -0.34, 0.42); blade.rotation.x = 0.48;
      blade.add(
        new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8), dark),
        (() => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.65, 0.16), t >= 3 ? gold : cyan); b.position.y = 0.92; return b; })(),
        (() => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.72, 0.22), neonPink); e.position.y = 0.92; return e; })()
      );
      ra.add(blade); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.2, -0.34);
        [-1, 1].forEach((s) => {
          const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 0.05), cyan); w1.position.set(s * 0.76, 0.28, 0); w1.rotation.z = s * 0.32;
          const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.05), neonPink); w2.position.set(s * 0.62, -0.05, 0); w2.rotation.z = s * 0.12;
          wings.add(w1, w2);
        });
        torso.add(wings);
      }
      if (t >= 4) {
        // Cyber Wolf Companion
        const wolf = new THREE.Group();
        wolf.add(
          new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.65), dark),
          (() => { const hd = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), cyan); hd.position.set(0, 0.16, 0.34); return hd; })(),
          (() => { const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 16), neonPink); halo.rotation.x = Math.PI / 2; return halo; })()
        );
        wolf.position.set(-1.3, 1.65, 0.2); root.add(wolf); parts.pet = wolf;
      }
    } else {
      // NỮ: HACKER TINH THỂ NEON — BẢO NGỌC
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.88, 10), white); ll.position.set(-0.16, 0.45, 0);
      const rl = ll.clone(); rl.position.x = 0.16; bp.add(ll, rl);
      const torso = new THREE.Group(); torso.position.y = 1.46;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.88, 12), white);
      const vest = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.44, 0.42), dark); vest.position.y = 0.14;
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.64, 12), t >= 2 ? neonPink : mag); skirt.position.y = -0.46;
      torso.add(body, vest, skirt); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.72, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 16), skin));
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.68), dark); hair.position.y = 0.04;
      const twinL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 8), neonPink); twinL.position.set(-0.34, -0.2, -0.12); twinL.rotation.z = 0.25;
      const twinR = twinL.clone(); twinR.position.x = 0.34; twinR.rotation.z = -0.25;
      const holoVisor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.1), cyan); holoVisor.position.set(0, 0.05, 0.26);
      head.add(hair, twinL, twinR, holoVisor); torso.add(head);

      const ra = new THREE.Group(); ra.position.set(0.48, 0.24, 0);
      ra.add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.68, 8), white));
      // Crystal Data-Staff
      const staff = new THREE.Group(); staff.position.set(0.12, -0.1, 0.22);
      staff.add(
        new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 8), dark),
        (() => { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), neonPink); c.position.y = 1.15; return c; })(),
        (() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 18), cyan); r.position.y = 1.15; return r; })()
      );
      ra.add(staff); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.2, -0.28);
        [-1, 1].forEach((s) => {
          const w = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), neonPink); w.scale.set(1.6, 0.5, 0.1);
          w.position.set(s * 0.9, 0.25, 0); w.rotation.z = s * 0.35;
          wings.add(w);
        });
        torso.add(wings);
      }
      if (t >= 4) {
        // Holo-Butterfly Drone
        const bfly = new THREE.Group();
        [-1, 1].forEach((s) => {
          const wg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.03), s < 0 ? cyan : neonPink);
          wg.position.set(s * 0.22, 0, 0); wg.rotation.y = s * 0.35; bfly.add(wg);
        });
        bfly.position.set(1.25, 2.35, 0.2); root.add(bfly); parts.pet = bfly;
      }
    }
    root.userData = { gender, tier: t, parts };
    return root;
  }

  class CyberpunkWorld3D {
    constructor(el) {
      this.el = el; this.mode = 'hero'; this.clock = new THREE.Clock(); this.elapsed = 0;
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      el.innerHTML = ''; el.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0a041a);
      this.scene.fog = new THREE.FogExp2(0x13062c, 0.015);
      this.camera = new THREE.PerspectiveCamera(48, (el.clientWidth || window.innerWidth) / (el.clientHeight || window.innerHeight), 0.1, 220);
      this.camera.position.set(0, 3.0, 6.8);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.0, 6.8);
      this.camGoalLook = new THREE.Vector3(0, 1.5, 0);

      this.scene.add(new THREE.AmbientLight(0xd8b4fe, 0.78));
      const keyL = new THREE.DirectionalLight(0x22d3ee, 1.4); keyL.position.set(8, 14, 10); this.scene.add(keyL);
      const magL = new THREE.PointLight(0xe879f9, 2.4, 34); magL.position.set(-6, 5, 4); this.scene.add(magL);

      this.bgGroup = new THREE.Group();
      this.heroStage = new THREE.Group(); this.mapStage = new THREE.Group();
      this.arenaStage = new THREE.Group(); this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.bgGroup, this.heroStage, this.mapStage, this.arenaStage, this.victoryStage, this.fxGroup);

      this.buildBackdrop();
      this.buildStages();

      this.particles = []; this.projectiles = []; this.islands = []; this.firewallRings = [];
      this.selectedIslandIdx = 0; this.onIslandClick = null;
      this.heroModel = null; this.arenaHero = null; this.arenaBoss = null;
      this.overclockActive = false;
      this.shakeT = 0; this.shakeM = 0; this.cineT = 0;
      this.heroYaw = 0; this.isDragging = false; this.lastX = 0;
      this.raycaster = new THREE.Raycaster(); this.pointer = new THREE.Vector2();

      this.bindEvents(); this.animate();
    }

    buildBackdrop() {
      // Synthwave Sunset Disc + Cyber Skyscrapers Skyline
      const sun = new THREE.Mesh(new THREE.CircleGeometry(14, 32), bMat(0xf43f5e, 0.35));
      sun.position.set(0, 12, -55); this.bgGroup.add(sun);
      for (let i = 0; i < 24; i++) {
        const h = 8 + (i * 7 % 18), w = 2.2 + (i % 3) * 0.9;
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), cMat(0x0f0724, 0.7, 0.3));
        const x = (i - 12) * 4.5, z = -32 - (i % 4) * 5;
        bldg.position.set(x, h / 2 - 4, z);
        const neonEdge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.16, w + 0.08), bMat(i % 2 === 0 ? 0x22d3ee : 0xe879f9, 0.85));
        neonEdge.position.set(x, h - 4.2, z);
        this.bgGroup.add(bldg, neonEdge);
      }
      // Rising Neon Data Particles
      const pts = [];
      for (let i = 0; i < 220; i++) pts.push((Math.random() - 0.5) * 65, Math.random() * 24 - 2, (Math.random() - 0.5) * 45 - 8);
      const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      this.dataRain = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x22d3ee, size: 0.18, transparent: true, opacity: 0.75 }));
      this.bgGroup.add(this.dataRain);
    }

    buildStages() {
      // Hero Stage Cyber Deck
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.38, 6), cMat(0x160a33, 0.75, 0.25)); pad.position.y = -0.2;
      const rim = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.34, 6), bMat(0x22d3ee, 0.92)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.02;
      this.heroStage.add(pad, rim); this.heroRim = rim;

      // Arena Stage: Synthwave Grid + Hologram Core Platform
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 11.8, 0.5, 12), cMat(0x0d0622, 0.65, 0.35)); floor.position.y = -0.28;
      const grid = new THREE.GridHelper(24, 24, 0xe879f9, 0x22d3ee); grid.position.y = 0.01;
      const ocRing = new THREE.Mesh(new THREE.RingGeometry(8.8, 9.2, 48), bMat(0xfbbf24, 0.0));
      ocRing.rotation.x = -Math.PI / 2; ocRing.position.y = 0.05;
      this.overclockRing = ocRing;
      this.arenaStage.add(floor, grid, ocRing);

      // Victory Stage: Holographic Data Core Vault
      const vPad = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.38, 8), cMat(0x160a33, 0.7, 0.25)); vPad.position.y = -0.2;
      const vault = new THREE.Group(); vault.position.set(0, 1.4, -0.3);
      vault.add(
        new THREE.Mesh(new THREE.OctahedronGeometry(0.95), cMat(0x22d3ee, 0.3, 0.1, 0x22d3ee, 1.3)),
        new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.07, 8, 28), bMat(0xe879f9, 0.92)),
        (() => { const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.05, 8, 28), bMat(0xfbbf24, 0.85)); r2.rotation.x = Math.PI / 2; return r2; })()
      );
      this.vVault = vault;
      this.victoryStage.add(vPad, vault);
    }

    setMode(m) {
      this.mode = m;
      this.heroStage.visible = m === 'hero'; this.mapStage.visible = m === 'map';
      this.arenaStage.visible = m === 'arena'; this.victoryStage.visible = m === 'victory';
      if (m === 'hero') { this.camGoalPos.set(0, 2.35, 6.2); this.camGoalLook.set(0, 1.55, 0); }
      else if (m === 'map') { this.focusIsland(this.selectedIslandIdx || 0); }
      else if (m === 'arena') { this.camGoalPos.set(0, 4.4, 11.4); this.camGoalLook.set(0, 1.6, 0); }
      else if (m === 'victory') { this.camGoalPos.set(0, 2.8, 6.2); this.camGoalLook.set(0, 1.35, -0.2); }
    }

    setPreviewHero(g, t) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildCyberHero3D(g, t);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), g === 'female' ? 0xe879f9 : 0x22d3ee, 24, 0.18);
    }
    triggerPreviewMove(isUlt) {
      this.spawnBurst(new THREE.Vector3(0, 1.5, 1.2), isUlt ? 0xfbbf24 : 0x22d3ee, isUlt ? 48 : 22, 0.24);
      this.shake(isUlt ? 0.3 : 0.14, 0.26);
    }

    buildDistrictMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.islands = [];
      const spacing = 7.4, span = (chapters.length - 1) * spacing;
      chapters.forEach((ch, idx) => {
        const isl = new THREE.Group();
        const col = ch.theme.color || 0x22d3ee;
        isl.add(
          new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.1, 0.52, 6), cMat(0x160a33, 0.72, 0.28)),
          (() => { const rm = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.08, 6, 6), bMat(col, 0.92)); rm.rotation.x = Math.PI / 2; rm.position.y = 0.28; return rm; })(),
          (() => { const tw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 1.1), cMat(0x0f172a, 0.7, 0.3)); tw.position.y = 1.4; return tw; })(),
          (() => { const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), cMat(col, 0.2, 0.1, col, 1.4)); core.position.y = 3.1; return core; })()
        );
        const x = idx * spacing - span / 2, z = Math.sin(idx * 1.2) * 2.4, y = Math.cos(idx * 0.9) * 0.55;
        isl.position.set(x, y, z); isl.userData = { baseY: y, chapterIdx: idx };
        this.mapStage.add(isl); this.islands.push(isl);
        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2, nz = Math.sin((idx + 1) * 1.2) * 2.4, ny = Math.cos((idx + 1) * 0.9) * 0.55;
          const p1 = new THREE.Vector3(x, y + 0.3, z), p2 = new THREE.Vector3(nx, ny + 0.3, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y += 1.1;
          this.mapStage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, mid, p2), 20, 0.09, 6, false), bMat(0x22d3ee, 0.75)));
        }
      });
      this.selectedIslandIdx = Math.min(this.selectedIslandIdx, Math.max(0, chapters.length - 1));
      if (this.mode === 'map') this.focusIsland(this.selectedIslandIdx);
    }

    focusIsland(idx) {
      if (!this.islands.length) return;
      const s = Math.max(0, Math.min(this.islands.length - 1, idx));
      this.selectedIslandIdx = s; const t = this.islands[s];
      this.camGoalPos.set(t.position.x, t.position.y + 4.8, t.position.z + 10.6);
      this.camGoalLook.set(t.position.x, t.position.y + 1.2, t.position.z);
    }

    setupArena(gender, tier, accentHex, isBoss) {
      if (this.arenaHero) this.arenaStage.remove(this.arenaHero);
      if (this.arenaBoss) this.arenaStage.remove(this.arenaBoss);

      this.arenaHero = buildCyberHero3D(gender, tier);
      this.arenaHero.position.set(-3.5, 0, 0.4);
      this.arenaHero.rotation.y = Math.PI * 0.45;
      this.arenaStage.add(this.arenaHero);

      // AI Core Boss + 4-Layer Neon Firewall Rings!
      const boss = new THREE.Group();
      const s = isBoss ? 1.38 : 1.1;
      const col = accentHex || 0xe879f9;
      boss.add(
        (() => { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.95), cMat(0x111827, 0.75, 0.25, col, 0.4)); c.position.y = 1.9; return c; })(),
        (() => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), cMat(col, 0.2, 0.1, col, 1.6)); eye.position.set(0, 1.9, 0.65); return eye; })()
      );
      this.firewallRings = [];
      const ringColors = [0x22d3ee, 0xe879f9, 0xfbbf24, 0xf43f5e];
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.3 + i * 0.24, 0.055, 8, 28), bMat(ringColors[i], 0.85));
        r.position.y = 1.9;
        r.rotation.x = i * 0.65; r.rotation.y = i * 0.8;
        r.visible = false;
        boss.add(r);
        this.firewallRings.push(r);
      }
      boss.scale.setScalar(s);
      boss.position.set(3.4, 0, -0.2);
      boss.rotation.y = -Math.PI * 0.45;
      this.arenaBoss = boss;
      this.arenaStage.add(boss);
      this.setOverclock(false);
    }

    setFirewallVisible(count) {
      this.firewallRings.forEach((r, idx) => { r.visible = idx < count; });
    }

    setOverclock(active) {
      this.overclockActive = !!active;
      if (this.overclockRing) this.overclockRing.material.opacity = active ? 0.85 : 0.0;
    }

    fireCyberStrike(opts) {
      const o = opts || {};
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaHero.position.clone().add(new THREE.Vector3(0.6, 1.6, 0));
      const to = this.arenaBoss.position.clone().add(new THREE.Vector3(0, 1.9, 0));
      const col = o.ultimate ? 0xfbbf24 : (o.overclock ? 0xe879f9 : 0x22d3ee);
      if (o.ultimate) {
        this.cineT = 1.35;
        for (let i = 0; i < 5; i++) {
          this.spawnProjectile(from.clone().add(new THREE.Vector3(0, (i - 2) * 0.35, 0)), to, i % 2 === 0 ? 0x22d3ee : 0xe879f9, 0.34);
        }
        setTimeout(() => { this.spawnBurst(to, 0xfbbf24, 78, 0.35); this.shake(0.45, 0.55); }, 220);
      } else {
        this.spawnProjectile(from, to, col, o.overclock ? 0.3 : 0.22);
        setTimeout(() => { this.spawnBurst(to, col, o.overclock ? 52 : 28, 0.25); this.shake(o.overclock ? 0.28 : 0.14, 0.24); }, 150);
      }
    }

    fireBossCounter(blocked) {
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaBoss.position.clone().add(new THREE.Vector3(-0.6, 1.9, 0));
      const to = this.arenaHero.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.spawnProjectile(from, to, 0xf43f5e, 0.25);
      setTimeout(() => { this.spawnBurst(to, blocked ? 0x22d3ee : 0xf43f5e, 34, 0.22); this.shake(blocked ? 0.14 : 0.35, 0.32); }, 180);
    }

    spawnBurst(origin, hex, count, speed) {
      const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14), mat = bMat(hex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.1, Math.random() - 0.5).normalize().multiplyScalar((0.4 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m); this.particles.push({ mesh: m, vel: v, life: 0.6 + Math.random() * 0.4 });
      }
    }
    spawnProjectile(from, to, hex, r) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(r || 0.22), cMat(hex, 0.2, 0.1, hex, 1.7));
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
            let obj = hits[0].object; while (obj && obj.parent && obj.parent !== this.mapStage) obj = obj.parent;
            if (obj && typeof obj.userData.chapterIdx === 'number') { this.focusIsland(obj.userData.chapterIdx); if (this.onIslandClick) this.onIslandClick(obj.userData.chapterIdx); }
          }
        }
      });
      window.addEventListener('pointermove', (e) => { if (!this.isDragging) return; const dx = e.clientX - this.lastX; this.lastX = e.clientX; if (this.mode === 'hero') this.heroYaw += dx * 0.013; });
      window.addEventListener('pointerup', () => { this.isDragging = false; });
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05); this.elapsed += dt;

      if (this.dataRain) this.dataRain.rotation.y += dt * 0.03;

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.35;
        this.heroModel.rotation.y = this.heroYaw;
        this.heroModel.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.6) * 0.06;
        if (this.heroModel.userData.parts.pet) this.heroModel.userData.parts.pet.position.y = 1.85 + Math.sin(this.elapsed * 3.8) * 0.16;
        if (this.heroRim) this.heroRim.rotation.z -= dt * 0.45;
      } else if (this.mode === 'map') {
        this.islands.forEach((isl, idx) => {
          isl.position.y = isl.userData.baseY + Math.sin(this.elapsed * 1.5 + idx) * 0.22;
          const s = idx === this.selectedIslandIdx ? 1.12 : 0.96; isl.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'arena') {
        if (this.arenaHero) this.arenaHero.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.8) * 0.06;
        if (this.arenaBoss) this.arenaBoss.position.y = Math.sin(this.elapsed * 2.1) * 0.15;
        this.firewallRings.forEach((r, i) => { if (r.visible) { r.rotation.x += dt * (1.2 + i * 0.35); r.rotation.y -= dt * (1.0 + i * 0.3); } });
        if (this.overclockRing && this.overclockActive) {
          this.overclockRing.rotation.z += dt * 1.6;
          const sc = 1 + Math.sin(this.elapsed * 6) * 0.04;
          this.overclockRing.scale.set(sc, sc, 1);
        }
      } else if (this.mode === 'victory' && this.vVault) {
        this.vVault.rotation.y += dt * 1.1;
        this.vVault.position.y = 1.45 + Math.sin(this.elapsed * 2.5) * 0.18;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel); pt.vel.y -= dt * 0.14; pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i]; pr.t += dt * 6.4;
        if (pr.t >= 1) { this.spawnBurst(pr.to, pr.color, 18, 0.2); this.fxGroup.remove(pr.mesh); this.projectiles.splice(i, 1); continue; }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t); pr.mesh.rotation.x += dt * 8;
      }

      if (this.cineT > 0 && this.mode === 'arena') {
        this.cineT -= dt; const a = (1.35 - this.cineT) * 2.2;
        this.camera.position.lerp(new THREE.Vector3(Math.sin(a) * 8.6, 5.0, Math.cos(a) * 8.6), dt * 6);
        this.camTarget.lerp(new THREE.Vector3(0.5, 1.8, 0), dt * 6);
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

  global.CyberAudio = CyberAudio;
  global.CyberpunkWorld3D = CyberpunkWorld3D;
})(window);
