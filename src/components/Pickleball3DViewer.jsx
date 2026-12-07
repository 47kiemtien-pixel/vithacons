import { useEffect, useRef, useState } from 'react';

const G = {
  B_OUT: 10.0,
  L_OUT: 20.0,
  SPAN_CL: 9.8,
  H_COL: 6.0,
  H_APEX: 8.0,
  R_TOP: 7.25,
  R_BOT: 6.7,
  Y_CENTER: 0.75,
  Y_KNEE: 4.6,
  Y_WALL: 4.0,
  N_SEG: 12,
  N_PURLINS: 11,
  COL_W_X: 0.2,
  COL_D_Z: 0.1,
  COL_DIA: 0.1683,
  CHORD_H: 0.1,
  CHORD_W: 0.05,
  CHORD_DIA: 0.0761,
  WEB_H: 0.08,
  WEB_W: 0.04,
  WEB_DIA: 0.0422,
  PURLIN_H: 0.1,
  PURLIN_W: 0.05,
  COURT_W: 6.1,
  COURT_L: 13.41,
  NVZ_L: 2.134,
  NET_W: 6.7,
  NET_H: 0.914,
};

const FRAME_ZS = [-10.0, -6.0, -2.0, 2.0, 6.0, 10.0];
const TH_TOP = Math.asin(5.0 / G.R_TOP);
const TH_BOT = Math.asin(4.8 / G.R_BOT);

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
  // Automatically pull camera back on narrow portrait mobile screens (including fullscreen 375x812)
  const mobileScale =
    aspect < 0.65 ? 1.92 : aspect < 0.85 ? 1.48 : aspect < 1.15 ? 1.26 : aspect < 1.45 ? 1.1 : 1.0;
  const presets = {
    hero:   { target: [0.3, 3.3, 0.15], radius: 33.0 * mobileScale, theta: 0.56, phi: 1.33 },
    front:  { target: [0.0, 3.6, 0.0],  radius: 26.5 * mobileScale, theta: 0.0,  phi: 1.48 },
    side:   { target: [0.0, 3.6, 0.0],  radius: 30.0 * mobileScale, theta: 1.57, phi: 1.46 },
    detail: { target: [4.6, 2.2, 9.2],  radius: 8.6 * Math.min(mobileScale, 1.25), theta: 0.7, phi: 1.3 },
  };
  return presets[name] || presets.hero;
}

export default function Pickleball3DViewer({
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
  const [status, setStatus] = useState('loading'); // loading | ready | fallback
  const [interacted, setInteracted] = useState(false);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    let disposed = false;
    let cleanupFns = [];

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
        renderer.toneMappingExposure = 1.05;

        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();

        // Studio sky dome
        const skyGeo = new THREE.SphereGeometry(180, 28, 20);
        const skyMat = new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          uniforms: {
            topColor: { value: new THREE.Color(0x9ec2e6) },
            horizonColor: { value: new THREE.Color(0xedf3f9) },
            bottomColor: { value: new THREE.Color(0xe4eaf1) },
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
                ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.6))
                : mix(horizonColor, bottomColor, pow(clamp(-h, 0.0, 1.0), 0.5));
              gl_FragColor = vec4(col, 1.0);
            }
          `,
        });
        scene.add(new THREE.Mesh(skyGeo, skyMat));

        const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 320);

        // Lighting
        const hemi = new THREE.HemisphereLight(0xf6faff, 0xcad5e0, 0.72);
        hemi.position.set(0, 32, 0);
        scene.add(hemi);

        const sun = new THREE.DirectionalLight(0xfff9f0, 1.16);
        sun.position.set(22, 27, 21);
        sun.castShadow = true;
        const isSmallMobile = window.innerWidth < 640;
        sun.shadow.mapSize.width = isSmallMobile ? 1024 : 2048;
        sun.shadow.mapSize.height = isSmallMobile ? 1024 : 2048;
        sun.shadow.camera.near = 5;
        sun.shadow.camera.far = 90;
        sun.shadow.camera.left = -22;
        sun.shadow.camera.right = 22;
        sun.shadow.camera.top = 22;
        sun.shadow.camera.bottom = -22;
        sun.shadow.bias = -0.0005;
        sun.shadow.normalBias = 0.015;
        scene.add(sun);

        const fill = new THREE.DirectionalLight(0xd7e8ff, 0.44);
        fill.position.set(-22, 13, -16);
        scene.add(fill);

        const archPt = (R, th) => new THREE.Vector2(R * Math.sin(th), G.Y_CENTER + R * Math.cos(th));

        // Procedural Court Texture
        const createCourtTexture = () => {
          const W = 1024;
          const H = 2048;
          const c = document.createElement('canvas');
          c.width = W;
          c.height = H;
          const ctx = c.getContext('2d');
          const pxX = W / 9.8;
          const pxY = H / 19.8;
          ctx.fillStyle = '#488c5e';
          ctx.fillRect(0, 0, W, H);
          const cx = W / 2;
          const cy = H / 2;
          const cw = G.COURT_W * pxX;
          const ch = G.COURT_L * pxY;
          const x0 = cx - cw / 2;
          const y0 = cy - ch / 2;
          ctx.fillStyle = '#2563a6';
          ctx.fillRect(x0, y0, cw, ch);
          const nvzH = G.NVZ_L * pxY;
          ctx.fillStyle = '#1d528f';
          ctx.fillRect(x0, cy - nvzH, cw, nvzH * 2);
          const lw = Math.max(4, 0.05 * pxX);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = lw;
          ctx.strokeRect(x0 + lw / 2, y0 + lw / 2, cw - lw, ch - lw);
          ctx.beginPath();
          ctx.moveTo(x0, cy - nvzH);
          ctx.lineTo(x0 + cw, cy - nvzH);
          ctx.moveTo(x0, cy + nvzH);
          ctx.lineTo(x0 + cw, cy + nvzH);
          ctx.moveTo(cx, y0);
          ctx.lineTo(cx, cy - nvzH);
          ctx.moveTo(cx, cy + nvzH);
          ctx.lineTo(cx, y0 + ch);
          ctx.stroke();
          const tex = new THREE.CanvasTexture(c);
          tex.anisotropy = 8;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        };

        const createChainLinkTexture = () => {
          const S = 128;
          const c = document.createElement('canvas');
          c.width = S;
          c.height = S;
          const ctx = c.getContext('2d');
          ctx.clearRect(0, 0, S, S);
          ctx.strokeStyle = '#7a8b9c';
          ctx.lineWidth = 3.0;
          const step = S / 4;
          ctx.beginPath();
          for (let i = -4; i <= 8; i++) {
            ctx.moveTo(i * step, 0);
            ctx.lineTo(i * step + S, S);
            ctx.moveTo(i * step, 0);
            ctx.lineTo(i * step - S, S);
          }
          ctx.stroke();
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        };

        const createNetTexture = () => {
          const S = 128;
          const c = document.createElement('canvas');
          c.width = S;
          c.height = S;
          const ctx = c.getContext('2d');
          ctx.clearRect(0, 0, S, S);
          ctx.strokeStyle = '#1f2937';
          ctx.lineWidth = 4;
          for (let p = 0; p <= S; p += 16) {
            ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
          }
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(22, 3);
          return tex;
        };

        const MAT = {
          steelMain: new THREE.MeshStandardMaterial({ color: 0x32516d, roughness: 0.4, metalness: 0.36 }),
          steelSec:  new THREE.MeshStandardMaterial({ color: 0x416482, roughness: 0.42, metalness: 0.32 }),
          steelDark: new THREE.MeshStandardMaterial({ color: 0x22384c, roughness: 0.44, metalness: 0.42 }),
          steelGalv: new THREE.MeshStandardMaterial({ color: 0x9aaab9, roughness: 0.3, metalness: 0.65 }),
          edgeMain:  new THREE.LineBasicMaterial({ color: 0x13202e, transparent: true, opacity: 0.7 }),
          edgeLight: new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.4 }),
          concrete:  new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.88, metalness: 0.02 }),
          curb:      new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.86, metalness: 0.02 }),
          wallSolid: new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.9, metalness: 0.0 }),
          wallGhost: new THREE.MeshStandardMaterial({ color: 0xd0dae4, roughness: 0.85, transparent: true, opacity: 0.16, depthWrite: false }),
          roofTop:   new THREE.MeshStandardMaterial({ color: 0xf7f9f7, roughness: 0.36, metalness: 0.12, side: THREE.FrontSide }),
          roofFoil:  new THREE.MeshStandardMaterial({ color: 0xc4d0dc, roughness: 0.3, metalness: 0.56, side: THREE.BackSide }),
          flashing:  new THREE.MeshStandardMaterial({ color: 0xdce4ec, roughness: 0.35, metalness: 0.25 }),
          inox:      new THREE.MeshStandardMaterial({ color: 0xbcc8d4, roughness: 0.24, metalness: 0.75, side: THREE.DoubleSide }),
          pvc:       new THREE.MeshStandardMaterial({ color: 0x6c7a88, roughness: 0.46, metalness: 0.1 }),
          ledBody:   new THREE.MeshStandardMaterial({ color: 0x181f27, roughness: 0.38, metalness: 0.45 }),
          ledLens:   new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffef0, emissiveIntensity: 1.0, roughness: 0.1 }),
          netTape:   new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
          netPost:   new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4, metalness: 0.4 }),
          ground:    new THREE.MeshStandardMaterial({ color: 0xe4e9ef, roughness: 0.96, metalness: 0.0 }),
          walkway:   new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.9, metalness: 0.0 }),
          panelBox:  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.2 }),
        };

        const chainTex = createChainLinkTexture();

        const addEdgedMesh = (parent, geo, mat, edgeMat, castShadow = true, receiveShadow = true) => {
          const m = new THREE.Mesh(geo, mat);
          m.castShadow = castShadow;
          m.receiveShadow = receiveShadow;
          if (edgeMat) {
            m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat));
          }
          parent.add(m);
          return m;
        };

        const addStrutBox = (parent, p1, p2, depthInPlane, widthOutPlane, mat, edgeMat) => {
          const dir = new THREE.Vector3().subVectors(p2, p1);
          const len = dir.length();
          if (len < 1e-4) return null;
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
          const m = addEdgedMesh(parent, new THREE.BoxGeometry(depthInPlane, len, widthOutPlane), mat, edgeMat);
          m.position.copy(mid);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          return m;
        };

        const addStrutPipe = (parent, p1, p2, diameter, mat, segs = 12) => {
          const dir = new THREE.Vector3().subVectors(p2, p1);
          const len = dir.length();
          if (len < 1e-4) return null;
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
          const m = new THREE.Mesh(new THREE.CylinderGeometry(diameter / 2, diameter / 2, len, segs), mat);
          m.castShadow = true;
          m.receiveShadow = true;
          m.position.copy(mid);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          parent.add(m);
          return m;
        };

        // Ground & Court
        const siteGroup = new THREE.Group();
        scene.add(siteGroup);

        const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), MAT.ground);
        groundMesh.rotation.x = -Math.PI / 2;
        groundMesh.position.y = -0.14;
        groundMesh.receiveShadow = true;
        siteGroup.add(groundMesh);

        const gridHelper = new THREE.GridHelper(52, 52, 0xc7d2de, 0xd8e0e9);
        gridHelper.position.y = -0.135;
        siteGroup.add(gridHelper);

        const apron = addEdgedMesh(siteGroup, new THREE.BoxGeometry(13.4, 0.06, 23.4), MAT.walkway, MAT.edgeLight, false, true);
        apron.position.y = -0.11;

        const slab = addEdgedMesh(siteGroup, new THREE.BoxGeometry(10.5, 0.1, 20.5), MAT.curb, MAT.edgeLight, false, true);
        slab.position.y = -0.05;

        const courtPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(9.8, 19.8),
          new THREE.MeshStandardMaterial({ map: createCourtTexture(), roughness: 0.78, metalness: 0.02 })
        );
        courtPlane.rotation.x = -Math.PI / 2;
        courtPlane.position.y = 0.004;
        courtPlane.receiveShadow = true;
        siteGroup.add(courtPlane);

        // Net
        for (const sx of [-G.NET_W / 2, G.NET_W / 2]) {
          const post = addEdgedMesh(siteGroup, new THREE.BoxGeometry(0.075, G.NET_H, 0.075), MAT.netPost, null);
          post.position.set(sx, G.NET_H / 2, 0);
        }
        const netMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(G.NET_W - 0.08, 0.76),
          new THREE.MeshStandardMaterial({ map: createNetTexture(), transparent: true, alphaTest: 0.12, side: THREE.DoubleSide })
        );
        netMesh.position.set(0, 0.48, 0);
        netMesh.castShadow = true;
        siteGroup.add(netMesh);
        const topTape = new THREE.Mesh(new THREE.BoxGeometry(G.NET_W - 0.06, 0.052, 0.018), MAT.netTape);
        topTape.position.set(0, G.NET_H - 0.03, 0);
        siteGroup.add(topTape);
        const midStrap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.86, 0.022), MAT.netTape);
        midStrap.position.set(0, 0.43, 0);
        siteGroup.add(midStrap);

        // Steel Structure Groups
        const pa1Group = new THREE.Group();
        const pa2Group = new THREE.Group();
        const commonSteel = new THREE.Group();
        scene.add(pa1Group, pa2Group, commonSteel);

        // 12 Pedestals (CĐT scope) + PL320x220x10 Baseplates + 4x8mm Gussets + 4xM20 Anchor Bolts (250x150)
        for (const z of FRAME_ZS) {
          for (const sx of [-1, 1]) {
            const x = sx * (G.SPAN_CL / 2);
            const ped = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.35, 0.14, 0.35), MAT.concrete, MAT.edgeLight);
            ped.position.set(x, 0.07, z);
            const bp = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.32, 0.01, 0.22), MAT.steelDark, MAT.edgeMain);
            bp.position.set(x, 0.145, z);
            for (const bx of [-0.125, 0.125]) {
              for (const bz of [-0.075, 0.075]) {
                const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.042, 6), MAT.steelGalv);
                bolt.position.set(x + bx, 0.171, z + bz);
                commonSteel.add(bolt);
              }
            }
            for (const gx of [-1, 1]) {
              const gM = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.055, 0.12, 0.008), MAT.steelDark, null);
              gM.position.set(x + gx * 0.1275, 0.21, z);
            }
            for (const gz of [-1, 1]) {
              const gM = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.008, 0.12, 0.055), MAT.steelDark, null);
              gM.position.set(x, 0.21, z + gz * 0.0775);
            }
          }
        }

        const buildFrames = (target, isPipe) => {
          const colH = G.H_COL - 0.154;
          const colMidY = 0.154 + colH / 2;
          for (const z of FRAME_ZS) {
            for (const sx of [-1, 1]) {
              const x = sx * (G.SPAN_CL / 2);
              if (!isPipe) {
                const col = addEdgedMesh(target, new THREE.BoxGeometry(G.COL_W_X, colH, G.COL_D_Z), MAT.steelMain, MAT.edgeMain);
                col.position.set(x, colMidY, z);
              } else {
                const col = new THREE.Mesh(new THREE.CylinderGeometry(G.COL_DIA / 2, G.COL_DIA / 2, colH, 18), MAT.steelMain);
                col.castShadow = true; col.receiveShadow = true;
                col.position.set(x, colMidY, z);
                target.add(col);
              }
            }
            const SEGS = 20;
            for (let i = 0; i < SEGS; i++) {
              const a1 = -TH_TOP + (i / SEGS) * (2 * TH_TOP);
              const a2 = -TH_TOP + ((i + 1) / SEGS) * (2 * TH_TOP);
              const p1 = archPt(G.R_TOP - 0.05, a1);
              const p2 = archPt(G.R_TOP - 0.05, a2);
              if (!isPipe) addStrutBox(target, new THREE.Vector3(p1.x, p1.y, z), new THREE.Vector3(p2.x, p2.y, z), G.CHORD_H, G.CHORD_W, MAT.steelMain, MAT.edgeMain);
              else addStrutPipe(target, new THREE.Vector3(p1.x, p1.y, z), new THREE.Vector3(p2.x, p2.y, z), G.CHORD_DIA, MAT.steelMain, 10);

              const b1 = -TH_BOT + (i / SEGS) * (2 * TH_BOT);
              const b2 = -TH_BOT + ((i + 1) / SEGS) * (2 * TH_BOT);
              const q1 = archPt(G.R_BOT + 0.05, b1);
              const q2 = archPt(G.R_BOT + 0.05, b2);
              if (!isPipe) addStrutBox(target, new THREE.Vector3(q1.x, q1.y, z), new THREE.Vector3(q2.x, q2.y, z), G.CHORD_H, G.CHORD_W, MAT.steelMain, MAT.edgeMain);
              else addStrutPipe(target, new THREE.Vector3(q1.x, q1.y, z), new THREE.Vector3(q2.x, q2.y, z), G.CHORD_DIA, MAT.steelMain, 10);
            }
            const splice = addEdgedMesh(target, new THREE.BoxGeometry(0.024, 0.62, 0.12), MAT.steelDark, MAT.edgeMain);
            splice.position.set(0, G.Y_CENTER + (G.R_TOP + G.R_BOT) / 2, z);

            const N = G.N_SEG;
            for (let k = 0; k <= N; k++) {
              const at = -TH_TOP + (k / N) * (2 * TH_TOP);
              const ab = -TH_BOT + (k / N) * (2 * TH_BOT);
              const pt = archPt(G.R_TOP - 0.05, at);
              const pb = archPt(G.R_BOT + 0.05, ab);
              const vt = new THREE.Vector3(pt.x, pt.y, z);
              const vb = new THREE.Vector3(pb.x, pb.y, z);
              if (k > 0 && k < N) {
                if (!isPipe) addStrutBox(target, vb, vt, G.WEB_H, G.WEB_W, MAT.steelSec, MAT.edgeLight);
                else addStrutPipe(target, vb, vt, G.WEB_DIA, MAT.steelSec, 8);
              }
              if (k < N) {
                const at2 = -TH_TOP + ((k + 1) / N) * (2 * TH_TOP);
                const ab2 = -TH_BOT + ((k + 1) / N) * (2 * TH_BOT);
                const pt2 = archPt(G.R_TOP - 0.05, at2);
                const pb2 = archPt(G.R_BOT + 0.05, ab2);
                const sA = k % 2 === 0 ? vb : vt;
                const sB = k % 2 === 0 ? new THREE.Vector3(pt2.x, pt2.y, z) : new THREE.Vector3(pb2.x, pb2.y, z);
                if (!isPipe) addStrutBox(target, sA, sB, G.WEB_H, G.WEB_W, MAT.steelSec, MAT.edgeLight);
                else addStrutPipe(target, sA, sB, G.WEB_DIA, MAT.steelSec, 8);
              }
            }
            const ab1 = -TH_BOT + (1 / N) * (2 * TH_BOT);
            const pKbL = archPt(G.R_BOT + 0.05, ab1);
            const colIn = isPipe ? 4.9 - G.COL_DIA / 2 : 4.8;
            if (!isPipe) {
              addStrutBox(target, new THREE.Vector3(-colIn, G.Y_KNEE, z), new THREE.Vector3(pKbL.x, pKbL.y, z), G.CHORD_H, G.CHORD_W, MAT.steelMain, MAT.edgeMain);
              addStrutBox(target, new THREE.Vector3(colIn, G.Y_KNEE, z), new THREE.Vector3(-pKbL.x, pKbL.y, z), G.CHORD_H, G.CHORD_W, MAT.steelMain, MAT.edgeMain);
            } else {
              addStrutPipe(target, new THREE.Vector3(-colIn, G.Y_KNEE, z), new THREE.Vector3(pKbL.x, pKbL.y, z), G.CHORD_DIA, MAT.steelMain, 10);
              addStrutPipe(target, new THREE.Vector3(colIn, G.Y_KNEE, z), new THREE.Vector3(-pKbL.x, pKbL.y, z), G.CHORD_DIA, MAT.steelMain, 10);
            }
          }
        };

        buildFrames(pa1Group, false);
        buildFrames(pa2Group, true);

        // 11 Purlins + Eave/Gable Ties + X-Bracing
        const purlinLen = G.L_OUT + 0.4;
        const purlinR = G.R_TOP + G.PURLIN_H / 2;
        for (let i = 0; i < G.N_PURLINS; i++) {
          const th = -TH_TOP + (i / (G.N_PURLINS - 1)) * (2 * TH_TOP);
          const pt = archPt(purlinR, th);
          const p = addEdgedMesh(commonSteel, new THREE.BoxGeometry(G.PURLIN_W, G.PURLIN_H, purlinLen), MAT.steelSec, MAT.edgeLight);
          p.position.set(pt.x, pt.y, 0);
          p.rotation.z = -th;
        }
        for (const sx of [-1, 1]) {
          const beam = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.05, 0.1, G.L_OUT), MAT.steelMain, MAT.edgeMain);
          beam.position.set(sx * 4.9, 5.95, 0);
        }
        const backTie = addEdgedMesh(commonSteel, new THREE.BoxGeometry(9.6, 0.1, 0.05), MAT.steelMain, MAT.edgeMain);
        backTie.position.set(0, 5.95, -10.0);
        const backPost = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.075, 5.95, 0.075), MAT.steelMain, MAT.edgeMain);
        backPost.position.set(0, 2.975, -10.0);

        for (const [zA, zB] of [[6.0, 10.0], [-10.0, -6.0]]) {
          for (const sx of [-1, 1]) {
            const x = sx * 4.9;
            addStrutPipe(commonSteel, new THREE.Vector3(x, 4.05, zA), new THREE.Vector3(x, 5.9, zB), 0.016, MAT.steelGalv, 6);
            addStrutPipe(commonSteel, new THREE.Vector3(x, 5.9, zA), new THREE.Vector3(x, 4.05, zB), 0.016, MAT.steelGalv, 6);
          }
          for (const [th1, th2] of [[-TH_TOP * 0.92, -0.08], [0.08, TH_TOP * 0.92]]) {
            const p1 = archPt(G.R_TOP - 0.02, th1);
            const p2 = archPt(G.R_TOP - 0.02, th2);
            addStrutPipe(commonSteel, new THREE.Vector3(p1.x, p1.y, zA), new THREE.Vector3(p2.x, p2.y, zB), 0.016, MAT.steelGalv, 6);
            addStrutPipe(commonSteel, new THREE.Vector3(p2.x, p2.y, zA), new THREE.Vector3(p1.x, p1.y, zB), 0.016, MAT.steelGalv, 6);
          }
        }

        // Corrugated Roof (Full + Cutaway)
        const roofFullGroup = new THREE.Group();
        const roofCutGroup = new THREE.Group();
        scene.add(roofFullGroup, roofCutGroup);

        const buildRoof = (target, zMin, zMax) => {
          const segArc = 56;
          const segZ = Math.round((zMax - zMin) * 6);
          const rBase = G.R_TOP + G.PURLIN_H + 0.012;
          const thSpan = TH_TOP + 0.032;
          const makeSheet = (rOff, amp, mat) => {
            const pos = [];
            const idx = [];
            for (let iz = 0; iz <= segZ; iz++) {
              const z = zMin + (iz / segZ) * (zMax - zMin);
              const wave = amp * (0.5 + 0.5 * Math.cos((z * Math.PI * 2) / 0.25));
              for (let ia = 0; ia <= segArc; ia++) {
                const th = -thSpan + (ia / segArc) * (2 * thSpan);
                const r = rBase + rOff + wave;
                pos.push(r * Math.sin(th), G.Y_CENTER + r * Math.cos(th), z);
              }
            }
            const stride = segArc + 1;
            for (let iz = 0; iz < segZ; iz++) {
              for (let ia = 0; ia < segArc; ia++) {
                const a = iz * stride + ia;
                const b = a + 1;
                const c = (iz + 1) * stride + ia;
                const d = c + 1;
                idx.push(a, c, b, b, c, d);
              }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            geo.setIndex(idx);
            geo.computeVertexNormals();
            const m = new THREE.Mesh(geo, mat);
            m.castShadow = rOff >= 0;
            m.receiveShadow = true;
            target.add(m);
          };
          makeSheet(0.012, 0.02, MAT.roofTop);
          makeSheet(-0.002, 0.004, MAT.roofFoil);

          for (const zEnd of [zMin, zMax]) {
            const fSegs = 28;
            for (let i = 0; i < fSegs; i++) {
              const a1 = -thSpan + (i / fSegs) * (2 * thSpan);
              const a2 = -thSpan + ((i + 1) / fSegs) * (2 * thSpan);
              const p1 = archPt(rBase + 0.02, a1);
              const p2 = archPt(rBase + 0.02, a2);
              addStrutBox(target, new THREE.Vector3(p1.x, p1.y, zEnd), new THREE.Vector3(p2.x, p2.y, zEnd), 0.09, 0.034, MAT.flashing, MAT.edgeMain);
            }
          }
          for (const th of [-thSpan, 0, thSpan]) {
            const pt = archPt(rBase + 0.036, th);
            target.add(new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(pt.x, pt.y, zMin), new THREE.Vector3(pt.x, pt.y, zMax)]),
              new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: th === 0 ? 0.25 : 0.6 })
            ));
          }
        };

        buildRoof(roofFullGroup, -10.22, 10.22);
        buildRoof(roofCutGroup, -10.22, 4.0);

        // Gutters + 6 Downspouts
        for (const sx of [-1, 1]) {
          const gx = sx * 5.13;
          const gy = 5.88;
          const gBot = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.16, 0.012, 20.44), MAT.inox, MAT.edgeLight, false, true);
          gBot.position.set(gx, gy - 0.07, 0);
          const gOut = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.012, 0.14, 20.44), MAT.inox, MAT.edgeLight, false, true);
          gOut.position.set(gx + sx * 0.08, gy, 0);
          const gIn = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.012, 0.14, 20.44), MAT.inox, null, false, true);
          gIn.position.set(gx - sx * 0.08, gy, 0);
          for (const dz of [10.0, 2.0, -10.0]) {
            addStrutPipe(commonSteel, new THREE.Vector3(gx, gy - 0.07, dz), new THREE.Vector3(sx * 5.04, gy - 0.28, dz), 0.09, MAT.pvc, 10);
            addStrutPipe(commonSteel, new THREE.Vector3(sx * 5.04, gy - 0.28, dz), new THREE.Vector3(sx * 5.04, 0.14, dz), 0.09, MAT.pvc, 10);
            addStrutPipe(commonSteel, new THREE.Vector3(sx * 5.04, 0.14, dz), new THREE.Vector3(sx * 5.22, 0.06, dz), 0.09, MAT.pvc, 10);
          }
        }

        // Walls & P40 Mesh
        const wallCutGroup = new THREE.Group();
        const meshGroup = new THREE.Group();
        scene.add(wallCutGroup, meshGroup);

        const addWall = (target, w, h, d, x, y, z, mat) => {
          const m = addEdgedMesh(target, new THREE.BoxGeometry(w, h, d), mat, MAT.edgeLight, mat !== MAT.wallGhost, true);
          m.position.set(x, y, z);
        };
        addWall(wallCutGroup, 0.16, G.Y_WALL, 19.9, -5.02, G.Y_WALL / 2, 0, MAT.wallSolid);
        addWall(wallCutGroup, 9.9, G.Y_WALL, 0.16, 0, G.Y_WALL / 2, -10.02, MAT.wallSolid);
        addWall(wallCutGroup, 0.16, G.Y_WALL, 19.9, 5.02, G.Y_WALL / 2, 0, MAT.wallGhost);

        const buildMeshSide = (sx) => {
          const x = sx * 4.92;
          const sill = addEdgedMesh(meshGroup, new THREE.BoxGeometry(0.04, 0.08, 19.9), MAT.steelSec, MAT.edgeLight);
          sill.position.set(x, 4.04, 0);
          const mid = addEdgedMesh(meshGroup, new THREE.BoxGeometry(0.04, 0.04, 19.9), MAT.steelSec, null);
          mid.position.set(x, 5.0, 0);
          for (const mz of [-8, -4, 0, 4, 8]) {
            const mul = addEdgedMesh(meshGroup, new THREE.BoxGeometry(0.04, 1.88, 0.04), MAT.steelSec, null);
            mul.position.set(x, 5.0, mz);
          }
          const tex = chainTex.clone();
          tex.needsUpdate = true;
          tex.repeat.set(72, 7);
          const plane = new THREE.Mesh(
            new THREE.PlaneGeometry(19.9, 1.9),
            new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.18, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.5 })
          );
          plane.rotation.y = Math.PI / 2;
          plane.position.set(x + sx * 0.015, 5.0, 0);
          meshGroup.add(plane);
        };
        buildMeshSide(-1);
        buildMeshSide(1);

        // Rear P40 mesh
        const rSill = addEdgedMesh(meshGroup, new THREE.BoxGeometry(9.65, 0.08, 0.04), MAT.steelSec, MAT.edgeLight);
        rSill.position.set(0, 4.04, -9.96);
        const rMid = addEdgedMesh(meshGroup, new THREE.BoxGeometry(9.65, 0.04, 0.04), MAT.steelSec, null);
        rMid.position.set(0, 5.0, -9.96);
        for (const mx of [-3.2, -1.6, 1.6, 3.2]) {
          const mul = addEdgedMesh(meshGroup, new THREE.BoxGeometry(0.04, 1.88, 0.04), MAT.steelSec, null);
          mul.position.set(mx, 5.0, -9.96);
        }
        const rTex = chainTex.clone();
        rTex.needsUpdate = true;
        rTex.repeat.set(36, 7);
        const rPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(9.65, 1.9),
          new THREE.MeshStandardMaterial({ map: rTex, transparent: true, alphaTest: 0.18, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.5 })
        );
        rPlane.position.set(0, 5.0, -9.975);
        meshGroup.add(rPlane);

        // 06 Sports LED Lights + IP54 Panel
        for (const lz of [-3.2, 3.2]) {
          const g = new THREE.Group();
          g.position.set(0, 7.42, lz);
          addEdgedMesh(g, new THREE.BoxGeometry(0.68, 0.095, 0.44), MAT.ledBody, null, true, false);
          const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.36), MAT.ledLens);
          lens.rotation.x = Math.PI / 2;
          lens.position.y = -0.05;
          g.add(lens);
          for (const rx of [-0.24, 0.24]) {
            addStrutPipe(g, new THREE.Vector3(rx, 0.04, 0), new THREE.Vector3(rx, 0.54, 0), 0.016, MAT.steelDark, 6);
          }
          commonSteel.add(g);
        }
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const f = new THREE.Group();
            f.position.set(sx * 4.7, 5.76, sz * 9.8);
            f.lookAt(sx * 1.4, 0.0, sz * 3.8);
            addEdgedMesh(f, new THREE.BoxGeometry(0.4, 0.26, 0.11), MAT.ledBody, null, true, false);
            const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.21), MAT.ledLens);
            lens.position.z = 0.058;
            f.add(lens);
            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.016, 0.18), MAT.ledBody);
            visor.position.set(0, 0.135, 0.08);
            f.add(visor);
            commonSteel.add(f);
          }
        }
        const ep = addEdgedMesh(commonSteel, new THREE.BoxGeometry(0.15, 0.4, 0.3), MAT.panelBox, MAT.edgeMain);
        ep.position.set(-4.72, 1.65, 9.95);

        // Optional 3D Dimension Lines
        const dimGroup = new THREE.Group();
        scene.add(dimGroup);

        const makeLabel = (text, borderHex, textHex) => {
          const c = document.createElement('canvas');
          const tctx = c.getContext('2d');
          const fnt = '700 40px Inter, system-ui, sans-serif';
          tctx.font = fnt;
          const W = Math.max(240, Math.ceil(tctx.measureText(text).width) + 84);
          const H = 96;
          c.width = W;
          c.height = H;
          const ctx = c.getContext('2d');
          const r = 20;
          const m = 8;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = borderHex;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(m + r, m);
          ctx.lineTo(W - m - r, m);
          ctx.quadraticCurveTo(W - m, m, W - m, m + r);
          ctx.lineTo(W - m, H - m - r);
          ctx.quadraticCurveTo(W - m, H - m, W - m - r, H - m);
          ctx.lineTo(m + r, H - m);
          ctx.quadraticCurveTo(m, H - m, m, H - m - r);
          ctx.lineTo(m, m + r);
          ctx.quadraticCurveTo(m, m, m + r, m);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = textHex;
          ctx.font = fnt;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, W / 2, H / 2 + 2);
          const tex = new THREE.CanvasTexture(c);
          tex.encoding = THREE.sRGBEncoding;
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
          const wh = 0.78;
          sp.scale.set(wh * (W / H), wh, 1);
          sp.renderOrder = 999;
          return sp;
        };

        const addDim = (p1, p2, ext1, ext2, label, offset, hexInt) => {
          const hexStr = '#' + hexInt.toString(16).padStart(6, '0');
          const lMat = new THREE.LineBasicMaterial({ color: hexInt });
          dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), lMat));
          if (ext1) dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([ext1, p1]), lMat));
          if (ext2) dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([ext2, p2]), lMat));
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5).add(offset);
          const sp = makeLabel(label, hexStr, hexStr);
          sp.position.copy(mid);
          dimGroup.add(sp);
        };

        addDim(
          new THREE.Vector3(-5.0, 0.05, 11.4), new THREE.Vector3(5.0, 0.05, 11.4),
          new THREE.Vector3(-5.0, 0.05, 10.2), new THREE.Vector3(5.0, 0.05, 10.2),
          'RỘNG 10.00 m', new THREE.Vector3(0, 0.45, 0.15), 0x006b44
        );
        addDim(
          new THREE.Vector3(6.6, 0.05, -10.0), new THREE.Vector3(6.6, 0.05, 10.0),
          new THREE.Vector3(5.3, 0.05, -10.0), new THREE.Vector3(5.3, 0.05, 10.0),
          'DÀI 20.00 m (5×4m)', new THREE.Vector3(1.1, 0.5, -0.4), 0x006b44
        );
        addDim(
          new THREE.Vector3(-6.05, 0.0, 10.0), new THREE.Vector3(-6.05, 6.0, 10.0),
          new THREE.Vector3(-5.2, 0.0, 10.0), new THREE.Vector3(-5.2, 6.0, 10.0),
          'CỘT 6.00 m', new THREE.Vector3(-0.35, -0.2, 0), 0x1e3a5f
        );
        addDim(
          new THREE.Vector3(-7.35, 0.0, 10.0), new THREE.Vector3(-7.35, 8.0, 10.0),
          new THREE.Vector3(-6.2, 0.0, 10.0), new THREE.Vector3(0.0, 8.0, 10.0),
          'ĐỈNH 8.00 m', new THREE.Vector3(-0.1, 1.35, 0), 0x991b1b
        );

        // Orbit & Touch Controls
        const target = new THREE.Vector3(0.3, 3.3, 0.15);
        const sph = { radius: 34.0, theta: 0.56, phi: 1.33 };

        const updateCam = () => {
          const sinP = Math.sin(sph.phi);
          camera.position.set(
            target.x + sph.radius * sinP * Math.sin(sph.theta),
            target.y + sph.radius * Math.cos(sph.phi),
            target.z + sph.radius * sinP * Math.cos(sph.theta)
          );
          camera.lookAt(target);
        };

        const renderFrame = () => renderer.render(scene, camera);

        const applyPreset = (name) => {
          const asp = (container.clientWidth || initW) / Math.max(container.clientHeight || initH, 1);
          const p = getCamPreset(name, asp);
          target.set(p.target[0], p.target[1], p.target[2]);
          sph.radius = p.radius;
          sph.theta = p.theta;
          sph.phi = p.phi;
          updateCam();
          renderFrame();
        };

        const applyProps = (props) => {
          pa1Group.visible = props.pa === 'PA1';
          pa2Group.visible = props.pa === 'PA2';
          roofFullGroup.visible = props.roofMode === 'full';
          roofCutGroup.visible = props.roofMode === 'cut';
          wallCutGroup.visible = props.wallMode !== 'frame';
          meshGroup.visible = props.wallMode !== 'frame';
          dimGroup.visible = Boolean(props.showDims);
          renderFrame();
        };

        // Mouse interactions
        const dom = renderer.domElement;
        let mouseMode = 0;
        let lastX = 0;
        let lastY = 0;

        const onMouseDown = (e) => {
          mouseMode = e.button === 2 ? 2 : 1;
          lastX = e.clientX;
          lastY = e.clientY;
          setInteracted(true);
        };
        const onContextMenu = (e) => e.preventDefault();
        const onMouseUp = () => { mouseMode = 0; };
        const onMouseMove = (e) => {
          if (!mouseMode) return;
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          if (mouseMode === 1) {
            sph.theta -= dx * 0.0065;
            sph.phi = Math.max(0.18, Math.min(Math.PI / 2 - 0.02, sph.phi - dy * 0.0065));
          } else {
            const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
            const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
            target.addScaledVector(right, -dx * sph.radius * 0.0012);
            target.addScaledVector(up, dy * sph.radius * 0.0012);
          }
          updateCam();
          renderFrame();
        };
        const onWheel = (e) => {
          e.preventDefault();
          setInteracted(true);
          sph.radius = Math.max(5.0, Math.min(72.0, sph.radius * (1 + e.deltaY * 0.001)));
          updateCam();
          renderFrame();
        };

        // Native Multi-Touch (1-finger orbit + 2-finger pinch zoom & pan)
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
          } else if (e.touches.length === 2) {
            touchMode = 2;
            lastPinchDist = getTouchDist(e.touches);
            lastMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            lastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          }
        };

        const onTouchMove = (e) => {
          if (touchMode === 1 && e.touches.length === 1) {
            e.preventDefault();
            const dx = e.touches[0].clientX - lastX;
            const dy = e.touches[0].clientY - lastY;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
            sph.theta -= dx * 0.0085;
            sph.phi = Math.max(0.2, Math.min(Math.PI / 2 - 0.02, sph.phi - dy * 0.0085));
            updateCam();
            renderFrame();
          } else if (touchMode === 2 && e.touches.length === 2) {
            e.preventDefault();
            const dist = getTouchDist(e.touches);
            if (lastPinchDist > 0 && dist > 0) {
              sph.radius = Math.max(5.0, Math.min(72.0, sph.radius * (lastPinchDist / dist)));
            }
            const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
            const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
            target.addScaledVector(right, -(midX - lastMidX) * sph.radius * 0.0014);
            target.addScaledVector(up, (midY - lastMidY) * sph.radius * 0.0014);
            lastPinchDist = dist;
            lastMidX = midX;
            lastMidY = midY;
            updateCam();
            renderFrame();
          }
        };

        const onTouchEnd = (e) => {
          if (e.touches.length === 1) {
            touchMode = 1;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
          } else {
            touchMode = 0;
          }
        };

        dom.addEventListener('mousedown', onMouseDown);
        dom.addEventListener('contextmenu', onContextMenu);
        window.addEventListener('mouseup', onMouseUp);
        window.addEventListener('mousemove', onMouseMove);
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
        applyPreset(camPreset);
        applyProps({ pa, roofMode, wallMode, showDims });
        requestAnimationFrame(() => renderFrame());
        setStatus('ready');

        cleanupFns.push(() => {
          ro.disconnect();
          dom.removeEventListener('mousedown', onMouseDown);
          dom.removeEventListener('contextmenu', onContextMenu);
          window.removeEventListener('mouseup', onMouseUp);
          window.removeEventListener('mousemove', onMouseMove);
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

  // React to state toggles instantaneously (no scene rebuild)
  useEffect(() => {
    apiRef.current?.applyProps({ pa, roofMode, wallMode, showDims });
  }, [pa, roofMode, wallMode, showDims]);

  // React to camera preset selections
  useEffect(() => {
    apiRef.current?.applyPreset(camPreset);
  }, [camPreset, camTrigger]);

  // React to fullscreen toggle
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
        aria-label="Mô hình 3D mái vòm sân Pickleball 10m x 20m tỷ lệ 1:1"
      />

      {status === 'loading' && (
        <div className="pkb-stage-overlay" aria-live="polite">
          <img
            src="/du-an/pickleball-km110/hero-3d-preview.jpg"
            alt="Xem trước mô hình 3D mái vòm sân Pickleball"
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
            src="/du-an/pickleball-km110/hero-3d-preview.jpg"
            alt="Mô hình 3D mái vòm sân Pickleball 10m x 20m tỷ lệ 1:1"
            className="pkb-fallback-img"
          />
        </div>
      )}

      {/* Top-left live engineering mode pill */}
      <div className="pkb-stage-pill-tl">
        <span>{pa === 'PA1' ? 'PA1 · Hộp 100×200×2.0' : 'PA2 · Ống Ø168.3'}</span>
        <span className="pkb-pill-dot" aria-hidden="true" />
        <span>1:1 mm</span>
      </div>

      {/* Top-right compact action buttons */}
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

      {/* Subtle bottom-left touch hint that hides smoothly once user orbits or enters fullscreen */}
      {status === 'ready' && !interacted && !isFullscreen && (
        <div className="pkb-touch-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>Vuốt xoay 360° · Chụm 2 ngón phóng to</span>
        </div>
      )}
    </div>
  );
}
