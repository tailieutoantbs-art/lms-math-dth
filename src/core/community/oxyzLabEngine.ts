import * as THREE from 'three';
import { disposeThreeHierarchy } from '@core/game/threeStage';

/**
 * TBS Math Universe — Interactive 3D Spatial Geometry Lab (`Oxyz`)
 *
 * Pure analytic geometry calculators + memory-safe Three.js WebGL interactive viewport
 * with pointer-drag orbit rotation, zoom, planes, spheres, intersection circle, points,
 * vectors, and 3D pyramid cross-sections!
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlaneEq {
  a: number;
  b: number;
  c: number;
  d: number; // ax + by + cz + d = 0
}

export interface SphereEq {
  center: Vec3;
  radius: number;
}

export type OxyzPresetId = 'sphere-plane' | 'pyramid-section' | 'point-plane-dist' | 'skew-lines';

export interface OxyzSceneConfig {
  presetId: OxyzPresetId;
  pointM: Vec3;
  pointA: Vec3;
  pointB: Vec3;
  plane: PlaneEq;
  sphere: SphereEq;
  showPlane: boolean;
  showSphere: boolean;
  showPyramid: boolean;
  showGrid: boolean;
}

export interface OxyzAnalytics {
  distanceAB: number;
  midpointAB: Vec3;
  vectorAB: Vec3;
  planeNormalNorm: number;
  distMToPlane: number;
  distCenterToPlane: number;
  spherePlaneRelation: 'cut' | 'tangent' | 'disjoint';
  intersectionRadius: number | null;
  intersectionCenter: Vec3 | null;
  angleLinePlaneDeg: number;
}

export const OXYZ_PRESETS: Record<OxyzPresetId, { label: string; desc: string; config: OxyzSceneConfig }> = {
  'sphere-plane': {
    label: 'Mặt cầu (S) cắt Mặt phẳng (P)',
    desc: 'Trực quan hóa đường tròn giao tuyến tâm H bán kính r = √(R² − d²) trong không gian Oxyz.',
    config: {
      presetId: 'sphere-plane',
      pointM: { x: 1, y: 2, z: 2 },
      pointA: { x: -2, y: 0, z: 1 },
      pointB: { x: 2, y: 2, z: 3 },
      plane: { a: 0, b: 1, c: 0, d: -1 }, // y = 1
      sphere: { center: { x: 0, y: 0, z: 0 }, radius: 2.5 },
      showPlane: true,
      showSphere: true,
      showPyramid: false,
      showGrid: true,
    },
  },
  'pyramid-section': {
    label: 'Chóp S.ABCD & Thiết diện phẳng',
    desc: 'Hình chóp tứ giác đều S.ABCD cắt bởi mặt phẳng (P) tạo thiết diện trực quan.',
    config: {
      presetId: 'pyramid-section',
      pointM: { x: 0, y: 3.4, z: 0 },
      pointA: { x: -2, y: 0, z: -2 },
      pointB: { x: 2, y: 0, z: 2 },
      plane: { a: 0.25, b: 1, c: 0.15, d: -1.4 },
      sphere: { center: { x: 0, y: 1, z: 0 }, radius: 2 },
      showPlane: true,
      showSphere: false,
      showPyramid: true,
      showGrid: true,
    },
  },
  'point-plane-dist': {
    label: 'Khoảng cách Điểm M đến Mặt phẳng (P)',
    desc: 'Minh họa đoạn vuông góc MH và công thức d(M,(P)) = |ax₀+by₀+cz₀+d|/√(a²+b²+c²).',
    config: {
      presetId: 'point-plane-dist',
      pointM: { x: 1, y: 3, z: 2 },
      pointA: { x: 0, y: 0, z: 0 },
      pointB: { x: 2, y: 1, z: 2 },
      plane: { a: 1, b: 2, c: 2, d: -3 },
      sphere: { center: { x: 1, y: 3, z: 2 }, radius: 1.5 },
      showPlane: true,
      showSphere: false,
      showPyramid: false,
      showGrid: true,
    },
  },
  'skew-lines': {
    label: 'Vectơ, Đường thẳng & Góc với Mặt phẳng',
    desc: 'Quan sát đoạn thẳng AB, trung điểm và góc giữa đường thẳng AB với mặt phẳng (P).',
    config: {
      presetId: 'skew-lines',
      pointM: { x: 2, y: 2.5, z: -1 },
      pointA: { x: -2.5, y: 0.5, z: -1.5 },
      pointB: { x: 2.5, y: 3.0, z: 1.5 },
      plane: { a: 0, b: 1, c: 0, d: 0 },
      sphere: { center: { x: 0, y: 1.5, z: 0 }, radius: 1.2 },
      showPlane: true,
      showSphere: false,
      showPyramid: false,
      showGrid: true,
    },
  },
};

export function crossProduct3D(u: Vec3, v: Vec3): Vec3 {
  return {
    x: u.y * v.z - u.z * v.y,
    y: u.z * v.x - u.x * v.z,
    z: u.x * v.y - u.y * v.x,
  };
}

export function distancePointToPlane(p: Vec3, plane: PlaneEq): number {
  const norm = Math.hypot(plane.a, plane.b, plane.c);
  if (norm < 1e-9) return 0;
  return Math.abs(plane.a * p.x + plane.b * p.y + plane.c * p.z + plane.d) / norm;
}

export function projectPointOntoPlane(p: Vec3, plane: PlaneEq): Vec3 {
  const denom = plane.a * plane.a + plane.b * plane.b + plane.c * plane.c;
  if (denom < 1e-9) return { ...p };
  const t = -(plane.a * p.x + plane.b * p.y + plane.c * p.z + plane.d) / denom;
  return {
    x: p.x + plane.a * t,
    y: p.y + plane.b * t,
    z: p.z + plane.c * t,
  };
}

export function computeOxyzAnalytics(cfg: OxyzSceneConfig): OxyzAnalytics {
  const vectorAB: Vec3 = {
    x: cfg.pointB.x - cfg.pointA.x,
    y: cfg.pointB.y - cfg.pointA.y,
    z: cfg.pointB.z - cfg.pointA.z,
  };
  const distanceAB = Math.hypot(vectorAB.x, vectorAB.y, vectorAB.z);
  const midpointAB: Vec3 = {
    x: (cfg.pointA.x + cfg.pointB.x) / 2,
    y: (cfg.pointA.y + cfg.pointB.y) / 2,
    z: (cfg.pointA.z + cfg.pointB.z) / 2,
  };

  const planeNormalNorm = Math.hypot(cfg.plane.a, cfg.plane.b, cfg.plane.c);
  const distMToPlane = distancePointToPlane(cfg.pointM, cfg.plane);
  const distCenterToPlane = distancePointToPlane(cfg.sphere.center, cfg.plane);

  let spherePlaneRelation: 'cut' | 'tangent' | 'disjoint' = 'disjoint';
  let intersectionRadius: number | null = null;
  let intersectionCenter: Vec3 | null = null;
  const eps = 1e-4;
  if (distCenterToPlane < cfg.sphere.radius - eps) {
    spherePlaneRelation = 'cut';
    intersectionRadius = Math.sqrt(Math.max(0, cfg.sphere.radius * cfg.sphere.radius - distCenterToPlane * distCenterToPlane));
    intersectionCenter = projectPointOntoPlane(cfg.sphere.center, cfg.plane);
  } else if (Math.abs(distCenterToPlane - cfg.sphere.radius) <= eps) {
    spherePlaneRelation = 'tangent';
    intersectionRadius = 0;
    intersectionCenter = projectPointOntoPlane(cfg.sphere.center, cfg.plane);
  }

  let angleLinePlaneDeg = 0;
  if (distanceAB > 1e-6 && planeNormalNorm > 1e-6) {
    const dot = Math.abs(vectorAB.x * cfg.plane.a + vectorAB.y * cfg.plane.b + vectorAB.z * cfg.plane.c);
    const sinPhi = Math.min(1, dot / (distanceAB * planeNormalNorm));
    angleLinePlaneDeg = (Math.asin(sinPhi) * 180) / Math.PI;
  }

  return {
    distanceAB,
    midpointAB,
    vectorAB,
    planeNormalNorm,
    distMToPlane,
    distCenterToPlane,
    spherePlaneRelation,
    intersectionRadius,
    intersectionCenter,
    angleLinePlaneDeg,
  };
}

export function exportOxyzToLatexSnippet(cfg: OxyzSceneConfig, stats: OxyzAnalytics): string {
  const { a, b, c, d } = cfg.plane;
  const pEq = `${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}y ${c >= 0 ? '+' : '-'} ${Math.abs(c)}z ${d >= 0 ? '+' : '-'} ${Math.abs(d)} = 0`;
  return `\\begin{ex}%[T12C05B14-TH-SA-LAB]
Trong không gian $Oxyz$, cho mặt phẳng $(P): ${pEq}$ và điểm $M(${cfg.pointM.x}; ${cfg.pointM.y}; ${cfg.pointM.z})$.
Khoảng cách từ $M$ đến $(P)$ bằng bao nhiêu (làm tròn đến hàng phần trăm)?
\\shortans{${stats.distMToPlane.toFixed(2)}}
\\loigiai{
Ta có $d(M,(P)) = \\dfrac{|${a}(${cfg.pointM.x}) + ${b}(${cfg.pointM.y}) + ${c}(${cfg.pointM.z}) + (${d})|}{\\sqrt{${a}^2+${b}^2+${c}^2}} \\approx ${stats.distMToPlane.toFixed(2)}$.
}
\\end{ex}`;
}

export interface OxyzViewportHandle {
  resetCamera: () => void;
  setAutoRotate: (enabled: boolean) => void;
  dispose: () => void;
}

/**
 * Mounts an interactive Three.js WebGL Oxyz Lab viewport with pointer-drag orbit,
 * zoom, glowing coordinate axes, plane, sphere + intersection circle, and pyramid.
 */
export function mountOxyzLabViewport(
  container: HTMLElement,
  config: OxyzSceneConfig
): OxyzViewportHandle {
  const width = Math.max(320, container.clientWidth || 640);
  const height = Math.max(300, container.clientHeight || 380);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  let yaw = 0.72;
  let pitch = 0.45;
  let radius = 9.5;
  let autoRotate = true;

  const updateCamera = () => {
    camera.position.set(
      radius * Math.cos(pitch) * Math.sin(yaw),
      radius * Math.sin(pitch),
      radius * Math.cos(pitch) * Math.cos(yaw)
    );
    camera.lookAt(0, 0.6, 0);
  };
  updateCamera();

  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
  } catch {
    container.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#e2e8f0;background:#0b1220;border-radius:12px;">Phòng Lab 3D Oxyz (Fallback 2D)</div>';
    return { resetCamera: () => {}, setAutoRotate: () => {}, dispose: () => {} };
  }

  scene.add(new THREE.AmbientLight(0xffffff, 0.78));
  const dir = new THREE.DirectionalLight(0xffffff, 1.0);
  dir.position.set(6, 10, 8);
  scene.add(dir);

  // Coordinate Grid & Axes (Oxyz: X red, Y green, Z blue)
  if (config.showGrid) {
    const grid = new THREE.GridHelper(10, 10, 0x334155, 0x1e293b);
    scene.add(grid);
  }
  const axes = new THREE.AxesHelper(4.5);
  scene.add(axes);

  const stats = computeOxyzAnalytics(config);

  // Point M + perpendicular foot H on plane
  const mMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.4 })
  );
  mMesh.position.set(config.pointM.x, config.pointM.y, config.pointM.z);
  scene.add(mMesh);

  if (config.showPlane && stats.planeNormalNorm > 1e-6) {
    const footH = projectPointOntoPlane(config.pointM, config.plane);
    const hMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    hMesh.position.set(footH.x, footH.y, footH.z);
    scene.add(hMesh);

    const perpGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(config.pointM.x, config.pointM.y, config.pointM.z),
      new THREE.Vector3(footH.x, footH.y, footH.z),
    ]);
    scene.add(new THREE.Line(perpGeo, new THREE.LineBasicMaterial({ color: 0xf43f5e })));

    // Render translucent plane (P)
    const normal = new THREE.Vector3(config.plane.a, config.plane.b, config.plane.c).normalize();
    const originProj = projectPointOntoPlane({ x: 0, y: 0, z: 0 }, config.plane);
    const planeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    planeMesh.position.set(originProj.x, originProj.y, originProj.z);
    planeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    scene.add(planeMesh);

    // Plane border
    const borderGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(7.2, 7.2));
    const border = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    border.position.copy(planeMesh.position);
    border.quaternion.copy(planeMesh.quaternion);
    scene.add(border);
  }

  // Segment AB
  const aMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  aMesh.position.set(config.pointA.x, config.pointA.y, config.pointA.z);
  scene.add(aMesh);
  const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  bMesh.position.set(config.pointB.x, config.pointB.y, config.pointB.z);
  scene.add(bMesh);
  const abGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(config.pointA.x, config.pointA.y, config.pointA.z),
    new THREE.Vector3(config.pointB.x, config.pointB.y, config.pointB.z),
  ]);
  scene.add(new THREE.Line(abGeo, new THREE.LineBasicMaterial({ color: 0x10b981 })));

  // Sphere (S) + Glowing Intersection Circle if cut
  if (config.showSphere) {
    const sphereShell = new THREE.Mesh(
      new THREE.SphereGeometry(config.sphere.radius, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.22,
        roughness: 0.25,
      })
    );
    sphereShell.position.set(config.sphere.center.x, config.sphere.center.y, config.sphere.center.z);
    scene.add(sphereShell);

    const sphereWire = new THREE.Mesh(
      new THREE.SphereGeometry(config.sphere.radius, 18, 12),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, wireframe: true, transparent: true, opacity: 0.22 })
    );
    sphereWire.position.copy(sphereShell.position);
    scene.add(sphereWire);

    if (config.showPlane && stats.spherePlaneRelation === 'cut' && stats.intersectionRadius && stats.intersectionCenter) {
      const normal = new THREE.Vector3(config.plane.a, config.plane.b, config.plane.c).normalize();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(stats.intersectionRadius, 0.055, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      ring.position.set(stats.intersectionCenter.x, stats.intersectionCenter.y, stats.intersectionCenter.z);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      scene.add(ring);
    }
  }

  // Regular Pyramid S.ABCD
  if (config.showPyramid) {
    const cone = new THREE.ConeGeometry(2.8, 3.6, 4);
    const pyrMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const pyr = new THREE.Mesh(cone, pyrMat);
    pyr.position.set(0, 1.8, 0);
    pyr.rotation.y = Math.PI / 4;
    scene.add(pyr);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(cone),
      new THREE.LineBasicMaterial({ color: 0x2dd4bf })
    );
    edges.position.copy(pyr.position);
    edges.rotation.copy(pyr.rotation);
    scene.add(edges);
  }

  // Interactive Pointer Drag Orbit + Wheel Zoom
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  const dom = renderer.domElement;

  const onDown = (e: PointerEvent) => {
    dragging = true;
    autoRotate = false;
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.008;
    pitch = Math.max(-1.25, Math.min(1.25, pitch + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
    updateCamera();
  };
  const onUp = () => {
    dragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    radius = Math.max(4.5, Math.min(18, radius + e.deltaY * 0.005));
    updateCamera();
  };

  dom.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  let animId = 0;
  const loop = () => {
    animId = requestAnimationFrame(loop);
    if (autoRotate && !dragging) {
      yaw += 0.005;
      updateCamera();
    }
    renderer?.render(scene, camera);
  };
  loop();

  return {
    resetCamera: () => {
      yaw = 0.72;
      pitch = 0.45;
      radius = 9.5;
      autoRotate = true;
      updateCamera();
    },
    setAutoRotate: (enabled: boolean) => {
      autoRotate = enabled;
    },
    dispose: () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
      disposeThreeHierarchy(scene);
      renderer?.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    },
  };
}
