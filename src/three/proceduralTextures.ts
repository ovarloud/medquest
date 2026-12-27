import * as THREE from 'three';

export interface AnatomyMaterialBank {
  shell: THREE.MeshPhysicalMaterial;
  bone: THREE.MeshStandardMaterial;
  boneCartilage: THREE.MeshStandardMaterial;
  boneDarkSocket: THREE.MeshStandardMaterial;
  disc: THREE.MeshStandardMaterial;
  tendon: THREE.MeshStandardMaterial;
  muscle: THREE.MeshPhysicalMaterial;
  heartMuscleLv: THREE.MeshPhysicalMaterial;
  heartMuscleRv: THREE.MeshPhysicalMaterial;
  heartAtriumR: THREE.MeshPhysicalMaterial;
  heartAtriumL: THREE.MeshPhysicalMaterial;
  heartInterior: THREE.MeshPhysicalMaterial;
  artery: THREE.MeshPhysicalMaterial;
  vein: THREE.MeshPhysicalMaterial;
  coronary: THREE.MeshPhysicalMaterial;
  valveLeaflet: THREE.MeshPhysicalMaterial;
  chordae: THREE.MeshStandardMaterial;
  brainFrontal: THREE.MeshPhysicalMaterial;
  brainParietal: THREE.MeshPhysicalMaterial;
  brainTemporal: THREE.MeshPhysicalMaterial;
  brainOccipital: THREE.MeshPhysicalMaterial;
  cerebellum: THREE.MeshPhysicalMaterial;
  brainstem: THREE.MeshStandardMaterial;
  nerve: THREE.MeshStandardMaterial;
  trachea: THREE.MeshPhysicalMaterial;
  lungRight: THREE.MeshPhysicalMaterial;
  lungLeft: THREE.MeshPhysicalMaterial;
  lungFissure: THREE.MeshStandardMaterial;
  diaphragm: THREE.MeshPhysicalMaterial;
  liver: THREE.MeshPhysicalMaterial;
  gallbladder: THREE.MeshPhysicalMaterial;
  stomach: THREE.MeshPhysicalMaterial;
  esophagus: THREE.MeshPhysicalMaterial;
  pancreas: THREE.MeshPhysicalMaterial;
  spleen: THREE.MeshPhysicalMaterial;
  colon: THREE.MeshPhysicalMaterial;
  smallIntestine: THREE.MeshPhysicalMaterial;
  kidney: THREE.MeshPhysicalMaterial;
  adrenal: THREE.MeshStandardMaterial;
  ureter: THREE.MeshStandardMaterial;
  bladder: THREE.MeshPhysicalMaterial;
  epicardialFat: THREE.MeshStandardMaterial;
  falciformLigament: THREE.MeshStandardMaterial;
  taeniaColi: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createBrainTextures(baseHex: string, sulcusHex: string, seed: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size);
  const [bc, bctx] = makeCanvas(size);
  const rand = seededRand(seed);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#d4d4d4';
  bctx.fillRect(0, 0, size, size);

  // Draw winding convoluted gyri ridges and dark sulci crevices
  for (let i = 0; i < 64; i++) {
    let x = rand() * size;
    let y = rand() * size;
    let angle = rand() * Math.PI * 2;
    const steps = 16 + Math.floor(rand() * 14);

    for (const [ctx, color, width] of [
      [actx, sulcusHex, 5.2],
      [bctx, '#282828', 6.0],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      let tx = x;
      let ty = y;
      let ta = angle;
      for (let s = 0; s < steps; s++) {
        ta += (rand() - 0.5) * 1.1;
        tx += Math.cos(ta) * 7.5;
        ty += Math.sin(ta) * 7.5;
        ctx.lineTo(tx, ty);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.55;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Bright gyrus highlight parallel to sulcus
    actx.beginPath();
    bctx.beginPath();
    let hx = x + 3;
    let hy = y + 3;
    let ha = angle;
    actx.moveTo(hx, hy);
    bctx.moveTo(hx, hy);
    for (let s = 0; s < steps; s++) {
      ha += (rand() - 0.5) * 0.9;
      hx += Math.cos(ha) * 7.2;
      hy += Math.sin(ha) * 7.2;
      actx.lineTo(hx, hy);
      bctx.lineTo(hx, hy);
    }
    actx.strokeStyle = '#ffffff';
    actx.globalAlpha = 0.14;
    actx.lineWidth = 4.2;
    actx.lineCap = 'round';
    actx.stroke();
    actx.globalAlpha = 1;

    bctx.strokeStyle = '#ffffff';
    bctx.globalAlpha = 0.65;
    bctx.lineWidth = 5.0;
    bctx.lineCap = 'round';
    bctx.stroke();
    bctx.globalAlpha = 1;
  }

  // Fine pia mater capillary lines
  actx.strokeStyle = '#991b1b';
  actx.lineWidth = 0.9;
  actx.globalAlpha = 0.22;
  for (let i = 0; i < 36; i++) {
    let x = rand() * size;
    let y = rand() * size;
    actx.beginPath();
    actx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 18;
      y += (rand() - 0.5) * 18;
      actx.lineTo(x, y);
    }
    actx.stroke();
  }
  actx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(ac);
  const bumpMap = new THREE.CanvasTexture(bc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

function createCerebellumTextures() {
  const size = 256;
  const [ac, actx] = makeCanvas(size);
  const [bc, bctx] = makeCanvas(size);
  const rand = seededRand(404);

  actx.fillStyle = '#c89b7e';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 5) {
    const shade = 0.8 + rand() * 0.25;
    actx.fillStyle = `rgb(${Math.round(200 * shade)}, ${Math.round(145 * shade)}, ${Math.round(115 * shade)})`;
    actx.fillRect(0, y, size, 3.2);
    actx.fillStyle = 'rgba(72, 34, 24, 0.5)';
    actx.fillRect(0, y + 3.2, size, 1.8);

    bctx.fillStyle = '#f2f2f2';
    bctx.fillRect(0, y, size, 3.0);
    bctx.fillStyle = '#252525';
    bctx.fillRect(0, y + 3.0, size, 2.0);
  }

  const map = new THREE.CanvasTexture(ac);
  const bumpMap = new THREE.CanvasTexture(bc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  bumpMap.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

function createMuscleTextures() {
  const size = 256;
  const [ac, actx] = makeCanvas(size);
  const [bc, bctx] = makeCanvas(size);
  const rand = seededRand(777);

  actx.fillStyle = '#9e2f37';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Longitudinal striated fibers
  for (let x = 0; x < size; x += 2) {
    const v = rand();
    actx.fillStyle =
      v > 0.72
        ? 'rgba(225, 165, 155, 0.24)'
        : v > 0.3
          ? 'rgba(130, 26, 36, 0.34)'
          : 'rgba(182, 54, 62, 0.3)';
    actx.fillRect(x, 0, 1.6, size);

    const b = Math.round(90 + v * 150);
    bctx.fillStyle = `rgb(${b},${b},${b})`;
    bctx.fillRect(x, 0, 1.6, size);
  }

  // Pale tendinous taper at top & bottom edges
  const grad = actx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(235, 224, 210, 0.42)');
  grad.addColorStop(0.14, 'rgba(235, 224, 210, 0)');
  grad.addColorStop(0.86, 'rgba(235, 224, 210, 0)');
  grad.addColorStop(1, 'rgba(235, 224, 210, 0.42)');
  actx.fillStyle = grad;
  actx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(ac);
  const bumpMap = new THREE.CanvasTexture(bc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

function createOrganBumpTexture(seed: number, contrast = 55) {
  const size = 256;
  const [bc, bctx] = makeCanvas(size);
  const rand = seededRand(seed);

  bctx.fillStyle = '#9a9a9a';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 9;
    const lum = Math.round(128 + (rand() - 0.5) * 2 * contrast);
    bctx.fillStyle = `rgba(${lum},${lum},${lum},0.28)`;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  return bumpMap;
}

function createLungTexture(baseHex: string, seed: number) {
  const size = 256;
  const [ac, actx] = makeCanvas(size);
  const [bc, bctx] = makeCanvas(size);
  const rand = seededRand(seed);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#b0b0b0';
  bctx.fillRect(0, 0, size, size);

  // Polygonal pulmonary lobules
  for (let i = 0; i < 110; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 10 + rand() * 14;
    const sides = 5 + Math.floor(rand() * 2);

    actx.beginPath();
    bctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + rand() * 0.25;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (s === 0) {
        actx.moveTo(px, py);
        bctx.moveTo(px, py);
      } else {
        actx.lineTo(px, py);
        bctx.lineTo(px, py);
      }
    }
    actx.closePath();
    bctx.closePath();
    actx.strokeStyle = 'rgba(72, 48, 62, 0.26)';
    actx.lineWidth = 1.4;
    actx.stroke();

    bctx.strokeStyle = '#404040';
    bctx.lineWidth = 1.8;
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(ac);
  const bumpMap = new THREE.CanvasTexture(bc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  bumpMap.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

function createBoneTextures() {
  const size = 256;
  const [ac, actx] = makeCanvas(size);
  const [bc, bctx] = makeCanvas(size);
  const rand = seededRand(909);

  actx.fillStyle = '#e7dfd1';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#a0a0a0';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const h = 14 + rand() * 34;
    actx.fillStyle = rand() > 0.5 ? 'rgba(202, 190, 170, 0.22)' : 'rgba(255, 250, 240, 0.22)';
    actx.fillRect(x, y, w, h);

    bctx.fillStyle = rand() > 0.5 ? 'rgba(80,80,80,0.2)' : 'rgba(210,210,210,0.2)';
    bctx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(ac);
  const bumpMap = new THREE.CanvasTexture(bc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

export function createAnatomyMaterials(): AnatomyMaterialBank {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const boneTex = createBoneTextures();
  trackTex(boneTex.map);
  trackTex(boneTex.bumpMap);

  const muscleTex = createMuscleTextures();
  trackTex(muscleTex.map);
  trackTex(muscleTex.bumpMap);

  const organBump = trackTex(createOrganBumpTexture(303, 55));
  const heartBump = trackTex(createOrganBumpTexture(505, 65));

  const brainF = createBrainTextures('#e5b4a7', '#7b3f36', 11);
  const brainP = createBrainTextures('#dfae9e', '#763b32', 22);
  const brainT = createBrainTextures('#d9a799', '#6f372e', 33);
  const brainO = createBrainTextures('#d4a092', '#6a332b', 44);
  for (const t of [brainF, brainP, brainT, brainO]) {
    trackTex(t.map);
    trackTex(t.bumpMap);
  }

  const cerebTex = createCerebellumTextures();
  trackTex(cerebTex.map);
  trackTex(cerebTex.bumpMap);

  const lungRTex = createLungTexture('#c9868d', 606);
  const lungLTex = createLungTexture('#c07f89', 707);
  for (const t of [lungRTex, lungLTex]) {
    trackTex(t.map);
    trackTex(t.bumpMap);
  }

  const bank: AnatomyMaterialBank = {
    shell: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#a5c8df',
        transparent: true,
        opacity: 0.14,
        roughness: 0.28,
        metalness: 0.02,
        clearcoat: 0.55,
        clearcoatRoughness: 0.25,
        depthWrite: false,
      })
    ),
    bone: trackMat(
      new THREE.MeshStandardMaterial({
        map: boneTex.map,
        bumpMap: boneTex.bumpMap,
        bumpScale: 0.0025,
        roughness: 0.62,
        metalness: 0.04,
      })
    ),
    boneCartilage: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#b8ced9',
        roughness: 0.42,
        metalness: 0.05,
        transparent: true,
        opacity: 0.88,
      })
    ),
    boneDarkSocket: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#3a342e',
        roughness: 0.9,
        metalness: 0.02,
      })
    ),
    disc: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#93a8b8',
        roughness: 0.55,
        metalness: 0.04,
      })
    ),
    tendon: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e8e0d3',
        roughness: 0.46,
        metalness: 0.05,
      })
    ),
    muscle: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: muscleTex.map,
        bumpMap: muscleTex.bumpMap,
        bumpScale: 0.0055,
        roughness: 0.52,
        metalness: 0.04,
        clearcoat: 0.18,
      })
    ),
    heartMuscleLv: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#9f1d28',
        bumpMap: heartBump,
        bumpScale: 0.003,
        roughness: 0.34,
        clearcoat: 0.52,
        clearcoatRoughness: 0.28,
      })
    ),
    heartMuscleRv: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#b32d3b',
        bumpMap: heartBump,
        bumpScale: 0.003,
        roughness: 0.36,
        clearcoat: 0.48,
        clearcoatRoughness: 0.3,
      })
    ),
    heartAtriumR: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#7f2438',
        bumpMap: heartBump,
        bumpScale: 0.0025,
        roughness: 0.38,
        clearcoat: 0.45,
      })
    ),
    heartAtriumL: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#992232',
        bumpMap: heartBump,
        bumpScale: 0.0025,
        roughness: 0.36,
        clearcoat: 0.48,
      })
    ),
    heartInterior: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#6b1420',
        bumpMap: heartBump,
        bumpScale: 0.004,
        roughness: 0.48,
        clearcoat: 0.35,
        side: THREE.DoubleSide,
      })
    ),
    artery: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#c92a2a',
        roughness: 0.32,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
      })
    ),
    vein: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#2563a8',
        roughness: 0.34,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
      })
    ),
    coronary: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        emissive: '#450a0a',
        emissiveIntensity: 0.12,
        roughness: 0.28,
        clearcoat: 0.55,
      })
    ),
    valveLeaflet: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f3e8d9',
        roughness: 0.38,
        clearcoat: 0.4,
        side: THREE.DoubleSide,
      })
    ),
    chordae: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f5efe6',
        roughness: 0.45,
      })
    ),
    brainFrontal: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: brainF.map,
        bumpMap: brainF.bumpMap,
        bumpScale: 0.006,
        roughness: 0.44,
        clearcoat: 0.32,
        clearcoatRoughness: 0.35,
      })
    ),
    brainParietal: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: brainP.map,
        bumpMap: brainP.bumpMap,
        bumpScale: 0.006,
        roughness: 0.44,
        clearcoat: 0.32,
        clearcoatRoughness: 0.35,
      })
    ),
    brainTemporal: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: brainT.map,
        bumpMap: brainT.bumpMap,
        bumpScale: 0.006,
        roughness: 0.44,
        clearcoat: 0.32,
        clearcoatRoughness: 0.35,
      })
    ),
    brainOccipital: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: brainO.map,
        bumpMap: brainO.bumpMap,
        bumpScale: 0.006,
        roughness: 0.44,
        clearcoat: 0.32,
        clearcoatRoughness: 0.35,
      })
    ),
    cerebellum: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: cerebTex.map,
        bumpMap: cerebTex.bumpMap,
        bumpScale: 0.0055,
        roughness: 0.52,
        clearcoat: 0.18,
      })
    ),
    brainstem: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dfd0bc',
        bumpMap: organBump,
        bumpScale: 0.0018,
        roughness: 0.54,
      })
    ),
    nerve: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e6cf8e',
        roughness: 0.48,
      })
    ),
    trachea: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#c9888c',
        roughness: 0.44,
        clearcoat: 0.25,
      })
    ),
    lungRight: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: lungRTex.map,
        bumpMap: lungRTex.bumpMap,
        bumpScale: 0.0045,
        roughness: 0.5,
        clearcoat: 0.26,
        clearcoatRoughness: 0.38,
        transparent: true,
        opacity: 0.88,
      })
    ),
    lungLeft: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: lungLTex.map,
        bumpMap: lungLTex.bumpMap,
        bumpScale: 0.0045,
        roughness: 0.5,
        clearcoat: 0.26,
        clearcoatRoughness: 0.38,
        transparent: true,
        opacity: 0.88,
      })
    ),
    lungFissure: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#6b3a44',
        roughness: 0.72,
      })
    ),
    diaphragm: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#9e3e44',
        bumpMap: muscleTex.bumpMap,
        bumpScale: 0.003,
        roughness: 0.52,
        clearcoat: 0.2,
        side: THREE.DoubleSide,
      })
    ),
    liver: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#732920',
        bumpMap: organBump,
        bumpScale: 0.0028,
        roughness: 0.28,
        clearcoat: 0.65,
        clearcoatRoughness: 0.22,
      })
    ),
    gallbladder: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#4e7a34',
        roughness: 0.34,
        clearcoat: 0.52,
      })
    ),
    stomach: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#c96f5d',
        bumpMap: organBump,
        bumpScale: 0.0032,
        roughness: 0.4,
        clearcoat: 0.38,
      })
    ),
    esophagus: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#b86258',
        roughness: 0.48,
        clearcoat: 0.2,
      })
    ),
    pancreas: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#d9ae77',
        bumpMap: organBump,
        bumpScale: 0.005,
        roughness: 0.56,
      })
    ),
    spleen: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#632842',
        bumpMap: organBump,
        bumpScale: 0.0025,
        roughness: 0.34,
        clearcoat: 0.48,
      })
    ),
    colon: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#c8836b',
        bumpMap: organBump,
        bumpScale: 0.003,
        roughness: 0.42,
        clearcoat: 0.34,
      })
    ),
    smallIntestine: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#d69784',
        bumpMap: organBump,
        bumpScale: 0.0028,
        roughness: 0.4,
        clearcoat: 0.36,
      })
    ),
    kidney: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#7a252a',
        bumpMap: organBump,
        bumpScale: 0.0028,
        roughness: 0.3,
        clearcoat: 0.55,
      })
    ),
    adrenal: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d4a64a',
        roughness: 0.55,
      })
    ),
    ureter: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e0b79d',
        roughness: 0.48,
      })
    ),
    bladder: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#cf8074',
        bumpMap: organBump,
        bumpScale: 0.0022,
        roughness: 0.42,
        clearcoat: 0.35,
      })
    ),
    epicardialFat: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e5c174',
        bumpMap: organBump,
        bumpScale: 0.003,
        roughness: 0.52,
      })
    ),
    falciformLigament: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e8d7c6',
        roughness: 0.55,
      })
    ),
    taeniaColi: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e2baa2',
        roughness: 0.5,
      })
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  return bank;
}
