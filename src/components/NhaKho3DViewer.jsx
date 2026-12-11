import { useEffect, useRef, useState } from 'react';
import { buildPhotorealisticNhaKhoScene, getCamPreset } from './nhaKhoRealisticScene';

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

export default function NhaKho3DViewer({
  pa = 'PA1',
  roofMode = 'full',
  wallMode = 'full',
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
        renderer.toneMappingExposure = 0.84;
        renderer.physicallyCorrectLights = false;

        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.08, 420);
        const isSmallMobile = window.innerWidth < 640;

        const built = buildPhotorealisticNhaKhoScene(THREE, renderer, scene, isSmallMobile);

        // =====================================================================
        // AUTHENTIC SKETCHUP 3D CAMERA & NAVIGATION (EXACT CYCLES VIEWPOINTS!)
        // =====================================================================
        const target = new THREE.Vector3(0.0, 1.0, 22.5);
        const sph = { radius: 48.0, theta: -0.34, phi: 0.88 };

        const syncSphFromCamera = () => {
          const off = camera.position.clone().sub(target);
          const r = Math.max(1.2, off.length());
          sph.radius = r;
          sph.phi = Math.max(0.10, Math.min(Math.PI - 0.18, Math.acos(Math.max(-1, Math.min(1, off.y / r)))));
          sph.theta = Math.atan2(off.x, off.z);
        };

        const updateCam = () => {
          const sinPhi = Math.sin(sph.phi);
          camera.position.set(
            target.x + sph.radius * sinPhi * Math.sin(sph.theta),
            Math.max(0.32, target.y + sph.radius * Math.cos(sph.phi)),
            target.z + sph.radius * sinPhi * Math.cos(sph.theta)
          );
          camera.lookAt(target);
        };

        const renderFrame = () => renderer.render(scene, camera);

        const applyPreset = (name) => {
          const w = Math.max(container.clientWidth, 280);
          const h = Math.max(container.clientHeight, 220);
          const p = getCamPreset(name, w / h);
          camera.fov = p.fov;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
          target.set(p.target[0], p.target[1], p.target[2]);
          camera.lookAt(target);
          syncSphFromCamera();
          renderFrame();
        };

        const applyProps = (opts) => {
          built.applyVisibility(opts);
          renderFrame();
        };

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
            if (h.object && h.object.isMesh && isPickableVisible(h.object) && h.distance > 0.18 && h.distance < 190) {
              return h.point.clone();
            }
          }
          const gpHit = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(groundPlane, gpHit) && gpHit.distanceTo(camera.position) < 180) {
            return gpHit;
          }
          camera.getWorldDirection(camDir);
          viewPlane.setFromNormalAndCoplanarPoint(camDir, target);
          const vpHit = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(viewPlane, vpHit)) return vpHit;
          return target.clone();
        };

        const orbitAroundPivot = (pivot, dTheta, dPhi) => {
          const nextPhi = Math.max(0.10, Math.min(Math.PI - 0.18, sph.phi + dPhi));
          const actualDPhi = nextPhi - sph.phi;
          const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0).normalize();
          const qYaw = new THREE.Quaternion().setFromAxisAngle(worldUp, dTheta);
          const qPitch = new THREE.Quaternion().setFromAxisAngle(right, actualDPhi);
          const q = qYaw.multiply(qPitch);
          camera.position.sub(pivot).applyQuaternion(q).add(pivot);
          target.sub(pivot).applyQuaternion(q).add(pivot);
          if (camera.position.y < 0.32) camera.position.y = 0.32;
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
          if (camera.position.y < 0.32) {
            const fix = 0.32 - camera.position.y;
            camera.position.y += fix;
            target.y += fix;
          }
          camera.lookAt(target);
          syncSphFromCamera();
        };

        const zoomAtClient = (clientX, clientY, scaleFactor) => {
          const hitPoint = pickCursorWorldPoint(clientX, clientY);
          const oldRadius = sph.radius;
          const newRadius = Math.max(1.2, Math.min(95.0, oldRadius * scaleFactor));
          const ratio = newRadius / oldRadius;
          if (Math.abs(ratio - 1) < 1e-6) return hitPoint;
          target.lerp(hitPoint, 1 - ratio);
          target.x = Math.max(-26, Math.min(26, target.x));
          target.y = Math.max(-0.5, Math.min(10.0, target.y));
          target.z = Math.max(-16, Math.min(62, target.z));
          sph.radius = newRadius;
          updateCam();
          renderFrame();
          return hitPoint;
        };

        let dragMode = 0;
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
          dragMode = isPan ? 2 : 1;
          lastX = e.clientX;
          lastY = e.clientY;
          activePivot = pickCursorWorldPoint(e.clientX, e.clientY);
          activePanDepth = Math.max(1.5, Math.min(90.0, camera.position.distanceTo(activePivot)));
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
          zoomAtClient(e.clientX, e.clientY, Math.exp(clamped * 0.00145));
        };
        const onDblClick = (e) => {
          setInteracted(true);
          const pt = pickCursorWorldPoint(e.clientX, e.clientY);
          target.copy(pt);
          sph.radius = Math.max(4.5, Math.min(sph.radius, 16.0));
          updateCam();
          renderFrame();
        };
        const onKeyDown = (e) => {
          if (e.shiftKey && (e.key === 'Z' || e.key === 'z')) applyPreset('hero');
        };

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
            activePanDepth = Math.max(1.5, Math.min(90.0, camera.position.distanceTo(activePivot)));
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
        window.__NK3D = {
          camera, target, sph, updateCam, renderFrame, applyPreset, applyProps,
          zoomAtClient, pickCursorWorldPoint, orbitAroundPivot, panByPixels,
        };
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
          if (built.envRT) built.envRT.dispose();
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
        aria-label="Mô hình 3D phối cảnh thực tế nhà kho 12m x 4.4m trên khu đất 4.4m x 40m tỷ lệ 1:1"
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
            <span>Đang nạp mô hình 3D thực tế 1:1…</span>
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
        <span>Phối cảnh 3D thực tế</span>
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
          <span>Xoay 3D thực tế · Cuộn zoom theo trỏ</span>
        </div>
      )}
    </div>
  );
}
