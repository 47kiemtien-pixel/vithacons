/**
 * Photorealistic Real-Time Three.js PBR Scene Builder — Nhà kho 12 × 4,4 m (Đất 4,4 × 40 m)
 * 1:1 Millimeter & Visual Parity with Blender Cycles Architectural Renders (Shots 01–08):
 * - Nishita-matched Southern Vietnam morning sky dome + subtle clouds + PMREM IBL reflections
 * - Open sunlit meadow surroundings + continuous weathered asphalt street + 8 coconut palms + 11 distant trees
 * - 4,200 instanced 3D curved grass clumps + 2 multi-branched Frangipani trees + 18 flowering leaf-cluster shrubs
 * - Sculpted lofted pearl-white 4-door sedan with clearcoat paint & reflective tinted glass greenhouse
 * - Exact 12% slope Anthracite corrugated roof, 0.4mm dark gutter, cream ribbed EPS panel + bump,
 *   telescopic 2-leaf sliding door with real cut-through frosted glass, bare-roof WC (+2.50m) with 6-blade louver,
 *   8 columns □100×100×1.4, 14 purlins 40×80×1.4, painted rear brick wall (+4.58m), and bright interior LED lighting.
 */

export const G = {
  W: 4.4,
  HALF_W: 2.2,
  L_TOTAL: 40.0,
  Z_KHO_END: 12.0,
  Z_CANOPY: 13.2,
  Z_MID_END: 30.0,
  Z_GATE: 40.0,
  COL_X: 2.09,
  COL_ZS: [0.18, 4.0, 8.0, 11.92],
  COL_SZ: 0.1,
  BEAM_W: 0.06,
  BEAM_H: 0.12,
  PURLIN_W: 0.04,
  PURLIN_H: 0.08,
  N_PURLINS: 14,
  CURB_H: 0.35,
  PANEL_T: 0.08,
  DOOR_W: 1.6,
  DOOR_H: 2.2,
  FENCE_H: 2.2,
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

// Exact Cycles-matched architectural camera presets (pos & target in Three.js coords: z = 40 - Y_cycles)
export function getCamPreset(name, aspect) {
  const isPortrait = aspect < 0.85;
  const pull = aspect < 0.62 ? 1.42 : aspect < 0.85 ? 1.22 : aspect < 1.15 ? 1.10 : 1.0;

  const raw = {
    hero:     { pos: [-13.5, 31.0, 60.5],  target: [0.0, 1.0, 22.5],   fov: isPortrait ? 44 : 36, scalePull: true },
    gate:     { pos: [0.20, 1.65, 46.2],   target: [0.0, 1.55, 22.0],  fov: isPortrait ? 52 : 39, scalePull: false },
    walkway:  { pos: [0.55, 1.55, 28.5],   target: [0.12, 1.68, 12.0], fov: isPortrait ? 52 : 39, scalePull: false },
    kho:      { pos: [0.00, 1.60, 19.4],   target: [0.00, 1.72, 12.0], fov: isPortrait ? 50 : 36, scalePull: false },
    interior: { pos: [0.35, 1.58, 11.15],  target: [0.00, 2.08, 0.20], fov: isPortrait ? 64 : 52, scalePull: false },
    caryard:  { pos: [2.60, 3.80, 46.4],   target: [-0.20, 1.25, 29.5], fov: isPortrait ? 52 : 41, scalePull: false },
    rear:     { pos: [-6.80, 13.80, -6.8], target: [0.0, 1.40, 18.0],  fov: isPortrait ? 46 : 38, scalePull: true },
  };
  const cfg = raw[name] || raw.hero;
  const p = cfg.pos.slice();
  const t = cfg.target.slice();
  if (cfg.scalePull && pull > 1.0) {
    p[0] = t[0] + (p[0] - t[0]) * pull;
    p[1] = t[1] + (p[1] - t[1]) * pull;
    p[2] = t[2] + (p[2] - t[2]) * pull;
  }
  return { pos: p, target: t, fov: cfg.fov };
}

// Deterministic seeded PRNG so botanical shapes are 100% consistent across renders
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeMeshBuilder() {
  const pos = [];
  const norm = [];
  const col = [];
  const idx = [];
  let vCount = 0;

  return {
    addQuad(p0, p1, p2, p3, c0, c1, c2, c3) {
      const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
      const e2x = p3[0] - p0[0], e2y = p3[1] - p0[1], e2z = p3[2] - p0[2];
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;

      const base = vCount;
      const pts = [p0, p1, p2, p3];
      const cols = [c0, c1 || c0, c2 || c0, c3 || c0];
      for (let i = 0; i < 4; i++) {
        pos.push(pts[i][0], pts[i][1], pts[i][2]);
        norm.push(nx, ny, nz);
        col.push(cols[i][0], cols[i][1], cols[i][2]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      vCount += 4;
    },
    addTri(p0, p1, p2, c0, c1, c2) {
      const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
      const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;

      const base = vCount;
      const pts = [p0, p1, p2];
      const cols = [c0, c1 || c0, c2 || c0];
      for (let i = 0; i < 3; i++) {
        pos.push(pts[i][0], pts[i][1], pts[i][2]);
        norm.push(nx, ny, nz);
        col.push(cols[i][0], cols[i][1], cols[i][2]);
      }
      idx.push(base, base + 1, base + 2);
      vCount += 3;
    },
    addTube(THREE, pA, pB, rA, rB, segs, colorRGB) {
      const vA = new THREE.Vector3(pA[0], pA[1], pA[2]);
      const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
      const dir = new THREE.Vector3().subVectors(vB, vA);
      const len = dir.length();
      if (len < 1e-4) return;
      dir.divideScalar(len);
      const ref = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const u = new THREE.Vector3().crossVectors(dir, ref).normalize();
      const v = new THREE.Vector3().crossVectors(dir, u).normalize();

      const base = vCount;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rx = u.x * ca + v.x * sa;
        const ry = u.y * ca + v.y * sa;
        const rz = u.z * ca + v.z * sa;
        pos.push(vA.x + rx * rA, vA.y + ry * rA, vA.z + rz * rA);
        norm.push(rx, ry, rz);
        col.push(colorRGB[0], colorRGB[1], colorRGB[2]);
        pos.push(vB.x + rx * rB, vB.y + ry * rB, vB.z + rz * rB);
        norm.push(rx, ry, rz);
        col.push(colorRGB[0], colorRGB[1], colorRGB[2]);
      }
      for (let s = 0; s < segs; s++) {
        const sn = (s + 1) % segs;
        const i0 = base + s * 2;
        const i1 = base + s * 2 + 1;
        const i2 = base + sn * 2 + 1;
        const i3 = base + sn * 2;
        idx.push(i0, i2, i1, i0, i3, i2);
      }
      vCount += segs * 2;
    },
    toGeometry(THREE) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      return geo;
    },
  };
}

function addArchLeaf(builder, THREE, origin, dirVec, length, width, arch, colBase, colTip) {
  const d = dirVec.clone().normalize();
  let side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0));
  if (side.lengthSq() < 1e-4) side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(1, 0, 0));
  side.normalize();
  const up = new THREE.Vector3().crossVectors(side, d).normalize();

  const p0 = [origin.x, origin.y, origin.z];
  const p1c = origin.clone().addScaledVector(d, length * 0.36).addScaledVector(up, length * arch * 0.45);
  const p2c = origin.clone().addScaledVector(d, length * 0.74).addScaledVector(up, length * arch * 0.30);
  const p3v = origin.clone().addScaledVector(d, length).addScaledVector(up, -length * arch * 0.28);

  const w1 = width * 0.48;
  const w2 = width * 0.42;
  const p1L = [p1c.x - side.x * w1, p1c.y - side.y * w1, p1c.z - side.z * w1];
  const p1R = [p1c.x + side.x * w1, p1c.y + side.y * w1, p1c.z + side.z * w1];
  const p2L = [p2c.x - side.x * w2, p2c.y - side.y * w2, p2c.z - side.z * w2];
  const p2R = [p2c.x + side.x * w2, p2c.y + side.y * w2, p2c.z + side.z * w2];
  const p3 = [p3v.x, p3v.y, p3v.z];

  const colMid = [
    (colBase[0] + colTip[0]) * 0.5,
    (colBase[1] + colTip[1]) * 0.5,
    (colBase[2] + colTip[2]) * 0.5,
  ];
  builder.addTri(p0, p1R, p1L, colBase, colMid, colMid);
  builder.addQuad(p1L, p1R, p2R, p2L, colMid, colMid, colTip, colTip);
  builder.addTri(p2L, p2R, p3, colTip, colTip, colTip);
}

// ============================================================================
// SKY DOME & PROCEDURAL PMREM ENVIRONMENT MAP (TRUE SKY REFLECTIONS!)
// ============================================================================
function createSkyAndEnvironment(THREE, renderer, scene) {
  const sunDir = new THREE.Vector3(28, 36, 28).normalize();

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir },
      uZenith: { value: new THREE.Color(0x5288c4) },
      uMidSky: { value: new THREE.Color(0x9fc0de) },
      uHorizon: { value: new THREE.Color(0xdce5ec) },
      uGround: { value: new THREE.Color(0x9fb085) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col;
        if (h >= 0.0) {
          vec3 low = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, h));
          col = mix(low, uZenith, smoothstep(0.18, 0.85, h));
          // Subtle sunlit morning wispy cumulus clouds
          if (h > 0.05) {
            vec2 uv = d.xz / max(h + 0.16, 0.18) * 0.72 + vec2(1.3, 2.7);
            float cl = fbm(uv);
            float mask = smoothstep(0.55, 0.80, cl) * smoothstep(0.06, 0.26, h) * 0.34;
            col = mix(col, vec3(0.98, 0.985, 0.995), mask);
          }
          // Soft warm sun disc & atmospheric scattering glow
          float sd = max(dot(d, uSunDir), 0.0);
          col += vec3(1.0, 0.95, 0.84) * pow(sd, 10.0) * 0.18;
          col += vec3(1.0, 0.98, 0.92) * smoothstep(0.9988, 0.9997, sd) * 0.85;
        } else {
          col = mix(uHorizon, uGround, smoothstep(0.0, 0.35, -h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 20), skyMat);
  skyMesh.userData.nonPickable = true;
  scene.add(skyMesh);

  // Subtle horizon atmospheric blend matching Cycles Nishita dust scattering
  scene.fog = new THREE.FogExp2(0xdce5ec, 0.0024);

  // Bulletproof 6-face procedural CubeTexture Environment Map (100% compatible with iOS, Android, Desktop & SwiftShader!)
  const makeEnvFace = (drawFn) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    drawFn(c.getContext('2d'), 128);
    return c;
  };
  const drawSide = (withSun) => makeEnvFace((ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.0, '#4e83be');
    g.addColorStop(0.46, '#b8cfe2');
    g.addColorStop(0.51, '#d2dde6');
    g.addColorStop(0.56, '#8e9c72');
    g.addColorStop(1.0, '#6a7950');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    if (withSun) {
      const sg = ctx.createRadialGradient(S * 0.52, S * 0.24, 2, S * 0.52, S * 0.24, S * 0.42);
      sg.addColorStop(0.0, 'rgba(255,248,228,0.88)');
      sg.addColorStop(0.35, 'rgba(255,240,210,0.28)');
      sg.addColorStop(1.0, 'rgba(255,240,210,0.0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, S, S);
    }
  });
  const faceTop = makeEnvFace((ctx, S) => {
    ctx.fillStyle = '#487cb8';
    ctx.fillRect(0, 0, S, S);
  });
  const faceBot = makeEnvFace((ctx, S) => {
    ctx.fillStyle = '#738259';
    ctx.fillRect(0, 0, S, S);
  });
  // CubeTexture face order: +X (sun side), -X, +Y (top), -Y (bottom), +Z (sun side), -Z
  const envCube = new THREE.CubeTexture([
    drawSide(true), drawSide(false),
    faceTop, faceBot,
    drawSide(true), drawSide(false),
  ]);
  envCube.encoding = THREE.sRGBEncoding;
  envCube.needsUpdate = true;
  scene.environment = envCube;

  return { skyMesh, envRT: envCube, sunDir };
}

// ============================================================================
// HIGH-RES PROCEDURAL PBR TEXTURES (ALBEDO + BUMP)
// ============================================================================
function createTextures(THREE) {
  const makeTex = (S, drawFn, repX, repY, isLinear = false) => {
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    drawFn(c.getContext('2d'), S);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = 8;
    if (!isLinear) tex.encoding = THREE.sRGBEncoding;
    return tex;
  };

  // 1. Sunlit open Southern Vietnam meadow ground (rich Cycles-matched olive-green!)
  const meadowAlbedo = makeTex(512, (ctx, S) => {
    const rng = createRng(701);
    ctx.fillStyle = '#8b996c';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 650; i++) {
      const x = rng() * S, y = rng() * S;
      const r = 10 + rng() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const warm = rng() > 0.45;
      g.addColorStop(0, warm ? 'rgba(154,166,118,0.18)' : 'rgba(104,122,74,0.18)');
      g.addColorStop(1, 'rgba(139,153,108,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 5500; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(190,198,156,0.07)' : 'rgba(72,90,48,0.08)';
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }
  }, 18, 18);

  // 2. Weathered Southern Vietnam Asphalt Road
  const asphaltAlbedo = makeTex(512, (ctx, S) => {
    const rng = createRng(702);
    ctx.fillStyle = '#6c7076';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) {
      const v = 86 + Math.floor(rng() * 48);
      ctx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.36)`;
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }
    for (let i = 0; i < 160; i++) {
      const x = rng() * S, y = rng() * S, r = 12 + rng() * 38;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() > 0.5 ? 'rgba(84,88,94,0.12)' : 'rgba(136,140,146,0.10)');
      g.addColorStop(1, 'rgba(108,112,118,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 18, 1.4);

  // 3. Warm Off-White Plaster Stucco (Perimeter walls, WC, Pillars, Rear Brick Wall)
  const stuccoAlbedo = makeTex(256, (ctx, S) => {
    const rng = createRng(703);
    ctx.fillStyle = '#e6dfd4';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,252,244,0.07)' : 'rgba(128,118,104,0.07)';
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }
  }, 4, 2);

  const stuccoBump = makeTex(256, (ctx, S) => {
    const rng = createRng(704);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const v = 104 + Math.floor(rng() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }
  }, 4, 2, true);

  // 4. Warm Cream SMOOTH FLAT EPS Panel (1.0m modular panels with crisp thin interlocking seams!)
  const makePanelTex = (isBump) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const nPanels = 2;
    const pw = 512 / nPanels;
    if (!isBump) {
      ctx.fillStyle = '#ede8dd';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < nPanels; i++) {
        const x = i * pw;
        // Subtle matte sheen across each flat 1.0m EPS sandwich sheet
        const grad = ctx.createLinearGradient(x, 0, x + pw, 0);
        grad.addColorStop(0.0, '#c8c1b3');
        grad.addColorStop(0.014, '#f5f1e8');
        grad.addColorStop(0.06, '#ede8dd');
        grad.addColorStop(0.95, '#e9e4d8');
        grad.addColorStop(0.988, '#ded8cb');
        grad.addColorStop(1.0, '#c6bfb1');
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, pw, 256);
      }
    } else {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < nPanels; i++) {
        const x = i * pw;
        ctx.fillStyle = '#525252';
        ctx.fillRect(x, 0, 3, 256);
        ctx.fillStyle = '#e0e0e0';
        ctx.fillRect(x + 3, 0, 3, 256);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.0, 1);
    tex.anisotropy = 8;
    if (!isBump) tex.encoding = THREE.sRGBEncoding;
    return tex;
  };
  const panelAlbedo = makePanelTex(false);
  const panelBump = makePanelTex(true);

  // 5. Authentic Seamless Monolithic Poured Concrete (ZERO ceramic tile/grid lines!)
  const makeConcrete = (repX, repY, baseHex, seed, mottlingAlpha = 0.08) => makeTex(512, (ctx, S) => {
    const rng = createRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, S, S);
    // Soft organic poured-cement trowel clouds (wrap seamlessly across edges)
    for (let i = 0; i < 140; i++) {
      const cx = rng() * S, cy = rng() * S, r = 24 + rng() * 68;
      const lighter = rng() > 0.48;
      const col0 = lighter ? `rgba(245,242,235,${mottlingAlpha})` : `rgba(104,100,93,${mottlingAlpha * 1.15})`;
      const col1 = lighter ? 'rgba(245,242,235,0)' : 'rgba(104,100,93,0)';
      for (const ox of [-S, 0, S]) {
        for (const oy of [-S, 0, S]) {
          const px = cx + ox, py = cy + oy;
          if (px + r < 0 || px - r > S || py + r < 0 || py - r > S) continue;
          const g = ctx.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, col0);
          g.addColorStop(1, col1);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Fine brushed sand-cement aggregate micro-grain
    for (let i = 0; i < 9000; i++) {
      const t = rng();
      ctx.fillStyle = t < 0.45
        ? 'rgba(255,253,248,0.065)'
        : t < 0.85
          ? 'rgba(84,80,74,0.068)'
          : 'rgba(60,57,52,0.085)';
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }
  }, repX, repY);

  const concreteBump = makeTex(256, (ctx, S) => {
    const rng = createRng(718);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 7500; i++) {
      const v = 96 + Math.floor(rng() * 64);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * S, rng() * S, 2, 2);
    }
  }, 5, 10, true);

  const concreteKho  = makeConcrete(2, 5, '#b6b7b4', 711, 0.085);
  const concreteWalk = makeConcrete(1, 10, '#adaeab', 712, 0.115);
  const concreteYard = makeConcrete(3, 6, '#abaead', 713, 0.115);

  // 6. Dark Rich Garden Soil/Turf Under-Base (under 4,200 3D instanced grass tufts!)
  const lawnBase = makeTex(256, (ctx, S) => {
    const rng = createRng(709);
    ctx.fillStyle = '#335922';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const t = rng();
      ctx.fillStyle = t < 0.35 ? 'rgba(28,50,18,0.55)' : t < 0.75 ? 'rgba(66,112,40,0.45)' : 'rgba(94,140,56,0.35)';
      ctx.fillRect(rng() * S, rng() * S, 2, 3);
    }
  }, 3, 18);

  return {
    meadowAlbedo, asphaltAlbedo, stuccoAlbedo, stuccoBump,
    panelAlbedo, panelBump, concreteKho, concreteWalk, concreteYard, concreteBump, lawnBase,
  };
}

// ============================================================================
// BOTANICAL 3D ASSETS (EXACT PORT FROM CYCLES — ZERO LOLLIPOP SPHERES!)
// ============================================================================
function scatterInstancedGrass(THREE, parent, isMobile) {
  // 12-blade curved 3D grass clump with dark root -> bright sunlit tip vertex colors
  const b = makeMeshBuilder();
  const rngShape = createRng(101);
  for (let i = 0; i < 12; i++) {
    const ang = rngShape() * Math.PI * 2;
    const rad = rngShape() * 0.08;
    const h = 0.065 + rngShape() * 0.075;
    const lean = 0.025 + rngShape() * 0.075;
    const w = 0.009 + rngShape() * 0.007;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const px = -sa * w, pz = ca * w;
    const bx = ca * rad, bz = sa * rad;

    const cRoot = [0.04, 0.14, 0.02];
    const cMid  = [0.11, 0.28, 0.05];
    const cTip  = [0.24, 0.46, 0.10];

    const v0 = [bx - px, 0, bz - pz];
    const v1 = [bx + px, 0, bz + pz];
    const v2 = [bx + ca * lean * 0.5 + px * 0.6, h * 0.58, bz + sa * lean * 0.5 + pz * 0.6];
    const v3 = [bx + ca * lean * 0.5 - px * 0.6, h * 0.58, bz + sa * lean * 0.5 - pz * 0.6];
    const vt = [bx + ca * lean, h, bz + sa * lean];

    b.addQuad(v0, v1, v2, v3, cRoot, cRoot, cMid, cMid);
    b.addTri(v3, v2, vt, cMid, cMid, cTip);
  }
  const geo = b.toGeometry(THREE);
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // Left garden pavers + canopy apron exclusion rectangles (Three.js Z coords)
  const paverZs = [14.4, 15.8, 17.2, 20.6, 22.2, 24.0, 26.8, 28.2];
  const leftExcl = paverZs.map((pz) => [-0.80, -0.25, pz - 0.19, pz + 0.19]);
  leftExcl.push([-2.20, 0.00, 11.95, 13.25]);

  const leftCount = isMobile ? 1650 : 2900;
  const rightCount = isMobile ? 750 : 1300;
  const matrices = [];
  const dummy = new THREE.Object3D();

  const sampleArea = (x0, x1, z0, z1, count, seed, excls) => {
    const rng = createRng(seed);
    for (let i = 0; i < count; i++) {
      const x = x0 + rng() * (x1 - x0);
      const z = z0 + rng() * (z1 - z0);
      let skip = false;
      for (let k = 0; k < excls.length; k++) {
        const e = excls[k];
        if (x >= e[0] && x <= e[1] && z >= e[2] && z <= e[3]) {
          skip = true;
          break;
        }
      }
      if (skip) continue;
      dummy.position.set(x, -0.028, z);
      const s = 0.95 + rng() * 0.58;
      dummy.scale.set(s, 0.85 + rng() * 0.50, s);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }
  };

  sampleArea(-2.14, -0.12, 12.38, 29.84, leftCount, 17, leftExcl);
  sampleArea(1.32, 2.14, 14.14, 29.84, rightCount, 29, []);

  const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
  for (let i = 0; i < matrices.length; i++) {
    inst.setMatrixAt(i, matrices[i]);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.receiveShadow = true;
  inst.userData.nonPickable = true;
  parent.add(inst);
}

function addFrangipaniTree(THREE, parent, x, yBase, z, height, seed, fuller = false) {
  const rng = createRng(seed);
  const woodB = makeMeshBuilder();
  const leafB = makeMeshBuilder();
  const cBark = [0.28, 0.22, 0.17];
  const cDark = [0.06, 0.19, 0.04];
  const cBright = [0.14, 0.35, 0.08];
  const cWhite = [0.92, 0.90, 0.84];

  const sc = height / 2.0;
  const fork1 = new THREE.Vector3((rng() - 0.5) * 0.08, height * 0.45, (rng() - 0.5) * 0.08);
  woodB.addTube(THREE, [0, 0, 0], [fork1.x, fork1.y, fork1.z], 0.075 * sc, 0.052 * sc, 7, cBark);

  const tips = [];
  const nMain = fuller ? 5 : 4;
  for (let i = 0; i < nMain; i++) {
    const az = (i / nMain) * Math.PI * 2 + (rng() - 0.5) * 0.58;
    const spread = (0.32 + rng() * 0.18) * (height / 1.9);
    const dy = (0.32 + rng() * 0.16) * (height / 1.9);
    const pMid = fork1.clone().add(new THREE.Vector3(Math.cos(az) * spread, dy, Math.sin(az) * spread));
    woodB.addTube(THREE, [fork1.x, fork1.y, fork1.z], [pMid.x, pMid.y, pMid.z], 0.044 * sc, 0.026 * sc, 6, cBark);

    const nSub = fuller ? 4 : 3;
    for (let j = 0; j < nSub; j++) {
      const az2 = az + (j - 1.1) * 0.62 + (rng() - 0.5) * 0.35;
      const sp2 = (0.24 + rng() * 0.20) * (height / 1.9);
      const dy2 = (0.18 + rng() * 0.18) * (height / 1.9);
      const pTip = pMid.clone().add(new THREE.Vector3(Math.cos(az2) * sp2, dy2, Math.sin(az2) * sp2));
      woodB.addTube(THREE, [pMid.x, pMid.y, pMid.z], [pTip.x, pTip.y, pTip.z], 0.024 * sc, 0.013 * sc, 5, cBark);
      tips.push(pTip);
    }
  }

  for (let t = 0; t < tips.length; t++) {
    const tip = tips[t];
    const nL = fuller ? (16 + Math.floor(rng() * 8)) : (14 + Math.floor(rng() * 6));
    for (let k = 0; k < nL; k++) {
      const az = (k / nL) * Math.PI * 2 + (rng() - 0.5) * 0.38;
      const elev = -0.22 + rng() * 0.96;
      const d = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev));
      const lfScale = fuller ? sc : 1.0;
      addArchLeaf(
        leafB, THREE,
        tip.clone().addScaledVector(d, 0.03), d,
        (0.24 + rng() * 0.13) * lfScale,
        (0.085 + rng() * 0.035) * lfScale,
        0.22,
        k % 3 === 0 ? cBright : cDark,
        cBright
      );
    }
    if (!fuller && rng() < 0.78) {
      for (let f = 0; f < 4; f++) {
        const fp = tip.clone().add(new THREE.Vector3((rng() - 0.5) * 0.14, 0.06 + rng() * 0.08, (rng() - 0.5) * 0.14));
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          addArchLeaf(leafB, THREE, fp, new THREE.Vector3(Math.cos(pa), 0.30, Math.sin(pa)), 0.042, 0.028, 0.14, cWhite, cWhite);
        }
      }
    }
  }

  const grp = new THREE.Group();
  grp.position.set(x, yBase, z);
  const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, side: THREE.DoubleSide });
  const mWood = new THREE.Mesh(woodB.toGeometry(THREE), barkMat);
  mWood.castShadow = true; mWood.receiveShadow = true;
  const mLeaf = new THREE.Mesh(leafB.toGeometry(THREE), leafMat);
  mLeaf.castShadow = true; mLeaf.receiveShadow = true;
  grp.add(mWood, mLeaf);
  parent.add(grp);
}

function addTropicalShrub(THREE, parent, x, yBase, z, radius, height, flowerRGB, seed) {
  const rng = createRng(seed);
  const b = makeMeshBuilder();
  const cDark = [0.05, 0.17, 0.03];
  const cBright = [0.13, 0.33, 0.07];

  const nLeaves = Math.max(95, Math.min(200, Math.round(145 * (radius / 0.35))));
  for (let i = 0; i < nLeaves; i++) {
    const az = rng() * Math.PI * 2;
    const r = radius * Math.sqrt(rng());
    const y = height * (0.06 + rng() * 0.88) * (1.0 - 0.42 * (r / Math.max(radius, 0.01)));
    const orig = new THREE.Vector3(Math.cos(az) * r * 0.55, y * 0.68, Math.sin(az) * r * 0.55);
    const elev = -0.16 + rng() * 1.02;
    const d = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev));
    addArchLeaf(b, THREE, orig, d, 0.14 + rng() * 0.11, 0.06 + rng() * 0.04, 0.25, i % 2 === 0 ? cDark : cBright, cBright);
  }
  if (flowerRGB) {
    const nFl = 14 + Math.floor(rng() * 10);
    for (let f = 0; f < nFl; f++) {
      const az = rng() * Math.PI * 2;
      const r = radius * (0.25 + rng() * 0.65);
      const y = height * (0.46 + rng() * 0.52);
      const fp = new THREE.Vector3(Math.cos(az) * r, y, Math.sin(az) * r);
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + (rng() - 0.5) * 0.4;
        addArchLeaf(b, THREE, fp, new THREE.Vector3(Math.cos(pa), 0.42, Math.sin(pa)), 0.04, 0.028, 0.10, flowerRGB, flowerRGB);
      }
    }
  }
  const mesh = new THREE.Mesh(
    b.toGeometry(THREE),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide })
  );
  mesh.position.set(x, yBase, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function addCoconutPalm(THREE, parent, x, yBase, z, height, seed) {
  const rng = createRng(seed);
  const trunkB = makeMeshBuilder();
  const frondB = makeMeshBuilder();
  const cBark = [0.33, 0.26, 0.20];
  const cPalmA = [0.08, 0.23, 0.04];
  const cPalmB = [0.17, 0.37, 0.08];

  const leanX = (rng() - 0.5) * 1.1;
  const leanZ = (rng() - 0.5) * 1.1;
  const segs = 9;
  const pts = [];
  for (let s = 0; s <= segs; s++) {
    const t = s / segs;
    pts.push(new THREE.Vector3(leanX * t * t, height * t, leanZ * t * t));
  }
  for (let s = 0; s < segs; s++) {
    const r0 = 0.22 * (1.0 - 0.50 * (s / segs));
    const r1 = 0.22 * (1.0 - 0.50 * ((s + 1) / segs));
    trunkB.addTube(THREE, [pts[s].x, pts[s].y, pts[s].z], [pts[s + 1].x, pts[s + 1].y, pts[s + 1].z], r0, r1, 7, cBark);
  }
  const top = pts[pts.length - 1];
  for (let i = 0; i < 15; i++) {
    const az = (i / 15) * Math.PI * 2 + (rng() - 0.5) * 0.28;
    const elev = 0.08 + rng() * 0.56;
    const fl = 2.35 + rng() * 0.85;
    const dirH = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
    const side = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
    for (let k = 0; k < 12; k++) {
      const tk = (k + 1) / 12;
      const pos = top.clone()
        .addScaledVector(dirH, fl * tk)
        .add(new THREE.Vector3(0, fl * (Math.sin(elev) * tk - 0.48 * tk * tk), 0));
      for (const sgn of [-1, 1]) {
        const ld = side.clone().multiplyScalar(sgn).addScaledVector(dirH, 0.22).add(new THREE.Vector3(0, -0.36, 0)).normalize();
        addArchLeaf(frondB, THREE, pos, ld, 0.55 + rng() * 0.28, 0.14, 0.20, cPalmA, cPalmB);
      }
    }
  }
  const grp = new THREE.Group();
  grp.position.set(x, yBase, z);
  const mT = new THREE.Mesh(trunkB.toGeometry(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90 }));
  mT.castShadow = true; mT.receiveShadow = true;
  const mF = new THREE.Mesh(frondB.toGeometry(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  mF.castShadow = true; mF.receiveShadow = true;
  grp.add(mT, mF);
  parent.add(grp);
}

// ============================================================================
// SCULPTED MODERN PEARL-WHITE 4-DOOR SEDAN (PORTED 1:1 FROM CYCLES LOFT!)
// Faces +Z toward street (front bumper z = +2.22, rear bumper z = -2.22)
// ============================================================================
function buildRealisticWhiteSedan(THREE, MAT) {
  const car = new THREE.Group();

  const buildLoftMesh = (stations, mat) => {
    const pos = [];
    const idx = [];
    const nRing = stations[0].length;
    for (let s = 0; s < stations.length; s++) {
      for (let k = 0; k < nRing; k++) {
        const p = stations[s][k];
        pos.push(p[0], p[1], p[2]);
      }
    }
    for (let s = 0; s < stations.length - 1; s++) {
      for (let k = 0; k < nRing; k++) {
        const kn = (k + 1) % nRing;
        const a = s * nRing + k;
        const b = s * nRing + kn;
        const c = (s + 1) * nRing + kn;
        const d = (s + 1) * nRing + k;
        // Outward-facing CCW winding (a->b->c, a->c->d) when stations move +Z -> -Z
        idx.push(a, b, c, a, c, d);
      }
    }
    // Outward-facing front (+Z) and rear (-Z) end-caps
    const capStart = 0;
    const capEnd = (stations.length - 1) * nRing;
    for (let k = 1; k < nRing - 1; k++) {
      idx.push(capStart, capStart + k + 1, capStart + k);
      idx.push(capEnd, capEnd + k, capEnd + k + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    car.add(mesh);
    return mesh;
  };

  // Convert Blender local (x, y_bl, z_bl) -> Three.js local (x, z_bl, -y_bl) so nose points +Z!
  const bodyRing = (yBl, wb, wm, wt, zb, zm, zt) => {
    const z = -yBl;
    return [[-wb, zb, z], [-wm, zm, z], [-wt, zt, z], [wt, zt, z], [wm, zm, z], [wb, zb, z]];
  };

  buildLoftMesh([
    bodyRing(-2.22, 0.72, 0.78, 0.70, 0.23, 0.50, 0.62),
    bodyRing(-2.04, 0.82, 0.86, 0.78, 0.20, 0.60, 0.74),
    bodyRing(-1.45, 0.85, 0.88, 0.81, 0.19, 0.68, 0.84),
    bodyRing(-0.96, 0.86, 0.89, 0.82, 0.19, 0.74, 0.90),
    bodyRing( 0.20, 0.86, 0.89, 0.82, 0.19, 0.76, 0.92),
    bodyRing( 1.24, 0.85, 0.88, 0.80, 0.20, 0.78, 0.95),
    bodyRing( 2.02, 0.81, 0.85, 0.76, 0.22, 0.80, 0.93),
    bodyRing( 2.22, 0.72, 0.78, 0.68, 0.26, 0.70, 0.83),
  ], MAT.carBody);

  // Flush dark automotive glass greenhouse
  const glassRing = (yBl, wb, wt, zb, zt) => {
    const z = -yBl;
    return [[-wb, zb, z], [-wt, zt, z], [wt, zt, z], [wb, zb, z]];
  };
  buildLoftMesh([
    glassRing(-0.95, 0.76, 0.73, 0.88, 0.91),
    glassRing(-0.36, 0.76, 0.62, 0.89, 1.40),
    glassRing( 0.56, 0.76, 0.62, 0.91, 1.41),
    glassRing( 1.26, 0.75, 0.71, 0.92, 0.95),
  ], MAT.carGlass);

  // Flush painted white roof
  buildLoftMesh([
    [[-0.585, 1.385, 0.35], [-0.545, 1.430, 0.35], [0.545, 1.430, 0.35], [0.585, 1.385, 0.35]],
    [[-0.585, 1.395, -0.55], [-0.545, 1.440, -0.55], [0.545, 1.440, -0.55], [0.585, 1.395, -0.55]],
  ], MAT.carBody);

  const addBox = (w, h, d, x, y, z, mat, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    car.add(m);
    return m;
  };
  const addPillar = (p1, p2, w, d, mat) => {
    const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
    const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
    const dir = new THREE.Vector3().subVectors(v2, v1);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, d), mat);
    m.position.addVectors(v1, v2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    car.add(m);
  };

  for (const sx of [-1, 1]) {
    addPillar([sx * 0.720, 0.90, 0.92],  [sx * 0.585, 1.395, 0.35],  0.048, 0.055, MAT.carBody);
    addPillar([sx * 0.715, 0.94, -1.23], [sx * 0.585, 1.405, -0.55], 0.068, 0.085, MAT.carBody);
    addPillar([sx * 0.745, 0.90, -0.10], [sx * 0.605, 1.395, -0.10], 0.036, 0.080, MAT.carTrim);
    addPillar([sx * 0.585, 1.395, 0.35], [sx * 0.585, 1.405, -0.55], 0.042, 0.042, MAT.carBody);
  }

  // Front fascia (+Z): Upper/lower grille, chrome bars, emblem, blank plates, headlights, taillights, mirrors, handles
  addBox(0.86, 0.16, 0.06, 0, 0.56, 2.21, MAT.carTrim);
  addBox(1.18, 0.15, 0.06, 0, 0.34, 2.20, MAT.carTrim);
  addBox(0.84, 0.020, 0.05, 0, 0.61, 2.23, MAT.inox);
  addBox(0.76, 0.016, 0.05, 0, 0.54, 2.23, MAT.inox);
  const emb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 16), MAT.inox);
  emb.rotation.x = Math.PI / 2; emb.position.set(0, 0.58, 2.24); car.add(emb);
  addBox(0.46, 0.11, 0.02, 0, 0.40, 2.235, MAT.panelDoor);
  addBox(0.46, 0.11, 0.02, 0, 0.56, -2.235, MAT.panelDoor);
  addBox(0.92, 0.03, 0.03, 0, 0.72, -2.225, MAT.inox);

  for (const sx of [-1, 1]) {
    addBox(0.38, 0.14, 0.14, sx * 0.60, 0.61, 2.14, MAT.carTrim, -sx * 0.24);
    addBox(0.34, 0.11, 0.11, sx * 0.61, 0.61, 2.17, MAT.carHeadlight, -sx * 0.24);
    addBox(0.18, 0.09, 0.06, sx * 0.66, 0.36, 2.18, MAT.carTrim);
    addBox(0.44, 0.15, 0.12, sx * 0.58, 0.76, -2.16, MAT.carRed, sx * 0.18);
    addBox(0.08, 0.04, 0.04, sx * 0.84, 0.91, 0.58, MAT.carTrim);
    addBox(0.15, 0.09, 0.09, sx * 0.92, 0.93, 0.58, MAT.carBody);
    addBox(0.035, 0.028, 0.14, sx * 0.88, 0.78, 0.08, MAT.carBody);
    addBox(0.035, 0.028, 0.14, sx * 0.88, 0.78, -0.68, MAT.carBody);
  }

  for (const sx of [-1, 1]) {
    for (const wz of [1.38, -1.32]) {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.24, 18), MAT.carTrim);
      well.rotation.z = Math.PI / 2; well.position.set(sx * 0.72, 0.31, wz); car.add(well);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 22), MAT.carTire);
      tire.rotation.z = Math.PI / 2; tire.position.set(sx * 0.80, 0.31, wz); tire.castShadow = true; car.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.23, 16), MAT.carRim);
      rim.rotation.z = Math.PI / 2; rim.position.set(sx * 0.80, 0.31, wz); car.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), MAT.carTrim);
      hub.rotation.z = Math.PI / 2; hub.position.set(sx * 0.80, 0.31, wz); car.add(hub);
    }
  }
  return car;
}

// ============================================================================
// MASTER PHOTOREALISTIC SCENE BUILDER
// ============================================================================
export function buildPhotorealisticNhaKhoScene(THREE, renderer, scene, isSmallMobile) {
  const { envRT } = createSkyAndEnvironment(THREE, renderer, scene);
  const T = createTextures(THREE);

  // Calibrated Cycles-Matched Southern Vietnam 9:30 AM Daylight Lighting (Rich AgX-like contrast!)
  const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x6f7f54, 0.52);
  hemi.position.set(0, 40, 20);
  scene.add(hemi);

  // Sun from FRONT-RIGHT (+X, +Y, +Z_three) matching Cycles sun_elevation=44° & sun_rotation=135°
  const sun = new THREE.DirectionalLight(0xfff1d8, 1.72);
  sun.position.set(28, 36, 48);
  sun.target.position.set(0, 0, 20);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.width = isSmallMobile ? 1024 : 2048;
  sun.shadow.mapSize.height = isSmallMobile ? 1024 : 2048;
  sun.shadow.camera.near = 6;
  sun.shadow.camera.far = 125;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -30;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.022;
  scene.add(sun);

  const skyFill = new THREE.DirectionalLight(0xd4e5ff, 0.24);
  skyFill.position.set(-24, 20, -14);
  scene.add(skyFill);

  // Interior Warehouse Warm-White Highbay LED Illumination (crisp depth on painted rear brick wall & tie-beam!)
  const interiorLights = new THREE.Group();
  const l1 = new THREE.PointLight(0xfff8ec, 0.62, 13, 1.4);
  l1.position.set(0.35, 3.05, 3.3);
  const l2 = new THREE.PointLight(0xfff8ec, 0.56, 13, 1.4);
  l2.position.set(-0.35, 2.55, 8.8);
  const lBounce = new THREE.PointLight(0xf2f7ff, 0.18, 15, 1.3);
  lBounce.position.set(0, 1.3, 5.8);
  interiorLights.add(l1, l2, lBounce);
  scene.add(interiorLights);

  // Physically-Based Materials — Palette 1 Warm Tropical Industrial (Rich Anthracite & Matte Charcoal!)
  const MAT = {
    meadow:       new THREE.MeshStandardMaterial({ map: T.meadowAlbedo, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.35 }),
    asphalt:      new THREE.MeshStandardMaterial({ map: T.asphaltAlbedo, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.3 }),
    stucco:       new THREE.MeshStandardMaterial({ map: T.stuccoAlbedo, bumpMap: T.stuccoBump, bumpScale: 0.014, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.35 }),
    stuccoTrim:   new THREE.MeshStandardMaterial({ map: T.stuccoAlbedo, color: 0xebe6dd, bumpMap: T.stuccoBump, bumpScale: 0.012, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.35 }),
    plinth:       new THREE.MeshStandardMaterial({ color: 0x50555a, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.35 }),
    pillarCap:    new THREE.MeshStandardMaterial({ color: 0x454b52, roughness: 0.64, metalness: 0.12, envMapIntensity: 0.45 }),
    concreteKho:  new THREE.MeshStandardMaterial({ map: T.concreteKho, bumpMap: T.concreteBump, bumpScale: 0.008, roughness: 0.54, metalness: 0.02, envMapIntensity: 0.34 }),
    concreteWalk: new THREE.MeshStandardMaterial({ map: T.concreteWalk, bumpMap: T.concreteBump, bumpScale: 0.018, roughness: 0.86, metalness: 0.01, envMapIntensity: 0.28 }),
    concreteYard: new THREE.MeshStandardMaterial({ map: T.concreteYard, bumpMap: T.concreteBump, bumpScale: 0.018, roughness: 0.88, metalness: 0.01, envMapIntensity: 0.28 }),
    lawnBase:     new THREE.MeshStandardMaterial({ map: T.lawnBase, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.25 }),
    fenceGhost:   new THREE.MeshStandardMaterial({ color: 0xbcb6aa, transparent: true, opacity: 0.14, roughness: 0.85, depthWrite: false }),
    steelMain:    new THREE.MeshStandardMaterial({ color: 0x1b2025, roughness: 0.40, metalness: 0.48, envMapIntensity: 0.55 }),
    steelSec:     new THREE.MeshStandardMaterial({ color: 0x22282f, roughness: 0.42, metalness: 0.44, envMapIntensity: 0.52 }),
    steelDark:    new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.38, metalness: 0.54, envMapIntensity: 0.58 }),
    steelGalv:    new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.28, metalness: 0.80 }),
    panelWall:    new THREE.MeshStandardMaterial({ map: T.panelAlbedo, bumpMap: T.panelBump, bumpScale: 0.010, roughness: 0.42, metalness: 0.10, envMapIntensity: 0.38 }),
    panelDoor:    new THREE.MeshStandardMaterial({ map: T.panelAlbedo, bumpMap: T.panelBump, bumpScale: 0.008, roughness: 0.40, metalness: 0.12, envMapIntensity: 0.40 }),
    roofTop:      new THREE.MeshStandardMaterial({ color: 0x262c32, roughness: 0.42, metalness: 0.38, envMapIntensity: 0.65, side: THREE.DoubleSide }),
    roofFoil:     new THREE.MeshStandardMaterial({ color: 0xc2c9d0, roughness: 0.36, metalness: 0.55, envMapIntensity: 0.68, side: THREE.DoubleSide }),
    flashing:     new THREE.MeshStandardMaterial({ color: 0x22272d, roughness: 0.40, metalness: 0.42, envMapIntensity: 0.58 }),
    inox:         new THREE.MeshStandardMaterial({ color: 0xd4dce4, roughness: 0.16, metalness: 0.92, envMapIntensity: 1.05 }),
    pvc:          new THREE.MeshStandardMaterial({ color: 0x616870, roughness: 0.48, metalness: 0.06, envMapIntensity: 0.35 }),
    glassFrosted: new THREE.MeshPhysicalMaterial({ color: 0xb9cbd8, roughness: 0.22, metalness: 0.04, transparent: true, opacity: 0.66, clearcoat: 0.75, envMapIntensity: 0.75 }),
    ledGlow:      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8e8, emissiveIntensity: 1.15, roughness: 0.2 }),
    dbPanel:      new THREE.MeshStandardMaterial({ color: 0xcbd0d6, roughness: 0.42, metalness: 0.30, envMapIntensity: 0.45 }),
    carBody:      new THREE.MeshPhysicalMaterial({ color: 0xedf0f2, roughness: 0.18, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 0.85 }),
    carGlass:     new THREE.MeshPhysicalMaterial({ color: 0x0a1017, roughness: 0.05, metalness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.02, envMapIntensity: 1.15 }),
    carTire:      new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.84, metalness: 0.02, envMapIntensity: 0.2 }),
    carRim:       new THREE.MeshStandardMaterial({ color: 0xbac0c8, roughness: 0.18, metalness: 0.90, envMapIntensity: 1.05 }),
    carTrim:      new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.38, metalness: 0.10, envMapIntensity: 0.35 }),
    carRed:       new THREE.MeshPhysicalMaterial({ color: 0xa6151c, roughness: 0.10, metalness: 0.10, clearcoat: 1.0, envMapIntensity: 0.8 }),
    carHeadlight: new THREE.MeshPhysicalMaterial({ color: 0xdce6f0, roughness: 0.06, metalness: 0.50, clearcoat: 1.0, envMapIntensity: 0.9 }),
    edgeSteel:    new THREE.LineBasicMaterial({ color: 0x111418, transparent: true, opacity: 0.32 }),
  };

  // Clean photorealistic mesh helper (NO black CAD cartoon outlines!)
  const addMesh = (parent, geo, mat, cast = true, receive = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  };
  const addBox = (parent, w, h, d, x, y, z, mat, cast = true, receive = true) => {
    const m = addMesh(parent, new THREE.BoxGeometry(w, h, d), mat, cast, receive);
    m.position.set(x, y, z);
    return m;
  };
  const addStrutBox = (parent, p1, p2, w, d, mat) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-4) return null;
    const m = addMesh(parent, new THREE.BoxGeometry(w, len, d), mat, true, true);
    m.position.addVectors(p1, p2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };
  const addStrutPipe = (parent, p1, p2, diameter, mat, segs = 12) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-4) return null;
    const m = addMesh(parent, new THREE.CylinderGeometry(diameter * 0.5, diameter * 0.5, len, segs), mat, true, true);
    m.position.addVectors(p1, p2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };

  // ==========================================================================
  // 1. OPEN SUNLIT MEADOW, CONTINUOUS ASPHALT ROAD & DISTANT TROPICAL CONTEXT
  // ==========================================================================
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), MAT.meadow);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(0, -0.14, 20);
  meadow.receiveShadow = true;
  envGroup.add(meadow);

  // Continuous Southern Vietnam Asphalt Street + Concrete Sidewalks + Curbs + Driveway Apron
  addBox(envGroup, 190, 0.10, 8.2, 0, -0.14, 45.90, MAT.asphalt, false, true);
  addBox(envGroup, 190, 0.14, 0.22, 0, -0.10, 41.85, MAT.plinth, false, true);
  addBox(envGroup, 190, 0.10, 1.85, 0, -0.095, 40.92, MAT.concreteYard, false, true);
  addBox(envGroup, 190, 0.10, 1.60, 0, -0.095, 50.80, MAT.concreteYard, false, true);
  addBox(envGroup, 4.8, 0.115, 2.00, 0, -0.062, 41.00, MAT.concreteYard, false, true);

  // 8 Airy Distant Coconut Palms (EXACT Cycles locations, well clear of our 4.4x40m lot!)
  const palmSpots = [
    [-13.5, 28.0, 7.6], [-15.0,  9.0, 8.2], [-12.0, -12.0, 7.8],
    [ 13.5, 24.0, 7.4], [ 15.5,  4.0, 8.0], [ 11.5, -14.0, 7.6],
    [-11.0, 58.5, 7.2], [ 12.0, 59.0, 7.5],
  ];
  palmSpots.forEach(([px, pz, ph], idx) => {
    addCoconutPalm(THREE, envGroup, px, -0.14, pz, ph, 200 + idx);
  });

  // 11 Distant Leafy Shade Trees + Low Shrubs (EXACT Cycles locations!)
  const bgTreeSpots = [
    [-11.5, 33.5, 4.2], [-13.0, 18.0, 4.6], [-11.8, -1.0, 4.5],
    [ 11.2, 32.0, 4.0], [ 12.8, 14.0, 4.5], [ 12.0, -4.0, 4.4],
    [ -4.5, -15.0, 4.8], [ 4.8, -16.0, 4.6], [ 0.0, -21.0, 5.0],
    [ -6.5, 57.5, 4.2], [ 6.5, 58.0, 4.4],
  ];
  bgTreeSpots.forEach(([tx, tz, th], idx) => {
    addFrangipaniTree(THREE, envGroup, tx, -0.14, tz, th, 300 + idx, true);
    addTropicalShrub(THREE, envGroup, tx + 1.1, -0.14, tz + 0.9, 1.05, 1.25, null, 400 + idx);
  });

  // ==========================================================================
  // 2. LOT SLABS, WALKWAY, CATCH BASINS, LUSH 3D GARDEN, WC, CAR YARD & GATE
  // ==========================================================================
  const siteGroup = new THREE.Group();
  scene.add(siteGroup);

  // Warehouse Floor M200 (Empty clean troweled concrete), Canopy Apron, Walkway & Car Yard
  addBox(siteGroup, G.W, 0.12, G.Z_KHO_END, 0, -0.045, 6.0, MAT.concreteKho, false, true);
  addBox(siteGroup, 1.20, 0.12, 18.00, 0.60, -0.06, 21.00, MAT.concreteWalk, false, true);
  addBox(siteGroup, 0.45, 0.12, 1.20, -0.225, -0.06, 12.60, MAT.concreteWalk, false, true);
  addBox(siteGroup, 0.95, 0.12, 0.28, -0.925, -0.06, 12.14, MAT.concreteWalk, false, true);
  addBox(siteGroup, G.W, 0.12, 10.00, 0, -0.06, 35.00, MAT.concreteYard, false, true);

  // Wheel stops + Sculpted Pearl-White Modern 4-Door Sedan at EXACT Cycles coords!
  for (const wx of [-0.85, 0.15]) {
    addBox(siteGroup, 0.55, 0.09, 0.14, wx, 0.045, 32.50, MAT.steelDark, true, true);
  }
  const sedan = buildRealisticWhiteSedan(THREE, MAT);
  sedan.position.set(-0.35, 0.0, 34.80);
  siteGroup.add(sedan);

  // Catch Basin Grates HG1, HG2, HG3 (exact Cycles coordinates + stainless slots)
  for (const [gx, gz] of [[-1.92, 12.18], [0.32, 20.40], [0.58, 29.65]]) {
    addBox(siteGroup, 0.36, 0.025, 0.36, gx, -0.005, gz, MAT.plinth, false, true);
    addBox(siteGroup, 0.28, 0.028, 0.28, gx, -0.002, gz, MAT.steelDark, false, true);
    for (let s = -2; s <= 2; s++) {
      addBox(siteGroup, 0.24, 0.032, 0.018, gx, 0.0, gz + s * 0.048, MAT.inox, false, true);
    }
  }

  // Raised 100mm grey masonry garden curbs (37.4 md total)
  const addCurb = (w, d, x, z) => addBox(siteGroup, w, 0.16, d, x, 0.04, z, MAT.plinth, true, true);
  addCurb(0.10, 16.82, -0.05, 21.59);
  addCurb(0.48, 0.10, -0.24, 13.20);
  addCurb(0.10, 0.96, -0.45, 12.72);
  addCurb(0.95, 0.10, -0.925, 12.28);
  addCurb(2.20, 0.10, -1.10, 29.95);
  addCurb(0.10, 16.00, 1.25, 22.00);
  addCurb(1.00, 0.10, 1.70, 29.95);

  // Base Turf Beds + 4,200 Instanced 3D Grass Clumps + Stepping Pavers
  addBox(siteGroup, 2.16, 0.08, 17.85, -1.12, -0.065, 21.05, MAT.lawnBase, false, true);
  addBox(siteGroup, 0.94, 0.08, 15.88, 1.73, -0.065, 21.98, MAT.lawnBase, false, true);
  for (const pz of [14.4, 15.8, 17.2, 20.6, 22.2, 24.0, 26.8, 28.2]) {
    addBox(siteGroup, 0.44, 0.038, 0.30, -0.52, -0.015, pz, MAT.concreteWalk, false, true);
  }
  scatterInstancedGrass(THREE, siteGroup, isSmallMobile);

  // 2 Multi-Branched Frangipani Trees (Cây Sứ) in left 2.2m garden
  addFrangipaniTree(THREE, siteGroup, -1.48, -0.025, 25.4, 1.95, 11, false);
  addFrangipaniTree(THREE, siteGroup, -1.50, -0.025, 18.2, 1.85, 23, false);

  // Flowering Tropical Shrubs (EXACT Cycles locations & blossom colors!)
  const FL_CORAL = [0.80, 0.27, 0.34];
  const FL_GOLD  = [0.88, 0.66, 0.18];
  const FL_WHITE = [0.96, 0.94, 0.89];

  const leftShrubs = [
    [-1.42, 28.6, 0.45, 0.58, FL_CORAL, 41], [-0.88, 27.1, 0.36, 0.48, FL_GOLD,  42],
    [-0.82, 23.2, 0.36, 0.46, FL_WHITE, 43], [-1.48, 21.8, 0.46, 0.62, FL_CORAL, 44],
    [-0.90, 19.6, 0.38, 0.52, null,     45], [-0.80, 16.4, 0.38, 0.48, FL_GOLD,  46],
    [-1.46, 15.2, 0.48, 0.62, FL_CORAL, 47], [-1.05, 13.8, 0.38, 0.46, FL_WHITE, 49],
    [-1.75, 13.7, 0.42, 0.52, FL_GOLD,  50], [-1.42, 12.8, 0.30, 0.40, FL_WHITE, 48],
  ];
  leftShrubs.forEach(([sx, sz, sr, sh, fl, sd]) => addTropicalShrub(THREE, siteGroup, sx, -0.025, sz, sr, sh, fl, sd));

  const rightShrubs = [
    [1.72, 28.4, 0.32, 0.46, FL_GOLD,  61], [1.72, 26.4, 0.30, 0.42, FL_WHITE, 62],
    [1.72, 24.4, 0.32, 0.48, FL_CORAL, 63], [1.72, 22.4, 0.30, 0.44, FL_GOLD,  64],
    [1.72, 20.4, 0.33, 0.50, FL_CORAL, 65], [1.72, 18.6, 0.29, 0.42, FL_WHITE, 66],
    [1.72, 16.8, 0.31, 0.46, FL_GOLD,  67], [1.72, 15.2, 0.28, 0.38, FL_CORAL, 68],
  ];
  rightShrubs.forEach(([sx, sz, sr, sh, fl, sd]) => addTropicalShrub(THREE, siteGroup, sx, -0.025, sz, sr, sh, fl, sd));

  // 04 Matte Charcoal LED Bollard Lights along left walkway curb
  for (const bz of [15.4, 19.4, 23.4, 27.4]) {
    addBox(siteGroup, 0.085, 0.54, 0.085, -0.05, 0.35, bz, MAT.steelMain);
    addBox(siteGroup, 0.078, 0.095, 0.078, -0.05, 0.56, bz, MAT.glassFrosted, false, false);
    addBox(siteGroup, 0.092, 0.028, 0.092, -0.05, 0.625, bz, MAT.steelMain);
  }

  // ==========================================================================
  // 3. CANONICAL WC BLOCK (1.00 x 2.00m, +2.50m BARE FLAT ROOF, 6-BLADE LOUVER)
  // ==========================================================================
  const wcGroup = new THREE.Group();
  siteGroup.add(wcGroup);
  addBox(wcGroup, 0.98, 0.10, 1.98, 1.70, -0.03, 13.00, MAT.concreteWalk, false, true);
  addBox(wcGroup, 0.98, 2.42, 0.11, 1.70, 1.21, 12.055, MAT.stucco);
  addBox(wcGroup, 0.11, 2.42, 1.77, 2.14, 1.21, 13.00, MAT.stucco);
  // Front wall (Z = 13.945)
  addBox(wcGroup, 0.995, 1.80, 0.11, 1.6975, 0.90, 13.945, MAT.stucco);
  addBox(wcGroup, 0.995, 0.24, 0.11, 1.6975, 2.30, 13.945, MAT.stucco);
  addBox(wcGroup, 0.265, 0.38, 0.11, 1.3325, 1.99, 13.945, MAT.stucco);
  addBox(wcGroup, 0.265, 0.38, 0.11, 2.0625, 1.99, 13.945, MAT.stucco);
  // Proud 8mm dark grey splash plinth around WC
  addBox(wcGroup, 1.01, 0.29, 0.016, 1.70, 0.145, 14.008, MAT.plinth);
  addBox(wcGroup, 0.016, 0.29, 0.64, 1.192, 0.145, 12.43, MAT.plinth);
  addBox(wcGroup, 0.016, 0.29, 0.55, 1.192, 0.145, 13.73, MAT.plinth);
  // 6-Blade Charcoal Louver Vent on front face
  for (const sy of [1.80, 2.18]) addBox(wcGroup, 0.48, 0.03, 0.075, 1.70, sy, 13.965, MAT.steelMain);
  for (const sx of [1.47, 1.93]) addBox(wcGroup, 0.03, 0.38, 0.075, sx, 1.99, 13.965, MAT.steelMain);
  addBox(wcGroup, 0.44, 0.36, 0.015, 1.70, 1.99, 13.925, MAT.carTrim);
  for (let b = 0; b < 6; b++) {
    const blade = addBox(wcGroup, 0.44, 0.010, 0.048, 1.70, 1.84 + b * 0.058, 13.970, MAT.steelMain);
    blade.rotation.x = -0.55;
  }
  // Left WC Wall + Charcoal Aluminum Door (Frosted Upper Glass + Cream Lower Panel + Inox Lever)
  addBox(wcGroup, 0.11, 2.42, 0.63, 1.255, 1.21, 12.43, MAT.stucco);
  addBox(wcGroup, 0.11, 2.42, 0.43, 1.255, 1.21, 13.67, MAT.stucco);
  addBox(wcGroup, 0.11, 0.42, 0.70, 1.255, 2.21, 13.10, MAT.stucco);
  addBox(wcGroup, 0.06, 2.00, 0.70, 1.24, 1.00, 13.10, MAT.steelMain);
  addBox(wcGroup, 0.072, 0.88, 0.56, 1.236, 1.46, 13.10, MAT.glassFrosted, false, false);
  addBox(wcGroup, 0.072, 0.82, 0.56, 1.236, 0.50, 13.10, MAT.panelDoor);
  addBox(wcGroup, 0.06, 0.022, 0.12, 1.19, 0.96, 13.36, MAT.inox);
  // Overhanging Flat Concrete Roof Slab (+2.50m)
  addBox(wcGroup, 1.12, 0.115, 2.12, 1.70, 2.48, 13.02, MAT.stucco);

  // ==========================================================================
  // 4. FRONT GATE (3.60 x 2.20m) & 2 PILLARS (400x400x2400mm) AT Z = 40.0
  // ==========================================================================
  const gateGroup = new THREE.Group();
  siteGroup.add(gateGroup);
  for (const sx of [-1, 1]) {
    const px = sx * 2.00;
    addBox(gateGroup, 0.40, 2.40, 0.40, px, 1.18, G.Z_GATE, MAT.stucco);
    addBox(gateGroup, 0.44, 0.28, 0.44, px, 0.12, G.Z_GATE, MAT.plinth);
    addBox(gateGroup, 0.48, 0.085, 0.48, px, 2.42, G.Z_GATE, MAT.pillarCap);
    // Detailed Black-Framed Square Frosted Pillar Lantern
    addBox(gateGroup, 0.21, 0.045, 0.21, px, 2.485, G.Z_GATE, MAT.steelMain);
    addBox(gateGroup, 0.16, 0.17, 0.16, px, 2.59, G.Z_GATE, MAT.glassFrosted, false, false);
    for (const lx of [-0.085, 0.085]) {
      for (const lz of [-0.085, 0.085]) {
        addBox(gateGroup, 0.018, 0.18, 0.018, px + lx, 2.59, G.Z_GATE + lz, MAT.steelMain);
      }
    }
    addBox(gateGroup, 0.23, 0.038, 0.23, px, 2.695, G.Z_GATE, MAT.steelMain);
  }

  const buildGateLeaf = (sideSign) => {
    const leafW = 1.77, leafH = 2.12;
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * 1.80, 0.06, G.Z_GATE);
    pivot.rotation.y = -sideSign * 1.15; // 66° INWARD into car yard!
    const d = -sideSign;
    addBox(pivot, 0.08, leafH, 0.045, d * 0.04, leafH * 0.5, 0, MAT.steelMain);
    addBox(pivot, 0.08, leafH, 0.045, d * (leafW - 0.04), leafH * 0.5, 0, MAT.steelMain);
    for (const ry of [0.04, 0.45, leafH - 0.04]) {
      addBox(pivot, leafW, 0.08, 0.045, d * leafW * 0.5, ry, 0, MAT.steelMain);
    }
    addBox(pivot, leafW - 0.16, 0.34, 0.018, d * leafW * 0.5, 0.245, 0, MAT.steelDark);
    for (let i = 1; i <= 12; i++) {
      const bx = d * (0.08 + (i / 13) * (leafW - 0.16));
      addBox(pivot, 0.025, leafH - 0.50, 0.050, bx, 0.49 + (leafH - 0.50) * 0.5, 0, MAT.steelMain);
    }
    for (const sz of [-0.045, 0.045]) {
      const hnd = addMesh(pivot, new THREE.CylinderGeometry(0.012, 0.012, 0.38, 10), MAT.inox, true, false);
      hnd.position.set(d * (leafW - 0.14), 1.06, sz);
    }
    gateGroup.add(pivot);
  };
  buildGateLeaf(-1);
  buildGateLeaf(1);

  // ==========================================================================
  // 5. EXISTING 2-SIDE PERIMETER BOUNDARY WALLS (2.20m WARM OFF-WHITE STUCCO)
  // ==========================================================================
  const fenceCommonGroup = new THREE.Group();
  const fenceLeftCutGroup = new THREE.Group();
  const fenceLeftFullGroup = new THREE.Group();
  scene.add(fenceCommonGroup, fenceLeftCutGroup, fenceLeftFullGroup);

  const buildFenceWall = (target, sx, mat, isGhost) => {
    const x = sx * (G.HALF_W + 0.075);
    const wMain = addBox(target, 0.15, G.FENCE_H, 40.00, x, G.FENCE_H * 0.5 - 0.02, 20.00, mat, !isGhost, true);
    if (isGhost) {
      wMain.userData.nonPickable = true;
      addBox(target, 0.15, 0.26, 28.00, x, 0.11, 26.00, MAT.stucco, true, true);
    } else {
      addBox(target, 0.20, 0.055, 40.06, x, G.FENCE_H + 0.008, 20.00, MAT.stucco, true, true);
      for (let pz = 2.0; pz <= 36.0; pz += 4.0) {
        addBox(target, 0.22, G.FENCE_H, 0.22, x, G.FENCE_H * 0.5 - 0.02, pz, mat, true, true);
      }
    }
  };
  buildFenceWall(fenceCommonGroup, 1, MAT.stucco, false);
  buildFenceWall(fenceLeftCutGroup, -1, MAT.fenceGhost, true);
  buildFenceWall(fenceLeftFullGroup, -1, MAT.stucco, false);

  // ==========================================================================
  // 6. WAREHOUSE 12.0 x 4.4m (+1.2m CANOPY, 12% SLOPE: +3.00 / +3.14 / +4.58m)
  // ==========================================================================
  const khoRoot = new THREE.Group();
  const steelGrp = new THREE.Group();
  const steelEdgeGrp = new THREE.Group();
  const wallCommonGrp = new THREE.Group();
  const wallLeftCutGrp = new THREE.Group();
  const wallLeftFullGrp = new THREE.Group();
  const roofFullGrp = new THREE.Group();
  const roofCutGrp = new THREE.Group();
  const drainGrp = new THREE.Group();
  const interiorGrp = new THREE.Group();
  khoRoot.add(steelGrp, steelEdgeGrp, wallCommonGrp, wallLeftCutGrp, wallLeftFullGrp, roofFullGrp, roofCutGrp, drainGrp, interiorGrp);
  scene.add(khoRoot);

  const slope = 0.12;
  const pitchRad = Math.atan(slope);
  const yRoof = (z) => 3.0 + slope * (G.Z_CANOPY - z);

  // Helper that also puts crisp edges on steelEdgeGrp (visible in Frame-Only technical inspection)
  const addSteelBox = (w, h, d, x, y, z, mat, rx = 0) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = addMesh(steelGrp, geo, mat, true, true);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), MAT.edgeSteel);
    e.position.set(x, y, z);
    if (rx) e.rotation.x = rx;
    e.userData.nonPickable = true;
    steelEdgeGrp.add(e);
    return m;
  };

  // 8 Columns □100×100×1.4 + Baseplates + 4 Cross Rafters 60×120×2.5 + Knee Braces
  for (const z of G.COL_ZS) {
    const yTop = yRoof(z) - G.PURLIN_H - G.BEAM_H;
    const colH = yTop - 0.03;
    for (const sx of [-1, 1]) {
      const cx = sx * G.COL_X;
      addSteelBox(0.22, 0.016, 0.22, cx, 0.022, z, MAT.steelDark);
      addSteelBox(G.COL_SZ, colH, G.COL_SZ, cx, 0.03 + colH * 0.5, z, MAT.steelMain);
    }
    const rz = yTop - G.BEAM_H * 0.5;
    addSteelBox(G.COL_X * 2 - G.COL_SZ, G.BEAM_H, G.BEAM_W, 0, rz, z, MAT.steelMain);
    for (const sx of [-1, 1]) {
      addStrutBox(
        steelGrp,
        new THREE.Vector3(sx * (G.COL_X - 0.05), rz - 0.44, z),
        new THREE.Vector3(sx * (G.COL_X - 0.50), rz - 0.04, z),
        0.05, 0.05, MAT.steelMain
      );
    }
  }

  // 2 Sloped Longitudinal Beams 60×120×2.5 + Left Canopy Brace & Right WC Roof Stub Post
  for (const sx of [-1, 1]) {
    const cx = sx * G.COL_X;
    const pRear = new THREE.Vector3(cx, yRoof(0.12) - G.PURLIN_H - G.BEAM_H * 0.5, 0.12);
    const pTip = new THREE.Vector3(cx, yRoof(G.Z_CANOPY) - G.PURLIN_H - G.BEAM_H * 0.5, G.Z_CANOPY);
    addSteelBox(G.BEAM_W, G.BEAM_H, pRear.distanceTo(pTip), cx, (pRear.y + pTip.y) * 0.5, (pRear.z + pTip.z) * 0.5, MAT.steelMain, pitchRad);
    if (sx < 0) {
      addStrutBox(
        steelGrp,
        new THREE.Vector3(cx, yRoof(11.94) - 0.72, 11.98),
        new THREE.Vector3(cx, yRoof(12.90) - G.PURLIN_H - G.BEAM_H, 12.90),
        0.055, 0.055, MAT.steelMain
      );
    } else {
      const stubZ = 13.02;
      const stubTop = yRoof(stubZ) - G.PURLIN_H - G.BEAM_H;
      const stubH = Math.max(0.10, stubTop - 2.53);
      addSteelBox(0.16, 0.014, 0.16, cx, 2.537, stubZ, MAT.steelDark);
      addSteelBox(0.08, stubH, 0.08, cx, 2.53 + stubH * 0.5, stubZ, MAT.steelMain);
    }
  }

  // 14 Transverse Roof Purlins 40×80×1.4
  for (let i = 0; i < G.N_PURLINS; i++) {
    const pz = 0.10 + (i / (G.N_PURLINS - 1)) * (G.Z_CANOPY - 0.16);
    addSteelBox(4.38, G.PURLIN_H, G.PURLIN_W, 0, yRoof(pz) - G.PURLIN_H * 0.5, pz, MAT.steelSec, pitchRad);
  }

  // Door Jambs 40×80 & Door Header (side EPS Panel walls are self-supporting flush & clean inside!)
  for (const dx of [-0.42, 1.21]) {
    const hj = yRoof(11.94) - 0.20;
    addBox(steelGrp, 0.045, hj, 0.08, dx, hj * 0.5, 11.94, MAT.steelMain);
  }
  addBox(steelGrp, 4.20, 0.08, 0.06, 0, 2.24, 11.94, MAT.steelMain);

  // 04 Glowing Highbay 50W LEDs inside + 02 Canopy LEDs + Grey IP54 Box
  for (const lz of [3.2, 8.8]) {
    const ly = yRoof(lz) - 0.34;
    for (const lx of [-1.05, 1.05]) {
      addBox(steelGrp, 0.48, 0.055, 0.32, lx, ly, lz, MAT.steelMain);
      addBox(steelGrp, 0.42, 0.012, 0.26, lx, ly - 0.03, lz, MAT.ledGlow, false, false);
    }
  }
  for (const cx of [-0.90, 0.90]) {
    addBox(steelGrp, 0.24, 0.025, 0.24, cx, yRoof(12.60) - 0.13, 12.60, MAT.ledGlow, false, false);
  }
  addBox(interiorGrp, 0.34, 0.46, 0.15, -1.35, 1.55, 11.84, MAT.dbPanel);
  addBox(interiorGrp, 0.30, 0.42, 0.02, -1.35, 1.55, 11.765, MAT.stucco);

  // Smooth Painted Rear Brick Masonry Wall (+4.584m — completely flat plaster inside, concealed flush tie beam!)
  const rearH = yRoof(0.0);
  addBox(wallCommonGrp, 4.40, rearH, 0.14, 0, rearH * 0.5, 0.07, MAT.stucco);

  // 350mm Waterproof Dark Grey Splash Curb around Side & Front Walls
  for (const sx of [-1, 1]) {
    addBox(wallCommonGrp, 0.11, G.CURB_H, 11.74, sx * 2.135, G.CURB_H * 0.5, 6.01, MAT.plinth);
  }
  addBox(wallCommonGrp, 1.79, G.CURB_H, 0.11, -1.295, G.CURB_H * 0.5, 11.945, MAT.plinth);
  addBox(wallCommonGrp, 0.98, G.CURB_H, 0.11, 1.69, G.CURB_H * 0.5, 11.945, MAT.plinth);

  // Warm Cream Vertically-Ribbed EPS Panel Side & Front Walls
  const makeSidePanel = (z0, z1, xPos, target) => {
    const sh = new THREE.Shape();
    sh.moveTo(z0, G.CURB_H);
    sh.lineTo(z1, G.CURB_H);
    sh.lineTo(z1, yRoof(z1) - 0.02);
    sh.lineTo(z0, yRoof(z0) - 0.02);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: G.PANEL_T, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2);
    // Normalize UV scale so flat 1.0m vertical panel joints match BoxGeometry walls cleanly!
    const uvAttr = geo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) * 0.50, uvAttr.getY(i) * 0.28);
    }
    uvAttr.needsUpdate = true;
    const m = addMesh(target, geo, MAT.panelWall, true, true);
    m.position.set(xPos, 0, 0);
  };
  makeSidePanel(0.15, 11.91, 2.185, wallCommonGrp);
  makeSidePanel(0.15, 4.00, -2.185 + G.PANEL_T, wallLeftCutGrp);
  makeSidePanel(0.15, 11.91, -2.185 + G.PANEL_T, wallLeftFullGrp);

  const yFr = yRoof(12.00) - 0.02;
  addBox(wallCommonGrp, 1.79, yFr - G.CURB_H, G.PANEL_T, -1.295, (yFr + G.CURB_H) * 0.5, 11.96, MAT.panelWall);
  addBox(wallCommonGrp, 0.98, yFr - G.CURB_H, G.PANEL_T, 1.69, (yFr + G.CURB_H) * 0.5, 11.96, MAT.panelWall);
  addBox(wallCommonGrp, 1.60, yFr - 2.20, G.PANEL_T, 0.40, (yFr + 2.20) * 0.5, 11.96, MAT.panelWall);

  // Canonical 2-Leaf Telescopic-Left Sliding Door with REAL Cut-Through Frosted Upper Glass!
  addBox(wallCommonGrp, 2.54, 0.075, 0.095, -0.09, 2.26, 12.06, MAT.steelMain);
  const buildCanonicalSlidingLeaf = (xCenter, zCenter) => {
    const W = 0.82, H = 2.18, T = 0.062, y0 = 0.015;
    const ww = 0.42, wh = 0.30, wy0 = 1.48, wy1 = 1.78;
    const grp = new THREE.Group();
    // 4 cream ribbed sections surrounding real cut-through frosted window opening!
    addBox(grp, W - 0.09, wy0 - (y0 + 0.045), T, xCenter, 0.5 * (y0 + 0.045 + wy0), zCenter, MAT.panelDoor);
    addBox(grp, W - 0.09, (y0 + H - 0.045) - wy1, T, xCenter, 0.5 * (wy1 + y0 + H - 0.045), zCenter, MAT.panelDoor);
    const sideW = (W - 0.09 - ww) * 0.5;
    for (const sx of [-1, 1]) {
      addBox(grp, sideW, wh, T, xCenter + sx * (ww * 0.5 + sideW * 0.5), 0.5 * (wy0 + wy1), zCenter, MAT.panelDoor);
    }
    // Outer matte charcoal perimeter frame
    for (const sx of [-1, 1]) addBox(grp, 0.052, H, T + 0.010, xCenter + sx * (W * 0.5 - 0.026), y0 + H * 0.5, zCenter, MAT.steelMain);
    for (const sy of [y0 + 0.026, y0 + H - 0.026]) addBox(grp, W, 0.052, T + 0.010, xCenter, sy, zCenter, MAT.steelMain);
    // Window mullions + translucent frosted glass pane
    const wt = 0.032;
    for (const sy of [wy0 - wt * 0.5, wy1 + wt * 0.5]) addBox(grp, ww + 2 * wt, wt, T + 0.016, xCenter, sy, zCenter, MAT.steelMain);
    for (const sx of [-1, 1]) addBox(grp, wt, wh, T + 0.016, xCenter + sx * (ww * 0.5 + wt * 0.5), 0.5 * (wy0 + wy1), zCenter, MAT.steelMain);
    addBox(grp, ww, wh, 0.012, xCenter, 0.5 * (wy0 + wy1), zCenter, MAT.glassFrosted, false, false);
    // Brushed Inox pull handles on BOTH faces (right edge of leaf)
    const hx = xCenter + 0.30;
    for (const sz of [-1, 1]) {
      const pull = addMesh(grp, new THREE.CylinderGeometry(0.011, 0.011, 0.36, 10), MAT.inox, true, false);
      pull.position.set(hx, 1.05, zCenter + sz * (T * 0.5 + 0.042));
      for (const py of [0.90, 1.20]) {
        const st = addMesh(grp, new THREE.CylinderGeometry(0.009, 0.009, 0.045, 8), MAT.inox, false, false);
        st.rotation.x = Math.PI / 2;
        st.position.set(hx, py, zCenter + sz * (T * 0.5 + 0.02));
      }
    }
    // Overhead steel hangers & circular roller wheels gripping track
    for (const rx of [-0.27, 0.27]) {
      addBox(grp, 0.042, 0.13, 0.025, xCenter + rx, y0 + H + 0.045, zCenter + 0.025, MAT.steelMain);
      const whl = addMesh(grp, new THREE.CylinderGeometry(0.032, 0.032, 0.022, 14), MAT.steelDark, false, false);
      whl.rotation.x = Math.PI / 2;
      whl.position.set(xCenter + rx, y0 + H + 0.095, zCenter + 0.015);
    }
    wallCommonGrp.add(grp);
  };
  buildCanonicalSlidingLeaf(-0.81, 12.045); // Leaf 1 inner rail slid left
  buildCanonicalSlidingLeaf(-0.01, 12.115); // Leaf 2 outer rail -> 80cm clear opening X=+0.40..+1.20!

  // True 3D 5-Rib Corrugated Anthracite Roof + Silver Thermal Foil + 0.4mm Dark Gutter + Ø90 Downspout
  const buildRoofPatch = (target, xMin, xMax, zMin, zMax) => {
    const segX = Math.max(24, Math.round((xMax - xMin) * 28));
    const segZ = Math.max(8, Math.round((zMax - zMin) * 2));
    const makeSheet = (yOff, amp, mat) => {
      const pos = [], ind = [];
      for (let iz = 0; iz <= segZ; iz++) {
        const z = zMin + (iz / segZ) * (zMax - zMin);
        const yb = yRoof(z) + yOff;
        for (let ix = 0; ix <= segX; ix++) {
          const x = xMin + (ix / segX) * (xMax - xMin);
          const wave = amp * Math.pow(0.5 + 0.5 * Math.cos((x * Math.PI * 2) / 0.20), 2);
          pos.push(x, yb + wave, z);
        }
      }
      const stride = segX + 1;
      for (let iz = 0; iz < segZ; iz++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = iz * stride + ix, b = a + 1, c = (iz + 1) * stride + ix, d = c + 1;
          ind.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(ind);
      geo.computeVertexNormals();
      addMesh(target, geo, mat, yOff >= 0, true);
    };
    makeSheet(0.015, 0.028, MAT.roofTop);
    makeSheet(-0.004, 0.005, MAT.roofFoil);

    const slopeLen = Math.hypot(zMax - zMin, yRoof(zMin) - yRoof(zMax));
    const zMid = (zMin + zMax) * 0.5;
    const yMid = yRoof(zMid) - 0.015;
    for (const fx of [xMin, xMax]) {
      const fl = addBox(target, 0.048, 0.14, slopeLen, fx, yMid, zMid, MAT.flashing);
      fl.rotation.x = pitchRad;
    }
    for (const fz of [zMin, zMax]) {
      addBox(target, xMax - xMin + 0.06, 0.115, 0.048, (xMin + xMax) * 0.5, yRoof(fz) - 0.015, fz, MAT.flashing);
    }
  };
  buildRoofPatch(roofFullGrp, -2.26, 2.26, -0.04, G.Z_CANOPY + 0.04);
  buildRoofPatch(roofCutGrp, -2.26, 2.26, -0.04, 4.45);
  buildRoofPatch(roofCutGrp, 0.48, 2.26, 4.45, G.Z_CANOPY + 0.04);

  // Prominent Front Anthracite Eaves Fascia + Color-Coated 0.4mm Sheet Metal U300 Gutter + Ø90 Downspout & Clamps
  addBox(drainGrp, 4.58, 0.095, 0.06, 0, 3.015, 13.27, MAT.flashing);
  const gz = 13.28, gy = 2.905;
  addBox(drainGrp, 4.54, 0.012, 0.14, 0, gy - 0.055, gz, MAT.flashing);
  addBox(drainGrp, 4.54, 0.105, 0.012, 0, gy, gz + 0.07, MAT.flashing);
  addBox(drainGrp, 4.54, 0.105, 0.012, 0, gy, gz - 0.07, MAT.flashing);
  for (const gx of [-2, -1, 0, 1, 2]) {
    addBox(drainGrp, 0.025, 0.018, 0.16, gx, gy - 0.062, gz, MAT.steelMain);
  }
  const dx = -1.92;
  addStrutPipe(drainGrp, new THREE.Vector3(dx, gy - 0.05, gz), new THREE.Vector3(dx, gy - 0.26, 12.14), 0.09, MAT.pvc, 12);
  addStrutPipe(drainGrp, new THREE.Vector3(dx, gy - 0.26, 12.14), new THREE.Vector3(dx, 0.02, 12.14), 0.09, MAT.pvc, 12);
  for (const cy of [0.70, 1.55, 2.35]) {
    const cl = addMesh(drainGrp, new THREE.CylinderGeometry(0.056, 0.056, 0.035, 12), MAT.steelMain, false, false);
    cl.position.set(dx, cy, 12.14);
  }

  // ==========================================================================
  // 7. NON-PICKABLE 3D DIMENSION OVERLAYS (TOGGLED ON DEMAND)
  // ==========================================================================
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
    const r = 20, m = 8;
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
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set((W / H) * worldHeight, worldHeight, 1);
    sp.renderOrder = 20;
    sp.userData.nonPickable = true;
    return sp;
  };

  const addDim = (p1, p2, ext1, ext2, label, offset, colorHex, h, bg = '#ffffff', txt = '#0e4d2b') => {
    const mat = new THREE.LineBasicMaterial({ color: colorHex });
    dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), mat));
    if (ext1) dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([ext1, p1]), mat));
    if (ext2) dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([ext2, p2]), mat));
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5).add(offset);
    const sp = makeLabelSprite(label, bg, txt, '#' + colorHex.toString(16).padStart(6, '0'), h);
    sp.position.copy(mid);
    dimGroup.add(sp);
  };

  addDim(new THREE.Vector3(-2.2, 0.05, 42.0), new THREE.Vector3(2.2, 0.05, 42.0), new THREE.Vector3(-2.2, 0.05, 40.3), new THREE.Vector3(2.2, 0.05, 40.3), 'RỘNG 4,40m', new THREE.Vector3(0, 0.55, 1.0), 0x0e4d2b, 1.0);
  addDim(new THREE.Vector3(-4.1, 0.05, 0.0), new THREE.Vector3(-4.1, 0.05, 12.0), new THREE.Vector3(-2.4, 0.05, 0.0), new THREE.Vector3(-2.4, 0.05, 12.0), 'KHO 12,0 × 4,4m', new THREE.Vector3(-2.3, 0.55, 0), 0x1e3a5f, 1.0, '#eef5ff', '#1e3a5f');
  addDim(new THREE.Vector3(-4.1, 0.05, 12.0), new THREE.Vector3(-4.1, 0.05, 30.0), null, new THREE.Vector3(-2.4, 0.05, 30.0), 'VƯỜN + LỐI ĐI 18,0m', new THREE.Vector3(-2.7, 0.55, 0.4), 0x0e4d2b, 1.0);
  addDim(new THREE.Vector3(-4.1, 0.05, 30.0), new THREE.Vector3(-4.1, 0.05, 40.0), null, new THREE.Vector3(-2.4, 0.05, 40.0), 'SÂN Ô TÔ 10,0m', new THREE.Vector3(-2.3, 0.55, 0.4), 0x475569, 1.0, '#f8fafc', '#1e293b');
  addDim(new THREE.Vector3(4.1, 0.05, 0.0), new THREE.Vector3(4.1, 0.05, 40.0), new THREE.Vector3(2.45, 0.05, 0.0), new THREE.Vector3(2.45, 0.05, 40.0), 'TỔNG ĐẤT 4,4 × 40m', new THREE.Vector3(2.2, 0.65, 2.0), 0x0e4d2b, 1.02);
  addDim(new THREE.Vector3(-3.3, 0, 0), new THREE.Vector3(-3.3, 4.584, 0), new THREE.Vector3(-2.25, 0, 0), new THREE.Vector3(-2.22, 4.584, 0), 'ĐỈNH SAU +4,58m (12%)', new THREE.Vector3(0.4, 3.25, -0.4), 0x991b1b, 0.96, '#fef2f2', '#991b1b');

  return {
    envRT,
    applyVisibility(opts) {
      const isFrame = opts.roofMode === 'frame' || opts.roofMode === 'off';
      const isWallFull = opts.wallMode === 'full';
      steelGrp.visible = true;
      steelEdgeGrp.visible = isFrame || opts.roofMode === 'cut';
      roofFullGrp.visible = opts.roofMode === 'full';
      roofCutGrp.visible = opts.roofMode === 'cut';
      drainGrp.visible = !isFrame;
      wallCommonGrp.visible = !isFrame;
      wallLeftCutGrp.visible = !isFrame && !isWallFull;
      wallLeftFullGrp.visible = !isFrame && isWallFull;
      fenceCommonGroup.visible = !isFrame;
      fenceLeftCutGroup.visible = !isFrame && !isWallFull;
      fenceLeftFullGroup.visible = !isFrame && isWallFull;
      interiorGrp.visible = !isFrame;
      interiorLights.visible = !isFrame;
      dimGroup.visible = !!opts.showDims;
    },
  };
}
