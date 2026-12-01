import { SCHOOL_LOCATIONS } from '../data/locations';

/**
 * Generates and downloads a completely self-contained single-file HTML version
 * of the Wat Huai Khu 3D School Map using Three.js r187 via ES importmap.
 */
export function downloadSingleFileHtml(): void {
  const locationsJson = JSON.stringify(SCHOOL_LOCATIONS);

  const html = `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>แผนที่ 3 มิติ โรงเรียนวัดห้วยคู</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Prompt:wght@500;600;700&display=swap" rel="stylesheet" />
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.187.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.187.0/examples/jsm/"
      }
    }
  </script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; font-family: 'IBM Plex Sans Thai', sans-serif; background: #7dd3fc; user-select: none; }
    #viewport { position: fixed; inset: 0; width: 100%; height: 100%; }
    .header-bar {
      position: fixed; top: 14px; left: 50%; transform: translateX(-50%); z-index: 30;
      display: flex; align-items: center; gap: 14px; padding: 8px 18px;
      background: rgba(255,255,255,0.94); border: 1px solid rgba(15,23,42,0.1);
      border-radius: 14px; box-shadow: 0 10px 28px rgba(15,23,42,0.14); color: #0f172a;
    }
    .header-bar h1 { font-family: 'Prompt', sans-serif; font-size: 16px; font-weight: 700; white-space: nowrap; }
    .header-bar .sub { font-size: 12px; color: #475569; white-space: nowrap; }
    .left-panel {
      position: fixed; top: 76px; left: 16px; bottom: 20px; width: 248px; z-index: 25;
      background: rgba(255,255,255,0.94); border: 1px solid rgba(15,23,42,0.1);
      border-radius: 16px; box-shadow: 0 12px 32px rgba(15,23,42,0.14);
      display: flex; flex-direction: column; overflow: hidden;
    }
    .left-panel-head { padding: 12px 14px; border-bottom: 1px solid #e2e8f0; font-family: 'Prompt', sans-serif; font-size: 14px; font-weight: 600; color: #0f172a; }
    .left-list { flex: 1; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 4px; }
    .loc-btn {
      width: 100%; text-align: left; border: 1px solid transparent; background: transparent;
      padding: 8px 10px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; gap: 8px;
      font-family: 'IBM Plex Sans Thai', sans-serif; font-size: 13px; font-weight: 500; color: #1e293b;
      transition: background 0.15s, border-color 0.15s;
    }
    .loc-btn:hover { background: #f1f5f9; }
    .loc-btn.active { background: #eff6ff; border-color: #93c5fd; color: #1d4ed8; font-weight: 600; }
    .dot { width: 10px; height: 10px; border-radius: 999px; flex-shrink: 0; }
    .right-panel {
      position: fixed; top: 76px; right: 16px; width: 224px; z-index: 25;
      background: rgba(255,255,255,0.94); border: 1px solid rgba(15,23,42,0.1);
      border-radius: 16px; box-shadow: 0 12px 32px rgba(15,23,42,0.14); padding: 14px;
      color: #0f172a; display: flex; flex-direction: column; gap: 10px;
    }
    .right-panel h2 { font-family: 'Prompt', sans-serif; font-size: 13px; font-weight: 600; }
    .time-readout { font-family: 'Prompt', sans-serif; font-size: 20px; font-weight: 700; color: #0f172a; }
    .preset-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .preset-btn {
      padding: 6px 4px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc;
      font-size: 12px; font-weight: 600; cursor: pointer; color: #334155;
    }
    .preset-btn.active { background: #1d4ed8; color: #fff; border-color: #1d4ed8; }
    .info-card {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 25;
      max-width: 440px; width: calc(100% - 32px); padding: 14px 16px;
      background: rgba(255,255,255,0.95); border: 1px solid rgba(15,23,42,0.1);
      border-radius: 16px; box-shadow: 0 12px 30px rgba(15,23,42,0.16); color: #0f172a;
    }
    .info-card h3 { font-family: 'Prompt', sans-serif; font-size: 15px; font-weight: 700; margin-bottom: 4px; }
    .info-card p { font-size: 13px; color: #475569; line-height: 1.45; }
    .map-label-marker {
      pointer-events: auto; cursor: pointer; transform: translate(-50%, -100%);
      transition: transform 0.16s ease;
    }
    .map-label-marker:hover { transform: translate(-50%, -108%) scale(1.06); }
    @media (max-width: 768px) {
      .left-panel { width: 170px; top: 68px; }
      .right-panel { width: 170px; top: 68px; }
      .info-card { display: none; }
    }
  </style>
</head>
<body>
  <div id="viewport"></div>
  <div class="header-bar">
    <h1>โรงเรียนวัดห้วยคู</h1>
    <span class="sub">สพป.สงขลา เขต 3 · แผนที่ 3 มิติ</span>
  </div>
  <aside class="left-panel">
    <div class="left-panel-head">สถานที่ภายในโรงเรียน</div>
    <div class="left-list" id="locList"></div>
  </aside>
  <aside class="right-panel">
    <h2>ช่วงเวลา (กลางวัน / กลางคืน)</h2>
    <div class="time-readout" id="timeText">10:30 น. · กลางวัน</div>
    <input type="range" id="timeSlider" min="5" max="23.5" step="0.1" value="10.5" style="width:100%" />
    <div class="preset-row">
      <button class="preset-btn active" data-hour="10.5">กลางวัน</button>
      <button class="preset-btn" data-hour="17.8">เย็น</button>
      <button class="preset-btn" data-hour="21.5">กลางคืน</button>
    </div>
  </aside>
  <div class="info-card" id="infoCard">
    <h3 id="infoTitle">ภาพรวมโรงเรียนวัดห้วยคู</h3>
    <p id="infoDesc">คลิกที่ป้ายชื่ออาคารหรือเลือกจากเมนูด้านซ้ายเพื่อซูมเข้าชมอาคารแต่ละจุด</p>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

    const LOCATIONS = ${locationsJson};
    const container = document.getElementById('viewport');
    const scene = new THREE.Scene();
    const skyDay = new THREE.Color(0x7dd3fc);
    const skySunset = new THREE.Color(0xfb923c);
    const skyNight = new THREE.Color(0x0f172a);
    scene.background = skyDay.clone();
    const fog = new THREE.FogExp2(0x7dd3fc, 0.0036);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 420);
    camera.position.set(0, 48, 72);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0';
    labelRenderer.domElement.style.left = '0';
    labelRenderer.domElement.style.pointerEvents = 'none';
    container.appendChild(labelRenderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x4d7c0f, 0.72);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.55);
    sun.position.set(42, 58, 36);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -56; sun.shadow.camera.right = 56;
    sun.shadow.camera.top = 56; sun.shadow.camera.bottom = -56;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, -2);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 12;
    controls.maxDistance = 115;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.screenSpacePanning = false;

    const makeTex = (w, h, fn, rx = 1, ry = 1) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      fn(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
      return t;
    };

    const grassTex = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#22A843'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(134,239,172,0.16)' : 'rgba(20,83,45,0.16)';
        ctx.fillRect(0, (h / 8) * i, w, h / 8);
      }
    }, 4, 3);
    const roadTex = makeTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1E293B'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 14, w, 9); ctx.fillRect(0, h - 23, w, 9);
      ctx.fillStyle = '#FACC15';
      for (let i = 0; i < 6; i++) ctx.fillRect(i * (w / 6) + 14, h / 2 - 5, w / 6 - 28, 11);
    }, 8, 1);
    const signTex = makeTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#78350F'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 10; ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFBEB'; ctx.font = '700 50px "Prompt", sans-serif';
      ctx.fillText('โรงเรียนวัดห้วยคู', w / 2, 95);
      ctx.fillStyle = '#BE123C'; ctx.fillRect(88, 146, w - 176, 54);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '600 28px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText('สพป.สงขลา เขต 3', w / 2, 174);
    });
    const flagTex = makeTex(256, 170, (ctx, w, h) => {
      const u = h / 6;
      ctx.fillStyle = '#DC2626'; ctx.fillRect(0, 0, w, u);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, u, w, u);
      ctx.fillStyle = '#1E3A8A'; ctx.fillRect(0, u * 2, w, u * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, u * 4, w, u);
      ctx.fillStyle = '#DC2626'; ctx.fillRect(0, u * 5, w, u);
    });

    const M = {
      terrain: new THREE.MeshStandardMaterial({ color: 0x5bb336, roughness: 0.92, flatShading: true }),
      grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.88 }),
      drive: new THREE.MeshStandardMaterial({ color: 0xd99e5b, roughness: 0.84 }),
      asphalt: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.84 }),
      road: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82 }),
      white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.76 }),
      cream: new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.78 }),
      blueRoof: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.2 }),
      skyRoof: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.18 }),
      silverRoof: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.55 }),
      templeRoof: new THREE.MeshStandardMaterial({ color: 0xd9381e, roughness: 0.4, metalness: 0.14 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.82 }),
      blueTrim: new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.48 }),
      pinkTrim: new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.55 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 }),
      winGlow: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0, roughness: 0.14 }),
      lampGlow: new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: new THREE.Color(0xfde047), emissiveIntensity: 0.05 }),
      sign: new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 }),
      flag: new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide }),
      trunk: new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.88, flatShading: true }),
      leaf: new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85, flatShading: true }),
    };

    const gableGeo = (w, l, h) => {
      const s = new THREE.Shape();
      s.moveTo(-w/2, 0); s.lineTo(0, h); s.lineTo(w/2, 0); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false });
      g.translate(0, 0, -l/2); g.computeVertexNormals(); return g;
    };

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), M.terrain);
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true;
    scene.add(ground);

    const road = new THREE.Mesh(new THREE.BoxGeometry(130, 0.12, 7.6), M.road);
    road.position.set(0, 0.04, 32); road.rotation.y = -0.15; road.receiveShadow = true; scene.add(road);

    const leftDrive = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 42), M.drive);
    leftDrive.position.set(-24.5, 0.04, 9); leftDrive.receiveShadow = true; scene.add(leftDrive);
    const rightDrive = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 43), M.drive);
    rightDrive.position.set(18.5, 0.04, 13.5); rightDrive.receiveShadow = true; scene.add(rightDrive);
    const ave = new THREE.Mesh(new THREE.BoxGeometry(49, 0.08, 6.2), M.asphalt);
    ave.position.set(-3, 0.05, -4.2); ave.receiveShadow = true; scene.add(ave);

    const lawn = new THREE.Mesh(new THREE.BoxGeometry(34, 0.1, 24), M.grass);
    lawn.position.set(0, 0.05, 11.5); lawn.receiveShadow = true; scene.add(lawn);

    // School Signboard
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.7, 0.35), M.gold);
    signBoard.position.set(-15.8, 2.2, 27.6); signBoard.rotation.y = -0.15; signBoard.castShadow = true;
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.45), M.sign);
    signFace.position.set(-15.8, 2.2, 27.8); signFace.rotation.y = -0.15;
    scene.add(signBoard, signFace);

    // Gates
    [[-24.5, 27.6], [18.5, 34.0]].forEach(([gx, gz]) => {
      [-3.1, 3.1].forEach((ox) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.1, 0.95), M.white);
        p.position.set(gx + ox, 1.55, gz); p.castShadow = true; scene.add(p);
      });
    });

    // Flagpole & Waving Flag
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(15, 0.45, 7.6), M.cream);
    plaza.position.set(0, 0.225, -10.5); plaza.receiveShadow = true; scene.add(plaza);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 9.2, 10), M.silverRoof);
    pole.position.set(0, 5.4, -10); pole.castShadow = true; scene.add(pole);
    const flagGeo = new THREE.PlaneGeometry(2.7, 1.7, 10, 5);
    flagGeo.translate(1.35, 0, 0);
    const flagBase = new Float32Array(flagGeo.attributes.position.array);
    const flagMesh = new THREE.Mesh(flagGeo, M.flag);
    flagMesh.position.set(0.08, 9.1, -10); scene.add(flagMesh);

    const nightLights = [];

    const addBuilding = (x, z, w, h, d, roofMat, trimMat, rotY = 0) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.45, d + 0.8), M.cream);
      plinth.position.y = 0.225; plinth.receiveShadow = true;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.white);
      body.position.y = h / 2 + 0.35; body.castShadow = true; body.receiveShadow = true;
      const dado = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.85, d + 0.1), trimMat);
      dado.position.y = 0.82;
      const roof = new THREE.Mesh(gableGeo(d + 1.5, w + 1.5, 2.5), roofMat);
      roof.rotation.y = Math.PI / 2; roof.position.y = h + 0.35; roof.castShadow = true;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.2, 0.3), trimMat);
      ridge.position.y = h + 2.85;
      const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 1.05, d + 0.16), M.winGlow);
      win.position.y = h * 0.58 + 0.35;
      const lt = new THREE.PointLight(0xffb84d, 0, 18, 1.5);
      lt.position.set(0, h * 0.85, d / 2 + 1.2);
      nightLights.push(lt);
      g.add(plinth, body, dado, roof, ridge, win, lt);
      scene.add(g);
    };

    addBuilding(0, -19.5, 19.4, 3.6, 6.4, M.blueRoof, M.blueTrim);
    addBuilding(-21, -19.5, 15, 3.5, 7, M.blueRoof, M.blueTrim);
    addBuilding(19.5, -19.5, 10.2, 3.2, 5.8, M.skyRoof, M.pinkTrim);
    addBuilding(-34, 6, 26.2, 3.9, 6.2, M.blueRoof, M.blueTrim, Math.PI / 2);
    addBuilding(31, -32, 21.0, 3.6, 6.0, M.blueRoof, M.blueTrim, Math.PI / 2);
    addBuilding(32.5, -11.5, 9.6, 2.8, 4.8, M.silverRoof, M.blueTrim, Math.PI / 2);
    addBuilding(3, -33, 13.8, 3.8, 9.0, M.silverRoof, M.dark);

    // Volleyball Court (North-South) between Boxing Gym & Lower Primary
    const vb = new THREE.Group(); vb.position.set(18.2, 0, -33.5); vb.rotation.y = Math.PI / 2;
    const vbSlab = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.14, 7.4), M.white); vbSlab.position.y = 0.07;
    const vbCourt = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.06, 6.6), M.skyRoof); vbCourt.position.y = 0.15;
    const vbNet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 6.4), M.white); vbNet.position.y = 2.0;
    [-3.3, 3.3].forEach(pz => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.5, 6), M.blueTrim);
      p.position.set(0, 1.35, pz); vb.add(p);
    });
    vb.add(vbSlab, vbCourt, vbNet); scene.add(vb);

    // Temple Wat Huai Khu
    const tem = new THREE.Group(); tem.position.set(32, 0, 14);
    const tc = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 20), M.cream);
    tc.position.y = 0.1; tc.receiveShadow = true;
    const tb = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 10.8), M.white);
    tb.position.y = 2.0; tb.castShadow = true;
    const tr1 = new THREE.Mesh(gableGeo(9.8, 13.6, 2.4), M.templeRoof); tr1.position.y = 3.8; tr1.castShadow = true;
    const tr2 = new THREE.Mesh(gableGeo(7.0, 10.6, 2.2), M.templeRoof); tr2.position.y = 5.0; tr2.castShadow = true;
    const twin = new THREE.Mesh(new THREE.BoxGeometry(7.35, 1.2, 7), M.winGlow); twin.position.y = 2.2;
    const tLt = new THREE.PointLight(0xffaa33, 0, 22, 1.4); tLt.position.set(0, 4.2, 6.2);
    nightLights.push(tLt);
    tem.add(tc, tb, tr1, tr2, twin, tLt);
    scene.add(tem);

    // Streetlamps
    [-38, -26, -12, 2, 16, 30].forEach((lx) => {
      const lz = 28.4 + (lx + 24) * 0.15;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 6), M.dark);
      p.position.set(lx, 2.2, lz); scene.add(p);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), M.lampGlow);
      b.position.set(lx, 4.4, lz + 0.4); scene.add(b);
      const l = new THREE.PointLight(0xffd570, 0, 18, 1.6);
      l.position.set(lx, 4.1, lz + 0.4);
      nightLights.push(l); scene.add(l);
    });

    // Trees
    const treePts = [[-44,-20],[-44,0],[-44,20],[45,-20],[45,0],[45,20],[-20,-40],[0,-40],[20,-40]];
    treePts.forEach(([tx, tz]) => {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), M.trunk);
      tr.position.set(tx, 1.2, tz); tr.castShadow = true;
      const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), M.leaf);
      cr.position.set(tx, 3.4, tz); cr.castShadow = true;
      scene.add(tr, cr);
    });

    // Floating Labels
    let flyCam = null, flyTarget = null, activeId = 'overview';
    const focusLoc = (loc) => {
      flyCam = new THREE.Vector3(...loc.cameraPos);
      flyTarget = new THREE.Vector3(...loc.cameraTarget);
      activeId = loc.id;
      document.getElementById('infoTitle').textContent = loc.name;
      document.getElementById('infoDesc').textContent = loc.description;
      document.querySelectorAll('.loc-btn').forEach(b => b.classList.toggle('active', b.dataset.id === loc.id));
    };

    const listEl = document.getElementById('locList');
    LOCATIONS.forEach((loc) => {
      const btn = document.createElement('button');
      btn.className = 'loc-btn' + (loc.id === 'overview' ? ' active' : '');
      btn.dataset.id = loc.id;
      btn.innerHTML = '<span class="dot" style="background:' + loc.badgeColor + '"></span><span>' + loc.shortName + '</span>';
      btn.onclick = () => focusLoc(loc);
      listEl.appendChild(btn);

      if (loc.showFloatingLabel) {
        const m = document.createElement('button');
        m.className = 'map-label-marker';
        m.style.cssText = 'padding:5px 11px;border-radius:999px;background:#fff;border:2px solid ' + loc.badgeColor + ';font-family:Prompt,sans-serif;font-size:12px;font-weight:600;color:#0f172a;box-shadow:0 6px 16px rgba(15,23,42,0.2);';
        m.textContent = loc.shortName;
        m.onclick = () => focusLoc(loc);
        const obj = new CSS2DObject(m);
        obj.position.set(...loc.labelPos);
        scene.add(obj);
      }
    });

    controls.addEventListener('start', () => { flyCam = null; flyTarget = null; });

    let currentHour = 10.5, targetHour = 10.5;
    const applyTime = (h) => {
      const nf = h >= 7.5 && h <= 16.5 ? 0 : (h > 16.5 && h < 19.2 ? THREE.MathUtils.smoothstep(h, 16.5, 19.2) : (h > 5 && h < 7.5 ? 1 - THREE.MathUtils.smoothstep(h, 5, 7.5) : 1));
      const sf = h >= 16.2 && h <= 19.2 ? Math.sin(((h - 16.2) / 3) * Math.PI) : 0;
      const bg = skyDay.clone().lerp(skyNight, nf);
      if (sf > 0.01) bg.lerp(skySunset, sf * 0.72);
      scene.background.copy(bg); fog.color.copy(bg);
      sun.intensity = THREE.MathUtils.lerp(1.85, 0.42, nf);
      hemi.intensity = THREE.MathUtils.lerp(0.88, 0.34, nf);
      const glow = THREE.MathUtils.smoothstep(nf, 0.25, 0.85);
      M.winGlow.emissiveIntensity = glow * 1.45;
      M.lampGlow.emissiveIntensity = 0.05 + glow * 2.2;
      nightLights.forEach(l => l.intensity = glow * 16);
    };

    const slider = document.getElementById('timeSlider');
    const timeText = document.getElementById('timeText');
    const setHour = (val) => {
      targetHour = parseFloat(val);
      slider.value = targetHour;
      const hh = Math.floor(targetHour).toString().padStart(2, '0');
      const mm = Math.round((targetHour % 1) * 60).toString().padStart(2, '0');
      const label = targetHour >= 19 || targetHour < 6 ? 'กลางคืน' : (targetHour >= 16.5 ? 'เย็น' : 'กลางวัน');
      timeText.textContent = hh + ':' + mm + ' น. · ' + label;
    };
    slider.oninput = (e) => setHour(e.target.value);
    document.querySelectorAll('.preset-btn').forEach(b => {
      b.onclick = () => {
        document.querySelectorAll('.preset-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        setHour(b.dataset.hour);
      };
    });

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.elapsedTime;
      if (Math.abs(currentHour - targetHour) > 0.002) {
        currentHour = THREE.MathUtils.damp(currentHour, targetHour, 6, dt);
        applyTime(currentHour);
      }
      if (flyCam && flyTarget) {
        camera.position.lerp(flyCam, 1 - Math.exp(-4.5 * dt));
        controls.target.lerp(flyTarget, 1 - Math.exp(-5.2 * dt));
        if (camera.position.distanceTo(flyCam) < 0.15) { flyCam = null; flyTarget = null; }
      }
      const fp = flagGeo.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        const bx = flagBase[i * 3];
        fp.setZ(i, Math.sin(bx * 2.6 - t * 4.5) * 0.18 * Math.max(0, bx / 2.7));
      }
      fp.needsUpdate = true;
      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      labelRenderer.setSize(window.innerWidth, window.innerHeight);
    });
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'wat-huai-khu-school-3d-map.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
