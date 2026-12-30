/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 7 — KHỐI 11: DU HÀNH LIÊN SAO & THIÊN HÀ 3D
 * Honkai: Star Rail / Interstellar Cosmic Engine: Deep Starfield Warp Speed,
 * Ringed Galaxy Planets, 4-Layer Planetary Shields, Orbital Star-Cannon Laser,
 * Anh Khoa (Space Commander) & Thiên An (Nebula Goddess)
 * ============================================================================ */
(function (global) {
  'use strict';

  class CosmicAudio {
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
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, now);
      if (endF) o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), now + d);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol || 0.12, now + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + d + 0.02);
    }
    playClick() { this.tone(720, 0.06, 'sine', 0.08, 1080); }
    playStarPulse(warpLv) {
      const base = 440 + (warpLv || 0) * 140;
      this.tone(base, 0.2, 'triangle', 0.14, base * 2.1);
      this.tone(base * 1.5, 0.24, 'sine', 0.12, base * 2.6, 0.05);
    }
    playWarpBoost() {
      [261, 392, 523, 784, 1046].forEach((n, i) => this.tone(n, 0.24, 'sine', 0.11, n * 1.15, i * 0.055));
    }
    playOrbitalCannon() {
      this.tone(140, 0.55, 'sawtooth', 0.16, 840);
      this.tone(523, 0.45, 'triangle', 0.16, 1568, 0.12);
      this.tone(880, 0.5, 'sine', 0.14, 220, 0.35);
    }
    playShield() { this.tone(540, 0.22, 'sine', 0.14, 1080); }
    playHitTaken() { this.tone(160, 0.3, 'sawtooth', 0.18, 48); }
    playTick(u) { this.tone(u ? 980 : 620, 0.05, 'triangle', u ? 0.1 : 0.05); }
    playVictory() { [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => this.tone(n, 0.42, 'sine', 0.14, null, i * 0.09)); }
    playDefeat() { [330, 293, 246, 196].forEach((n, i) => this.tone(n, 0.38, 'triangle', 0.12, n * 0.92, i * 0.15)); }
  }

  function sMat(c, m, r, e, ei) {
    return new THREE.MeshStandardMaterial({ color: c, metalness: m != null ? m : 0.6, roughness: r != null ? r : 0.24, emissive: e || 0, emissiveIntensity: ei || 0 });
  }
  function gMat(c, op) {
    return new THREE.MeshBasicMaterial({ color: c, transparent: op != null && op < 1, opacity: op != null ? op : 1, side: THREE.DoubleSide });
  }

  // INTERSTELLAR HEROES (ANH KHOA & THIÊN AN)
  function buildStarHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group(), parts = {}, bp = new THREE.Group();
    root.add(bp); parts.bp = bp;

    const pearl = sMat(0xe2e8f0, 0.55, 0.22);
    const cosmic = sMat(0x1d4ed8, 0.65, 0.25, 0x3b82f6, 0.3);
    const gold = sMat(0xfbbf24, 0.85, 0.16, 0xf59e0b, 0.5);
    const starCyan = sMat(0x38bdf8, 0.2, 0.1, 0x38bdf8, 1.55);
    const nebula = sMat(0xa855f7, 0.25, 0.12, 0xc084fc, 1.35);
    const skin = sMat(0xf6d0b6, 0.04, 0.58);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.12, 32), gMat(isMale ? 0x38bdf8 : 0xfbbf24, 0.85));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; root.add(ring); parts.baseRing = ring;

    if (isMale) {
      // NAM: CHỈ HUY GIÁP VŨ TRỤ — ANH KHOA
      const ll = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.92, 0.32), pearl); ll.position.set(-0.22, 0.46, 0);
      const rl = ll.clone(); rl.position.x = 0.22; bp.add(ll, rl);

      const torso = new THREE.Group(); torso.position.y = 1.48;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.54), pearl);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.48, 0.58), t >= 2 ? gold : cosmic); trim.position.y = 0.14;
      const arc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), starCyan); arc.position.set(0, 0.16, 0.3);
      torso.add(chest, trim, arc); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.78, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 14), skin));
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), pearl); helm.position.y = 0.05;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.14), gold); visor.position.set(0, 0.06, 0.26);
      head.add(helm, visor); torso.add(head);

      const la = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.24), cosmic); la.position.set(-0.62, -0.04, 0.06); torso.add(la);
      const ra = new THREE.Group(); ra.position.set(0.62, 0.26, 0);
      ra.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.24), cosmic));
      // Gravity Star-Lance
      const lance = new THREE.Group(); lance.position.set(0.08, -0.25, 0.32); lance.rotation.x = 0.35;
      lance.add(
        new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.2, 8), gold),
        (() => { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 6), starCyan); tip.position.y = 1.45; return tip; })(),
        (() => { const rng = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 18), gold); rng.position.y = 0.9; return rng; })()
      );
      ra.add(lance); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        // Solar Sail Wings!
        const sails = new THREE.Group(); sails.position.set(0, 0.22, -0.35);
        [-1, 1].forEach((s) => {
          const w = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.34, 0.05), starCyan); w.position.set(s * 0.82, 0.26, 0); w.rotation.z = s * 0.34;
          const g = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.06), gold); g.position.set(s * 0.68, -0.08, 0); g.rotation.z = s * 0.16;
          sails.add(w, g);
        });
        torso.add(sails);
      }
      if (t >= 4) {
        const drone = new THREE.Group();
        drone.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), gold), new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 6, 20), starCyan));
        drone.position.set(-1.3, 2.35, 0.2); root.add(drone); parts.pet = drone;
      }
    } else {
      // NỮ: NỮ THẦN TINH VÂN — THIÊN AN
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.86, 10), pearl); ll.position.set(-0.16, 0.44, 0);
      const rl = ll.clone(); rl.position.x = 0.16; bp.add(ll, rl);

      const torso = new THREE.Group(); torso.position.y = 1.46;
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.86, 14), cosmic);
      const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 20), gold); goldTrim.rotation.x = Math.PI / 2; goldTrim.position.y = 0.22;
      const gown = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.92, 16), t >= 2 ? nebula : cosmic); gown.position.y = -0.56;
      torso.add(bodice, goldTrim, gown); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.72, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 16), skin));
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.7), sMat(0x1e1b4b, 0.3, 0.35)); hair.position.y = 0.04;
      const longH = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 10), sMat(0x312e81, 0.3, 0.35)); longH.position.set(0, -0.35, -0.28); longH.rotation.x = 0.32;
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 20), gold); crown.rotation.x = Math.PI / 2.2; crown.position.y = 0.28;
      const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), starCyan); starGem.position.set(0, 0.34, 0.22);
      head.add(hair, longH, crown, starGem); torso.add(head);

      const ra = new THREE.Group(); ra.position.set(0.48, 0.24, 0);
      ra.add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.68, 8), pearl));
      // Orbital Astrolabe Staff
      const staff = new THREE.Group(); staff.position.set(0.12, -0.1, 0.22);
      staff.add(
        new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.05, 8), gold),
        (() => { const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), starCyan); orb.position.y = 1.2; return orb; })(),
        (() => { const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 8, 22), gold); r1.position.y = 1.2; return r1; })(),
        (() => { const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 22), nebula); r2.position.y = 1.2; r2.rotation.x = Math.PI / 2; return r2; })()
      );
      ra.add(staff); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.22, -0.28);
        [-1, 1].forEach((s) => {
          const w = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.38, 0.04), nebula); w.position.set(s * 0.85, 0.26, 0); w.rotation.z = s * 0.36;
          wings.add(w);
        });
        torso.add(wings);
      }
      if (t >= 4) {
        // Cosmic Phoenix Companion
        const phx = new THREE.Group();
        phx.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22), gold));
        [-1, 1].forEach((s) => {
          const wg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.04), starCyan); wg.position.set(s * 0.26, 0.05, 0); wg.rotation.z = s * 0.4; phx.add(wg);
        });
        phx.position.set(1.28, 2.4, 0.2); root.add(phx); parts.pet = phx;
      }
    }
    root.userData = { gender, tier: t, parts };
    return root;
  }

  class InterstellarWorld3D {
    constructor(el) {
      this.el = el; this.mode = 'hero'; this.clock = new THREE.Clock(); this.elapsed = 0;
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      el.innerHTML = ''; el.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x04071a);
      this.scene.fog = new THREE.FogExp2(0x070d2b, 0.011);
      this.camera = new THREE.PerspectiveCamera(48, (el.clientWidth || window.innerWidth) / (el.clientHeight || window.innerHeight), 0.1, 260);
      this.camera.position.set(0, 3.0, 6.8);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.0, 6.8);
      this.camGoalLook = new THREE.Vector3(0, 1.5, 0);

      this.scene.add(new THREE.AmbientLight(0xc7d2fe, 0.82));
      const starL = new THREE.DirectionalLight(0xfffbeb, 1.45); starL.position.set(10, 15, 10); this.scene.add(starL);
      const nebL = new THREE.PointLight(0x38bdf8, 2.2, 36); nebL.position.set(-6, 5, 4); this.scene.add(nebL);

      this.bgGroup = new THREE.Group();
      this.heroStage = new THREE.Group(); this.mapStage = new THREE.Group();
      this.arenaStage = new THREE.Group(); this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.bgGroup, this.heroStage, this.mapStage, this.arenaStage, this.victoryStage, this.fxGroup);

      this.buildStarfield();
      this.buildStages();

      this.particles = []; this.projectiles = []; this.planets = []; this.shieldRings = [];
      this.selectedPlanetIdx = 0; this.onPlanetClick = null;
      this.heroModel = null; this.arenaHero = null; this.arenaBoss = null;
      this.warpLevel = 0;
      this.shakeT = 0; this.shakeM = 0; this.cineT = 0;
      this.heroYaw = 0; this.isDragging = false; this.lastX = 0;
      this.raycaster = new THREE.Raycaster(); this.pointer = new THREE.Vector2();

      this.bindEvents(); this.animate();
    }

    buildStarfield() {
      const pts = [];
      for (let i = 0; i < 480; i++) pts.push((Math.random() - 0.5) * 120, (Math.random() - 0.5) * 70, (Math.random() - 0.5) * 110 - 15);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      this.stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.24, transparent: true, opacity: 0.88 }));
      this.bgGroup.add(this.stars);

      const nebulaRing = new THREE.Mesh(new THREE.TorusGeometry(28, 1.4, 8, 48), gMat(0x6366f1, 0.16));
      nebulaRing.position.set(0, 6, -42); nebulaRing.rotation.x = 1.1; nebulaRing.rotation.y = 0.4;
      this.nebulaRing = nebulaRing;
      this.bgGroup.add(nebulaRing);
    }

    buildStages() {
      // Hero Stage Astral Deck
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.36, 24), sMat(0x0f172a, 0.72, 0.22)); pad.position.y = -0.19;
      const rim = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.34, 36), gMat(0xfbbf24, 0.9)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.02;
      this.heroStage.add(pad, rim); this.heroRim = rim;

      // Arena Stage: Starship Observation Deck
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 11.4, 0.5, 32), sMat(0x0b1128, 0.68, 0.26)); deck.position.y = -0.28;
      const ring1 = new THREE.Mesh(new THREE.RingGeometry(11.6, 12.1, 48), gMat(0x38bdf8, 0.82)); ring1.rotation.x = -Math.PI / 2; ring1.position.y = 0.02;
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.0, 48), gMat(0xfbbf24, 0.45)); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.03;
      this.arenaStage.add(deck, ring1, ring2);

      // Victory Stage: Starlight Warp Gate
      const vPad = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.38, 24), sMat(0x0f172a, 0.7, 0.22)); vPad.position.y = -0.2;
      const gate = new THREE.Group(); gate.position.set(0, 1.7, -0.5);
      gate.add(
        new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.14, 10, 32), sMat(0xfbbf24, 0.85, 0.15, 0xf59e0b, 0.5)),
        new THREE.Mesh(new THREE.CircleGeometry(1.48, 32), gMat(0x38bdf8, 0.48)),
        new THREE.Mesh(new THREE.OctahedronGeometry(0.55), sMat(0xffffff, 0.2, 0.1, 0x38bdf8, 1.5))
      );
      this.vGate = gate;
      this.victoryStage.add(vPad, gate);
    }

    setMode(m) {
      this.mode = m;
      this.heroStage.visible = m === 'hero'; this.mapStage.visible = m === 'map';
      this.arenaStage.visible = m === 'arena'; this.victoryStage.visible = m === 'victory';
      if (m === 'hero') { this.camGoalPos.set(0, 2.35, 6.2); this.camGoalLook.set(0, 1.55, 0); }
      else if (m === 'map') { this.focusPlanet(this.selectedPlanetIdx || 0); }
      else if (m === 'arena') { this.camGoalPos.set(0, 4.4, 11.4); this.camGoalLook.set(0, 1.6, 0); }
      else if (m === 'victory') { this.camGoalPos.set(0, 2.8, 6.2); this.camGoalLook.set(0, 1.5, -0.4); }
    }

    setPreviewHero(g, t) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildStarHero3D(g, t);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), g === 'female' ? 0xc084fc : 0x38bdf8, 24, 0.18);
    }
    triggerPreviewMove(isUlt) {
      this.spawnBurst(new THREE.Vector3(0, 1.5, 1.2), isUlt ? 0xfbbf24 : 0x38bdf8, isUlt ? 48 : 22, 0.24);
      this.shake(isUlt ? 0.3 : 0.14, 0.26);
    }

    buildGalaxyMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.planets = [];
      const spacing = 7.4, span = (chapters.length - 1) * spacing;
      chapters.forEach((ch, idx) => {
        const pl = new THREE.Group();
        const col = ch.theme.color || 0x38bdf8;
        pl.add(
          new THREE.Mesh(new THREE.SphereGeometry(1.55, 22, 18), sMat(col, 0.35, 0.35, col, 0.45)),
          (() => { const r = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 8, 32), gMat(0xfbbf24, 0.8)); r.rotation.x = Math.PI * 0.42; r.rotation.y = 0.25; return r; })(),
          (() => { const moon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), sMat(0xe2e8f0, 0.3, 0.5)); moon.position.set(2.4, 0.8, 0); return moon; })()
        );
        const x = idx * spacing - span / 2, z = Math.sin(idx * 1.15) * 2.6, y = 1.4 + Math.cos(idx * 0.9) * 0.7;
        pl.position.set(x, y, z); pl.userData = { baseY: y, chapterIdx: idx };
        this.mapStage.add(pl); this.planets.push(pl);
        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2, nz = Math.sin((idx + 1) * 1.15) * 2.6, ny = 1.4 + Math.cos((idx + 1) * 0.9) * 0.7;
          const p1 = new THREE.Vector3(x, y, z), p2 = new THREE.Vector3(nx, ny, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y += 1.2;
          this.mapStage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, mid, p2), 22, 0.08, 6, false), gMat(0x38bdf8, 0.72)));
        }
      });
      this.selectedPlanetIdx = Math.min(this.selectedPlanetIdx, Math.max(0, chapters.length - 1));
      if (this.mode === 'map') this.focusPlanet(this.selectedPlanetIdx);
    }

    focusPlanet(idx) {
      if (!this.planets.length) return;
      const s = Math.max(0, Math.min(this.planets.length - 1, idx));
      this.selectedPlanetIdx = s; const t = this.planets[s];
      this.camGoalPos.set(t.position.x, t.position.y + 3.6, t.position.z + 10.6);
      this.camGoalLook.set(t.position.x, t.position.y, t.position.z);
    }

    setupArena(gender, tier, accentHex, isBoss) {
      if (this.arenaHero) this.arenaStage.remove(this.arenaHero);
      if (this.arenaBoss) this.arenaStage.remove(this.arenaBoss);

      this.arenaHero = buildStarHero3D(gender, tier);
      this.arenaHero.position.set(-3.5, 0, 0.4);
      this.arenaHero.rotation.y = Math.PI * 0.45;
      this.arenaStage.add(this.arenaHero);

      // Black-Hole Singularity / Cosmic Boss + 4 Planetary Shield Rings
      const boss = new THREE.Group();
      const s = isBoss ? 1.4 : 1.12;
      const col = accentHex || 0xa855f7;
      boss.add(
        (() => { const hole = new THREE.Mesh(new THREE.SphereGeometry(0.88, 20, 18), sMat(0x030712, 0.9, 0.1)); hole.position.y = 2.0; return hole; })(),
        (() => { const disc = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.12, 10, 32), sMat(col, 0.2, 0.1, col, 1.55)); disc.position.y = 2.0; disc.rotation.x = Math.PI * 0.42; return disc; })()
      );
      this.shieldRings = [];
      const rCols = [0x38bdf8, 0xfbbf24, 0xc084fc, 0xf43f5e];
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.45 + i * 0.22, 0.055, 8, 28), gMat(rCols[i], 0.85));
        r.position.y = 2.0; r.rotation.x = i * 0.6; r.rotation.y = i * 0.8; r.visible = false;
        boss.add(r); this.shieldRings.push(r);
      }
      boss.scale.setScalar(s);
      boss.position.set(3.4, 0, -0.2);
      boss.rotation.y = -Math.PI * 0.45;
      this.arenaBoss = boss;
      this.arenaStage.add(boss);
      this.warpLevel = 0;
    }

    setPlanetaryShields(count) { this.shieldRings.forEach((r, idx) => { r.visible = idx < count; }); }
    setWarpLevel(lv) { this.warpLevel = Math.max(0, Math.min(2, lv || 0)); }

    fireStarStrike(opts) {
      const o = opts || {};
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaHero.position.clone().add(new THREE.Vector3(0.6, 1.65, 0));
      const to = this.arenaBoss.position.clone().add(new THREE.Vector3(0, 2.0, 0));
      const col = o.ultimate ? 0xfbbf24 : (this.warpLevel >= 2 ? 0xc084fc : 0x38bdf8);
      if (o.ultimate) {
        this.cineT = 1.4;
        for (let i = 0; i < 6; i++) {
          this.spawnProjectile(to.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 10 + i * 0.8, 0)), to, i % 2 === 0 ? 0xfbbf24 : 0x38bdf8, 0.36);
        }
        setTimeout(() => { this.spawnBurst(to, 0xfbbf24, 82, 0.36); this.shake(0.46, 0.56); }, 240);
      } else {
        this.spawnProjectile(from, to, col, this.warpLevel >= 2 ? 0.3 : 0.22);
        setTimeout(() => { this.spawnBurst(to, col, 38, 0.25); this.shake(0.18, 0.24); }, 150);
      }
    }

    fireBossCounter(blocked) {
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaBoss.position.clone().add(new THREE.Vector3(-0.6, 2.0, 0));
      const to = this.arenaHero.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.spawnProjectile(from, to, 0xf43f5e, 0.26);
      setTimeout(() => { this.spawnBurst(to, blocked ? 0x38bdf8 : 0xf43f5e, 34, 0.22); this.shake(blocked ? 0.14 : 0.35, 0.32); }, 180);
    }

    spawnBurst(origin, hex, count, speed) {
      const geo = new THREE.OctahedronGeometry(0.12), mat = gMat(hex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.1, Math.random() - 0.5).normalize().multiplyScalar((0.4 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m); this.particles.push({ mesh: m, vel: v, life: 0.65 + Math.random() * 0.4 });
      }
    }
    spawnProjectile(from, to, hex, r) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r || 0.22, 10, 10), sMat(hex, 0.2, 0.1, hex, 1.7));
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
        if (this.mode === 'map' && this.planets.length) {
          const rect = dom.getBoundingClientRect();
          this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const hits = this.raycaster.intersectObjects(this.planets, true);
          if (hits.length) {
            let obj = hits[0].object; while (obj && obj.parent && obj.parent !== this.mapStage) obj = obj.parent;
            if (obj && typeof obj.userData.chapterIdx === 'number') { this.focusPlanet(obj.userData.chapterIdx); if (this.onPlanetClick) this.onPlanetClick(obj.userData.chapterIdx); }
          }
        }
      });
      window.addEventListener('pointermove', (e) => { if (!this.isDragging) return; const dx = e.clientX - this.lastX; this.lastX = e.clientX; if (this.mode === 'hero') this.heroYaw += dx * 0.013; });
      window.addEventListener('pointerup', () => { this.isDragging = false; });
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05); this.elapsed += dt;

      if (this.stars) this.stars.rotation.z += dt * (0.02 + this.warpLevel * 0.14);
      if (this.nebulaRing) this.nebulaRing.rotation.z -= dt * (0.06 + this.warpLevel * 0.18);

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.34;
        this.heroModel.rotation.y = this.heroYaw;
        this.heroModel.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.4) * 0.07;
        if (this.heroModel.userData.parts.pet) this.heroModel.userData.parts.pet.rotation.y += dt * 1.8;
        if (this.heroRim) this.heroRim.rotation.z += dt * 0.35;
      } else if (this.mode === 'map') {
        this.planets.forEach((pl, idx) => {
          pl.rotation.y += dt * 0.45;
          pl.position.y = pl.userData.baseY + Math.sin(this.elapsed * 1.4 + idx) * 0.24;
          const s = idx === this.selectedPlanetIdx ? 1.15 : 0.94; pl.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'arena') {
        if (this.arenaHero) this.arenaHero.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.6) * 0.06;
        if (this.arenaBoss) this.arenaBoss.rotation.y -= dt * 0.35;
        this.shieldRings.forEach((r, i) => { if (r.visible) { r.rotation.x += dt * (1.1 + i * 0.3); r.rotation.y -= dt * (0.9 + i * 0.25); } });
      } else if (this.mode === 'victory' && this.vGate) {
        this.vGate.rotation.z += dt * 0.65;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel); pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i]; pr.t += dt * 6.2;
        if (pr.t >= 1) { this.spawnBurst(pr.to, pr.color, 18, 0.2); this.fxGroup.remove(pr.mesh); this.projectiles.splice(i, 1); continue; }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t);
      }

      if (this.cineT > 0 && this.mode === 'arena') {
        this.cineT -= dt; const a = (1.4 - this.cineT) * 2.2;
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

  global.CosmicAudio = CosmicAudio;
  global.InterstellarWorld3D = InterstellarWorld3D;
})(window);
