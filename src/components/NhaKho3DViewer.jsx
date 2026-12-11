import { useEffect, useRef, useState } from 'react';

const G = {
  W: 4.4,
  HALF_W: 2.2,
  L_TOTAL: 40.0,
  Z_KHO_END: 12.0,
  Z_CANOPY: 13.2,
  Z_MID_END: 30.0,
  Z_GATE: 40.0,
  COL_X: 2.07,
  COL_ZS: [0.16, 4.0, 8.0, 11.94],
  COL_SZ: 0.1,
  BEAM_W: 0.06,
  BEAM_H: 0.12,
  PURLIN_W: 0.05,
  PURLIN_H: 0.1,
  N_PURLINS: 14,
  CURB_H: 0.35,
  PANEL_T: 0.08,
  DOOR_W: 1.6,
  DOOR_H: 2.2,
  FENCE_H: 2.1,
  WC_X0: 1.2,
  WC_X1: 2.2,
  WC_Z0: 12.0,
  WC_Z1: 14.0,
  WC_H: 2.5,
  GATE_W: 3.6,
  GATE_H: 2.2,
  PILLAR_W: 0.4,
  PILLAR_H: 2.4,
};

let threeLoadPromise = null;
function loadThreeScript() {
  if (typeof window !== 'undefined' && window.THREE) {
    return Promise.resolve(window.THREE);
  }
  if (!threeLoadPromise) {
    threeLoadPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-vtc-three="1"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.THREE));
        existing.addEventListener('error', reject);
        return;
      }
      const script = document.createElement('script');
      script.src = '/libs/three.min.js';
      script.async = true;
      script.dataset.vtcThree = '1';
      script.onload = () => (window.THREE ? resolve(window.THREE) : reject(new Error('THREE missing')));
      script.onerror = () => reject(new Error('Failed to load Three.js'));
      document.head.appendChild(script);
    });
  }
  return threeLoadPromise;
}

function getCamPreset(name, aspect) {
  // Automatically pull camera back on narrow portrait mobile screens
  const mobileScale =
    aspect < 0.65 ? 1.85 : aspect < 0.85 ? 1.48 : aspect < 1.15 ? 1.24 : aspect < 1.45 ? 1.08 : 1.0;
  const presets = {
    hero: { target: [0.2, 1.5, 20.6], radius: 49.5 * mobileScale, theta: -0.80, phi: 1.24 },
    kho:  { target: [0.1, 2.2, 8.6],  radius: 21.8 * Math.min(mobileScale, 1.38), theta: -0.76, phi: 1.27 },
    gate: { target: [0.0, 1.25, 35.4], radius: 16.8 * Math.min(mobileScale, 1.35), theta: -0.58, phi: 1.30 },
    side: { target: [0.0, 2.0, 19.6], radius: 46.5 * mobileScale, theta: -1.56, phi: 1.44 },
  };
  return presets[name] || presets.hero;
}

export default function NhaKho3DViewer({
  pa = 'PA1',
  roofMode = 'cut',
  wallMode = 'cut',
  camPreset = 'hero',
  camTrigger = 0,
  showDims = false,
  isFullscreen = false,
  onToggleFullscreen,
  onResetCam,
}) {
  const hostRef = useRef(null);
  const apiRef = useRef(null);
  const [status, setStatus] = useState('loading');
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    let disposed = false;
    const cleanupFns = [];

    loadThreeScript()
      .then((THREE) => {
        if (disposed || !hostRef.current) return;
        const container = hostRef.current;

        let renderer;
        try {
          renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
          });
        } catch {
          setStatus('fallback');
          return;
        }

        const initW = Math.max(container.clientWidth || 340, 280);
        const initH = Math.max(container.clientHeight || 300, 240);

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(initW, initH);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.99;

        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();

        // Studio daylight sky dome
        const skyGeo = new THREE.SphereGeometry(220, 28, 20);
        const skyMat = new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          uniforms: {
            topColor: { value: new THREE.Color(0x6da6dc) },
            horizonColor: { value: new THREE.Color(0xeef3f7) },
            bottomColor: { value: new THREE.Color(0xdedbd4) },
          },
          vertexShader: `
            varying vec3 vWorldPos;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorldPos = wp.xyz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform vec3 topColor;
            uniform vec3 horizonColor;
            uniform vec3 bottomColor;
            varying vec3 vWorldPos;
            void main() {
              float h = normalize(vWorldPos).y;
              vec3 col = h >= 0.0
                ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.56))
                : mix(horizonColor, bottomColor, pow(clamp(-h, 0.0, 1.0), 0.5));
              gl_FragColor = vec4(col, 1.0);
            }
          `,
        });
        const skyMesh = new THREE.Mesh(skyGeo, skyMat);
        skyMesh.userData.nonPickable = true;
        scene.add(skyMesh);

        const camera = new THREE.PerspectiveCamera(32, initW / initH, 0.1, 380);

        // Warm Southern Vietnam 9:30 AM Daylight Lighting (Palette 1 — Warm Tropical Industrial)
        const hemi = new THREE.HemisphereLight(0xf6f9ff, 0xc7bfb2, 0.62);
        hemi.position.set(0, 36, 20);
        scene.add(hemi);

        const sun = new THREE.DirectionalLight(0xfff1d6, 1.38);
        sun.position.set(-24, 34, 44);
        sun.target.position.set(0, 0, 20);
        scene.add(sun.target);
        sun.castShadow = true;
        const isSmallMobile = window.innerWidth < 640;
        sun.shadow.mapSize.width = isSmallMobile ? 1024 : 2048;
        sun.shadow.mapSize.height = isSmallMobile ? 1024 : 2048;
        sun.shadow.camera.near = 6;
        sun.shadow.camera.far = 115;
        sun.shadow.camera.left = -28;
        sun.shadow.camera.right = 28;
        sun.shadow.camera.top = 28;
        sun.shadow.camera.bottom = -28;
        sun.shadow.bias = -0.0004;
        sun.shadow.normalBias = 0.018;
        scene.add(sun);

        const fill = new THREE.DirectionalLight(0xdce8f8, 0.34);
        fill.position.set(24, 18, -10);
        scene.add(fill);

        // Procedural Architectural Textures
        const createGrassTexture = () => {
          const S = 256;
          const c = document.createElement('canvas');
          c.width = S;
          c.height = S;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#487c38';
          ctx.fillRect(0, 0, S, S);
          for (let i = 0; i < 4500; i++) {
            const x = Math.random() * S;
            const y = Math.random() * S;
            const t = Math.random();
            ctx.fillStyle = t < 0.35 ? 'rgba(44,82,34,0.38)' : t < 0.72 ? 'rgba(92,138,64,0.32)' : 'rgba(128,166,82,0.24)';
            ctx.fillRect(x, y, 2, 3);
          }
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(3, 18);
          tex.anisotropy = 4;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        };

        const createConcreteTexture = (repX, repY, baseHex, jointStepPx) => {
          const S = 256;
          const c = document.createElement('canvas');
          c.width = S;
          c.height = S;
          const ctx = c.getContext('2d');
          ctx.fillStyle = baseHex;
          ctx.fillRect(0, 0, S, S);
          for (let i = 0; i < 2400; i++) {
            ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(40,50,60,0.035)';
            ctx.fillRect(Math.random() * S, Math.random() * S, 2, 2);
          }
          if (jointStepPx > 0) {
            ctx.strokeStyle = 'rgba(85,96,110,0.22)';
            ctx.lineWidth = 2;
            for (let p = 0; p <= S; p += jointStepPx) {
              ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
            }
          }
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repX, repY);
          tex.anisotropy = 8;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        };

        const createRibbedPanelTexture = () => {
          const W = 256;
          const H = 256;
          const c = document.createElement('canvas');
          c.width = W;
          c.height = H;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#f4f1ea';
          ctx.fillRect(0, 0, W, H);
          const nRibs = 12;
          const rw = W / nRibs;
          for (let i = 0; i < nRibs; i++) {
            const x = i * rw;
            ctx.fillStyle = 'rgba(130,122,108,0.16)';
            ctx.fillRect(x, 0, 2, H);
            ctx.fillStyle = 'rgba(255,253,248,0.55)';
            ctx.fillRect(x + 2, 0, 2, H);
          }
          ctx.fillStyle = 'rgba(92,86,78,0.34)';
          ctx.fillRect(0, 0, 2, H);
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(6, 1);
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        };

        const createAnthraciteRoofTexture = () => {
          const W = 256;
          const H = 256;
          const c = document.createElement('canvas');
          c.width = W;
          c.height = H;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#3a4047';
          ctx.fillRect(0, 0, W, H);
          const nRibs = 16;
          const rw = W / nRibs;
          for (let i = 0; i < nRibs; i++) {
            const x = i * rw;
            ctx.fillStyle = 'rgba(18,22,26,0.38)';
            ctx.fillRect(x, 0, 3, H);
            ctx.fillStyle = 'rgba(128,138,150,0.22)';
            ctx.fillRect(x + 3, 0, 2, H);
          }
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(4, 1);
          tex.anisotropy = 8;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        };

        const createCarYardTexture = () => {
          const W = 512;
          const H = 1024;
          const c = document.createElement('canvas');
          c.width = W;
          c.height = H;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#cbc8c1';
          ctx.fillRect(0, 0, W, H);
          for (let i = 0; i < 4200; i++) {
            ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,252,245,0.04)' : 'rgba(62,58,52,0.04)';
            ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
          }
          ctx.strokeStyle = 'rgba(92,88,82,0.24)';
          ctx.lineWidth = 2;
          for (let y = 0; y <= H; y += 128) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
          }
          ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
          const pxX = W / 4.4;
          const pxY = H / 10.0;
          const stallW = 2.6 * pxX;
          const stallL = 5.4 * pxY;
          const sx = (W - stallW) / 2 - 0.15 * pxX;
          const sy = 2.4 * pxY;
          ctx.strokeStyle = 'rgba(255,253,248,0.68)';
          ctx.lineWidth = 5;
          ctx.strokeRect(sx, sy, stallW, stallL);
          const tex = new THREE.CanvasTexture(c);
          tex.anisotropy = 8;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        };

        // Materials — Palette 1: Warm Tropical Industrial (#3A4047 / #F4F1EA / #6E7378 / #2C3137 / #EFECE6 / #C9C7C1)
        const MAT = {
          ground:       new THREE.MeshStandardMaterial({ color: 0xddd8ce, roughness: 0.96, metalness: 0.0 }),
          road:         new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.92, metalness: 0.02 }),
          concreteKho:  new THREE.MeshStandardMaterial({ map: createConcreteTexture(2, 6, '#c8c6c0', 128), roughness: 0.68, metalness: 0.04 }),
          concreteWalk: new THREE.MeshStandardMaterial({ map: createConcreteTexture(1, 14, '#cfcCC6', 64), roughness: 0.84, metalness: 0.01 }),
          concreteCurb: new THREE.MeshStandardMaterial({ color: 0x82878c, roughness: 0.86, metalness: 0.02 }),
          brickCurb:    new THREE.MeshStandardMaterial({ color: 0x6e7378, roughness: 0.84, metalness: 0.02 }),
          brickWall:    new THREE.MeshStandardMaterial({ color: 0xefece6, roughness: 0.88, metalness: 0.01 }),
          rcBeam:       new THREE.MeshStandardMaterial({ color: 0xbcb9b2, roughness: 0.85, metalness: 0.02 }),
          fenceSolid:   new THREE.MeshStandardMaterial({ color: 0xefece6, roughness: 0.90, metalness: 0.01 }),
          fenceCap:     new THREE.MeshStandardMaterial({ color: 0xc2beb6, roughness: 0.84, metalness: 0.02 }),
          fenceGhost:   new THREE.MeshStandardMaterial({ color: 0xb8b2a6, transparent: true, opacity: 0.14, roughness: 0.8, depthWrite: false }),
          grass:        new THREE.MeshStandardMaterial({ map: createGrassTexture(), roughness: 0.95, metalness: 0.0 }),
          foliage1:     new THREE.MeshStandardMaterial({ color: 0x2f632e, roughness: 0.88 }),
          foliage2:     new THREE.MeshStandardMaterial({ color: 0x437c3b, roughness: 0.85 }),
          foliage3:     new THREE.MeshStandardMaterial({ color: 0x5d9448, roughness: 0.86 }),
          flower1:      new THREE.MeshStandardMaterial({ color: 0xd94e64, roughness: 0.72 }),
          flower2:      new THREE.MeshStandardMaterial({ color: 0xf0b43c, roughness: 0.72 }),
          flower3:      new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.75 }),
          woodTrunk:    new THREE.MeshStandardMaterial({ color: 0x6d503a, roughness: 0.92 }),
          steelMain:    new THREE.MeshStandardMaterial({ color: 0x2c3137, roughness: 0.36, metalness: 0.56 }),
          steelSec:     new THREE.MeshStandardMaterial({ color: 0x3b424a, roughness: 0.38, metalness: 0.52 }),
          steelDark:    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.36, metalness: 0.62 }),
          steelGate:    new THREE.MeshStandardMaterial({ color: 0x2c3137, roughness: 0.36, metalness: 0.58 }),
          steelGalv:    new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.28, metalness: 0.76 }),
          panelWall:    new THREE.MeshStandardMaterial({ map: createRibbedPanelTexture(), roughness: 0.42, metalness: 0.14 }),
          panelTrim:    new THREE.MeshStandardMaterial({ color: 0x4b525a, roughness: 0.34, metalness: 0.52 }),
          panelDoor:    new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.38, metalness: 0.18 }),
          roofTop:      new THREE.MeshStandardMaterial({ map: createAnthraciteRoofTexture(), color: 0xffffff, roughness: 0.42, metalness: 0.34, side: THREE.DoubleSide }),
          roofFoil:     new THREE.MeshStandardMaterial({ color: 0xc9d0d6, roughness: 0.36, metalness: 0.54, side: THREE.DoubleSide }),
          flashing:     new THREE.MeshStandardMaterial({ color: 0x343a40, roughness: 0.38, metalness: 0.50 }),
          inox:         new THREE.MeshStandardMaterial({ color: 0xd6dde3, roughness: 0.18, metalness: 0.90 }),
          pvc:          new THREE.MeshStandardMaterial({ color: 0x6c737a, roughness: 0.46, metalness: 0.08 }),
          wcWall:       new THREE.MeshStandardMaterial({ color: 0xefece6, roughness: 0.86, metalness: 0.02 }),
          wcPlinth:     new THREE.MeshStandardMaterial({ color: 0x6e7378, roughness: 0.84 }),
          wcDoorFrame:  new THREE.MeshStandardMaterial({ color: 0x2c3137, roughness: 0.38, metalness: 0.52 }),
          wcGlass:      new THREE.MeshStandardMaterial({ color: 0xcce0ee, roughness: 0.15, metalness: 0.12, transparent: true, opacity: 0.78 }),
          pillarBody:   new THREE.MeshStandardMaterial({ color: 0xefece6, roughness: 0.86 }),
          pillarCap:    new THREE.MeshStandardMaterial({ color: 0x454b52, roughness: 0.55, metalness: 0.20 }),
          carBody:      new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.24, metalness: 0.28 }),
          carGlass:     new THREE.MeshStandardMaterial({ color: 0x242e38, roughness: 0.12, metalness: 0.42 }),
          carTire:      new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.88 }),
          carRim:       new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.26, metalness: 0.78 }),
          carRed:       new THREE.MeshStandardMaterial({ color: 0xcf2626, roughness: 0.30, metalness: 0.15 }),
          rackSteel:    new THREE.MeshStandardMaterial({ color: 0x2c3137, roughness: 0.45, metalness: 0.50 }),
          rackOrange:   new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.48, metalness: 0.35 }),
          boxCard:      new THREE.MeshStandardMaterial({ color: 0xd6bfa2, roughness: 0.90 }),
          ledBody:      new THREE.MeshStandardMaterial({ color: 0x2c3137, roughness: 0.40, metalness: 0.55 }),
          ledGlow:      new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xffecc2, emissiveIntensity: 0.55, roughness: 0.2 }),
          dbPanel:      new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: 0.38, metalness: 0.42 }),
          edgeMain:     new THREE.LineBasicMaterial({ color: 0x1a1e22, transparent: true, opacity: 0.42 }),
          edgeLight:    new THREE.LineBasicMaterial({ color: 0x6b6760, transparent: true, opacity: 0.22 }),
          edgeGhost:    new THREE.LineBasicMaterial({ color: 0x6b6760, transparent: true, opacity: 0.18 }),
        };

        const addEdgedMesh = (parent, geo, mat, edgeMat, cast = true, receive = true) => {
          const m = new THREE.Mesh(geo, mat);
          m.castShadow = cast;
          m.receiveShadow = receive;
          if (edgeMat) {
            const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), edgeMat);
            e.userData.nonPickable = true;
            m.add(e);
          }
          parent.add(m);
          return m;
        };

        const addStrutBox = (parent, p1, p2, w, d, mat, edgeMat) => {
          const dir = new THREE.Vector3().subVectors(p2, p1);
          const len = dir.length();
          if (len < 1e-4) return null;
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
          const m = addEdgedMesh(parent, new THREE.BoxGeometry(w, len, d), mat, edgeMat);
          m.position.copy(mid);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          return m;
        };

        const addStrutPipe = (parent, p1, p2, diameter, mat, radialSegs = 10) => {
          const dir = new THREE.Vector3().subVectors(p2, p1);
          const len = dir.length();
          if (len < 1e-4) return null;
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
          const m = new THREE.Mesh(new THREE.CylinderGeometry(diameter / 2, diameter / 2, len, radialSegs), mat);
          m.castShadow = true;
          m.receiveShadow = true;
          m.position.copy(mid);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          parent.add(m);
          return m;
        };

        // 1. SITE CONTEXT, SLABS, GARDENS, WALKWAY, WC (NO WATER TANK), CAR YARD & GATE
        const siteGroup = new THREE.Group();
        scene.add(siteGroup);

        const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), MAT.ground);
        groundMesh.rotation.x = -Math.PI / 2;
        groundMesh.position.set(0, -0.18, 20);
        groundMesh.receiveShadow = true;
        siteGroup.add(groundMesh);

        const gridHelper = new THREE.GridHelper(72, 72, 0xcad4e0, 0xdce3ec);
        gridHelper.position.set(0, -0.175, 20);
        gridHelper.userData.nonPickable = true;
        siteGroup.add(gridHelper);

        const sidewalk = addEdgedMesh(siteGroup, new THREE.BoxGeometry(8.8, 0.12, 1.8), MAT.concreteWalk, MAT.edgeLight, false, true);
        sidewalk.position.set(0, -0.09, 41.0);
        const roadStrip = addEdgedMesh(siteGroup, new THREE.BoxGeometry(12.0, 0.08, 3.6), MAT.road, null, false, true);
        roadStrip.position.set(0, -0.14, 43.7);
        const basePad = addEdgedMesh(siteGroup, new THREE.BoxGeometry(4.76, 0.10, 40.30), MAT.concreteCurb, MAT.edgeLight, false, true);
        basePad.position.set(0, -0.13, 20.0);

        const khoSlab = addEdgedMesh(siteGroup, new THREE.BoxGeometry(G.W, 0.10, G.Z_KHO_END), MAT.concreteKho, MAT.edgeLight, false, true);
        khoSlab.position.set(0, -0.05, 6.0);
        const canopyApron = addEdgedMesh(siteGroup, new THREE.BoxGeometry(1.65, 0.08, 1.20), MAT.concreteWalk, MAT.edgeLight, false, true);
        canopyApron.position.set(0.375, -0.055, 12.60);
        const doorSlidePad = addEdgedMesh(siteGroup, new THREE.BoxGeometry(0.95, 0.08, 0.28), MAT.concreteWalk, MAT.edgeLight, false, true);
        doorSlidePad.position.set(-0.925, -0.055, 12.14);
        const walkSlab = addEdgedMesh(siteGroup, new THREE.BoxGeometry(1.20, 0.08, 18.00), MAT.concreteWalk, MAT.edgeLight, false, true);
        walkSlab.position.set(0.60, -0.060, 21.0);

        for (const [hx, hz] of [[-1.92, 12.24], [0.24, 21.00], [0.24, 30.28]]) {
          addEdgedMesh(siteGroup, new THREE.BoxGeometry(0.42, 0.03, 0.42), MAT.rcBeam, MAT.edgeMain, false, true).position.set(hx, -0.012, hz);
          addEdgedMesh(siteGroup, new THREE.BoxGeometry(0.32, 0.034, 0.32), MAT.steelDark, MAT.edgeLight, false, true).position.set(hx, -0.011, hz);
        }

        const lawnLeftMain = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.06, 16.74), MAT.grass);
        lawnLeftMain.position.set(-1.12, -0.065, 21.60);
        lawnLeftMain.receiveShadow = true;
        siteGroup.add(lawnLeftMain);
        const lawnLeftSub = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.92), MAT.grass);
        lawnLeftSub.position.set(-1.34, -0.065, 12.74);
        lawnLeftSub.receiveShadow = true;
        siteGroup.add(lawnLeftSub);

        const addCurb = (w, d, x, z) => {
          const c = addEdgedMesh(siteGroup, new THREE.BoxGeometry(w, 0.16, d), MAT.brickCurb, MAT.edgeLight, true, true);
          c.position.set(x, 0.02, z);
        };
        addCurb(0.10, 16.82, -0.05, 21.59);
        addCurb(0.45, 0.10, -0.225, 13.20);
        addCurb(0.10, 0.96, -0.45, 12.72);
        addCurb(0.95, 0.10, -0.925, 12.28);
        addCurb(2.20, 0.10, -1.10, 29.95);

        const lawnRight = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 15.90), MAT.grass);
        lawnRight.position.set(1.72, -0.065, 22.00);
        lawnRight.receiveShadow = true;
        siteGroup.add(lawnRight);
        addCurb(0.10, 16.00, 1.25, 22.00);
        addCurb(1.00, 0.10, 1.70, 29.95);

        const addShrub = (x, z, r, h, foliageMat, flowerMat) => {
          const g = new THREE.Group();
          g.position.set(x, -0.03, z);
          const blobs = [
            [0, h * 0.48, 0, r],
            [r * 0.42, h * 0.36, r * 0.25, r * 0.72],
            [-r * 0.38, h * 0.34, -r * 0.22, r * 0.68],
          ];
          for (const [bx, by, bz, br] of blobs) {
            const sp = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 1), foliageMat);
            sp.scale.set(1.0, h / (r * 1.45), 1.0);
            sp.position.set(bx, by, bz);
            sp.castShadow = true;
            sp.receiveShadow = true;
            g.add(sp);
          }
          if (flowerMat) {
            for (let i = 0; i < 5; i++) {
              const a = (i / 5) * Math.PI * 2 + x;
              const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.19, 0), flowerMat);
              fl.position.set(Math.cos(a) * r * 0.56, h * 0.60, Math.sin(a) * r * 0.56);
              g.add(fl);
            }
          }
          siteGroup.add(g);
        };

        const addTree = (x, z, height) => {
          const g = new THREE.Group();
          g.position.set(x, -0.03, z);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, height * 0.58, 8), MAT.woodTrunk);
          trunk.position.y = height * 0.29;
          trunk.castShadow = true;
          g.add(trunk);
          for (const [cx, cy, cz, cr] of [[0, height * 0.72, 0, 0.48], [0.24, height * 0.64, 0.18, 0.34], [-0.22, height * 0.66, -0.16, 0.36]]) {
            const c = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), MAT.foliage2);
            c.position.set(cx, cy, cz);
            c.castShadow = true;
            g.add(c);
          }
          siteGroup.add(g);
        };

        addShrub(-1.38, 12.82, 0.24, 0.36, MAT.foliage2, MAT.flower3);
        addShrub(-1.50, 15.0, 0.38, 0.52, MAT.foliage1, MAT.flower1);
        addShrub(-0.78, 16.4, 0.26, 0.36, MAT.foliage2, MAT.flower2);
        addTree(-1.55, 18.2, 1.85);
        addShrub(-0.95, 19.6, 0.32, 0.46, MAT.foliage3, null);
        addShrub(-1.52, 21.8, 0.40, 0.55, MAT.foliage1, MAT.flower1);
        addShrub(-0.82, 23.2, 0.28, 0.38, MAT.foliage2, MAT.flower3);
        addTree(-1.52, 25.4, 1.95);
        addShrub(-0.92, 27.1, 0.34, 0.48, MAT.foliage1, MAT.flower2);
        addShrub(-1.50, 28.7, 0.36, 0.50, MAT.foliage3, MAT.flower1);

        for (const pz of [14.4, 15.8, 17.2, 20.6, 22.2, 24.0, 26.8, 28.2]) {
          const pv = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.28), MAT.concreteWalk);
          pv.position.set(-0.52, -0.025, pz);
          pv.receiveShadow = true;
          siteGroup.add(pv);
        }

        for (const [rz, rr, rh, fm, flm] of [
          [15.2, 0.26, 0.42, MAT.foliage2, MAT.flower1],
          [16.8, 0.30, 0.50, MAT.foliage1, MAT.flower2],
          [18.6, 0.28, 0.44, MAT.foliage3, MAT.flower3],
          [20.4, 0.32, 0.55, MAT.foliage2, MAT.flower1],
          [22.4, 0.28, 0.46, MAT.foliage1, MAT.flower2],
          [24.4, 0.30, 0.52, MAT.foliage3, MAT.flower1],
          [26.4, 0.28, 0.44, MAT.foliage2, MAT.flower3],
          [28.4, 0.32, 0.54, MAT.foliage1, MAT.flower2],
        ]) {
          addShrub(1.74, rz, rr, rh, fm, flm);
        }

        for (const lz of [15.4, 19.4, 23.4, 27.4]) {
          const post = addEdgedMesh(siteGroup, new THREE.BoxGeometry(0.08, 0.55, 0.08), MAT.ledBody, null, true, true);
          post.position.set(-0.05, 0.36, lz);
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.10, 0.086), MAT.ledGlow);
          lamp.position.set(-0.05, 0.57, lz);
          siteGroup.add(lamp);
        }

        // WC Block (1.00 x 2.00 m, RC Roof +2.50m, NO water tank per client)
        const wcGroup = new THREE.Group();
        siteGroup.add(wcGroup);
        const wcFloor = addEdgedMesh(wcGroup, new THREE.BoxGeometry(1.00, 0.08, 2.00), MAT.concreteWalk, MAT.edgeLight, false, true);
        wcFloor.position.set(1.70, -0.02, 13.00);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(1.00, 2.40, 0.10), MAT.wcWall, MAT.edgeLight).position.set(1.70, 1.20, 12.05);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.10, 2.40, 2.00), MAT.wcWall, MAT.edgeLight).position.set(2.15, 1.20, 13.00);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(1.00, 1.80, 0.10), MAT.wcWall, MAT.edgeLight).position.set(1.70, 0.90, 13.95);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(1.00, 0.22, 0.10), MAT.wcWall, MAT.edgeLight).position.set(1.70, 2.29, 13.95);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.28, 0.38, 0.10), MAT.wcWall, MAT.edgeLight).position.set(1.34, 1.99, 13.95);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.28, 0.38, 0.10), MAT.wcWall, MAT.edgeLight).position.set(2.06, 1.99, 13.95);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.44, 0.38, 0.06), MAT.wcDoorFrame, MAT.edgeMain).position.set(1.70, 1.99, 13.95);
        const ventGlass = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.02), MAT.wcGlass);
        ventGlass.position.set(1.70, 1.99, 13.95);
        wcGroup.add(ventGlass);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.10, 2.40, 0.75), MAT.wcWall, MAT.edgeLight).position.set(1.25, 1.20, 12.375);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.10, 2.40, 0.55), MAT.wcWall, MAT.edgeLight).position.set(1.25, 1.20, 13.725);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.10, 0.40, 0.70), MAT.wcWall, MAT.edgeLight).position.set(1.25, 2.20, 13.10);
        addEdgedMesh(wcGroup, new THREE.BoxGeometry(0.055, 2.00, 0.70), MAT.wcDoorFrame, MAT.edgeMain).position.set(1.24, 1.00, 13.10);
        const wcDoorTop = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.88, 0.54), MAT.wcGlass);
        wcDoorTop.position.set(1.236, 1.46, 13.10);
        wcGroup.add(wcDoorTop);
        const wcDoorBot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.80, 0.54), MAT.panelDoor);
        wcDoorBot.position.set(1.236, 0.50, 13.10);
        wcGroup.add(wcDoorBot);
        const wcRoof = addEdgedMesh(wcGroup, new THREE.BoxGeometry(1.10, 0.10, 2.10), MAT.rcBeam, MAT.edgeMain);
        wcRoof.position.set(1.70, 2.45, 13.02);

        // Front Car Yard (4.4 x 10.0m, M150) + Sedan
        const yardMat = new THREE.MeshStandardMaterial({ map: createCarYardTexture(), roughness: 0.86, metalness: 0.02 });
        addEdgedMesh(siteGroup, new THREE.BoxGeometry(G.W, 0.09, 10.00), MAT.concreteCurb, MAT.edgeLight, false, true).position.set(0, -0.070, 35.0);
        const yardTop = new THREE.Mesh(new THREE.PlaneGeometry(G.W, 10.00), yardMat);
        yardTop.rotation.x = -Math.PI / 2;
        yardTop.position.set(0, -0.022, 35.0);
        yardTop.receiveShadow = true;
        siteGroup.add(yardTop);
        for (const wx of [-0.85, 0.15]) {
          addEdgedMesh(siteGroup, new THREE.BoxGeometry(0.55, 0.09, 0.14), MAT.ledBody, null, true, true).position.set(wx, 0.022, 32.50);
        }

        // Minimalist Architectural Sedan (left-center of 10m car yard, nose facing front street)
        const car = new THREE.Group();
        car.position.set(-0.35, -0.02, 34.80);
        addEdgedMesh(car, new THREE.BoxGeometry(1.76, 0.52, 4.44), MAT.carBody, MAT.edgeLight).position.set(0, 0.52, 0);
        const hood = addEdgedMesh(car, new THREE.BoxGeometry(1.68, 0.14, 1.30), MAT.carBody, null);
        hood.position.set(0, 0.81, 1.38); hood.rotation.x = 0.06;
        addEdgedMesh(car, new THREE.BoxGeometry(1.66, 0.14, 0.90), MAT.carBody, null).position.set(0, 0.82, -1.62);
        const cabShape = new THREE.Shape();
        cabShape.moveTo(-1.38, 0.78); cabShape.lineTo(-0.78, 1.42); cabShape.lineTo(0.45, 1.42); cabShape.lineTo(1.16, 0.78); cabShape.closePath();
        const cabGeo = new THREE.ExtrudeGeometry(cabShape, { depth: 1.44, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
        cabGeo.translate(0, 0, -0.72); cabGeo.rotateY(-Math.PI / 2);
        addEdgedMesh(car, cabGeo, MAT.carGlass, MAT.edgeMain);
        addEdgedMesh(car, new THREE.BoxGeometry(1.38, 0.05, 1.24), MAT.carBody, MAT.edgeLight).position.set(0, 1.445, -0.16);
        const grille = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.22, 0.04), MAT.carTire);
        grille.position.set(0, 0.48, 2.22); car.add(grille);
        for (const sx of [-0.62, 0.62]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.04), MAT.ledGlow); hl.position.set(sx, 0.64, 2.22); car.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.13, 0.04), MAT.carRed); tl.position.set(sx, 0.66, -2.22); car.add(tl);
        }
        for (const wx of [-0.84, 0.84]) {
          for (const wz of [-1.36, 1.34]) {
            const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.21, 16), MAT.carTire);
            tire.rotation.z = Math.PI / 2; tire.position.set(wx, 0.31, wz); tire.castShadow = true; car.add(tire);
            const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.22, 12), MAT.carRim);
            rim.rotation.z = Math.PI / 2; rim.position.set(wx, 0.31, wz); car.add(rim);
          }
        }
        siteGroup.add(car);

        // Front Gate Pillars (400x400x2400mm) + 2-Leaf Steel Gate (3.60x2.20m)
        const gateGroup = new THREE.Group();
        siteGroup.add(gateGroup);
        for (const sx of [-1, 1]) {
          const px = sx * 2.0;
          addEdgedMesh(gateGroup, new THREE.BoxGeometry(G.PILLAR_W, G.PILLAR_H, G.PILLAR_W), MAT.pillarBody, MAT.edgeMain).position.set(px, G.PILLAR_H / 2 - 0.02, G.Z_GATE);
          addEdgedMesh(gateGroup, new THREE.BoxGeometry(0.44, 0.26, 0.44), MAT.wcPlinth, MAT.edgeLight).position.set(px, 0.11, G.Z_GATE);
          addEdgedMesh(gateGroup, new THREE.BoxGeometry(0.48, 0.08, 0.48), MAT.pillarCap, MAT.edgeMain).position.set(px, G.PILLAR_H + 0.02, G.Z_GATE);
          addEdgedMesh(gateGroup, new THREE.BoxGeometry(0.20, 0.05, 0.20), MAT.ledBody, null).position.set(px, G.PILLAR_H + 0.085, G.Z_GATE);
          const lg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), MAT.ledGlow); lg.position.set(px, G.PILLAR_H + 0.19, G.Z_GATE); gateGroup.add(lg);
          addEdgedMesh(gateGroup, new THREE.BoxGeometry(0.22, 0.04, 0.22), MAT.ledBody, null).position.set(px, G.PILLAR_H + 0.29, G.Z_GATE);
        }
        const buildGateLeaf = (sideSign) => {
          const leafW = 1.77;
          const leafH = 2.12;
          const pivot = new THREE.Group();
          pivot.position.set(sideSign * 1.8, 0.06, G.Z_GATE);
          pivot.rotation.y = -sideSign * 1.15;
          const dir = -sideSign;
          addEdgedMesh(pivot, new THREE.BoxGeometry(0.08, leafH, 0.04), MAT.steelGate, MAT.edgeMain).position.set(dir * 0.04, leafH / 2, 0);
          addEdgedMesh(pivot, new THREE.BoxGeometry(0.08, leafH, 0.04), MAT.steelGate, MAT.edgeMain).position.set(dir * (leafW - 0.04), leafH / 2, 0);
          for (const ry of [0.04, 0.45, leafH - 0.04]) {
            addEdgedMesh(pivot, new THREE.BoxGeometry(leafW, 0.08, 0.04), MAT.steelGate, MAT.edgeMain).position.set(dir * (leafW / 2), ry, 0);
          }
          addEdgedMesh(pivot, new THREE.BoxGeometry(leafW - 0.16, 0.34, 0.015), MAT.steelDark, null).position.set(dir * (leafW / 2), 0.245, 0);
          for (let i = 1; i <= 12; i++) {
            const bx = dir * (0.08 + (i / 13) * (leafW - 0.16));
            addEdgedMesh(pivot, new THREE.BoxGeometry(0.025, leafH - 0.50, 0.050), MAT.steelGate, MAT.edgeLight).position.set(bx, 0.49 + (leafH - 0.50) / 2, 0);
          }
          const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), MAT.inox);
          hnd.position.set(dir * (leafW - 0.14), 1.05, 0.045);
          pivot.add(hnd);
          gateGroup.add(pivot);
        };
        buildGateLeaf(-1);
        buildGateLeaf(1);

        // Existing 2-Side Perimeter Fence Walls
        const fenceCommonGroup = new THREE.Group();
        const fenceLeftCutGroup = new THREE.Group();
        const fenceLeftFullGroup = new THREE.Group();
        scene.add(fenceCommonGroup, fenceLeftCutGroup, fenceLeftFullGroup);

        const buildFenceWall = (target, sx, mat, edgeMat, isGhost) => {
          const x = sx * (G.HALF_W + 0.075);
          const wallMain = addEdgedMesh(target, new THREE.BoxGeometry(0.15, G.FENCE_H, 40.00), mat, edgeMat, !isGhost, true);
          wallMain.position.set(x, G.FENCE_H / 2 - 0.02, 20.00);
          if (isGhost) wallMain.userData.nonPickable = true;
          if (!isGhost) {
            addEdgedMesh(target, new THREE.BoxGeometry(0.19, 0.05, 40.04), MAT.fenceCap, MAT.edgeLight, true, true).position.set(x, G.FENCE_H + 0.005, 20.00);
            for (let pz = 14.0; pz <= 38.0; pz += 4.0) {
              addEdgedMesh(target, new THREE.BoxGeometry(0.22, G.FENCE_H, 0.22), mat, MAT.edgeLight, true, true).position.set(x, G.FENCE_H / 2 - 0.02, pz);
            }
          } else {
            addEdgedMesh(target, new THREE.BoxGeometry(0.15, 0.26, 28.00), MAT.fenceCap, MAT.edgeLight, true, true).position.set(x, 0.11, 26.00);
          }
        };
        buildFenceWall(fenceCommonGroup, 1, MAT.fenceSolid, MAT.edgeLight, false);
        buildFenceWall(fenceLeftCutGroup, -1, MAT.fenceGhost, MAT.edgeGhost, true);
        buildFenceWall(fenceLeftFullGroup, -1, MAT.fenceSolid, MAT.edgeLight, false);

        // Warehouse Baseplates + Interior Racks
        const khoCommonGroup = new THREE.Group();
        const interiorGroup = new THREE.Group();
        scene.add(khoCommonGroup, interiorGroup);
        for (const z of G.COL_ZS) {
          for (const sx of [-1, 1]) {
            const x = sx * G.COL_X;
            addEdgedMesh(khoCommonGroup, new THREE.BoxGeometry(0.28, 0.04, 0.28), MAT.rcBeam, MAT.edgeLight).position.set(x, 0.015, z);
            addEdgedMesh(khoCommonGroup, new THREE.BoxGeometry(0.22, 0.012, 0.22), MAT.steelDark, MAT.edgeMain).position.set(x, 0.041, z);
            for (const bx of [-0.08, 0.08]) {
              for (const bz of [-0.08, 0.08]) {
                const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.036, 6), MAT.steelGalv);
                bolt.position.set(x + bx, 0.062, z + bz);
                khoCommonGroup.add(bolt);
              }
            }
          }
        }
        // Clean empty warehouse interior (NO storage racks per client — IP54 DB Box only)
        addEdgedMesh(interiorGroup, new THREE.BoxGeometry(0.32, 0.44, 0.14), MAT.dbPanel, MAT.edgeMain).position.set(-1.35, 1.55, 11.82);

        // 2. PARAMETRIC WAREHOUSE VARIANT GENERATOR: PA1 (12% CHỐT) & PA2 (20% PHÁC THẢO)
        const buildWarehouseVariant = (slope) => {
          const root = new THREE.Group();
          const steelGrp = new THREE.Group();
          const wallCommonGrp = new THREE.Group();
          const wallLeftCutGrp = new THREE.Group();
          const wallLeftFullGrp = new THREE.Group();
          const roofFullGrp = new THREE.Group();
          const roofCutGrp = new THREE.Group();
          const drainGrp = new THREE.Group();
          root.add(steelGrp, wallCommonGrp, wallLeftCutGrp, wallLeftFullGrp, roofFullGrp, roofCutGrp, drainGrp);
          scene.add(root);

          const pitchRad = Math.atan(slope);
          const yRoof = (z) => 3.0 + slope * (G.Z_CANOPY - z);

          // 8 Columns □100x100x3.0 + 4 Cross Rafters 60x120x2.5
          for (const z of G.COL_ZS) {
            const yTop = yRoof(z) - G.PURLIN_H - G.BEAM_H;
            const colH = yTop - 0.047;
            for (const sx of [-1, 1]) {
              addEdgedMesh(steelGrp, new THREE.BoxGeometry(G.COL_SZ, colH, G.COL_SZ), MAT.steelMain, MAT.edgeMain)
                .position.set(sx * G.COL_X, 0.047 + colH / 2, z);
            }
            const rafterY = yTop - G.BEAM_H / 2;
            addEdgedMesh(steelGrp, new THREE.BoxGeometry(G.COL_X * 2 - G.COL_SZ, G.BEAM_H, G.BEAM_W), MAT.steelMain, MAT.edgeMain)
              .position.set(0, rafterY, z);
            for (const sx of [-1, 1]) {
              addStrutBox(
                steelGrp,
                new THREE.Vector3(sx * (G.COL_X - 0.05), rafterY - 0.42, z),
                new THREE.Vector3(sx * (G.COL_X - 0.48), rafterY - 0.04, z),
                0.05, 0.05, MAT.steelDark, MAT.edgeMain
              );
            }
          }

          // 2 Longitudinal Sloped Beams 60x120x2.5 (Z=0.11..13.20 — flush inside rear wall!)
          for (const sx of [-1, 1]) {
            const x = sx * G.COL_X;
            const pRear = new THREE.Vector3(x, yRoof(0.11) - G.PURLIN_H - G.BEAM_H / 2, 0.11);
            const pTip = new THREE.Vector3(x, yRoof(G.Z_CANOPY) - G.PURLIN_H - G.BEAM_H / 2, G.Z_CANOPY);
            const bm = addEdgedMesh(steelGrp, new THREE.BoxGeometry(G.BEAM_W, G.BEAM_H, pRear.distanceTo(pTip)), MAT.steelMain, MAT.edgeMain);
            bm.position.addVectors(pRear, pTip).multiplyScalar(0.5);
            bm.rotation.x = pitchRad;
            if (sx < 0) {
              addStrutBox(
                steelGrp,
                new THREE.Vector3(x, yRoof(11.94) - 0.72, 11.98),
                new THREE.Vector3(x, yRoof(12.90) - G.PURLIN_H - G.BEAM_H, 12.90),
                0.05, 0.05, MAT.steelDark, MAT.edgeMain
              );
            } else {
              const stubZ = 13.02;
              const yBot = G.WC_H;
              const yTop = yRoof(stubZ) - G.PURLIN_H - G.BEAM_H;
              const stubH = Math.max(0.10, yTop - yBot);
              addEdgedMesh(steelGrp, new THREE.BoxGeometry(0.16, 0.012, 0.16), MAT.steelDark, MAT.edgeMain).position.set(x, yBot + 0.006, stubZ);
              addEdgedMesh(steelGrp, new THREE.BoxGeometry(0.08, stubH, 0.08), MAT.steelMain, MAT.edgeMain).position.set(x, yBot + stubH / 2, stubZ);
            }
          }

          // 14 Transverse Purlins 50x100x1.8
          for (let i = 0; i < G.N_PURLINS; i++) {
            const pz = 0.08 + (i / (G.N_PURLINS - 1)) * (G.Z_CANOPY - 0.14);
            const pur = addEdgedMesh(steelGrp, new THREE.BoxGeometry(G.W, G.PURLIN_H, G.PURLIN_W), MAT.steelSec, MAT.edgeLight);
            pur.position.set(0, yRoof(pz) - G.PURLIN_H / 2, pz);
            pur.rotation.x = pitchRad;
          }

          // Wall Girts 40x40 + Door Frame 40x80
          for (const sx of [-1, 1]) {
            const gx = sx * (G.COL_X + 0.03);
            for (const gy of [1.45, 2.65]) {
              addEdgedMesh(steelGrp, new THREE.BoxGeometry(0.04, 0.04, 11.86), MAT.steelSec, null).position.set(gx, gy, 6.02);
            }
          }
          for (const dx of [-0.42, 1.18]) {
            const hJ = yRoof(11.94) - 0.22;
            addEdgedMesh(steelGrp, new THREE.BoxGeometry(0.04, hJ, 0.08), MAT.steelDark, MAT.edgeMain).position.set(dx, hJ / 2, 11.94);
          }
          addEdgedMesh(steelGrp, new THREE.BoxGeometry(G.W - 0.20, 0.08, 0.06), MAT.steelDark, MAT.edgeMain).position.set(0, G.DOOR_H + 0.04, 11.94);

          // Roof & Right Wall X-Bracing Ø12
          for (const [zA, zB] of [[0.18, 4.0], [8.0, 11.92]]) {
            const yA = yRoof(zA) - G.PURLIN_H - 0.06;
            const yB = yRoof(zB) - G.PURLIN_H - 0.06;
            addStrutPipe(steelGrp, new THREE.Vector3(-G.COL_X, yA, zA), new THREE.Vector3(G.COL_X, yB, zB), 0.016, MAT.steelGalv, 6);
            addStrutPipe(steelGrp, new THREE.Vector3(G.COL_X, yA, zA), new THREE.Vector3(-G.COL_X, yB, zB), 0.016, MAT.steelGalv, 6);
            addStrutPipe(steelGrp, new THREE.Vector3(G.COL_X, 0.40, zA), new THREE.Vector3(G.COL_X, yB - 0.25, zB), 0.016, MAT.steelGalv, 6);
            addStrutPipe(steelGrp, new THREE.Vector3(G.COL_X, yA - 0.25, zA), new THREE.Vector3(G.COL_X, 0.40, zB), 0.016, MAT.steelGalv, 6);
          }

          // Warehouse LED Lights (Exact 04x50W matching BV-04!)
          for (const lz of [3.2, 8.8]) {
            const ly = yRoof(lz) - 0.34;
            for (const lx of [-1.05, 1.05]) {
              addEdgedMesh(steelGrp, new THREE.BoxGeometry(0.45, 0.06, 0.32), MAT.ledBody, null).position.set(lx, ly, lz);
              const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.26), MAT.ledGlow);
              glow.rotation.x = Math.PI / 2; glow.position.set(lx, ly - 0.032, lz); steelGrp.add(glow);
            }
          }
          for (const cx of [-0.90, 0.90]) {
            const cf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.24), MAT.ledGlow);
            cf.position.set(cx, yRoof(12.60) - 0.14, 12.60); steelGrp.add(cf);
          }

          // Rear Brick Wall + Interior RC Pilaster & Tie Beam (+2.30m — flush rear face, ZERO z-fighting!)
          const rearThick = 0.12;
          const rearH = yRoof(0.0);
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(G.W, rearH, rearThick), MAT.brickWall, MAT.edgeLight).position.set(0, rearH / 2, rearThick / 2);
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(0.20, rearH - 0.04, 0.16), MAT.rcBeam, MAT.edgeLight).position.set(0, (rearH - 0.04) / 2, 0.11);
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(G.W - 0.04, 0.20, 0.12), MAT.rcBeam, MAT.edgeLight).position.set(0, 2.3, 0.09);

          // 350mm Waterproof Brick Dwarf Curb
          for (const sx of [-1, 1]) {
            addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(0.11, G.CURB_H, 12.00), MAT.brickCurb, MAT.edgeLight).position.set(sx * (G.HALF_W - 0.055), G.CURB_H / 2, 6.00);
          }
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(1.80, G.CURB_H, 0.11), MAT.brickCurb, MAT.edgeLight).position.set(-1.30, G.CURB_H / 2, 11.945);
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(1.00, G.CURB_H, 0.11), MAT.brickCurb, MAT.edgeLight).position.set(1.70, G.CURB_H / 2, 11.945);

          // Side & Front Panel EPS 75-80mm
          const makeSidePanelMesh = (z0, z1, xPos, targetGrp) => {
            const sh = new THREE.Shape();
            sh.moveTo(z0, G.CURB_H);
            sh.lineTo(z1, G.CURB_H);
            sh.lineTo(z1, yRoof(z1) - 0.02);
            sh.lineTo(z0, yRoof(z0) - 0.02);
            sh.closePath();
            const geo = new THREE.ExtrudeGeometry(sh, { depth: G.PANEL_T, bevelEnabled: false });
            geo.rotateY(-Math.PI / 2);
            const mesh = addEdgedMesh(targetGrp, geo, MAT.panelWall, MAT.edgeLight, true, true);
            mesh.position.set(xPos, 0, 0);
            addEdgedMesh(targetGrp, new THREE.BoxGeometry(G.PANEL_T + 0.015, 0.045, z1 - z0), MAT.panelTrim, null)
              .position.set(xPos - G.PANEL_T / 2, G.CURB_H + 0.02, (z0 + z1) / 2);
          };
          makeSidePanelMesh(0.08, 12.00, G.HALF_W, wallCommonGrp);
          makeSidePanelMesh(0.08, 4.00, -G.HALF_W + G.PANEL_T, wallLeftCutGrp);
          addEdgedMesh(wallLeftCutGrp, new THREE.BoxGeometry(0.095, yRoof(4.00) - G.CURB_H, 0.045), MAT.panelTrim, MAT.edgeMain)
            .position.set(-G.HALF_W + G.PANEL_T / 2, (yRoof(4.00) + G.CURB_H) / 2, 4.01);
          makeSidePanelMesh(0.08, 12.00, -G.HALF_W + G.PANEL_T, wallLeftFullGrp);

          const yFront = yRoof(12.00) - 0.02;
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(1.80, yFront - G.CURB_H, G.PANEL_T), MAT.panelWall, MAT.edgeLight).position.set(-1.30, (yFront + G.CURB_H) / 2, 11.96);
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(1.00, yFront - G.CURB_H, G.PANEL_T), MAT.panelWall, MAT.edgeLight).position.set(1.70, (yFront + G.CURB_H) / 2, 11.96);
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(G.DOOR_W, yFront - G.DOOR_H, G.PANEL_T), MAT.panelWall, MAT.edgeLight).position.set(0.40, (yFront + G.DOOR_H) / 2, 11.96);

          // 2-Leaf Sliding Door 1.60 x 2.20m aligned straight with 1.2m walkway beside WC (BV-02 exact 1.80+1.60+1.00=4.40m)
          addEdgedMesh(wallCommonGrp, new THREE.BoxGeometry(2.53, 0.075, 0.095), MAT.steelDark, MAT.edgeMain).position.set(-0.085, G.DOOR_H + 0.06, 12.045);
          const addSlidingLeaf = (xCenter, zPos) => {
            const leafW = 0.82; const leafH = 2.18;
            const grp = new THREE.Group();
            grp.position.set(xCenter, leafH / 2 + 0.01, zPos);
            addEdgedMesh(grp, new THREE.BoxGeometry(leafW, leafH, 0.06), MAT.panelDoor, MAT.edgeMain);
            for (const sx of [-leafW / 2 + 0.025, leafW / 2 - 0.025]) {
              addEdgedMesh(grp, new THREE.BoxGeometry(0.05, leafH, 0.068), MAT.panelTrim, null).position.x = sx;
            }
            for (const sy of [-leafH / 2 + 0.025, leafH / 2 - 0.025]) {
              addEdgedMesh(grp, new THREE.BoxGeometry(leafW, 0.05, 0.068), MAT.panelTrim, null).position.y = sy;
            }
            addEdgedMesh(grp, new THREE.BoxGeometry(0.46, 0.36, 0.072), MAT.wcDoorFrame, null).position.set(0, 0.56, 0);
            const wg = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.30, 0.076), MAT.wcGlass); wg.position.set(0, 0.56, 0); grp.add(wg);
            const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), MAT.inox);
            pull.position.set(0.30, -0.04, 0.055); grp.add(pull);
            for (const rx of [-0.28, 0.28]) {
              addEdgedMesh(grp, new THREE.BoxGeometry(0.04, 0.14, 0.03), MAT.steelDark, null).position.set(rx, leafH / 2 + 0.05, 0);
            }
            wallCommonGrp.add(grp);
          };
          addSlidingLeaf(-0.81, 12.040);
          addSlidingLeaf(-0.01, 12.100);

          // Corrugated Insulated Roof Sheet
          const buildRoofPatch = (targetGrp, xMin, xMax, zMin, zMax) => {
            const segX = Math.max(16, Math.round((xMax - xMin) * 16));
            const segZ = Math.max(6, Math.round((zMax - zMin) * 2));
            const makeSheet = (yOff, waveAmp, mat) => {
              const positions = [];
              const indices = [];
              for (let iz = 0; iz <= segZ; iz++) {
                const z = zMin + (iz / segZ) * (zMax - zMin);
                const yBase = yRoof(z) + yOff;
                for (let ix = 0; ix <= segX; ix++) {
                  const x = xMin + (ix / segX) * (xMax - xMin);
                  const wave = waveAmp * Math.pow(0.5 + 0.5 * Math.cos((x * Math.PI * 2) / 0.20), 2);
                  positions.push(x, yBase + wave, z);
                }
              }
              const stride = segX + 1;
              for (let iz = 0; iz < segZ; iz++) {
                for (let ix = 0; ix < segX; ix++) {
                  const a = iz * stride + ix;
                  const b = a + 1;
                  const c = (iz + 1) * stride + ix;
                  const d = c + 1;
                  indices.push(a, c, b, b, c, d);
                }
              }
              const geo = new THREE.BufferGeometry();
              geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
              geo.setIndex(indices);
              geo.computeVertexNormals();
              const mesh = new THREE.Mesh(geo, mat);
              mesh.castShadow = yOff >= 0;
              mesh.receiveShadow = true;
              targetGrp.add(mesh);
            };
            makeSheet(0.014, 0.028, MAT.roofTop);
            makeSheet(-0.002, 0.005, MAT.roofFoil);

            const slopeLen = Math.hypot(zMax - zMin, yRoof(zMin) - yRoof(zMax));
            const zMid = (zMin + zMax) / 2;
            const yMid = yRoof(zMid) + 0.018;
            for (const fx of [xMin, xMax]) {
              const fl = addEdgedMesh(targetGrp, new THREE.BoxGeometry(0.045, 0.135, slopeLen), MAT.flashing, MAT.edgeMain);
              fl.position.set(fx, yMid - 0.03, zMid); fl.rotation.x = pitchRad;
            }
            for (const fz of [zMin, zMax]) {
              addEdgedMesh(targetGrp, new THREE.BoxGeometry(xMax - xMin + 0.04, 0.095, 0.04), MAT.flashing, MAT.edgeMain)
                .position.set((xMin + xMax) / 2, yRoof(fz) - 0.01, fz);
            }
          };
          buildRoofPatch(roofFullGrp, -2.24, 2.24, 0.00, G.Z_CANOPY + 0.04);
          buildRoofPatch(roofCutGrp, -2.24, 2.24, 0.00, 4.45);
          buildRoofPatch(roofCutGrp, 0.48, 2.24, 4.45, G.Z_CANOPY + 0.04);

          // Inox 304 U300 Gutter + Ø90 Downspout cleanly into HG1 Catch Basin (X=-1.92, ZERO brace clash!)
          const gz = G.Z_CANOPY + 0.02; const gy = 2.93;
          addEdgedMesh(drainGrp, new THREE.BoxGeometry(4.52, 0.012, 0.14), MAT.inox, MAT.edgeLight).position.set(0, gy - 0.065, gz);
          addEdgedMesh(drainGrp, new THREE.BoxGeometry(4.52, 0.13, 0.012), MAT.inox, MAT.edgeLight).position.set(0, gy, gz + 0.07);
          addEdgedMesh(drainGrp, new THREE.BoxGeometry(4.52, 0.13, 0.012), MAT.inox, null).position.set(0, gy, gz - 0.07);
          const dx = -1.92;
          addStrutPipe(drainGrp, new THREE.Vector3(dx, gy - 0.06, gz), new THREE.Vector3(dx, gy - 0.24, 12.14), 0.09, MAT.pvc, 10);
          addStrutPipe(drainGrp, new THREE.Vector3(dx, gy - 0.24, 12.14), new THREE.Vector3(dx, 0.00, 12.14), 0.09, MAT.pvc, 10);

          return { root, steelGrp, wallCommonGrp, wallLeftCutGrp, wallLeftFullGrp, roofFullGrp, roofCutGrp, drainGrp };
        };

        const PA1 = buildWarehouseVariant(0.12); // Duy nhất 01 phương án Dốc mái 12%: +4.58m / +3.14m / +3.00m

        // 3. 3D DIMENSION LABELS (NON-PICKABLE SO ZOOM RAYCASTER PASSES RIGHT THROUGH!)
        const dimGroup = new THREE.Group();
        dimGroup.userData.nonPickable = true;
        scene.add(dimGroup);

        const makeLabelSprite = (text, bgColor, textColor, borderColor, worldHeight) => {
          const c = document.createElement('canvas');
          const tmp = c.getContext('2d');
          const fontStr = '700 40px Inter, Segoe UI, Arial, sans-serif';
          tmp.font = fontStr;
          const W = Math.max(240, Math.ceil(tmp.measureText(text).width) + 84);
          const H = 98;
          c.width = W; c.height = H;
          const ctx = c.getContext('2d');
          const r = 20; const m = 8;
          ctx.fillStyle = bgColor; ctx.strokeStyle = borderColor; ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(m + r, m); ctx.lineTo(W - m - r, m); ctx.quadraticCurveTo(W - m, m, W - m, m + r);
          ctx.lineTo(W - m, H - m - r); ctx.quadraticCurveTo(W - m, H - m, W - m - r, H - m);
          ctx.lineTo(m + r, H - m); ctx.quadraticCurveTo(m, H - m, m, H - m - r);
          ctx.lineTo(m, m + r); ctx.quadraticCurveTo(m, m, m + r, m);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = textColor; ctx.font = fontStr; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(text, W / 2, H / 2 + 2);
          const tex = new THREE.CanvasTexture(c);
          tex.encoding = THREE.sRGBEncoding;
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
          sp.scale.set(worldHeight * (W / H), worldHeight, 1);
          sp.renderOrder = 999;
          return sp;
        };

        const addDim = (grp, p1, p2, ext1, ext2, label, offset, colorHex, h, bg = '#ffffff', txt = '#143d22') => {
          const mat = new THREE.LineBasicMaterial({ color: colorHex });
          grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), mat));
          if (ext1) grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([ext1, p1]), mat));
          if (ext2) grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([ext2, p2]), mat));
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5).add(offset);
          const sp = makeLabelSprite(label, bg, txt, '#' + colorHex.toString(16).padStart(6, '0'), h);
          sp.position.copy(mid);
          grp.add(sp);
        };

        addDim(dimGroup, new THREE.Vector3(-2.2, 0.05, 42.0), new THREE.Vector3(2.2, 0.05, 42.0), new THREE.Vector3(-2.2, 0.05, 40.3), new THREE.Vector3(2.2, 0.05, 40.3), 'RỘNG 4,40m', new THREE.Vector3(0, 0.55, 1.0), 0x1e4d2b, 1.0);
        addDim(dimGroup, new THREE.Vector3(-4.1, 0.05, 0.0), new THREE.Vector3(-4.1, 0.05, 12.0), new THREE.Vector3(-2.4, 0.05, 0.0), new THREE.Vector3(-2.4, 0.05, 12.0), 'KHO 12,0 × 4,4m', new THREE.Vector3(-2.3, 0.55, 0), 0x1e3a5f, 1.0, '#eef5ff', '#1e3a5f');
        addDim(dimGroup, new THREE.Vector3(-4.1, 0.05, 12.0), new THREE.Vector3(-4.1, 0.05, 30.0), null, new THREE.Vector3(-2.4, 0.05, 30.0), 'VƯỜN + LỐI ĐI 18,0m', new THREE.Vector3(-2.7, 0.55, 0.4), 0x1e4d2b, 1.0);
        addDim(dimGroup, new THREE.Vector3(-4.1, 0.05, 30.0), new THREE.Vector3(-4.1, 0.05, 40.0), null, new THREE.Vector3(-2.4, 0.05, 40.0), 'SÂN Ô TÔ 10,0m', new THREE.Vector3(-2.3, 0.55, 0.4), 0x475569, 1.0, '#f8fafc', '#1e293b');
        addDim(dimGroup, new THREE.Vector3(4.1, 0.05, 0.0), new THREE.Vector3(4.1, 0.05, 40.0), new THREE.Vector3(2.45, 0.05, 0.0), new THREE.Vector3(2.45, 0.05, 40.0), 'TỔNG ĐẤT 4,4 × 40m', new THREE.Vector3(2.2, 0.65, 2.0), 0x1e4d2b, 1.02);
        addDim(dimGroup, new THREE.Vector3(-3.3, 0, 0), new THREE.Vector3(-3.3, 4.584, 0), new THREE.Vector3(-2.25, 0, 0), new THREE.Vector3(-2.22, 4.584, 0), 'ĐỈNH SAU +4,58m (12%)', new THREE.Vector3(0.4, 3.25, -0.4), 0x991b1b, 0.96, '#fef2f2', '#991b1b');

        // 4. CAD CAMERA CONTROLS WITH TRUE ZERO-PIXEL-ERROR ZOOM-TO-CURSOR
        const target = new THREE.Vector3(0.2, 1.5, 20.6);
        const sph = { radius: 49.5, theta: -0.80, phi: 1.24 };

        const updateCam = () => {
          const sinPhi = Math.sin(sph.phi);
          camera.position.set(
            target.x + sph.radius * sinPhi * Math.sin(sph.theta),
            target.y + sph.radius * Math.cos(sph.phi),
            target.z + sph.radius * sinPhi * Math.cos(sph.theta)
          );
          camera.lookAt(target);
        };

        const renderFrame = () => renderer.render(scene, camera);

        const applyPreset = (name) => {
          const w = Math.max(container.clientWidth, 280);
          const h = Math.max(container.clientHeight, 220);
          const p = getCamPreset(name, w / h);
          target.set(p.target[0], p.target[1], p.target[2]);
          sph.radius = p.radius;
          sph.theta = p.theta;
          sph.phi = p.phi;
          updateCam();
          renderFrame();
        };

        const applyProps = (opts) => {
          const isFrame = opts.roofMode === 'frame' || opts.roofMode === 'off';
          const isWallFull = opts.wallMode === 'full';
          PA1.root.visible = true;
          PA1.steelGrp.visible = true;
          PA1.roofFullGrp.visible = opts.roofMode === 'full';
          PA1.roofCutGrp.visible = opts.roofMode === 'cut';
          PA1.drainGrp.visible = !isFrame;
          PA1.wallCommonGrp.visible = !isFrame;
          PA1.wallLeftCutGrp.visible = !isFrame && !isWallFull;
          PA1.wallLeftFullGrp.visible = !isFrame && isWallFull;
          fenceCommonGroup.visible = !isFrame;
          fenceLeftCutGroup.visible = !isFrame && !isWallFull;
          fenceLeftFullGroup.visible = !isFrame && isWallFull;
          interiorGroup.visible = !isFrame;
          dimGroup.visible = !!opts.showDims;
          renderFrame();
        };

        // Authentic SketchUp 3D Mouse Navigation:
        // - Scroll Wheel: Pixel-locked Zoom-to-Cursor
        // - Middle Drag (or Left Drag): Orbit around exact 3D point under cursor
        // - Shift+Middle / Middle+Left / Right Drag / Shift+Left: 1:1 Pixel-locked Pan
        // - Shift+Z: Zoom Extents | Double-click: Focus picked 3D point
        const dom = renderer.domElement;
        dom.style.cursor = 'grab';
        const raycaster = new THREE.Raycaster();
        const ndcVec = new THREE.Vector2();
        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const viewPlane = new THREE.Plane();
        const camDir = new THREE.Vector3();
        const worldUp = new THREE.Vector3(0, 1, 0);

        const isPickableVisible = (obj) => {
          let cur = obj;
          while (cur) {
            if (!cur.visible || cur.userData?.nonPickable) return false;
            cur = cur.parent;
          }
          return true;
        };

        const pickCursorWorldPoint = (clientX, clientY) => {
          const rect = dom.getBoundingClientRect();
          ndcVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
          ndcVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
          camera.updateMatrixWorld();
          raycaster.setFromCamera(ndcVec, camera);
          const hits = raycaster.intersectObjects(scene.children, true);
          for (let i = 0; i < hits.length; i++) {
            const h = hits[i];
            if (h.object && h.object.isMesh && isPickableVisible(h.object) && h.distance > 0.2 && h.distance < 170) {
              return h.point.clone();
            }
          }
          const gpHit = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(groundPlane, gpHit) && gpHit.distanceTo(camera.position) < 160) {
            return gpHit;
          }
          camera.getWorldDirection(camDir);
          viewPlane.setFromNormalAndCoplanarPoint(camDir, target);
          const vpHit = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(viewPlane, vpHit)) return vpHit;
          return target.clone();
        };

        const syncSphFromCamera = () => {
          const off = camera.position.clone().sub(target);
          const r = Math.max(2.2, off.length());
          sph.radius = r;
          sph.phi = Math.max(0.14, Math.min(Math.PI / 2 - 0.02, Math.acos(Math.max(-1, Math.min(1, off.y / r)))));
          sph.theta = Math.atan2(off.x, off.z);
        };

        const orbitAroundPivot = (pivot, dTheta, dPhi) => {
          const nextPhi = Math.max(0.14, Math.min(Math.PI / 2 - 0.02, sph.phi + dPhi));
          const actualDPhi = nextPhi - sph.phi;
          const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0).normalize();
          const qYaw = new THREE.Quaternion().setFromAxisAngle(worldUp, dTheta);
          const qPitch = new THREE.Quaternion().setFromAxisAngle(right, actualDPhi);
          const q = qYaw.multiply(qPitch);
          camera.position.sub(pivot).applyQuaternion(q).add(pivot);
          target.sub(pivot).applyQuaternion(q).add(pivot);
          if (camera.position.y < 0.25) camera.position.y = 0.25;
          camera.lookAt(target);
          syncSphFromCamera();
        };

        const panByPixels = (dx, dy, panDepth) => {
          const rect = dom.getBoundingClientRect();
          const worldPerPx = (2 * panDepth * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5))) / Math.max(rect.height, 1);
          const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0).normalize();
          const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1).normalize();
          const delta = new THREE.Vector3()
            .addScaledVector(right, -dx * worldPerPx)
            .addScaledVector(up, dy * worldPerPx);
          camera.position.add(delta);
          target.add(delta);
          if (camera.position.y < 0.25) {
            const fix = 0.25 - camera.position.y;
            camera.position.y += fix;
            target.y += fix;
          }
          camera.lookAt(target);
          syncSphFromCamera();
        };

        const zoomAtClient = (clientX, clientY, scaleFactor) => {
          const hitPoint = pickCursorWorldPoint(clientX, clientY);
          const oldRadius = sph.radius;
          const newRadius = Math.max(2.2, Math.min(88.0, oldRadius * scaleFactor));
          const ratio = newRadius / oldRadius;
          if (Math.abs(ratio - 1) < 1e-6) return hitPoint;
          target.lerp(hitPoint, 1 - ratio);
          target.x = Math.max(-22, Math.min(22, target.x));
          target.y = Math.max(-0.5, Math.min(9.0, target.y));
          target.z = Math.max(-12, Math.min(54, target.z));
          sph.radius = newRadius;
          updateCam();
          renderFrame();
          return hitPoint;
        };

        let dragMode = 0; // 1=SketchUp Orbit around pivot, 2=SketchUp 1:1 Pan
        let lastX = 0;
        let lastY = 0;
        let activePivot = target.clone();
        let activePanDepth = 20.0;

        const onMouseDown = (e) => {
          e.preventDefault();
          setInteracted(true);
          const btns = e.buttons || 0;
          const isMiddleAndLeft = (btns & 1) && (btns & 4);
          const isPan = e.button === 2 || isMiddleAndLeft || (e.shiftKey && (e.button === 1 || e.button === 0));
          dragMode = isPan ? 2 : 1; // Middle drag OR Left drag = SketchUp Orbit!
          lastX = e.clientX;
          lastY = e.clientY;
          activePivot = pickCursorWorldPoint(e.clientX, e.clientY);
          activePanDepth = Math.max(2.0, Math.min(90.0, camera.position.distanceTo(activePivot)));
          dom.style.cursor = dragMode === 2 ? 'move' : 'grabbing';
        };
        const onAuxClick = (e) => { if (e.button === 1) e.preventDefault(); };
        const onContextMenu = (e) => e.preventDefault();
        const onMouseUp = (e) => {
          if (!e.buttons) { dragMode = 0; dom.style.cursor = 'grab'; }
        };
        const onMouseMove = (e) => {
          if (!dragMode) return;
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          const btns = e.buttons || 0;
          const wantPan = (btns & 2) || ((btns & 1) && (btns & 4)) || (e.shiftKey && ((btns & 4) || (btns & 1)));
          const modeNow = wantPan ? 2 : 1;
          dom.style.cursor = modeNow === 2 ? 'move' : 'grabbing';
          if (modeNow === 1) {
            orbitAroundPivot(activePivot, -dx * 0.0065, -dy * 0.0065);
          } else {
            panByPixels(dx, dy, activePanDepth);
          }
          renderFrame();
        };

        const onWheel = (e) => {
          e.preventDefault();
          setInteracted(true);
          const clamped = Math.max(-140, Math.min(140, e.deltaY));
          const scaleFactor = Math.exp(clamped * 0.00145);
          zoomAtClient(e.clientX, e.clientY, scaleFactor);
        };

        const onDblClick = (e) => {
          setInteracted(true);
          const pt = pickCursorWorldPoint(e.clientX, e.clientY);
          target.copy(pt);
          sph.radius = Math.max(6.0, Math.min(sph.radius, 18.0));
          updateCam();
          renderFrame();
        };

        const onKeyDown = (e) => {
          if (e.shiftKey && (e.key === 'Z' || e.key === 'z')) {
            applyPreset('hero');
          }
        };

        // Mobile Touch: 1-finger Orbit around picked point, 2-finger Pinch Zoom-to-Midpoint + 1:1 Pan
        let touchMode = 0;
        let lastPinchDist = 0;
        let lastMidX = 0;
        let lastMidY = 0;
        const getTouchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

        const onTouchStart = (e) => {
          setInteracted(true);
          if (e.touches.length === 1) {
            touchMode = 1;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
            activePivot = pickCursorWorldPoint(lastX, lastY);
          } else if (e.touches.length === 2) {
            touchMode = 2;
            lastPinchDist = getTouchDist(e.touches) || 1;
            lastMidX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
            lastMidY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
            activePivot = pickCursorWorldPoint(lastMidX, lastMidY);
            activePanDepth = Math.max(2.0, Math.min(90.0, camera.position.distanceTo(activePivot)));
          }
        };

        const onTouchMove = (e) => {
          if (touchMode === 1 && e.touches.length === 1) {
            e.preventDefault();
            const dx = e.touches[0].clientX - lastX;
            const dy = e.touches[0].clientY - lastY;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
            orbitAroundPivot(activePivot, -dx * 0.008, -dy * 0.008);
            renderFrame();
          } else if (touchMode === 2 && e.touches.length === 2) {
            e.preventDefault();
            const dist = getTouchDist(e.touches) || 1;
            const midX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
            const midY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
            panByPixels(midX - lastMidX, midY - lastMidY, activePanDepth);
            const scaleFactor = lastPinchDist / dist;
            lastPinchDist = dist;
            lastMidX = midX;
            lastMidY = midY;
            zoomAtClient(midX, midY, scaleFactor);
          }
        };

        const onTouchEnd = (e) => {
          if (e.touches.length === 1) {
            touchMode = 1;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
            activePivot = pickCursorWorldPoint(lastX, lastY);
          } else {
            touchMode = 0;
          }
        };

        dom.addEventListener('mousedown', onMouseDown);
        dom.addEventListener('auxclick', onAuxClick);
        dom.addEventListener('contextmenu', onContextMenu);
        dom.addEventListener('dblclick', onDblClick);
        window.addEventListener('mouseup', onMouseUp);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('keydown', onKeyDown);
        dom.addEventListener('wheel', onWheel, { passive: false });
        dom.addEventListener('touchstart', onTouchStart, { passive: true });
        dom.addEventListener('touchmove', onTouchMove, { passive: false });
        dom.addEventListener('touchend', onTouchEnd, { passive: true });

        const handleResize = () => {
          if (!container) return;
          const w = Math.max(container.clientWidth, 280);
          const h = Math.max(container.clientHeight, 220);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          renderFrame();
        };
        const ro = new ResizeObserver(handleResize);
        ro.observe(container);

        apiRef.current = { applyPreset, applyProps, handleResize };
        window.__NK3D = { camera, target, sph, updateCam, renderFrame, zoomAtClient, pickCursorWorldPoint, orbitAroundPivot, panByPixels };
        applyPreset(camPreset);
        applyProps({ pa, roofMode, wallMode, showDims });
        requestAnimationFrame(() => renderFrame());
        setStatus('ready');

        cleanupFns.push(() => {
          ro.disconnect();
          dom.removeEventListener('mousedown', onMouseDown);
          dom.removeEventListener('auxclick', onAuxClick);
          dom.removeEventListener('contextmenu', onContextMenu);
          dom.removeEventListener('dblclick', onDblClick);
          window.removeEventListener('mouseup', onMouseUp);
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('keydown', onKeyDown);
          dom.removeEventListener('wheel', onWheel);
          dom.removeEventListener('touchstart', onTouchStart);
          dom.removeEventListener('touchmove', onTouchMove);
          dom.removeEventListener('touchend', onTouchEnd);
          renderer.dispose();
        });
      })
      .catch(() => {
        if (!disposed) setStatus('fallback');
      });

    return () => {
      disposed = true;
      apiRef.current = null;
      cleanupFns.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.applyProps({ pa, roofMode, wallMode, showDims });
  }, [pa, roofMode, wallMode, showDims]);

  useEffect(() => {
    apiRef.current?.applyPreset(camPreset);
  }, [camPreset, camTrigger]);

  useEffect(() => {
    const t = setTimeout(() => {
      apiRef.current?.handleResize();
      apiRef.current?.applyPreset(camPreset);
    }, 60);
    return () => clearTimeout(t);
  }, [isFullscreen, camPreset]);

  return (
    <div className={`pkb-stage-viewport ${isFullscreen ? 'is-fullscreen' : ''}`}>
      <div
        ref={hostRef}
        className="pkb-canvas-host"
        aria-label="Mô hình 3D nhà kho 12m x 4.4m trên khu đất 4.4m x 40m tỷ lệ 1:1"
      />

      {status === 'loading' && (
        <div className="pkb-stage-overlay" aria-live="polite">
          <img
            src="/du-an/nha-kho-4x40-mien-nam/hero-3d-preview.jpg"
            alt="Xem trước mô hình 3D nhà kho 12 × 4,4 m"
            className="pkb-fallback-img is-loading"
          />
          <div className="pkb-loading-pill">
            <span className="pkb-spinner" aria-hidden="true" />
            <span>Đang nạp mô hình 3D tỷ lệ 1:1…</span>
          </div>
        </div>
      )}

      {status === 'fallback' && (
        <div className="pkb-stage-overlay">
          <img
            src="/du-an/nha-kho-4x40-mien-nam/hero-3d-preview.jpg"
            alt="Mô hình 3D nhà kho 12 × 4,4 m trên khu đất 4,4 × 40 m"
            className="pkb-fallback-img"
          />
        </div>
      )}

      <div className="pkb-stage-pill-tl">
        <span>Dốc 12% (+4,58m)</span>
        <span className="pkb-pill-dot" aria-hidden="true" />
        <span>1:1</span>
      </div>

      <div className="pkb-stage-actions-tr">
        <button
          type="button"
          className="pkb-stage-icon-btn"
          onClick={onResetCam}
          aria-label="Đặt lại góc nhìn 3D"
          title="Đặt lại góc nhìn"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
        <button
          type="button"
          className="pkb-stage-icon-btn"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Thu nhỏ mô hình 3D' : 'Phóng to mô hình 3D toàn màn hình'}
          title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
        >
          {isFullscreen ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 3h6v6" />
              <path d="M9 21H3v-6" />
              <path d="m21 3-7 7" />
              <path d="m3 21 7-7" />
            </svg>
          )}
        </button>
      </div>

      {status === 'ready' && !interacted && !isFullscreen && (
        <div className="pkb-touch-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>Xoay 3D · Cuộn zoom theo trỏ</span>
        </div>
      )}
    </div>
  );
}
