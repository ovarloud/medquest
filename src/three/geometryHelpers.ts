import * as THREE from 'three';
import type { AnatomySystem } from '../types';

export interface LoftSection {
  y: number;
  rx: number;
  rz: number;
  ox?: number;
  oz?: number;
  /** Optional custom radial modulation per angle theta */
  mod?: (theta: number) => { rxScale?: number; rzScale?: number; dx?: number; dz?: number };
}

/**
 * Generates a smooth, watertight organic lofted BufferGeometry from cross-sectional stations.
 * Ideal for human torso/limbs, profiled long bones with real epiphyses, and muscle bellies.
 */
export function createLoftedGeometry(
  sections: LoftSection[],
  radialSegments = 24,
  capEnds = true
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCount = sections.length;

  const yMin = sections[0].y;
  const yMax = sections[ringCount - 1].y;
  const ySpan = Math.max(0.0001, yMax - yMin);

  for (let r = 0; r < ringCount; r++) {
    const s = sections[r];
    const ox = s.ox ?? 0;
    const oz = s.oz ?? 0;
    const v = (s.y - yMin) / ySpan;

    for (let c = 0; c <= radialSegments; c++) {
      const u = c / radialSegments;
      const theta = u * Math.PI * 2;
      const m = s.mod ? s.mod(theta) : undefined;
      const x = ox + Math.cos(theta) * s.rx * (m?.rxScale ?? 1) + (m?.dx ?? 0);
      const z = oz + Math.sin(theta) * s.rz * (m?.rzScale ?? 1) + (m?.dz ?? 0);
      positions.push(x, s.y, z);
      uvs.push(u, v);
    }
  }

  const stride = radialSegments + 1;
  for (let r = 0; r < ringCount - 1; r++) {
    for (let c = 0; c < radialSegments; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = (r + 1) * stride + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  if (capEnds && ringCount >= 2) {
    const bot = sections[0];
    const botCenterIdx = positions.length / 3;
    positions.push(bot.ox ?? 0, bot.y, bot.oz ?? 0);
    uvs.push(0.5, 0);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(botCenterIdx, c, c + 1);
    }

    const top = sections[ringCount - 1];
    const topStart = (ringCount - 1) * stride;
    const topCenterIdx = positions.length / 3;
    positions.push(top.ox ?? 0, top.y, top.oz ?? 0);
    uvs.push(0.5, 1);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(topCenterIdx, topStart + c + 1, topStart + c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an asymmetrically deformed organic ellipsoid (organs, lung lobes, brain lobes, liver, kidneys).
 */
export function createSculptedBlob(
  rx: number,
  ry: number,
  rz: number,
  deformFn: (v: THREE.Vector3) => void,
  widthSegs = 28,
  heightSegs = 22
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, widthSegs, heightSegs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.x *= rx;
    v.y *= ry;
    v.z *= rz;
    deformFn(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a smooth curved tubular geometry with a custom radius profile function r(t).
 */
export function createVariableTube(
  points: THREE.Vector3[],
  radiusFn: (t: number) => number,
  tubularSegments = 36,
  radialSegments = 12,
  closed = false
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  const frames = curve.computeFrenetFrames(tubularSegments, closed);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    const radius = radiusFn(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      n.x = cos * N.x + sin * B.x;
      n.y = cos * N.y + sin * B.y;
      n.z = cos * N.z + sin * B.z;
      n.normalize();
      positions.push(p.x + radius * n.x, p.y + radius * n.y, p.z + radius * n.z);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Recursively marks every mesh in a group with its anatomical structureId & system for raycasting.
 */
export function tagObject(obj: THREE.Object3D, structureId: string, system: AnatomySystem) {
  obj.traverse((child) => {
    child.userData.structureId = structureId;
    child.userData.system = system;
  });
}

/**
 * Clones a material safely for per-structure highlight emissive control without mutating shared bank entries.
 */
export function cloneMat<T extends THREE.Material>(mat: T): T {
  return mat.clone();
}
