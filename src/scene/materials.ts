import * as THREE from 'three';

export interface CampusMaterials {
  grassField: THREE.MeshStandardMaterial;
  outerTerrain: THREE.MeshStandardMaterial;
  drivewayTan: THREE.MeshStandardMaterial;
  asphaltCourtyard: THREE.MeshStandardMaterial;
  plazaTile: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  wallWhite: THREE.MeshStandardMaterial;
  wallCream: THREE.MeshStandardMaterial;
  wallDadoBlue: THREE.MeshStandardMaterial;
  wallDadoTeal: THREE.MeshStandardMaterial;
  roofBlue: THREE.MeshStandardMaterial;
  roofSkyBlue: THREE.MeshStandardMaterial;
  roofMetalSilver: THREE.MeshStandardMaterial;
  roofTempleOrange: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  blueTrim: THREE.MeshStandardMaterial;
  pastelPinkTrim: THREE.MeshStandardMaterial;
  coralAccent: THREE.MeshStandardMaterial;
  sunnyYellow: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  chromeMetal: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  templeWindowGlow: THREE.MeshStandardMaterial;
  lampBulbGlow: THREE.MeshStandardMaterial;
  schoolSignFace: THREE.MeshStandardMaterial;
  thaiFlag: THREE.MeshStandardMaterial;
  redCarpet: THREE.MeshStandardMaterial;
  boxingCanvas: THREE.MeshStandardMaterial;
  ropeRed: THREE.MeshStandardMaterial;
  ropeBlue: THREE.MeshStandardMaterial;
  trunkBrown: THREE.MeshStandardMaterial;
  foliageBase: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;
  flowerRed: THREE.MeshStandardMaterial;
  flowerYellow: THREE.MeshStandardMaterial;
  volleyballCourt: THREE.MeshStandardMaterial;
  volleyballNet: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export function createCampusMaterials(maxAnisotropy: number): CampusMaterials {
  const textures: THREE.Texture[] = [];

  // 1. Lush Deep-Green Mowed Grass Stripes
  const grassTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#22A843';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(134,239,172,0.16)' : 'rgba(20,83,45,0.16)';
        ctx.fillRect(0, (h / 8) * i, w, h / 8);
      }
      for (let i = 0; i < 320; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(163,230,53,0.22)' : 'rgba(21,128,61,0.22)';
        ctx.fillRect(x, y, 3, 3);
      }
    },
    maxAnisotropy,
    5,
    4,
  );
  textures.push(grassTex);

  // 2. Corrugated Roof Texture + Bump Map
  const createRoofTex = (baseHex: string, ribHex: string, lightHex: string) => {
    const tex = makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, w, h);
        const stripes = 28;
        const step = w / stripes;
        for (let i = 0; i < stripes; i++) {
          ctx.fillStyle = ribHex;
          ctx.fillRect(i * step, 0, step * 0.36, h);
          ctx.fillStyle = lightHex;
          ctx.fillRect(i * step + step * 0.36, 0, step * 0.2, h);
        }
      },
      maxAnisotropy,
      3,
      2,
    );
    textures.push(tex);
    return tex;
  };

  const roofBumpTex = makeCanvasTexture(
    256,
    64,
    (ctx, w, h) => {
      const stripes = 28;
      const step = w / stripes;
      for (let i = 0; i < stripes; i++) {
        const g = ctx.createLinearGradient(i * step, 0, (i + 1) * step, 0);
        g.addColorStop(0, '#333333');
        g.addColorStop(0.5, '#ffffff');
        g.addColorStop(1, '#333333');
        ctx.fillStyle = g;
        ctx.fillRect(i * step, 0, step, h);
      }
    },
    maxAnisotropy,
    3,
    2,
    false,
  );
  textures.push(roofBumpTex);

  const blueRoofTex = createRoofTex('#1D4ED8', 'rgba(15,23,42,0.34)', 'rgba(96,165,250,0.34)');
  const skyBlueRoofTex = createRoofTex('#0284C7', 'rgba(7,89,133,0.32)', 'rgba(125,211,252,0.38)');
  const silverRoofTex = createRoofTex('#94A3B8', 'rgba(30,41,59,0.32)', 'rgba(248,250,252,0.45)');

  // 3. Temple Rich Terracotta-Vermilion & Gold Tile Texture
  const templeRoofTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#D9381E';
      ctx.fillRect(0, 0, w, h);
      const cols = 14;
      const rows = 14;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(251,146,60,0.32)' : 'rgba(124,45,18,0.28)';
          ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
        }
      }
      // Golden eave border stripe
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, h - 14, w, 14);
    },
    maxAnisotropy,
    2,
    2,
  );
  textures.push(templeRoofTex);

  // 4. Crisp Stucco / Painted Plaster Subtle Texture
  const stuccoTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(148,163,184,0.08)' : 'rgba(255,255,255,0.25)';
        ctx.fillRect((i * 61) % w, (i * 97) % h, 3, 3);
      }
    },
    maxAnisotropy,
    2,
    1,
  );
  textures.push(stuccoTex);

  // 5. Deep Charcoal Asphalt Road Texture (bright white shoulders + vivid yellow dashes)
  const roadTex = makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 800; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(2,6,23,0.18)';
        ctx.fillRect((i * 89) % w, (i * 53) % h, 2, 2);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 14, w, 9);
      ctx.fillRect(0, h - 23, w, 9);
      ctx.fillStyle = '#FACC15';
      const dashCount = 6;
      const segW = w / dashCount;
      for (let i = 0; i < dashCount; i++) {
        ctx.fillRect(i * segW + 14, h / 2 - 5, segW - 28, 11);
      }
    },
    maxAnisotropy,
    8,
    1,
  );
  textures.push(roadTex);

  // 6. School Signboard Face ("โรงเรียนวัดห้วยคู สพป.สงขลา เขต 3")
  const signTex = makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#78350F');
      grad.addColorStop(0.5, '#9A3412');
      grad.addColorStop(1, '#451A03');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3;
      ctx.strokeRect(22, 22, w - 44, h - 44);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#451A03';
      ctx.font = '700 54px "Prompt", sans-serif';
      ctx.fillText('โรงเรียนวัดห้วยคู', w / 2 + 3, 98);
      ctx.fillStyle = '#FFFBEB';
      ctx.fillText('โรงเรียนวัดห้วยคู', w / 2, 95);

      ctx.fillStyle = '#BE123C';
      ctx.fillRect(88, 146, w - 176, 54);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3;
      ctx.strokeRect(88, 146, w - 176, 54);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 28px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText('สพป.สงขลา เขต 3', w / 2, 174);
    },
    maxAnisotropy,
  );
  textures.push(signTex);

  // 7. Thai National Flag
  const flagTex = makeCanvasTexture(
    256,
    170,
    (ctx, w, h) => {
      const unit = h / 6;
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, 0, w, unit);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, unit, w, unit);
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(0, unit * 2, w, unit * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, unit * 4, w, unit);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, unit * 5, w, unit);
    },
    maxAnisotropy,
  );
  textures.push(flagTex);

  // 8. Volleyball Court Surface Texture (vivid sport blue + terracotta orange + crisp white lines)
  const vbCourtTex = makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      // Terracotta orange outer apron
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(0, 0, w, h);

      const padX = 40;
      const padY = 26;
      const cw = w - padX * 2;
      const ch = h - padY * 2;

      // Vivid royal sport blue inner court
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(padX, padY, cw, ch);

      // Outer white boundary
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      ctx.strokeRect(padX, padY, cw, ch);

      // Center line
      ctx.beginPath();
      ctx.moveTo(w / 2, padY);
      ctx.lineTo(w / 2, h - padY);
      ctx.stroke();

      // 3-meter attack lines
      ctx.lineWidth = 4;
      const attackOffset = cw / 6;
      ctx.beginPath();
      ctx.moveTo(w / 2 - attackOffset, padY);
      ctx.lineTo(w / 2 - attackOffset, h - padY);
      ctx.moveTo(w / 2 + attackOffset, padY);
      ctx.lineTo(w / 2 + attackOffset, h - padY);
      ctx.stroke();
    },
    maxAnisotropy,
  );
  textures.push(vbCourtTex);

  // 9. Volleyball Net Mesh Texture (transparent grid + white top tape)
  const vbNetTex = makeCanvasTexture(
    256,
    128,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 16; y <= h; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Crisp white top & bottom tapes
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 6, w, 6);
    },
    maxAnisotropy,
  );
  textures.push(vbNetTex);

  const materialsList: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    materialsList.push(m);
    return m;
  };

  return {
    grassField: reg(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    outerTerrain: reg(
      new THREE.MeshStandardMaterial({
        color: 0x5bb336,
        roughness: 0.92,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    drivewayTan: reg(
      new THREE.MeshStandardMaterial({
        color: 0xd99e5b,
        roughness: 0.84,
        metalness: 0.0,
      }),
    ),
    asphaltCourtyard: reg(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.84,
        metalness: 0.04,
      }),
    ),
    plazaTile: reg(
      new THREE.MeshStandardMaterial({
        color: 0xeab676,
        roughness: 0.72,
        metalness: 0.03,
      }),
    ),
    roadAsphalt: reg(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.82,
        metalness: 0.04,
      }),
    ),
    wallWhite: reg(
      new THREE.MeshStandardMaterial({
        map: stuccoTex,
        color: 0xffffff,
        roughness: 0.76,
        metalness: 0.02,
      }),
    ),
    wallCream: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    wallDadoBlue: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        roughness: 0.68,
        metalness: 0.05,
      }),
    ),
    wallDadoTeal: reg(
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.66,
        metalness: 0.05,
      }),
    ),
    roofBlue: reg(
      new THREE.MeshStandardMaterial({
        map: blueRoofTex,
        bumpMap: roofBumpTex,
        bumpScale: 0.06,
        roughness: 0.34,
        metalness: 0.2,
      }),
    ),
    roofSkyBlue: reg(
      new THREE.MeshStandardMaterial({
        map: skyBlueRoofTex,
        bumpMap: roofBumpTex,
        bumpScale: 0.06,
        roughness: 0.32,
        metalness: 0.18,
      }),
    ),
    roofMetalSilver: reg(
      new THREE.MeshStandardMaterial({
        map: silverRoofTex,
        bumpMap: roofBumpTex,
        bumpScale: 0.06,
        roughness: 0.3,
        metalness: 0.55,
      }),
    ),
    roofTempleOrange: reg(
      new THREE.MeshStandardMaterial({
        map: templeRoofTex,
        roughness: 0.4,
        metalness: 0.14,
      }),
    ),
    goldTrim: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.22,
        metalness: 0.82,
      }),
    ),
    darkTrim: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.52,
        metalness: 0.38,
      }),
    ),
    blueTrim: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        roughness: 0.48,
        metalness: 0.16,
      }),
    ),
    pastelPinkTrim: reg(
      new THREE.MeshStandardMaterial({
        color: 0xec4899,
        roughness: 0.55,
        metalness: 0.08,
      }),
    ),
    coralAccent: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        roughness: 0.52,
        metalness: 0.08,
      }),
    ),
    sunnyYellow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.48,
        metalness: 0.1,
      }),
    ),
    woodWarm: reg(
      new THREE.MeshStandardMaterial({
        color: 0x7c2d12,
        roughness: 0.72,
        metalness: 0.04,
      }),
    ),
    chromeMetal: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.2,
        metalness: 0.88,
      }),
    ),
    windowGlow: reg(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0xfbbf24),
        emissiveIntensity: 0,
        roughness: 0.14,
        metalness: 0.3,
      }),
    ),
    templeWindowGlow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 0.08,
        roughness: 0.24,
        metalness: 0.22,
      }),
    ),
    lampBulbGlow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: new THREE.Color(0xfde047),
        emissiveIntensity: 0.08,
        roughness: 0.2,
        metalness: 0.05,
      }),
    ),
    schoolSignFace: reg(
      new THREE.MeshStandardMaterial({
        map: signTex,
        roughness: 0.5,
        metalness: 0.1,
      }),
    ),
    thaiFlag: reg(
      new THREE.MeshStandardMaterial({
        map: flagTex,
        side: THREE.DoubleSide,
        roughness: 0.72,
        metalness: 0.0,
      }),
    ),
    redCarpet: reg(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    boxingCanvas: reg(
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        roughness: 0.7,
        metalness: 0.02,
      }),
    ),
    ropeRed: reg(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        roughness: 0.58,
        metalness: 0.06,
      }),
    ),
    ropeBlue: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        roughness: 0.58,
        metalness: 0.06,
      }),
    ),
    trunkBrown: reg(
      new THREE.MeshStandardMaterial({
        color: 0x6b3a1e,
        roughness: 0.88,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    foliageBase: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.84,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    palmFrond: reg(
      new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        roughness: 0.74,
        metalness: 0.0,
        flatShading: true,
        side: THREE.DoubleSide,
      }),
    ),
    flowerRed: reg(
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        roughness: 0.75,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    flowerYellow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.75,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    volleyballCourt: reg(
      new THREE.MeshStandardMaterial({
        map: vbCourtTex,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    volleyballNet: reg(
      new THREE.MeshStandardMaterial({
        map: vbNetTex,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.7,
        metalness: 0.0,
      }),
    ),
    textures,
    dispose: () => {
      materialsList.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
