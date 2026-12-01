import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { SCHOOL_LOCATIONS, SchoolLocation } from '../data/locations';
import { buildCampus } from './buildCampus';
import { createCampusMaterials } from './materials';

export interface EngineCallbacks {
  onSelectLocation: (loc: SchoolLocation) => void;
  onContextLostChange?: (lost: boolean) => void;
}

export interface SchoolMapEngine {
  focusLocation: (locationId: string) => void;
  setTimeOfDay: (hour: number) => void;
  setLabelsVisible: (visible: boolean) => void;
  setAutoRotate: (enabled: boolean) => void;
  dispose: () => void;
}

// Pre-allocated scratch math helpers outside animation loop (zero GC)
const _skyDay = new THREE.Color(0x7dd3fc);
const _skySunset = new THREE.Color(0xfb923c);
const _skyNight = new THREE.Color(0x0f172a);
const _skyCurrent = new THREE.Color();

const _hemiSkyDay = new THREE.Color(0xbae6fd);
const _hemiSkyNight = new THREE.Color(0x1e293b);
const _hemiGroundDay = new THREE.Color(0x65a30d);
const _hemiGroundNight = new THREE.Color(0x0f172a);

const _sunDayColor = new THREE.Color(0xfffbeb);
const _sunSunsetColor = new THREE.Color(0xfdba74);
const _sunNightColor = new THREE.Color(0x93c5fd);

const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getIconSvg(icon: SchoolLocation['icon']): string {
  switch (icon) {
    case 'temple':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l4 5H8l4-5z"/><path d="M5 10l7-3 7 3"/><path d="M4 21h16"/><path d="M6 10v11"/><path d="M18 10v11"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/></svg>`;
    case 'flag':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`;
    case 'canteen':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`;
    case 'boxing':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>`;
    case 'lawn':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><line x1="12" y1="5" x2="12" y2="19"/><circle cx="12" cy="12" r="2.5"/></svg>`;
    case 'road':
    case 'gate':
    case 'sign':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
    default:
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>`;
  }
}

export function createSchoolMapEngine(
  container: HTMLElement,
  callbacks: EngineCallbacks,
): SchoolMapEngine {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  // 1. Scene & Horizon Fog
  const scene = new THREE.Scene();
  scene.background = _skyDay.clone();
  const fog = new THREE.FogExp2(0x7dd3fc, 0.0038);
  scene.fog = fog;

  // 2. Camera
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 420);
  const overview = SCHOOL_LOCATIONS[0];
  camera.position.set(...overview.cameraPos);

  // 3. Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  // 4. CSS2DRenderer for Floating Thai Building Labels
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width, height);
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.left = '0';
  labelRenderer.domElement.style.pointerEvents = 'none';
  labelRenderer.domElement.style.overflow = 'hidden';
  container.appendChild(labelRenderer.domElement);

  // 5. Studio Environment Reflection (RoomEnvironment)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.45;
  pmremGenerator.dispose();

  // 6. Lighting Rig (Warm Sun Key + Cool Hemisphere Fill + Rim)
  const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x4d7c0f, 0.72);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
  keyLight.position.set(42, 58, 36);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 5;
  keyLight.shadow.camera.far = 160;
  keyLight.shadow.camera.left = -56;
  keyLight.shadow.camera.right = 56;
  keyLight.shadow.camera.top = 56;
  keyLight.shadow.camera.bottom = -56;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
  rimLight.position.set(-40, 28, -42);
  scene.add(rimLight);

  // 7. Build Low-Poly Campus
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const materials = createCampusMaterials(maxAniso);
  const campus = buildCampus(materials, isSoftwareGl);
  scene.add(campus.root);

  // 8. OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...overview.cameraTarget);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.8;
  controls.zoomSpeed = 0.95;
  controls.panSpeed = 0.85;
  controls.screenSpacePanning = false;
  controls.minDistance = 12;
  controls.maxDistance = 115;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.6;
  controls.update();

  // 9. Floating Thai Labels (CSS2DObject)
  const labelElements = new Map<string, HTMLButtonElement>();
  const labelObjects: CSS2DObject[] = [];

  SCHOOL_LOCATIONS.filter((l) => l.showFloatingLabel).forEach((loc) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'map-label-marker';
    btn.setAttribute('aria-label', loc.name);
    btn.style.cssText = `
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px 5px 7px;
      border-radius: 9999px;
      background: rgba(255, 255, 255, 0.96);
      color: #0f172a;
      border: 2px solid ${loc.badgeColor};
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.22);
      font-family: 'Prompt', 'IBM Plex Sans Thai', sans-serif;
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
    `;

    const badge = document.createElement('span');
    badge.style.cssText = `
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 9999px;
      background: ${loc.badgeColor};
      color: #ffffff;
      flex-shrink: 0;
    `;
    badge.innerHTML = getIconSvg(loc.icon);

    const text = document.createElement('span');
    text.textContent = loc.shortName;

    btn.appendChild(badge);
    btn.appendChild(text);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      focusLocation(loc.id);
      callbacks.onSelectLocation(loc);
    });

    const cssObj = new CSS2DObject(btn);
    cssObj.position.set(...loc.labelPos);
    scene.add(cssObj);
    labelElements.set(loc.id, btn);
    labelObjects.push(cssObj);
  });

  // 10. Camera Flight State (Smooth Damping)
  let isFlying = false;
  let activeLocationId = 'overview';

  const setActiveLabelStyle = (id: string) => {
    activeLocationId = id;
    labelElements.forEach((el, key) => {
      const loc = SCHOOL_LOCATIONS.find((l) => l.id === key);
      if (!loc) return;
      if (key === id) {
        el.classList.add('is-active');
        el.style.background = loc.badgeColor;
        el.style.color = '#ffffff';
        const iconSpan = el.firstElementChild as HTMLElement | null;
        if (iconSpan) {
          iconSpan.style.background = '#ffffff';
          iconSpan.style.color = loc.badgeColor;
        }
      } else {
        el.classList.remove('is-active');
        el.style.background = 'rgba(255, 255, 255, 0.96)';
        el.style.color = '#0f172a';
        const iconSpan = el.firstElementChild as HTMLElement | null;
        if (iconSpan) {
          iconSpan.style.background = loc.badgeColor;
          iconSpan.style.color = '#ffffff';
        }
      }
    });
  };

  const focusLocation = (locationId: string) => {
    const loc = SCHOOL_LOCATIONS.find((l) => l.id === locationId);
    if (!loc) return;
    _targetCamPos.set(...loc.cameraPos);
    _targetLookAt.set(...loc.cameraTarget);
    isFlying = true;
    setActiveLabelStyle(locationId);
  };

  // Cancel camera flight immediately on manual user drag/zoom
  controls.addEventListener('start', () => {
    isFlying = false;
  });

  // 11. Day / Night Time System (0..24 hour)
  let targetHour = 10.5;
  let currentHour = 10.5;
  let nightFactor = 0;

  const applyTimeLighting = (hour: number) => {
    // Normalize hour 0..24
    const h = ((hour % 24) + 24) % 24;

    // Calculate nightFactor (0 = noon day, 1 = deep night)
    // Daytime: 7.5 .. 16.5 -> 0
    // Sunset: 16.5 .. 19.2 -> 0 -> 1
    // Sunrise: 5.0 .. 7.5 -> 1 -> 0
    if (h >= 7.5 && h <= 16.5) {
      nightFactor = 0;
    } else if (h > 16.5 && h < 19.2) {
      nightFactor = THREE.MathUtils.smoothstep(h, 16.5, 19.2);
    } else if (h > 5.0 && h < 7.5) {
      nightFactor = 1 - THREE.MathUtils.smoothstep(h, 5.0, 7.5);
    } else {
      nightFactor = 1;
    }

    // Sunset warm factor peaks around 17.5 - 18.4 and 6.0 - 6.8
    let sunsetFactor = 0;
    if (h >= 16.2 && h <= 19.2) {
      sunsetFactor = Math.sin(((h - 16.2) / 3.0) * Math.PI);
    } else if (h >= 5.2 && h <= 7.8) {
      sunsetFactor = Math.sin(((h - 5.2) / 2.6) * Math.PI) * 0.8;
    }

    // Interpolate sky & fog
    _skyCurrent.copy(_skyDay).lerp(_skyNight, nightFactor);
    if (sunsetFactor > 0.01) {
      _skyCurrent.lerp(_skySunset, sunsetFactor * 0.72);
    }
    (scene.background as THREE.Color).copy(_skyCurrent);
    fog.color.copy(_skyCurrent);
    fog.density = THREE.MathUtils.lerp(0.0034, 0.0052, nightFactor);

    // Sun angle across sky arc
    const dayProgress = (h - 6) / 12; // 0 at 6am, 0.5 at noon, 1 at 6pm
    const sunAngle = Math.max(0.12, Math.min(Math.PI - 0.12, dayProgress * Math.PI));
    if (nightFactor < 0.85) {
      keyLight.position.set(
        Math.cos(sunAngle) * 65,
        Math.max(12, Math.sin(sunAngle) * 68),
        34,
      );
      campus.sunDisc.position.copy(keyLight.position).multiplyScalar(1.35);
    } else {
      // Moonlight from opposite side
      keyLight.position.set(-42, 48, -32);
    }

    // Key light color & intensity
    keyLight.color.copy(_sunDayColor).lerp(_sunNightColor, nightFactor);
    if (sunsetFactor > 0.01) {
      keyLight.color.lerp(_sunSunsetColor, sunsetFactor * 0.85);
    }
    keyLight.intensity = THREE.MathUtils.lerp(1.55, 0.42, nightFactor);

    // Hemisphere & Environment intensity
    hemiLight.color.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
    hemiLight.groundColor.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
    hemiLight.intensity = THREE.MathUtils.lerp(0.72, 0.34, nightFactor);
    rimLight.intensity = THREE.MathUtils.lerp(0.4, 0.25, nightFactor);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.38, 0.14, nightFactor);

    // Building Windows, Lamps & Temple Glow at Dusk/Night!
    const lightOnFactor = THREE.MathUtils.smoothstep(nightFactor, 0.25, 0.85);
    materials.windowGlow.emissiveIntensity = lightOnFactor * 1.45;
    materials.templeWindowGlow.emissiveIntensity = 0.08 + lightOnFactor * 1.65;
    materials.lampBulbGlow.emissiveIntensity = 0.05 + lightOnFactor * 2.2;

    campus.nightLights.interiorLights.forEach((pt) => {
      pt.intensity = lightOnFactor * 14;
    });
    campus.nightLights.streetLights.forEach((pt) => {
      pt.intensity = lightOnFactor * 16;
    });
    campus.nightLights.templeLights.forEach((pt) => {
      pt.intensity = lightOnFactor * 20;
    });
  };

  applyTimeLighting(currentHour);

  // 12. Direct 3D Raycast Click & Hover on Buildings
  const raycaster = new THREE.Raycaster();
  let pointerDownPos = { x: 0, y: 0 };
  let lastHoverCheck = 0;

  const updatePointerNdc = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent) => {
    // Ignore drag-orbit releases
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6) return;

    updatePointerNdc(e);
    raycaster.setFromCamera(_pointer, camera);
    const hits = raycaster.intersectObjects(campus.clickables, true);
    if (hits.length > 0) {
      const locId = hits[0].object.userData.locationId as string | undefined;
      if (locId) {
        const loc = SCHOOL_LOCATIONS.find((l) => l.id === locId);
        if (loc) {
          focusLocation(loc.id);
          callbacks.onSelectLocation(loc);
        }
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - lastHoverCheck < 65) return;
    lastHoverCheck = now;

    updatePointerNdc(e);
    raycaster.setFromCamera(_pointer, camera);
    const hits = raycaster.intersectObjects(campus.clickables, true);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  // 13. WebGL Context Loss Safety
  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLostChange?.(true);
  };
  const onContextRestored = () => {
    callbacks.onContextLostChange?.(false);
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  // 14. Pre-warm shaders on GPU devices
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // 15. Animation Loop (Software-WebGL paced via afterDraw, GPU via rAF)
  let frameId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;

    // Smoothly interpolate time of day
    if (Math.abs(currentHour - targetHour) > 0.002) {
      currentHour = THREE.MathUtils.damp(currentHour, targetHour, 6, delta);
      applyTimeLighting(currentHour);
    }

    // Smoothly damp camera flight
    if (isFlying) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 4.5, delta);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, 5.2, delta);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, 5.2, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, 5.2, delta);

      if (
        camera.position.distanceTo(_targetCamPos) < 0.15 &&
        controls.target.distanceTo(_targetLookAt) < 0.12
      ) {
        isFlying = false;
      }
    }

    campus.update(elapsed, nightFactor);
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  // Start loop
  if (isSoftwareGl) {
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  // 16. Resize Observer
  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  // Initial overview active style
  setActiveLabelStyle(activeLocationId);

  return {
    focusLocation,
    setTimeOfDay: (hour: number) => {
      targetHour = hour;
    },
    setLabelsVisible: (visible: boolean) => {
      labelObjects.forEach((obj) => {
        obj.visible = visible;
      });
    },
    setAutoRotate: (enabled: boolean) => {
      controls.autoRotate = !isSoftwareGl && enabled;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      campus.dispose();
      materials.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      if (labelRenderer.domElement.parentElement === container) {
        container.removeChild(labelRenderer.domElement);
      }
    },
  };
}
