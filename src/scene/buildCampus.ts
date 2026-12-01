import * as THREE from 'three';
import { CampusMaterials } from './materials';

export interface NightLightRig {
  interiorLights: THREE.PointLight[];
  streetLights: THREE.PointLight[];
  templeLights: THREE.PointLight[];
}

export interface BuiltCampus {
  root: THREE.Group;
  clickables: THREE.Object3D[];
  nightLights: NightLightRig;
  clouds: THREE.Group[];
  stars: THREE.Points;
  moon: THREE.Mesh;
  sunDisc: THREE.Mesh;
  update: (elapsed: number, nightFactor: number) => void;
  dispose: () => void;
}

/**
 * Gabled roof with bevelled eave edges
 */
function createGableRoofGeo(width: number, length: number, height: number): THREE.ExtrudeGeometry {
  const halfW = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(0, height);
  shape.lineTo(halfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -length / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Hipped roof (หลังคาปั้นหยา)
 */
function createHippedRoofGeo(
  width: number,
  length: number,
  height: number,
  ridgeRatio = 0.58,
): THREE.BufferGeometry {
  const hw = width / 2;
  const hl = length / 2;
  const rl = hl * ridgeRatio;
  const rw = 0.05;

  const positions = new Float32Array([
    -hw, 0, hl, hw, 0, hl, rw, height, rl,
    -hw, 0, hl, rw, height, rl, -rw, height, rl,
    hw, 0, -hl, -hw, 0, -hl, -rw, height, -rl,
    hw, 0, -hl, -rw, height, -rl, rw, height, -rl,
    -hw, 0, -hl, -hw, 0, hl, -rw, height, rl,
    -hw, 0, -hl, -rw, height, rl, -rw, height, -rl,
    hw, 0, hl, hw, 0, -hl, rw, height, -rl,
    hw, 0, hl, rw, height, -rl, rw, height, rl,
    -hw, 0, -hl, hw, 0, -hl, hw, 0, hl,
    -hw, 0, -hl, hw, 0, hl, -hw, 0, hl,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const uvs = new Float32Array((positions.length / 3) * 2);
  for (let i = 0; i < positions.length / 3; i++) {
    const x = positions[i * 3];
    const z = positions[i * 3 + 2];
    uvs[i * 2] = (x + hw) / width;
    uvs[i * 2 + 1] = (z + hl) / length;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildCampus(mats: CampusMaterials, isSoftwareGl: boolean): BuiltCampus {
  const root = new THREE.Group();
  const clickables: THREE.Object3D[] = [];
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  const tagClickable = (obj: THREE.Object3D, locationId: string) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.locationId = locationId;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    obj.userData.locationId = locationId;
    clickables.push(obj);
  };

  const interiorLights: THREE.PointLight[] = [];
  const streetLights: THREE.PointLight[] = [];
  const templeLights: THREE.PointLight[] = [];

  // Helper: Detailed Thai school window bay (frame + mullion crossbars + sill + sunshade awning)
  const addDetailedWindowRow = (
    parent: THREE.Group,
    count: number,
    spacing: number,
    y: number,
    wallOffset: number,
    side: 'front' | 'back' | 'east' | 'west',
    w = 1.35,
    h = 1.15,
    glassMat: THREE.Material = mats.windowGlow,
    awningMat: THREE.Material = mats.blueTrim,
    withAwning = true,
  ) => {
    const frameGeo = trackGeo(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.1));
    const glassGeo = trackGeo(new THREE.BoxGeometry(w, h, 0.12));
    const vBarGeo = trackGeo(new THREE.BoxGeometry(0.06, h, 0.14));
    const hBarGeo = trackGeo(new THREE.BoxGeometry(w, 0.06, 0.14));
    const sillGeo = trackGeo(new THREE.BoxGeometry(w + 0.34, 0.1, 0.28));
    const awningGeo = trackGeo(new THREE.BoxGeometry(w + 0.36, 0.08, 0.56));

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spacing;
      const winGrp = new THREE.Group();

      const frame = new THREE.Mesh(frameGeo, mats.blueTrim);
      const glass = new THREE.Mesh(glassGeo, glassMat);
      glass.position.z = 0.02;
      const vBar = new THREE.Mesh(vBarGeo, mats.wallWhite);
      vBar.position.z = 0.03;
      const hBar = new THREE.Mesh(hBarGeo, mats.wallWhite);
      hBar.position.z = 0.03;
      const sill = new THREE.Mesh(sillGeo, mats.wallCream);
      sill.position.set(0, -h / 2 - 0.08, 0.1);

      winGrp.add(frame, glass, vBar, hBar, sill);

      if (withAwning) {
        const awning = new THREE.Mesh(awningGeo, awningMat);
        awning.position.set(0, h / 2 + 0.16, 0.24);
        awning.rotation.x = 0.28;
        winGrp.add(awning);
      }

      if (side === 'front') {
        winGrp.position.set(offset, y, wallOffset);
      } else if (side === 'back') {
        winGrp.position.set(offset, y, wallOffset);
        winGrp.rotation.y = Math.PI;
      } else if (side === 'east') {
        winGrp.position.set(wallOffset, y, offset);
        winGrp.rotation.y = Math.PI / 2;
      } else {
        winGrp.position.set(wallOffset, y, offset);
        winGrp.rotation.y = -Math.PI / 2;
      }
      parent.add(winGrp);
    }
  };

  // Helper: Stairs with handrails
  const addStairs = (
    parent: THREE.Group,
    x: number,
    z: number,
    width: number,
    steps: number,
    topY: number,
    dir: 'front' | 'east' | 'west',
  ) => {
    const stairGrp = new THREE.Group();
    stairGrp.position.set(x, 0, z);
    if (dir === 'east') stairGrp.rotation.y = Math.PI / 2;
    if (dir === 'west') stairGrp.rotation.y = -Math.PI / 2;

    const stepH = topY / steps;
    for (let s = 0; s < steps; s++) {
      const step = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width, stepH, 0.42)),
        s % 2 === 0 ? mats.plazaTile : mats.wallWhite,
      );
      step.position.set(0, topY - stepH * (s + 0.5), s * 0.38);
      stairGrp.add(step);
    }
    [-width / 2 - 0.08, width / 2 + 0.08].forEach((rx) => {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.55, steps * 0.42)), mats.chromeMetal);
      rail.position.set(rx, topY * 0.6 + 0.28, (steps - 1) * 0.19);
      rail.rotation.x = 0.24;
      stairGrp.add(rail);
    });
    parent.add(stairGrp);
  };

  // Helper: Roof Ridge Cap
  const addRidgeCap = (parent: THREE.Group, length: number, y: number, rotateY = 0, mat: THREE.Material = mats.blueTrim) => {
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.22, length)), mat);
    cap.position.y = y;
    cap.rotation.y = rotateY;
    parent.add(cap);
  };

  // =========================================================================
  // 1. OUTER TERRAIN & CAMPUS GROUNDS
  // =========================================================================
  const outerGeo = trackGeo(new THREE.PlaneGeometry(340, 340, 32, 32));
  outerGeo.rotateX(-Math.PI / 2);
  const posAttr = outerGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const distFromCampus = Math.max(Math.abs(vx) - 54, Math.abs(vz) - 52, 0);
    if (distFromCampus > 0) {
      const hill =
        Math.sin(vx * 0.05) * Math.cos(vz * 0.05) * Math.min(distFromCampus * 0.08, 3.6);
      posAttr.setY(i, Math.max(-0.08, hill - 0.05));
    } else {
      posAttr.setY(i, -0.05);
    }
  }
  outerGeo.computeVertexNormals();
  const outerGround = new THREE.Mesh(outerGeo, mats.outerTerrain);
  outerGround.receiveShadow = true;
  root.add(outerGround);

  const campusBaseGeo = trackGeo(new THREE.BoxGeometry(102, 0.1, 98));
  const campusBase = new THREE.Mesh(campusBaseGeo, mats.outerTerrain);
  campusBase.position.set(0, -0.05, -6);
  campusBase.receiveShadow = true;
  root.add(campusBase);

  // =========================================================================
  // 2. ROADS, DRIVEWAYS & COURTYARDS
  // =========================================================================
  const frontRoadGroup = new THREE.Group();
  const roadAngle = -0.15;
  const roadGeo = trackGeo(new THREE.BoxGeometry(130, 0.12, 7.8));
  const roadMesh = new THREE.Mesh(roadGeo, mats.roadAsphalt);
  roadMesh.position.set(0, 0.04, 32);
  roadMesh.rotation.y = roadAngle;
  roadMesh.receiveShadow = true;
  frontRoadGroup.add(roadMesh);
  tagClickable(frontRoadGroup, 'front-road');
  roadMesh.castShadow = false;
  root.add(frontRoadGroup);

  const leftDrive = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.08, 42)), mats.drivewayTan);
  leftDrive.position.set(-24.5, 0.04, 9);
  leftDrive.receiveShadow = true;
  root.add(leftDrive);

  const rightDrive = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.08, 46)), mats.drivewayTan);
  rightDrive.position.set(18.5, 0.04, 12);
  rightDrive.receiveShadow = true;
  root.add(rightDrive);

  // Connecting path east from driveway to Lower Primary & Restroom
  const eastWalkway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, 0.07, 4.4)), mats.drivewayTan);
  eastWalkway.position.set(23.5, 0.035, -11.5);
  eastWalkway.receiveShadow = true;
  root.add(eastWalkway);

  const avenue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(51, 0.08, 6.4)), mats.asphaltCourtyard);
  avenue.position.set(-2.5, 0.05, -4.2);
  avenue.receiveShadow = true;
  root.add(avenue);

  // =========================================================================
  // 3. CENTRAL GRASS LAWN (สนามหญ้า)
  // =========================================================================
  const lawnGroup = new THREE.Group();
  const lawnMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 0.1, 24)), mats.grassField);
  lawnMesh.position.set(0, 0.05, 11.5);
  lawnMesh.receiveShadow = true;
  lawnGroup.add(lawnMesh);

  const curbH = 0.24;
  const curbT = 0.36;
  const curbN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34.7, curbH, curbT)), mats.wallWhite);
  curbN.position.set(0, curbH / 2, -0.5);
  const curbS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34.7, curbH, curbT)), mats.wallWhite);
  curbS.position.set(0, curbH / 2, 23.5);
  const curbW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(curbT, curbH, 24)), mats.wallWhite);
  curbW.position.set(-17.15, curbH / 2, 11.5);
  const curbE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(curbT, curbH, 24)), mats.wallWhite);
  curbE.position.set(17.15, curbH / 2, 11.5);
  lawnGroup.add(curbN, curbS, curbW, curbE);

  tagClickable(lawnGroup, 'lawn');
  lawnMesh.castShadow = false;
  root.add(lawnGroup);

  // =========================================================================
  // 4. FRONT FENCE, GATES & SCHOOL SIGNBOARD
  // =========================================================================
  const buildGate = (x: number, z: number, rotY: number, locationId: string, isEntrance: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const pillarGeo = trackGeo(new THREE.BoxGeometry(1.0, 3.2, 1.0));
    const trimGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.45, 1.12));
    const capGeo = trackGeo(new THREE.BoxGeometry(1.3, 0.32, 1.3));
    const globeGeo = trackGeo(new THREE.SphereGeometry(0.32, 10, 8));

    [-3.1, 3.1].forEach((px) => {
      const pillar = new THREE.Mesh(pillarGeo, mats.wallWhite);
      pillar.position.set(px, 1.6, 0);
      const baseTrim = new THREE.Mesh(trimGeo, mats.wallDadoBlue);
      baseTrim.position.set(px, 0.225, 0);
      const cap = new THREE.Mesh(capGeo, mats.blueTrim);
      cap.position.set(px, 3.3, 0);
      const globe = new THREE.Mesh(globeGeo, mats.lampBulbGlow);
      globe.position.set(px, 3.72, 0);
      g.add(pillar, baseTrim, cap, globe);
    });

    const wingGeo = trackGeo(new THREE.BoxGeometry(2.3, 1.5, 0.14));
    const leftWing = new THREE.Mesh(wingGeo, mats.darkTrim);
    leftWing.position.set(-2.9, 0.95, -1.15);
    leftWing.rotation.y = Math.PI * 0.42;
    const rightWing = new THREE.Mesh(wingGeo, mats.darkTrim);
    rightWing.position.set(2.9, 0.95, -1.15);
    rightWing.rotation.y = -Math.PI * 0.42;
    g.add(leftWing, rightWing);

    if (isEntrance) {
      const archBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.4, 0.55, 0.55)), mats.blueTrim);
      archBeam.position.set(0, 3.35, 0);
      const archCrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.35, 0.62)), mats.goldTrim);
      archCrest.position.set(0, 3.75, 0);
      g.add(archBeam, archCrest);
    }

    tagClickable(g, locationId);
    root.add(g);
  };

  buildGate(-24.5, 27.6, roadAngle, 'school-sign', true);
  buildGate(18.5, 34.0, roadAngle, 'exit-gate', false);

  const buildFenceSpan = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(-dz, dx);
    const span = new THREE.Group();
    span.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    span.rotation.y = angle;

    const wallBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.55, 0.28)), mats.wallWhite);
    wallBase.position.y = 0.275;
    wallBase.castShadow = true;
    wallBase.receiveShadow = true;
    span.add(wallBase);

    const railTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.16, 0.2)), mats.blueTrim);
    railTop.position.y = 1.15;
    span.add(railTop);

    const count = Math.max(2, Math.floor(len / 3.2));
    const postGeo = trackGeo(new THREE.BoxGeometry(0.32, 1.35, 0.36));
    for (let i = 0; i <= count; i++) {
      const px = -len / 2 + (len / count) * i;
      const post = new THREE.Mesh(postGeo, mats.wallWhite);
      post.position.set(px, 0.675, 0);
      post.castShadow = true;
      span.add(post);
    }
    root.add(span);
  };

  buildFenceSpan(-42, 25.0, -28.2, 27.0);
  buildFenceSpan(-20.8, 28.2, 14.8, 33.4);

  const signGroup = new THREE.Group();
  signGroup.position.set(-15.8, 0, 27.6);
  signGroup.rotation.y = roadAngle;

  const signBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.7, 1.1)), mats.wallWhite);
  signBase.position.y = 0.35;
  const signPlinthLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 2.5, 0.7)), mats.woodWarm);
  signPlinthLeft.position.set(-2.7, 1.45, 0);
  const signPlinthRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 2.5, 0.7)), mats.woodWarm);
  signPlinthRight.position.set(2.7, 1.45, 0);

  const boardFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 2.7, 0.35)), mats.goldTrim);
  boardFrame.position.set(0, 2.25, 0);
  const boardFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.5, 2.45)), mats.schoolSignFace);
  boardFront.position.set(0, 2.25, 0.19);
  const boardBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.5, 2.45)), mats.schoolSignFace);
  boardBack.position.set(0, 2.25, -0.19);
  boardBack.rotation.y = Math.PI;

  const planter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.38, 0.68)), mats.flowerRed);
  planter.position.set(0, 0.85, 0.4);

  signGroup.add(signBase, signPlinthLeft, signPlinthRight, boardFrame, boardFront, boardBack, planter);
  tagClickable(signGroup, 'school-sign');
  root.add(signGroup);

  // =========================================================================
  // 5. FLAGPOLE PLAZA & WAVING THAI FLAG
  // =========================================================================
  const flagPlazaGroup = new THREE.Group();
  flagPlazaGroup.position.set(0, 0, -10.5);

  const terrace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, 0.45, 7.6)), mats.plazaTile);
  terrace.position.set(0, 0.225, 0);
  const terraceRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.14, 7.8)), mats.wallWhite);
  terraceRim.position.set(0, 0.42, 0);
  flagPlazaGroup.add(terrace, terraceRim);

  addStairs(flagPlazaGroup, 0, 4.0, 5.2, 3, 0.45, 'front');

  const pedBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.4, 0.45, 16)), mats.wallWhite);
  pedBase.position.set(0, 0.68, 0.5);
  const pedRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.7, 0.42, 14)), mats.grassField);
  pedRing.position.set(0, 0.98, 0.5);
  const pedCenter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.78, 0.65, 12)), mats.goldTrim);
  pedCenter.position.set(0, 1.18, 0.5);
  flagPlazaGroup.add(pedBase, pedRing, pedCenter);

  const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.15, 9.2, 10)), mats.chromeMetal);
  pole.position.set(0, 5.8, 0.5);
  const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.25, 10, 8)), mats.goldTrim);
  finial.position.set(0, 10.5, 0.5);
  flagPlazaGroup.add(pole, finial);

  const flagGeo = trackGeo(new THREE.PlaneGeometry(2.7, 1.7, 12, 6));
  flagGeo.translate(1.35, 0, 0);
  const flagBasePos = new Float32Array(flagGeo.attributes.position.array);
  const flagMesh = new THREE.Mesh(flagGeo, mats.thaiFlag);
  flagMesh.position.set(0.08, 9.45, 0.5);
  flagPlazaGroup.add(flagMesh);

  tagClickable(flagPlazaGroup, 'flagpole');
  root.add(flagPlazaGroup);

  // =========================================================================
  // 6. CENTRAL BUILDINGS ROW: OFFICE, CANTEEN, KINDERGARTEN
  // =========================================================================

  // --- 6A. OFFICE BUILDING (อาคารสำนักงาน) at (0, 0, -19.5) ---
  const officeGroup = new THREE.Group();
  officeGroup.position.set(0, 0, -19.5);

  const offPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20.8, 0.55, 8.6)), mats.wallCream);
  offPlinth.position.y = 0.275;
  const offBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.4, 3.6, 6.4)), mats.wallWhite);
  offBody.position.y = 2.35;
  // Lower royal-blue dado wainscoting band around office walls
  const offDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.52, 0.95, 6.52)), mats.wallDadoBlue);
  offDado.position.y = 1.02;
  const offFascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(21.8, 0.36, 9.2)), mats.blueTrim);
  offFascia.position.y = 4.25;

  const offRoof = new THREE.Mesh(
    trackGeo(createHippedRoofGeo(9.4, 22.4, 3.0, 0.66)),
    mats.roofBlue,
  );
  offRoof.rotation.y = Math.PI / 2;
  offRoof.position.y = 4.35;
  addRidgeCap(officeGroup, 14.8, 7.36, Math.PI / 2, mats.blueTrim);

  // Projecting front entrance portico with ornate Thai gable & royal crest
  const porticoFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.55, 2.2)), mats.plazaTile);
  porticoFloor.position.set(0, 0.275, 4.9);
  addStairs(officeGroup, 0, 6.1, 3.4, 3, 0.55, 'front');

  const porticoRoof = new THREE.Mesh(trackGeo(createGableRoofGeo(5.4, 3.2, 1.9)), mats.roofBlue);
  porticoRoof.position.set(0, 4.25, 4.2);
  const porticoPediment = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.3, 2.5)), mats.wallWhite);
  porticoPediment.position.set(0, 4.2, 4.1);
  const emblem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.16, 12)), mats.goldTrim);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 5.08, 5.82);

  // Veranda columns with blue pedestal bases
  const colGeo = trackGeo(new THREE.BoxGeometry(0.34, 3.6, 0.34));
  const colBaseGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.75, 0.48));
  [-8.6, -5.6, -2.3, 2.3, 5.6, 8.6].forEach((cx) => {
    const col = new THREE.Mesh(colGeo, mats.wallWhite);
    col.position.set(cx, 2.35, 3.95);
    const cBase = new THREE.Mesh(colBaseGeo, mats.wallDadoBlue);
    cBase.position.set(cx, 0.92, 3.95);
    officeGroup.add(col, cBase);
  });

  // Veranda front railing (left & right wings)
  [-6.0, 6.0].forEach((rx) => {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.7, 0.14)), mats.blueTrim);
    rail.position.set(rx, 0.92, 3.95);
    officeGroup.add(rail);
  });

  // Double Teak Entrance Doors with transom glass
  const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 2.65, 0.16)), mats.goldTrim);
  doorFrame.position.set(0, 1.85, 3.22);
  const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.4, 0.2)), mats.woodWarm);
  door.position.set(0, 1.75, 3.24);

  // Detailed multi-pane windows front & back
  addDetailedWindowRow(officeGroup, 3, 2.3, 2.42, 3.24, 'front', 1.35, 1.15, mats.windowGlow, mats.blueTrim, true);
  officeGroup.children.slice(-3).forEach((m) => (m.position.x -= 5.8));
  addDetailedWindowRow(officeGroup, 3, 2.3, 2.42, 3.24, 'front', 1.35, 1.15, mats.windowGlow, mats.blueTrim, true);
  officeGroup.children.slice(-3).forEach((m) => (m.position.x += 5.8));
  addDetailedWindowRow(officeGroup, 6, 2.8, 2.42, -3.24, 'back', 1.4, 1.15, mats.windowGlow, mats.blueTrim, true);

  const offLight = new THREE.PointLight(0xffb84d, 0, 19, 1.5);
  offLight.position.set(0, 3.3, 4.6);
  interiorLights.push(offLight);

  officeGroup.add(
    offPlinth,
    offBody,
    offDado,
    offFascia,
    offRoof,
    porticoFloor,
    porticoRoof,
    porticoPediment,
    emblem,
    doorFrame,
    door,
    offLight,
  );
  tagClickable(officeGroup, 'office');
  root.add(officeGroup);

  // --- 6B. CANTEEN (โรงอาหาร) at (-21, 0, -19.5) ---
  const canteenGroup = new THREE.Group();
  canteenGroup.position.set(-21, 0, -19.5);

  const canSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.8, 0.45, 8.2)), mats.plazaTile);
  canSlab.position.y = 0.225;
  addStairs(canteenGroup, 0, 4.3, 4.2, 2, 0.45, 'front');

  const canBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.6, 2.8, 0.35)), mats.wallWhite);
  canBackWall.position.set(0, 1.85, -3.3);
  const canBackDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.7, 1.05, 0.42)), mats.wallDadoTeal);
  canBackDado.position.set(0, 0.97, -3.3);

  // Food counter + colorful menu banner
  const canCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.0, 1.1, 0.95)), mats.wallDadoTeal);
  canCounter.position.set(0, 0.98, -2.5);
  const canCounterTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 0.12, 1.1)), mats.chromeMetal);
  canCounterTop.position.set(0, 1.56, -2.5);
  const menuBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.65, 0.1)), mats.sunnyYellow);
  menuBoard.position.set(0, 3.1, -3.05);

  // Structural columns + Steel ceiling trusses
  [-6.8, -3.4, 0, 3.4, 6.8].forEach((cx) => {
    [-3.3, 3.3].forEach((cz) => {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 3.6, 0.34)), mats.wallWhite);
      post.position.set(cx, 2.15, cz);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.75, 0.46)), mats.wallDadoBlue);
      base.position.set(cx, 0.82, cz);
      canteenGroup.add(post, base);
    });
    const truss = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.22, 6.6)), mats.darkTrim);
    truss.position.set(cx, 3.75, 0);
    canteenGroup.add(truss);
  });

  // Colorful low-poly dining tables & benches
  const tableColors = [mats.roofSkyBlue, mats.sunnyYellow, mats.coralAccent];
  const tableGeo = trackGeo(new THREE.BoxGeometry(2.3, 0.14, 1.0));
  const benchGeo = trackGeo(new THREE.BoxGeometry(2.3, 0.12, 0.35));
  [-4.2, 0, 4.2].forEach((tx, idx) => {
    [0.2, 2.0].forEach((tz) => {
      const table = new THREE.Mesh(tableGeo, tableColors[idx % tableColors.length]);
      table.position.set(tx, 1.05, tz);
      const b1 = new THREE.Mesh(benchGeo, mats.wallCream);
      b1.position.set(tx, 0.68, tz - 0.7);
      const b2 = new THREE.Mesh(benchGeo, mats.wallCream);
      b2.position.set(tx, 0.68, tz + 0.7);
      canteenGroup.add(table, b1, b2);
    });
  });

  const canRoof = new THREE.Mesh(trackGeo(createGableRoofGeo(9.0, 16.8, 2.5)), mats.roofBlue);
  canRoof.rotation.y = Math.PI / 2;
  canRoof.position.y = 3.92;
  const canFascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.8, 0.34, 9.0)), mats.blueTrim);
  canFascia.position.y = 3.88;
  addRidgeCap(canteenGroup, 16.9, 6.45, Math.PI / 2, mats.blueTrim);

  [-4.5, 0, 4.5].forEach((lx) => {
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 6)), mats.lampBulbGlow);
    bulb.position.set(lx, 3.6, 0.8);
    canteenGroup.add(bulb);
  });

  const canLight = new THREE.PointLight(0xffc966, 0, 19, 1.5);
  canLight.position.set(0, 3.35, 0.6);
  interiorLights.push(canLight);

  canteenGroup.add(
    canSlab,
    canBackWall,
    canBackDado,
    canCounter,
    canCounterTop,
    menuBoard,
    canRoof,
    canFascia,
    canLight,
  );
  tagClickable(canteenGroup, 'canteen');
  root.add(canteenGroup);

  // --- 6C. KINDERGARTEN (อาคารอนุบาล หลังคาสีฟ้า) at (19.5, 0, -19.5) ---
  const kinderGroup = new THREE.Group();
  kinderGroup.position.set(19.5, 0, -19.5);

  const kinPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 0.45, 7.4)), mats.wallCream);
  kinPlinth.position.y = 0.225;
  const kinBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.2, 3.25, 5.8)), mats.wallWhite);
  kinBody.position.y = 2.05;
  // Cheerful Sunny-Yellow Lower Wall Dado
  const kinDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.32, 0.85, 5.92)), mats.sunnyYellow);
  kinDado.position.y = 0.87;

  // Vivid Sky-Blue Hipped Roof with white ridge cap
  const kinRoof = new THREE.Mesh(
    trackGeo(createHippedRoofGeo(7.8, 12.2, 2.6, 0.55)),
    mats.roofSkyBlue,
  );
  kinRoof.rotation.y = Math.PI / 2;
  kinRoof.position.y = 3.72;
  const kinFascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.32, 7.6)), mats.pastelPinkTrim);
  kinFascia.position.y = 3.65;
  addRidgeCap(kinderGroup, 6.8, 6.32, Math.PI / 2, mats.wallWhite);

  // Cute front porch & door canopy
  const kinPorch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.4, 1.5)), mats.pastelPinkTrim);
  kinPorch.position.set(0, 0.25, 3.85);
  addStairs(kinderGroup, 0, 4.75, 2.4, 2, 0.45, 'front');
  const kinDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 2.15, 0.16)), mats.roofSkyBlue);
  kinDoor.position.set(0, 1.52, 2.94);
  const kinPorchRoof = new THREE.Mesh(trackGeo(createGableRoofGeo(3.4, 1.8, 1.1)), mats.roofSkyBlue);
  kinPorchRoof.position.set(0, 3.45, 3.6);

  addDetailedWindowRow(kinderGroup, 2, 6.2, 2.18, 2.94, 'front', 1.45, 1.1, mats.windowGlow, mats.pastelPinkTrim, true);
  addDetailedWindowRow(kinderGroup, 3, 3.0, 2.18, -2.94, 'back', 1.3, 1.1, mats.windowGlow, mats.pastelPinkTrim, true);

  // Cute Playground next to Kindergarten (Slide + Swing Set!)
  const slideBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.45, 1.3)), mats.sunnyYellow);
  slideBase.position.set(6.8, 0.725, 2.8);
  const slideRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.1, 0.85, 4)), mats.coralAccent);
  slideRoof.rotation.y = Math.PI / 4;
  slideRoof.position.set(6.8, 2.25, 2.8);
  const slideChute = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.16, 2.5)), mats.pastelPinkTrim);
  slideChute.position.set(6.8, 0.76, 4.2);
  slideChute.rotation.x = 0.52;

  // Swing Set beside slide
  const swingFrameL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 6)), mats.coralAccent);
  swingFrameL.position.set(6.0, 1.15, -0.4);
  const swingFrameR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 6)), mats.coralAccent);
  swingFrameR.position.set(8.2, 1.15, -0.4);
  const swingTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.12, 0.12)), mats.sunnyYellow);
  swingTop.position.set(7.1, 2.3, -0.4);
  const swingSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.08, 0.35)), mats.roofSkyBlue);
  swingSeat.position.set(7.1, 0.6, -0.4);

  const kinLight = new THREE.PointLight(0xffcb77, 0, 16, 1.5);
  kinLight.position.set(0, 2.9, 3.6);
  interiorLights.push(kinLight);

  kinderGroup.add(
    kinPlinth,
    kinBody,
    kinDado,
    kinRoof,
    kinFascia,
    kinPorch,
    kinDoor,
    kinPorchRoof,
    slideBase,
    slideRoof,
    slideChute,
    swingFrameL,
    swingFrameR,
    swingTop,
    swingSeat,
    kinLight,
  );
  tagClickable(kinderGroup, 'kindergarten');
  root.add(kinderGroup);

  // =========================================================================
  // 7. LEFT ZONE: UPPER PRIMARY BUILDING (อาคารเรียน ป.ปลาย) at (-34, 0, 6)
  // =========================================================================
  const upperGroup = new THREE.Group();
  upperGroup.position.set(-34, 0, 6);

  const upPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, 0.55, 27.8)), mats.wallCream);
  upPlinth.position.y = 0.275;
  const upBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 3.9, 26.2)), mats.wallWhite);
  upBody.position.set(-0.3, 2.5, 0);
  const upDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.32, 0.95, 26.32)), mats.wallDadoBlue);
  upDado.position.set(-0.3, 1.02, 0);

  const upRoof = new THREE.Mesh(trackGeo(createGableRoofGeo(9.4, 28.8, 2.8)), mats.roofBlue);
  upRoof.position.set(0, 4.55, 0);
  const upFascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.36, 28.6)), mats.blueTrim);
  upFascia.position.y = 4.5;
  addRidgeCap(upperGroup, 29.0, 7.36, 0, mats.blueTrim);

  // Stairs along the east corridor
  addStairs(upperGroup, 4.35, -8.5, 2.4, 3, 0.55, 'east');
  addStairs(upperGroup, 4.35, 8.5, 2.4, 3, 0.55, 'east');

  // East-facing corridor columns + base blocks + railing
  for (let i = -3; i <= 3; i++) {
    const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 4.0, 0.32)), mats.wallWhite);
    col.position.set(3.6, 2.55, i * 4.0);
    const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.8, 0.45)), mats.wallDadoBlue);
    cBase.position.set(3.6, 0.95, i * 4.0);
    upperGroup.add(col, cBase);
  }
  const upRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.72, 26.0)), mats.blueTrim);
  upRail.position.set(3.6, 0.9, 0);
  upperGroup.add(upRail);

  // Classroom doors along east wall
  [-8.0, 0, 8.0].forEach((dz) => {
    const cDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.25, 1.25)), mats.woodWarm);
    cDoor.position.set(2.85, 1.68, dz);
    upperGroup.add(cDoor);
  });

  addDetailedWindowRow(upperGroup, 8, 3.0, 2.58, 2.84, 'east', 1.35, 1.15, mats.windowGlow, mats.blueTrim, true);
  addDetailedWindowRow(upperGroup, 8, 3.0, 2.58, -3.44, 'west', 1.35, 1.15, mats.windowGlow, mats.blueTrim, true);

  const upLight1 = new THREE.PointLight(0xffb84d, 0, 19, 1.5);
  upLight1.position.set(3.6, 3.4, -6);
  const upLight2 = new THREE.PointLight(0xffb84d, 0, 19, 1.5);
  upLight2.position.set(3.6, 3.4, 6);
  interiorLights.push(upLight1, upLight2);

  upperGroup.add(upPlinth, upBody, upDado, upRoof, upFascia, upLight1, upLight2);
  tagClickable(upperGroup, 'upper-primary');
  root.add(upperGroup);

  // =========================================================================
  // 8. BACK ZONE: OLD BOXING GYM, LOWER PRIMARY, AND RESTROOMS
  // =========================================================================

  // --- 8A. OLD BOXING GYM (โรงมวย (เก่า)) at (3, 0, -33) ---
  const boxingGroup = new THREE.Group();
  boxingGroup.position.set(3, 0, -33);

  const boxSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.0, 0.4, 9.8)), mats.asphaltCourtyard);
  boxSlab.position.y = 0.2;
  const boxWallLow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 0.9, 9.0)), mats.wallWhite);
  boxWallLow.position.y = 0.85;

  [-6.2, -2.1, 2.1, 6.2].forEach((px) => {
    [-4.2, 4.2].forEach((pz) => {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 4.2, 0.3)), mats.darkTrim);
      post.position.set(px, 2.3, pz);
      boxingGroup.add(post);
    });
    const truss = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.24, 8.6)), mats.darkTrim);
    truss.position.set(px, 4.25, 0);
    boxingGroup.add(truss);
  });

  const boxRoof = new THREE.Mesh(
    trackGeo(createGableRoofGeo(10.8, 15.0, 2.5)),
    mats.roofMetalSilver,
  );
  boxRoof.rotation.y = Math.PI / 2;
  boxRoof.position.y = 4.38;
  addRidgeCap(boxingGroup, 15.2, 6.88, Math.PI / 2, mats.darkTrim);

  // Boxing Ring inside with steps and corner pads!
  const ringPlatform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.78, 5.8)), mats.darkTrim);
  ringPlatform.position.set(0, 0.74, 0);
  const ringMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.14, 5.2)), mats.boxingCanvas);
  ringMat.position.set(0, 1.18, 0);
  addStairs(boxingGroup, 0, 3.05, 1.3, 2, 0.95, 'front');

  const cornerColors = [mats.ropeRed, mats.wallWhite, mats.ropeBlue, mats.wallWhite];
  const corners: [number, number][] = [
    [-2.4, -2.4],
    [2.4, -2.4],
    [2.4, 2.4],
    [-2.4, 2.4],
  ];
  corners.forEach(([cx, cz], idx) => {
    const cPost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 8)),
      cornerColors[idx],
    );
    cPost.position.set(cx, 1.9, cz);
    boxingGroup.add(cPost);
  });

  [1.48, 1.88, 2.28].forEach((ry, tier) => {
    const rMat = tier === 0 ? mats.ropeBlue : tier === 1 ? mats.wallWhite : mats.ropeRed;
    const rN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.06, 0.06)), rMat);
    rN.position.set(0, ry, -2.4);
    const rS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.06, 0.06)), rMat);
    rS.position.set(0, ry, 2.4);
    const rW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 4.8)), rMat);
    rW.position.set(-2.4, ry, 0);
    const rE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 4.8)), rMat);
    rE.position.set(2.4, ry, 0);
    boxingGroup.add(rN, rS, rW, rE);
  });

  const boxLight = new THREE.PointLight(0xffe082, 0, 18, 1.5);
  boxLight.position.set(0, 3.9, 0);
  interiorLights.push(boxLight);

  boxingGroup.add(boxSlab, boxWallLow, boxRoof, ringPlatform, ringMat, boxLight);
  tagClickable(boxingGroup, 'boxing-gym');
  root.add(boxingGroup);

  // --- 8B. LOWER PRIMARY BUILDING (อาคารเรียน ป.ต้น) at (31, 0, -32) ---
  const lowerGroup = new THREE.Group();
  lowerGroup.position.set(31, 0, -32);

  const lowPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.55, 22.6)), mats.wallCream);
  lowPlinth.position.y = 0.275;
  const lowBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, 3.6, 21.0)), mats.wallWhite);
  lowBody.position.set(0.3, 2.35, 0);
  const lowDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.12, 0.9, 21.12)), mats.wallDadoBlue);
  lowDado.position.set(0.3, 1.0, 0);

  const lowRoof = new THREE.Mesh(trackGeo(createGableRoofGeo(9.2, 23.6, 2.6)), mats.roofBlue);
  lowRoof.position.set(0, 4.25, 0);
  const lowFascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.0, 0.34, 23.4)), mats.blueTrim);
  lowFascia.position.y = 4.2;
  addRidgeCap(lowerGroup, 23.8, 6.86, 0, mats.blueTrim);

  addStairs(lowerGroup, -4.3, -6.0, 2.2, 3, 0.55, 'west');
  addStairs(lowerGroup, -4.3, 6.0, 2.2, 3, 0.55, 'west');

  for (let i = -3; i <= 3; i++) {
    const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 3.7, 0.3)), mats.wallWhite);
    col.position.set(-3.45, 2.38, i * 3.2);
    const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.75, 0.42)), mats.wallDadoBlue);
    cBase.position.set(-3.45, 0.92, i * 3.2);
    lowerGroup.add(col, cBase);
  }
  const lowRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.68, 21.0)), mats.blueTrim);
  lowRail.position.set(-3.45, 0.88, 0);
  lowerGroup.add(lowRail);

  [-6.0, 0, 6.0].forEach((dz) => {
    const cDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.15, 1.2)), mats.woodWarm);
    cDoor.position.set(-2.74, 1.62, dz);
    lowerGroup.add(cDoor);
  });

  addDetailedWindowRow(lowerGroup, 6, 3.0, 2.42, -2.74, 'west', 1.35, 1.15, mats.windowGlow, mats.blueTrim, true);
  addDetailedWindowRow(lowerGroup, 6, 3.0, 2.42, 3.34, 'east', 1.35, 1.15, mats.windowGlow, mats.blueTrim, true);

  const lowLight = new THREE.PointLight(0xffb84d, 0, 19, 1.5);
  lowLight.position.set(-3.4, 3.3, 0);
  interiorLights.push(lowLight);

  lowerGroup.add(lowPlinth, lowBody, lowDado, lowRoof, lowFascia, lowLight);
  tagClickable(lowerGroup, 'lower-primary');
  root.add(lowerGroup);

  // --- 8C. RESTROOM BUILDING (ห้องน้ำนักเรียน) south of อาคารเรียน ป.ต้น at (32.5, 0, -11.5) ---
  const restroomGroup = new THREE.Group();
  restroomGroup.position.set(32.5, 0, -11.5);

  const restPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.4, 10.8)), mats.wallCream);
  restPlinth.position.y = 0.2;
  const restWalkway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.16, 10.8)), mats.plazaTile);
  restWalkway.position.set(-3.7, 0.08, 0);
  const restBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 2.85, 9.6)), mats.wallWhite);
  restBody.position.set(0.2, 1.82, 0);
  const restDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.92, 0.85, 9.72)), mats.wallDadoTeal);
  restDado.position.set(0.2, 0.82, 0);

  const restRoof = new THREE.Mesh(
    trackGeo(createGableRoofGeo(6.6, 11.2, 1.7)),
    mats.roofMetalSilver,
  );
  restRoof.position.set(0.1, 3.28, 0);
  const restFascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.26, 11.0)), mats.blueTrim);
  restFascia.position.set(0.1, 3.22, 0);
  addRidgeCap(restroomGroup, 11.3, 4.98, 0, mats.blueTrim);

  // Male (vivid sky blue) and Female (vivid pink) doorway frames & privacy wall
  const maleDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.05, 1.3)), mats.roofSkyBlue);
  maleDoor.position.set(-2.22, 1.42, -2.4);
  const femaleDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.05, 1.3)), mats.pastelPinkTrim);
  femaleDoor.position.set(-2.22, 1.42, 2.4);

  const restScreen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 2.15, 7.2)), mats.wallCream);
  restScreen.position.set(-3.05, 1.4, 0);
  const restSinkCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.85, 3.4)), mats.wallDadoTeal);
  restSinkCounter.position.set(-3.45, 0.82, 0);
  const restMirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.75, 2.8)), mats.chromeMetal);
  restMirror.position.set(-3.2, 1.72, 0);

  addDetailedWindowRow(restroomGroup, 4, 2.0, 2.68, -2.22, 'west', 1.15, 0.48, mats.windowGlow, mats.blueTrim, false);
  addDetailedWindowRow(restroomGroup, 4, 2.0, 2.68, 2.62, 'east', 1.15, 0.48, mats.windowGlow, mats.blueTrim, false);

  const restLight = new THREE.PointLight(0xffcb77, 0, 15, 1.5);
  restLight.position.set(-3.0, 2.75, 0);
  interiorLights.push(restLight);

  restroomGroup.add(
    restPlinth,
    restWalkway,
    restBody,
    restDado,
    restRoof,
    restFascia,
    maleDoor,
    femaleDoor,
    restScreen,
    restSinkCounter,
    restMirror,
    restLight,
  );
  tagClickable(restroomGroup, 'restroom');
  root.add(restroomGroup);

  // --- 8D. VOLLEYBALL COURT (สนามวอลเลย์บอล) North-South between Boxing Gym & Lower Primary ---
  const vbGroup = new THREE.Group();
  vbGroup.position.set(18.2, 0, -33.5);
  vbGroup.rotation.y = Math.PI / 2;

  // Concrete base slab & painted court top (offset >= 0.02 to prevent Z-fighting)
  const vbBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.6, 0.14, 7.6)), mats.wallWhite);
  vbBase.position.y = 0.07;
  const vbSurface = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 0.06, 7.2)), mats.volleyballCourt);
  vbSurface.position.y = 0.15;

  // Net poles & volleyball net
  [-3.3, 3.3].forEach((pz) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 2.55, 8)), mats.blueTrim);
    pole.position.set(0, 1.42, pz);
    vbGroup.add(pole);

    // Red-white antennas at net edges
    const ant = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6)), mats.coralAccent);
    ant.position.set(0, 2.6, pz > 0 ? 3.0 : -3.0);
    vbGroup.add(ant);
  });

  const vbNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.4, 1.05)), mats.volleyballNet);
  vbNet.rotation.y = Math.PI / 2;
  vbNet.position.set(0, 2.05, 0);

  // Referee elevated stand beside south net pole
  const refStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 1.65, 0.8)), mats.chromeMetal);
  refStand.position.set(-0.5, 0.98, 3.9);
  const refSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.12, 0.55)), mats.sunnyYellow);
  refSeat.position.set(-0.5, 1.88, 3.9);

  // Cute yellow-blue volleyball sitting on court
  const ball = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), mats.sunnyYellow);
  ball.position.set(2.2, 0.4, 0.8);

  // Sideline team benches (south side)
  [-3.2, 3.2].forEach((bx) => {
    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.42, 0.65)), mats.roofSkyBlue);
    bench.position.set(bx, 0.36, 4.35);
    vbGroup.add(bench);
  });

  // 2 Floodlight poles illuminating the volleyball court at night
  [-5.6, 5.6].forEach((lx) => {
    const fPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.8, 7)), mats.darkTrim);
    fPole.position.set(lx, 2.55, -4.1);
    const fHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.25, 0.35)), mats.lampBulbGlow);
    fHead.position.set(lx, 4.95, -3.9);
    const fLight = new THREE.PointLight(0xffe4a0, 0, 18, 1.5);
    fLight.position.set(lx, 4.6, -2.8);
    streetLights.push(fLight);
    vbGroup.add(fPole, fHead, fLight);
  });

  vbGroup.add(vbBase, vbSurface, vbNet, refStand, refSeat, ball);
  tagClickable(vbGroup, 'volleyball');
  vbSurface.castShadow = false;
  root.add(vbGroup);

  // =========================================================================
  // 9. RIGHT ZONE: WAT HUAI KHU TEMPLE (วัดห้วยคู) at (32, 0, 14)
  // =========================================================================
  const templeGroup = new THREE.Group();
  templeGroup.position.set(32, 0, 14);

  const temCourt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(21, 0.16, 22)), mats.plazaTile);
  temCourt.position.y = 0.08;
  templeGroup.add(temCourt);

  const buildTempleWall = (x: number, z: number, w: number, d: number) => {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.95, d)), mats.wallWhite);
    wall.position.set(x, 0.55, z);
    const topTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08)), mats.goldTrim);
    topTrim.position.set(x, 1.05, z);
    templeGroup.add(wall, topTrim);
  };
  buildTempleWall(0, -10.8, 20.6, 0.36);
  buildTempleWall(10.2, 0, 0.36, 21.6);
  buildTempleWall(-10.2, -5.5, 0.36, 10.5);
  buildTempleWall(-10.2, 6.5, 0.36, 8.5);
  buildTempleWall(4.5, 10.8, 11.6, 0.36);
  buildTempleWall(-6.5, 10.8, 7.2, 0.36);

  // Golden lotus-bud pillar caps around temple courtyard corners
  [
    [-10.2, -10.8],
    [10.2, -10.8],
    [-10.2, 10.8],
    [10.2, 10.8],
    [-10.2, -0.3],
    [-10.2, 2.3],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 1.45, 0.55)), mats.wallWhite);
    post.position.set(px, 0.725, pz);
    const lotus = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.6, 6)), mats.goldTrim);
    lotus.position.set(px, 1.72, pz);
    templeGroup.add(post, lotus);
  });

  // Main Ubosot
  const ubosot = new THREE.Group();
  ubosot.position.set(-0.5, 0.16, -1.0);

  const uBase1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 0.55, 14.6)), mats.wallWhite);
  uBase1.position.y = 0.275;
  const uBase2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.4, 0.55, 13.2)), mats.wallCream);
  uBase2.position.y = 0.82;
  const uBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 3.5, 10.8)), mats.wallWhite);
  uBody.position.y = 2.82;

  // Golden colonnade pillars with lotus capitals
  [-3.85, 3.85].forEach((px) => {
    for (let i = -2; i <= 2; i++) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.23, 3.55, 8)), mats.goldTrim);
      col.position.set(px, 2.85, i * 2.5);
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.18, 0.32, 8)), mats.goldTrim);
      cap.position.set(px, 4.55, i * 2.5);
      ubosot.add(col, cap);
    }
  });

  // 3-Tiered Vermilion-Orange & Gold Thai Roofs
  const tier1 = new THREE.Mesh(trackGeo(createGableRoofGeo(10.0, 13.8, 2.4)), mats.roofTempleOrange);
  tier1.position.y = 4.45;
  const tier2 = new THREE.Mesh(trackGeo(createGableRoofGeo(7.8, 11.4, 2.3)), mats.roofTempleOrange);
  tier2.position.y = 5.5;
  const tier3 = new THREE.Mesh(trackGeo(createGableRoofGeo(5.4, 8.8, 2.1)), mats.roofTempleOrange);
  tier3.position.y = 6.45;

  // Golden pediment gables (หน้าบันทอง)
  const frontGable = new THREE.Mesh(trackGeo(createGableRoofGeo(4.8, 0.3, 1.85)), mats.goldTrim);
  frontGable.position.set(0, 6.48, 4.45);
  const backGable = new THREE.Mesh(trackGeo(createGableRoofGeo(4.8, 0.3, 1.85)), mats.goldTrim);
  backGable.position.set(0, 6.48, -4.45);

  const ridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.38, 9.4)), mats.goldTrim);
  ridge.position.y = 8.6;
  [-4.45, 4.45].forEach((rz) => {
    const chofah = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.26, 1.55, 6)), mats.goldTrim);
    chofah.position.set(0, 9.25, rz);
    chofah.rotation.x = rz > 0 ? 0.35 : -0.35;
    ubosot.add(chofah);
  });

  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.2, 0.25, 0.62)),
      s % 2 === 0 ? mats.redCarpet : mats.wallWhite,
    );
    step.position.set(0, 0.95 - s * 0.25, 6.8 + s * 0.52);
    ubosot.add(step);
  }
  [-1.75, 1.75].forEach((bx) => {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.78, 2.7)), mats.goldTrim);
    rail.position.set(bx, 0.7, 7.4);
    rail.rotation.x = 0.32;
    ubosot.add(rail);
  });

  addDetailedWindowRow(ubosot, 3, 2.8, 2.85, 3.64, 'east', 1.0, 1.38, mats.templeWindowGlow, mats.goldTrim, true);
  addDetailedWindowRow(ubosot, 3, 2.8, 2.85, -3.64, 'west', 1.0, 1.38, mats.templeWindowGlow, mats.goldTrim, true);
  const frontDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 2.45, 0.18)), mats.goldTrim);
  frontDoor.position.set(0, 2.28, 5.44);

  ubosot.add(uBase1, uBase2, uBody, tier1, tier2, tier3, frontGable, backGable, ridge, frontDoor);
  templeGroup.add(ubosot);

  // Cute Golden Bell Tower / Chedi Pavilion beside Ubosot
  const bellTower = new THREE.Group();
  bellTower.position.set(7.2, 0.16, -6.5);
  const btBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.6, 2.6)), mats.wallWhite);
  btBase.position.y = 0.8;
  const btRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.0, 2.4, 4)), mats.goldTrim);
  btRoof.rotation.y = Math.PI / 4;
  btRoof.position.y = 3.2;
  const btCols = [
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ];
  btCols.forEach(([bx, bz]) => {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 1.2, 0.2)), mats.goldTrim);
    p.position.set(bx, 2.1, bz);
    bellTower.add(p);
  });
  bellTower.add(btBase, btRoof);
  templeGroup.add(bellTower);

  // 2 Cute Orange-Roofed Monk Pavilions (กุฏิ) in Southeast corner
  [-3.8, 3.8].forEach((kx) => {
    const kuti = new THREE.Group();
    kuti.position.set(kx, 0.16, 15.2);
    const kBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 2.35, 4.4)), mats.wallWhite);
    kBody.position.y = 1.175;
    const kRoof = new THREE.Mesh(
      trackGeo(createGableRoofGeo(5.8, 6.4, 1.8)),
      mats.roofTempleOrange,
    );
    kRoof.rotation.y = Math.PI / 2;
    kRoof.position.y = 2.35;
    const kWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.9, 0.14)), mats.templeWindowGlow);
    kWin.position.set(0, 1.3, -2.22);
    kuti.add(kBody, kRoof, kWin);
    templeGroup.add(kuti);
  });

  const temLight = new THREE.PointLight(0xffaa33, 0, 26, 1.4);
  temLight.position.set(-0.5, 4.8, 6.8);
  templeLights.push(temLight);
  templeGroup.add(temLight);

  tagClickable(templeGroup, 'temple');
  root.add(templeGroup);

  // =========================================================================
  // 10. STREETLAMPS ALONG FRONT ROAD & PATHWAYS
  // =========================================================================
  const buildStreetLamp = (x: number, z: number, armDirZ = -1) => {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);

    const poleMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 4.6, 7)),
      mats.darkTrim,
    );
    poleMesh.position.y = 2.3;
    poleMesh.castShadow = true;

    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 0.95)), mats.darkTrim);
    arm.position.set(0, 4.55, armDirZ * 0.42);

    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 6)), mats.lampBulbGlow);
    bulb.position.set(0, 4.38, armDirZ * 0.8);

    const pLight = new THREE.PointLight(0xffd570, 0, 18, 1.6);
    pLight.position.set(0, 4.1, armDirZ * 0.8);
    streetLights.push(pLight);

    lamp.add(poleMesh, arm, bulb, pLight);
    root.add(lamp);
  };

  [-38, -26, -12, 2, 16, 30].forEach((lx) => {
    const lz = 28.4 + (lx + 24) * 0.15;
    buildStreetLamp(lx, lz, 1);
  });
  buildStreetLamp(-21.2, 8, 1);
  buildStreetLamp(-10, -1.2, -1);
  buildStreetLamp(10, -1.2, -1);
  buildStreetLamp(21.5, 8, -1);

  // =========================================================================
  // 11. LOW-POLY TREES (InstancedMesh), PALMS & PARKED SCHOOL VAN
  // =========================================================================
  const treeCoords: [number, number, number][] = [];
  for (let i = 0; i < 18; i++) {
    treeCoords.push([-44 - (i % 3) * 4, -34 + i * 3.6, 1.0 + (i % 4) * 0.14]);
    treeCoords.push([45 + (i % 3) * 4, -34 + i * 3.8, 1.0 + ((i + 1) % 4) * 0.14]);
  }
  for (let i = 0; i < 20; i++) {
    const tx = -42 + i * 4.4;
    const tz = tx > 14 ? -47.5 - (i % 2) * 3.5 : -41 - (i % 2) * 3.5;
    treeCoords.push([tx, tz, 1.05 + (i % 3) * 0.16]);
  }
  for (let i = -7; i <= 7; i++) {
    if (Math.abs(i) <= 1) continue;
    treeCoords.push([i * 2.15, -1.1, 0.56]);
  }
  treeCoords.push([-10.5, -8.5, 0.72], [-14.0, -8.5, 0.68], [10.5, -8.5, 0.72], [14.0, -8.5, 0.68]);
  treeCoords.push([-32, -26, 1.15], [-28, -31, 1.2], [-14, -30, 1.1], [15, -43.5, 1.1], [22, -43.5, 1.1]);

  const count = treeCoords.length;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.36, 2.2, 6));
  trunkGeo.translate(0, 1.1, 0);
  const crownGeo1 = trackGeo(new THREE.DodecahedronGeometry(1.55, 0));
  crownGeo1.translate(0, 3.0, 0);
  const crownGeo2 = trackGeo(new THREE.DodecahedronGeometry(1.1, 0));
  crownGeo2.translate(0.35, 4.1, -0.2);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.trunkBrown, count);
  const crownInst1 = new THREE.InstancedMesh(crownGeo1, mats.foliageBase, count);
  const crownInst2 = new THREE.InstancedMesh(crownGeo2, mats.foliageBase, count);

  trunkInst.castShadow = !isSoftwareGl;
  crownInst1.castShadow = true;
  crownInst1.receiveShadow = true;
  crownInst2.castShadow = !isSoftwareGl;

  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color(0x22c55e),
    new THREE.Color(0x16a34a),
    new THREE.Color(0x15803d),
    new THREE.Color(0x4ade80),
    new THREE.Color(0x65a30d),
  ];

  treeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 0, tz);
    dummy.rotation.y = (idx * 1.7) % (Math.PI * 2);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    crownInst1.setMatrixAt(idx, dummy.matrix);
    crownInst2.setMatrixAt(idx, dummy.matrix);

    crownInst1.setColorAt(idx, palette[idx % palette.length]);
    crownInst2.setColorAt(idx, palette[(idx + 2) % palette.length]);
  });

  trunkInst.computeBoundingSphere();
  crownInst1.computeBoundingSphere();
  crownInst2.computeBoundingSphere();
  root.add(trunkInst, crownInst1, crownInst2);

  const buildPalmTree = (x: number, z: number, scale = 1) => {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    palm.scale.setScalar(scale);

    const pTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.25, 3.4, 6)), mats.trunkBrown);
    pTrunk.position.y = 1.7;
    pTrunk.rotation.z = 0.05;
    pTrunk.castShadow = true;
    palm.add(pTrunk);

    const frondGeo = trackGeo(new THREE.ConeGeometry(0.45, 2.2, 4));
    frondGeo.translate(0, 1.1, 0);
    frondGeo.rotateX(Math.PI / 2.6);

    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(frondGeo, mats.palmFrond);
      frond.position.set(0.08, 3.35, 0);
      frond.rotation.y = (f / 6) * Math.PI * 2;
      frond.castShadow = !isSoftwareGl;
      palm.add(frond);
    }
    root.add(palm);
  };

  for (let i = 0; i < 8; i++) {
    const px = -19 + i * 4.5;
    const pz = 25.0 + (px + 20) * 0.15;
    buildPalmTree(px, pz, 0.85 + (i % 2) * 0.15);
  }
  buildPalmTree(15.6, 5.5, 1.1);
  buildPalmTree(16.0, 14.5, 1.05);
  buildPalmTree(14.8, 25.5, 1.15);

  // Cute Parked School Songthaew/Minibus
  const vanGroup = new THREE.Group();
  vanGroup.position.set(-24.5, 0, 16);
  const vBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 1.35, 3.8)), mats.wallWhite);
  vBody.position.y = 0.95;
  const vStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.06, 0.42, 3.84)), mats.sunnyYellow);
  vStripe.position.y = 0.72;
  const vWindshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.55, 3.86)), mats.windowGlow);
  vWindshield.position.y = 1.25;
  [
    [-0.95, 0.35, -1.15],
    [0.95, 0.35, -1.15],
    [-0.95, 0.35, 1.15],
    [0.95, 0.35, 1.15],
  ].forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 10)), mats.darkTrim);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    vanGroup.add(wheel);
  });
  vanGroup.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) c.castShadow = true;
  });
  vanGroup.add(vBody, vStripe, vWindshield);
  root.add(vanGroup);

  // =========================================================================
  // 12. SKY ATMOSPHERE: CLOUDS, STARS & MOON
  // =========================================================================
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    opacity: 0.92,
  });

  const cloudPositions: [number, number, number, number][] = [
    [-38, 34, -28, 1.2],
    [12, 38, -36, 1.5],
    [42, 32, 6, 1.1],
    [-22, 36, 22, 1.3],
    [24, 35, 32, 1.0],
  ];

  cloudPositions.forEach(([cx, cy, cz, sc]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    const puffGeo = trackGeo(new THREE.DodecahedronGeometry(2.4, 1));
    [
      [0, 0, 0, 1.15],
      [-2.1, -0.35, 0.3, 0.85],
      [2.1, -0.3, -0.2, 0.9],
      [0.6, 0.7, 0.4, 0.8],
    ].forEach(([px, py, pz, ps]) => {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.setScalar(ps);
      cg.add(puff);
    });
    clouds.push(cg);
    root.add(cg);
  });

  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 137.5 * Math.PI) / 180;
    const r = 80 + (i % 45);
    const y = 32 + ((i * 29) % 58);
    starPos[i * 3] = Math.cos(theta) * r;
    starPos[i * 3 + 1] = y;
    starPos[i * 3 + 2] = Math.sin(theta) * r;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfef9c3,
    size: 0.95,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0,
  });
  const moon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.2, 16, 12)), moonMat);
  moon.position.set(-48, 52, -45);
  root.add(moon);

  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.95,
  });
  const sunDisc = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.8, 16, 12)), sunMat);
  sunDisc.position.set(42, 56, 36);
  root.add(sunDisc);

  const update = (elapsed: number, nightFactor: number) => {
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const bx = flagBasePos[i * 3];
      const by = flagBasePos[i * 3 + 1];
      const flex = Math.max(0, bx / 2.7);
      const wave =
        Math.sin(bx * 2.6 - elapsed * 4.5) * 0.18 * flex +
        Math.cos(by * 2.2 - elapsed * 3.1) * 0.05 * flex;
      fPos.setZ(i, wave);
    }
    fPos.needsUpdate = true;

    clouds.forEach((c, idx) => {
      c.position.x += 0.008 * (1 + idx * 0.15);
      if (c.position.x > 65) c.position.x = -65;
    });
    cloudMat.opacity = THREE.MathUtils.lerp(0.92, 0.16, nightFactor);

    starMat.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.9);
    moonMat.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.4, 0.95);
    sunMat.opacity = 1 - THREE.MathUtils.smoothstep(nightFactor, 0.15, 0.7);
  };

  const dispose = () => {
    geometriesToDispose.forEach((g) => g.dispose());
    cloudMat.dispose();
    starMat.dispose();
    moonMat.dispose();
    sunMat.dispose();
  };

  return {
    root,
    clickables,
    nightLights: { interiorLights, streetLights, templeLights },
    clouds,
    stars,
    moon,
    sunDisc,
    update,
    dispose,
  };
}
