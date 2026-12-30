/* ============================================================================
 * TBS MULTIVERSE 3D · GIAI ĐOẠN 5 — KHỐI 9: ĐẤU TRƯỜNG SINH TỒN VƯỢT VŨ MÔN 3D
 * Esports Sci-Fi Battle Royale Engine: Shrinking 3D Energy Storm Zone (Vòng Bo),
 * Parachute Air-Drop Crate (Hòm Thính), Quang Huy & Khánh Linh Exo-Rigs & Chopper
 * ============================================================================ */
(function (global) {
  'use strict';

  class RoyaleAudio {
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
    noise(d, vol, freq, delay) {
      const ctx = this.ensure(); if (!ctx) return;
      const now = ctx.currentTime + (delay || 0), len = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, len, ctx.sampleRate), arr = buf.getChannelData(0);
      for (let i = 0; i < len; i++) arr[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = ctx.createBufferSource(); s.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq || 1200, now);
      const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.2, now); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
      s.connect(flt); flt.connect(g); g.connect(ctx.destination); s.start(now);
    }
    playClick() { this.tone(760, 0.05, 'square', 0.07, 1020); }
    playShot(isHeadshot) {
      this.noise(0.14, isHeadshot ? 0.28 : 0.2, isHeadshot ? 2200 : 1200, 0);
      this.tone(isHeadshot ? 640 : 420, 0.16, 'sawtooth', 0.14, 90);
      if (isHeadshot) { this.tone(1320, 0.22, 'triangle', 0.15, 1980, 0.05); }
    }
    playAirdrop() { this.tone(523, 0.14, 'triangle', 0.12, 784); this.tone(784, 0.22, 'sine', 0.14, 1046, 0.08); }
    playOrbitalStrike() {
      this.tone(180, 0.45, 'sawtooth', 0.16, 880);
      for (let i = 0; i < 4; i++) { this.noise(0.25, 0.28, 520, 0.25 + i * 0.12); this.tone(150, 0.26, 'square', 0.14, 42, 0.25 + i * 0.12); }
    }
    playHitTaken() { this.tone(140, 0.28, 'sawtooth', 0.2, 46); this.noise(0.22, 0.22, 420, 0); }
    playShield() { this.tone(480, 0.16, 'triangle', 0.14, 960); }
    playTick(u) { this.tone(u ? 1040 : 660, 0.05, 'square', u ? 0.1 : 0.05); }
    playBooyah() { [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => this.tone(n, 0.36, 'triangle', 0.15, null, i * 0.085)); }
    playDefeat() { [330, 293, 261, 220].forEach((n, i) => this.tone(n, 0.36, 'sawtooth', 0.11, n * 0.94, i * 0.14)); }
  }

  function rMat(c, m, r, e, ei, ex) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: c, metalness: m != null ? m : 0.55, roughness: r != null ? r : 0.32, emissive: e || 0, emissiveIntensity: ei || 0 }, ex || {}));
  }
  function gMat(c, op) { return new THREE.MeshBasicMaterial({ color: c, transparent: op != null && op < 1, opacity: op != null ? op : 1, side: THREE.DoubleSide }); }

  // EXO-SUIT BATTLE ROYALE HEROES (QUANG HUY & KHÁNH LINH)
  function buildRoyaleHero3D(gender, tier) {
    const t = Math.max(1, Math.min(4, Number(tier) || 1));
    const isMale = gender !== 'female';
    const root = new THREE.Group(), parts = {}, bp = new THREE.Group();
    root.add(bp); parts.bp = bp;

    const tactical = rMat(0x1e293b, 0.65, 0.35);
    const lime = rMat(0x84cc16, 0.25, 0.12, 0x84cc16, 1.35);
    const cyan = rMat(0x22d3ee, 0.25, 0.1, 0x06b6d4, 1.35);
    const gold = rMat(0xf59e0b, 0.8, 0.2, 0xfbbf24, 0.35);
    const white = rMat(0xf1f5f9, 0.45, 0.25);
    const skin = rMat(0xf4ccb0, 0.04, 0.6);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.06, 24), gMat(isMale ? 0x84cc16 : 0x22d3ee, 0.72));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; root.add(ring); parts.baseRing = ring;

    if (isMale) {
      // NAM: CHIẾN BINH ĐẶC NHIỆM TITAN — QUANG HUY
      const ll = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.32), tactical); ll.position.set(-0.22, 0.46, 0);
      const rl = ll.clone(); rl.position.x = 0.22; bp.add(ll, rl);
      const torso = new THREE.Group(); torso.position.y = 1.46;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.98, 0.5), tactical);
      const vest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 0.56), t >= 2 ? gold : rMat(0x334155, 0.6, 0.3)); vest.position.y = 0.1;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.58), lime); core.position.y = 0.16;
      torso.add(chest, vest, core); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.76, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 14), skin));
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), tactical); helm.position.y = 0.05;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.14), lime); visor.position.set(0, 0.06, 0.26);
      head.add(helm, visor); torso.add(head);

      const la = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.24), tactical); la.position.set(-0.58, -0.04, 0.1); torso.add(la);
      const ra = new THREE.Group(); ra.position.set(0.58, 0.28, 0);
      ra.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.24), tactical));
      // Plasma Tactical Rifle
      const rifle = new THREE.Group(); rifle.position.set(-0.08, -0.35, 0.52);
      rifle.add(
        new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 1.35), tactical),
        (() => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.45), lime); b.position.y = 0.06; return b; })()
      );
      ra.add(rifle); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        // Exo-Suit Thruster Wings!
        const jp = new THREE.Group(); jp.position.set(0, 0.15, -0.36);
        [-1, 1].forEach((s) => {
          const thr = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.14), gold); thr.position.set(s * 0.62, 0.22, 0); thr.rotation.z = s * 0.35;
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 6), lime); flame.position.set(s * 0.32, -0.45, 0); flame.rotation.x = Math.PI;
          jp.add(thr, flame);
        });
        torso.add(jp);
      }
      if (t >= 4) {
        const drone = new THREE.Group();
        drone.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.24), gold), new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 18), lime));
        drone.position.set(-1.22, 2.35, 0.2); root.add(drone); parts.pet = drone;
      }
    } else {
      // NỮ: XẠ THỦ CHIẾN THUẬT VALKYRIE — KHÁNH LINH
      const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.88, 10), white); ll.position.set(-0.16, 0.45, 0);
      const rl = ll.clone(); rl.position.x = 0.16; bp.add(ll, rl);
      const torso = new THREE.Group(); torso.position.y = 1.46;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.28, 0.88, 12), white);
      const armor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.42), rMat(0x0284c7, 0.55, 0.25, 0x38bdf8, 0.25)); armor.position.y = 0.14;
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.62, 14), tactical); skirt.position.y = -0.48;
      torso.add(body, armor, skirt); bp.add(torso); parts.torso = torso;

      const head = new THREE.Group(); head.position.set(0, 0.72, 0);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 16), skin));
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), tactical); hair.position.y = 0.04;
      const pony = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.05, 10), tactical); pony.position.set(0, -0.22, -0.34); pony.rotation.x = 0.45;
      const headset = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 8, 20, Math.PI), cyan); headset.position.y = 0.14;
      const scopeEye = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), cyan); scopeEye.position.set(0.11, 0.04, 0.29);
      head.add(hair, pony, headset, scopeEye); torso.add(head);

      const ra = new THREE.Group(); ra.position.set(0.46, 0.26, 0);
      ra.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.68, 8), white));
      // Sleek Laser Sniper Rifle
      const sniper = new THREE.Group(); sniper.position.set(-0.04, -0.28, 0.65);
      sniper.add(
        new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 1.75), white),
        (() => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.85, 8), cyan); l.rotation.x = Math.PI / 2; l.position.y = 0.08; return l; })()
      );
      ra.add(sniper); torso.add(ra); parts.rightArm = ra;

      if (t >= 3) {
        const wings = new THREE.Group(); wings.position.set(0, 0.18, -0.28);
        [-1, 1].forEach((s) => {
          const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 0.05), cyan); w.position.set(s * 0.78, 0.25, 0); w.rotation.z = s * 0.35;
          wings.add(w);
        });
        torso.add(wings);
      }
      if (t >= 4) {
        const drone = new THREE.Group();
        drone.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22), cyan), new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 18), gold));
        drone.position.set(1.22, 2.35, 0.2); root.add(drone); parts.pet = drone;
      }
    }
    root.userData = { gender, tier: t, parts };
    return root;
  }

  class BattleRoyaleWorld3D {
    constructor(el) {
      this.el = el; this.mode = 'hero'; this.clock = new THREE.Clock(); this.elapsed = 0;
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      el.innerHTML = ''; el.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x091318);
      this.scene.fog = new THREE.FogExp2(0x0d1f26, 0.015);
      this.camera = new THREE.PerspectiveCamera(48, (el.clientWidth || window.innerWidth) / (el.clientHeight || window.innerHeight), 0.1, 220);
      this.camera.position.set(0, 3.0, 6.8);
      this.camTarget = new THREE.Vector3(0, 1.5, 0);
      this.camGoalPos = new THREE.Vector3(0, 3.0, 6.8);
      this.camGoalLook = new THREE.Vector3(0, 1.5, 0);

      this.scene.add(new THREE.AmbientLight(0xcffafe, 0.82));
      const sun = new THREE.DirectionalLight(0xffffff, 1.35); sun.position.set(8, 15, 10); this.scene.add(sun);
      const limeL = new THREE.PointLight(0x84cc16, 2.0, 30); limeL.position.set(-5, 5, 3); this.scene.add(limeL);

      this.heroStage = new THREE.Group(); this.mapStage = new THREE.Group();
      this.arenaStage = new THREE.Group(); this.victoryStage = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.heroStage, this.mapStage, this.arenaStage, this.victoryStage, this.fxGroup);

      this.buildStages();

      this.particles = []; this.projectiles = []; this.islands = [];
      this.selectedIslandIdx = 0; this.onIslandClick = null;
      this.heroModel = null; this.arenaHero = null; this.arenaBoss = null;
      this.shakeT = 0; this.shakeM = 0; this.cineT = 0;
      this.heroYaw = 0; this.isDragging = false; this.lastX = 0;
      this.crateDropY = -5; this.crateActive = false;
      this.chestOpened = false; this.raycaster = new THREE.Raycaster(); this.pointer = new THREE.Vector2();

      this.bindEvents(); this.animate();
    }

    buildStages() {
      // Hero Stage Drop-Pod Pad
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 0.4, 8), rMat(0x1e293b, 0.65, 0.35)); pad.position.y = -0.2;
      const rim = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.22, 8), gMat(0x84cc16, 0.85)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.02;
      this.heroStage.add(pad, rim); this.heroRim = rim;

      // Battle Royale Arena Floor + Giant Shrinking 3D Blue-Cyan Storm Zone Cylinder (VÒNG BO!)
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(12, 11.5, 0.6, 24), rMat(0x111827, 0.45, 0.55)); floor.position.y = -0.32;
      const grid = new THREE.GridHelper(22, 22, 0x84cc16, 0x1e3a5f); grid.position.y = 0.01;
      const stormWall = new THREE.Mesh(
        new THREE.CylinderGeometry(11.2, 11.2, 9.5, 36, 1, true),
        gMat(0x06b6d4, 0.24)
      );
      stormWall.position.y = 4.6;
      const stormRing = new THREE.Mesh(new THREE.RingGeometry(10.9, 11.3, 48), gMat(0x38bdf8, 0.92));
      stormRing.rotation.x = -Math.PI / 2; stormRing.position.y = 0.06;
      this.stormWall = stormWall; this.stormRing = stormRing;
      this.arenaStage.add(floor, grid, stormWall, stormRing);

      // Parachute Air-Drop Supply Crate (Hòm Thính 3D!)
      const crate = new THREE.Group();
      crate.add(
        new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), rMat(0xdc2626, 0.4, 0.35)),
        new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 1.16), rMat(0xfbbf24, 0.7, 0.2)),
        (() => { const chute = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), gMat(0xfef08a, 0.72)); chute.position.y = 2.0; return chute; })()
      );
      crate.visible = false;
      this.airdropCrate = crate;
      this.arenaStage.add(crate);

      // Victory Stage: Extraction Helicopter + Golden Supply Crate!
      const vPad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.4, 12), rMat(0x1e293b, 0.6, 0.3)); vPad.position.y = -0.2;
      const hMark = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.0, 32), gMat(0xfbbf24, 0.85)); hMark.rotation.x = -Math.PI / 2; hMark.position.y = 0.02;
      const chopper = new THREE.Group(); chopper.position.set(0, 1.4, -0.6);
      chopper.add(
        new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 2.6), rMat(0x1e293b, 0.6, 0.3)),
        (() => { const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 2.2), rMat(0x334155, 0.6, 0.3)); tail.position.set(0, 0.15, -2.1); return tail; })(),
        (() => { const glass = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.52, 0.8), gMat(0x22d3ee, 0.75)); glass.position.set(0, 0.12, 1.15); return glass; })()
      );
      const rotor = new THREE.Group(); rotor.position.set(0, 0.62, 0);
      rotor.add(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 0.2), rMat(0xfbbf24, 0.8, 0.2)), new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 4.4), rMat(0xfbbf24, 0.8, 0.2)));
      chopper.add(rotor);
      this.vChopper = chopper; this.vRotor = rotor;
      this.victoryStage.add(vPad, hMark, chopper);
    }

    setMode(m) {
      this.mode = m;
      this.heroStage.visible = m === 'hero'; this.mapStage.visible = m === 'map';
      this.arenaStage.visible = m === 'arena'; this.victoryStage.visible = m === 'victory';
      if (m === 'hero') { this.camGoalPos.set(0, 2.35, 6.2); this.camGoalLook.set(0, 1.55, 0); }
      else if (m === 'map') { this.focusIsland(this.selectedIslandIdx || 0); }
      else if (m === 'arena') { this.camGoalPos.set(0, 4.5, 11.4); this.camGoalLook.set(0, 1.5, 0); }
      else if (m === 'victory') { this.camGoalPos.set(0, 3.0, 6.4); this.camGoalLook.set(0, 1.4, -0.4); }
    }

    setPreviewHero(g, t) {
      if (this.heroModel) this.heroStage.remove(this.heroModel);
      this.heroModel = buildRoyaleHero3D(g, t);
      this.heroStage.add(this.heroModel);
      this.spawnBurst(new THREE.Vector3(0, 1.5, 0), g === 'female' ? 0x22d3ee : 0x84cc16, 22, 0.18);
    }
    triggerPreviewShot(isUlt) {
      this.spawnBurst(new THREE.Vector3(0, 1.5, 1.2), isUlt ? 0xfbbf24 : 0x84cc16, isUlt ? 45 : 20, 0.22);
      this.shake(isUlt ? 0.3 : 0.14, 0.26);
    }

    buildZoneMap(chapters) {
      while (this.mapStage.children.length) this.mapStage.remove(this.mapStage.children[0]);
      this.islands = [];
      const spacing = 6.7, span = (chapters.length - 1) * spacing;
      chapters.forEach((ch, idx) => {
        const isl = new THREE.Group();
        const c = ch.theme.color || 0x84cc16;
        isl.add(
          new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.0, 0.5, 8), rMat(0x1e293b, 0.6, 0.4)),
          (() => { const rm = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.07, 6, 24), gMat(c, 0.85)); rm.rotation.x = Math.PI / 2; rm.position.y = 0.28; return rm; })(),
          (() => { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.65, 2.2, 6), rMat(c, 0.35, 0.2, c, 0.7)); tw.position.y = 1.2; return tw; })(),
          (() => { const bc = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), gMat(0xfef08a, 0.95)); bc.position.y = 2.65; return bc; })()
        );
        const x = idx * spacing - span / 2, z = Math.sin(idx * 1.15) * 2.5, y = Math.cos(idx * 0.9) * 0.55;
        isl.position.set(x, y, z); isl.userData = { baseY: y, chapterIdx: idx };
        this.mapStage.add(isl); this.islands.push(isl);
        if (idx < chapters.length - 1) {
          const nx = (idx + 1) * spacing - span / 2, nz = Math.sin((idx + 1) * 1.15) * 2.5, ny = Math.cos((idx + 1) * 0.9) * 0.55;
          const p1 = new THREE.Vector3(x, y + 0.3, z), p2 = new THREE.Vector3(nx, ny + 0.3, nz);
          const mid = p1.clone().add(p2).multiplyScalar(0.5); mid.y += 1.0;
          this.mapStage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, mid, p2), 20, 0.09, 6, false), gMat(0x84cc16, 0.68)));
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
      this.camGoalLook.set(t.position.x, t.position.y + 1.0, t.position.z);
    }

    setupArena(gender, tier, accentHex, isBoss) {
      if (this.arenaHero) this.arenaStage.remove(this.arenaHero);
      if (this.arenaBoss) this.arenaStage.remove(this.arenaBoss);

      this.arenaHero = buildRoyaleHero3D(gender, tier);
      this.arenaHero.position.set(-3.4, 0, 0.4);
      this.arenaHero.rotation.y = Math.PI * 0.45;
      this.arenaStage.add(this.arenaHero);

      // Tactical Mech-Boss Target
      const boss = new THREE.Group();
      const s = isBoss ? 1.45 : 1.1;
      const dark = rMat(0x1f2937, 0.7, 0.35), glow = rMat(accentHex || 0xef4444, 0.25, 0.1, accentHex || 0xef4444, 1.35);
      boss.add(
        (() => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 1.1), dark); b.position.y = 1.5; return b; })(),
        (() => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), glow); c.position.set(0, 1.65, 0.56); return c; })(),
        (() => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.58, 0.78), dark); h.position.y = 2.55; return h; })(),
        (() => { const v = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.12), gMat(0xfef08a, 1)); v.position.set(0, 2.58, 0.4); return v; })()
      );
      boss.scale.setScalar(s);
      boss.position.set(3.4, 0, -0.2);
      boss.rotation.y = -Math.PI * 0.45;
      this.arenaBoss = boss;
      this.arenaStage.add(boss);
      this.setStormRatio(1.0);
    }

    // Shrinks the 3D Storm Zone Cylinder visibly around the Arena!
    setStormRatio(ratio) {
      const r = 0.42 + Math.max(0, Math.min(1, ratio)) * 0.58;
      if (this.stormWall) {
        this.stormWall.scale.set(r, 1, r);
        this.stormWall.material.color.setHex(ratio < 0.28 ? 0xef4444 : 0x06b6d4);
      }
      if (this.stormRing) {
        this.stormRing.scale.set(r, r, 1);
        this.stormRing.material.color.setHex(ratio < 0.28 ? 0xef4444 : 0x38bdf8);
      }
    }

    dropAirSupply() {
      this.crateActive = true;
      this.crateDropY = 8.5;
      this.airdropCrate.position.set(-0.8, 8.5, 1.4);
      this.airdropCrate.visible = true;
    }

    firePlayerShot(opts) {
      const o = opts || {};
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaHero.position.clone().add(new THREE.Vector3(0.6, 1.6, 0));
      const to = this.arenaBoss.position.clone().add(new THREE.Vector3(0, 1.8, 0));
      const col = o.ultimate ? 0xfbbf24 : (o.headshot ? 0x84cc16 : 0x22d3ee);
      if (o.ultimate) {
        this.cineT = 1.3;
        for (let i = 0; i < 6; i++) {
          this.spawnProjectile(to.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 9 + i, 0)), to, i % 2 === 0 ? 0xfbbf24 : 0xef4444, 0.34);
        }
        setTimeout(() => { this.spawnBurst(to, 0xfbbf24, 72, 0.34); this.shake(0.45, 0.55); }, 250);
      } else {
        this.spawnProjectile(from, to, col, o.headshot ? 0.3 : 0.2);
        setTimeout(() => { this.spawnBurst(to, col, o.headshot ? 52 : 24, 0.24); this.shake(o.headshot ? 0.28 : 0.12, 0.22); }, 150);
      }
    }

    fireEnemyShot(blocked) {
      if (!this.arenaHero || !this.arenaBoss) return;
      const from = this.arenaBoss.position.clone().add(new THREE.Vector3(-0.6, 1.8, 0));
      const to = this.arenaHero.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.spawnProjectile(from, to, 0xef4444, 0.24);
      setTimeout(() => { this.spawnBurst(to, blocked ? 0x22d3ee : 0xef4444, 34, 0.22); this.shake(blocked ? 0.14 : 0.34, 0.32); }, 180);
    }

    spawnBurst(origin, hex, count, speed) {
      const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14), mat = gMat(hex, 0.95);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat); m.position.copy(origin);
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.1, Math.random() - 0.5).normalize().multiplyScalar((0.4 + Math.random() * 0.9) * (speed || 0.2));
        this.fxGroup.add(m); this.particles.push({ mesh: m, vel: v, life: 0.6 + Math.random() * 0.4 });
      }
    }
    spawnProjectile(from, to, hex, r) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r || 0.2, 8, 8), rMat(hex, 0.2, 0.1, hex, 1.6));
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

      if (this.mode === 'hero' && this.heroModel) {
        if (!this.isDragging) this.heroYaw += dt * 0.34;
        this.heroModel.rotation.y = this.heroYaw;
        this.heroModel.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.6) * 0.06;
        if (this.heroModel.userData.parts.pet) this.heroModel.userData.parts.pet.rotation.y += dt * 2.0;
        if (this.heroRim) this.heroRim.rotation.z += dt * 0.4;
      } else if (this.mode === 'map') {
        this.islands.forEach((isl, idx) => {
          isl.position.y = isl.userData.baseY + Math.sin(this.elapsed * 1.5 + idx) * 0.2;
          const s = idx === this.selectedIslandIdx ? 1.12 : 0.96; isl.scale.lerp(new THREE.Vector3(s, s, s), dt * 5);
        });
      } else if (this.mode === 'arena') {
        if (this.arenaHero) this.arenaHero.userData.parts.bp.position.y = Math.sin(this.elapsed * 2.8) * 0.06;
        if (this.crateActive && this.airdropCrate) {
          this.crateDropY = Math.max(0.55, this.crateDropY - dt * 3.8);
          this.airdropCrate.position.y = this.crateDropY;
          this.airdropCrate.rotation.y += dt * 1.4;
        }
      } else if (this.mode === 'victory' && this.vRotor) {
        this.vRotor.rotation.y += dt * 18;
        this.vChopper.position.y = 1.4 + Math.sin(this.elapsed * 2.4) * 0.22;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.life -= dt;
        if (pt.life <= 0) { this.fxGroup.remove(pt.mesh); this.particles.splice(i, 1); continue; }
        pt.mesh.position.add(pt.vel); pt.vel.y -= dt * 0.16; pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i]; pr.t += dt * 6.5;
        if (pr.t >= 1) { this.spawnBurst(pr.to, pr.color, 16, 0.18); this.fxGroup.remove(pr.mesh); this.projectiles.splice(i, 1); continue; }
        pr.mesh.position.lerpVectors(pr.from, pr.to, pr.t);
      }

      if (this.cineT > 0 && this.mode === 'arena') {
        this.cineT -= dt; const a = (1.3 - this.cineT) * 2.2;
        this.camera.position.lerp(new THREE.Vector3(Math.sin(a) * 8.5, 5.0, Math.cos(a) * 8.5), dt * 6);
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

  global.RoyaleAudio = RoyaleAudio;
  global.BattleRoyaleWorld3D = BattleRoyaleWorld3D;
})(window);
