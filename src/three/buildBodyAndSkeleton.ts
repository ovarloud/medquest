import * as THREE from 'three';
import type { AnatomyMaterialBank } from './proceduralTextures';
import {
  cloneMat,
  createLoftedGeometry,
  createSculptedBlob,
  createVariableTube,
  tagObject,
} from './geometryHelpers';

export function buildBodyShell(mats: AnatomyMaterialBank): THREE.Group {
  const group = new THREE.Group();
  group.name = 'body-shell';

  // Seamless anatomical torso + neck
  const torsoGeo = createLoftedGeometry(
    [
      { y: 0.72, rx: 0.145, rz: 0.095, oz: -0.008 },
      { y: 0.78, rx: 0.175, rz: 0.108, oz: -0.006 },
      { y: 0.86, rx: 0.182, rz: 0.108, oz: -0.004 },
      { y: 0.96, rx: 0.152, rz: 0.098, oz: 0.0 },
      { y: 1.07, rx: 0.156, rz: 0.104, oz: 0.004 },
      { y: 1.19, rx: 0.178, rz: 0.116, oz: 0.008 },
      { y: 1.31, rx: 0.212, rz: 0.118, oz: 0.006 },
      { y: 1.40, rx: 0.228, rz: 0.102, oz: -0.006 },
      { y: 1.45, rx: 0.145, rz: 0.075, oz: -0.008 },
      { y: 1.49, rx: 0.068, rz: 0.068, oz: -0.01 },
      { y: 1.56, rx: 0.058, rz: 0.061, oz: -0.008 },
    ],
    36,
    true
  );
  group.add(new THREE.Mesh(torsoGeo, mats.shell));

  // Sculpted head with chin, brow & subtle nose bridge
  const headGeo = createSculptedBlob(
    0.096,
    0.128,
    0.112,
    (v) => {
      if (v.y < 0) {
        const t = Math.min(1, -v.y / 0.128);
        v.x *= 1 - t * 0.34;
        if (v.z > 0) v.z *= 1 - t * 0.18;
        if (v.y < -0.085 && v.z > 0.02) v.z += 0.014;
      }
      if (v.z < 0 && v.y > -0.02 && v.y < 0.07) {
        v.z -= 0.014;
      }
      if (Math.abs(v.x) < 0.022 && v.y > -0.032 && v.y < 0.022 && v.z > 0.08) {
        const noseShape = (1 - Math.abs(v.x) / 0.022) * Math.max(0, 1 - (v.y + 0.01) * 28);
        v.z += noseShape * 0.024;
      }
    },
    30,
    24
  );
  const head = new THREE.Mesh(headGeo, mats.shell);
  head.position.set(0, 1.665, -0.004);
  group.add(head);

  // Seamless upper & lower limbs
  for (const s of [-1, 1]) {
    const armGeo = createLoftedGeometry(
      [
        { y: 0.72, rx: 0.022, rz: 0.036, ox: s * 0.315, oz: 0.014 },
        { y: 0.80, rx: 0.026, rz: 0.044, ox: s * 0.312, oz: 0.012 },
        { y: 0.86, rx: 0.025, rz: 0.030, ox: s * 0.306, oz: 0.006 },
        { y: 1.00, rx: 0.038, rz: 0.039, ox: s * 0.292, oz: -0.004 },
        { y: 1.11, rx: 0.041, rz: 0.042, ox: s * 0.276, oz: -0.01 },
        { y: 1.24, rx: 0.049, rz: 0.052, ox: s * 0.264, oz: -0.006 },
        { y: 1.36, rx: 0.062, rz: 0.062, ox: s * 0.238, oz: -0.008 },
        { y: 1.42, rx: 0.048, rz: 0.048, ox: s * 0.212, oz: -0.008 },
      ],
      22,
      true
    );
    group.add(new THREE.Mesh(armGeo, mats.shell));

    const legGeo = createLoftedGeometry(
      [
        { y: 0.045, rx: 0.038, rz: 0.044, ox: s * 0.105, oz: 0.0 },
        { y: 0.18, rx: 0.045, rz: 0.049, ox: s * 0.108, oz: -0.008 },
        { y: 0.30, rx: 0.058, rz: 0.065, ox: s * 0.112, oz: -0.016 },
        { y: 0.41, rx: 0.053, rz: 0.056, ox: s * 0.112, oz: -0.002 },
        { y: 0.56, rx: 0.072, rz: 0.076, ox: s * 0.116, oz: 0.002 },
        { y: 0.72, rx: 0.088, rz: 0.090, ox: s * 0.114, oz: -0.004 },
        { y: 0.79, rx: 0.082, rz: 0.084, ox: s * 0.105, oz: -0.006 },
      ],
      24,
      true
    );
    group.add(new THREE.Mesh(legGeo, mats.shell));

    const footGeo = createSculptedBlob(
      0.048,
      0.036,
      0.118,
      (v) => {
        if (v.y < -0.01) v.y = -0.026;
        if (v.z > 0.02) {
          v.y *= Math.max(0.45, 1 - (v.z - 0.02) * 5.2);
          v.x *= 1 - (v.z - 0.02) * 1.4;
        }
      },
      20,
      14
    );
    const foot = new THREE.Mesh(footGeo, mats.shell);
    foot.position.set(s * 0.105, 0.026, 0.042);
    group.add(foot);
  }

  return group;
}

export function buildSkeletonSystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'squelette';

  // ---- 1. CRÂNE (neurocrâne, orbites, maxillaire) — ISOLÉ ----
  const craniumGroup = new THREE.Group();
  const craniumMat = cloneMat(mats.bone);
  const socketMat = cloneMat(mats.boneDarkSocket);

  const craniumGeo = createSculptedBlob(
    0.082,
    0.092,
    0.102,
    (v) => {
      if (v.z < -0.02) v.z -= 0.012;
      if (v.y < -0.025 && v.z > 0.02) v.x *= 0.84;
      if (v.y > 0.02 && v.z > 0.065) {
        v.z += Math.max(0, 0.01 - Math.abs(v.y - 0.036)) * 0.7;
      }
    },
    28,
    24
  );
  const cranium = new THREE.Mesh(craniumGeo, craniumMat);
  cranium.position.set(0, 1.682, -0.012);
  craniumGroup.add(cranium);

  const maxilla = new THREE.Mesh(
    createSculptedBlob(0.056, 0.042, 0.048, (v) => {
      if (v.y < -0.015) v.x *= 0.78;
    }, 20, 16),
    craniumMat
  );
  maxilla.position.set(0, 1.618, 0.046);
  craniumGroup.add(maxilla);

  for (const s of [-1, 1]) {
    const zygo = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.044, 1.635, 0.072),
          new THREE.Vector3(s * 0.068, 1.632, 0.048),
          new THREE.Vector3(s * 0.069, 1.638, 0.008),
        ],
        (t) => 0.009 + Math.sin(t * Math.PI) * 0.003,
        12,
        8
      ),
      craniumMat
    );
    craniumGroup.add(zygo);

    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 14), socketMat);
    socket.position.set(s * 0.030, 1.655, 0.074);
    socket.scale.set(1.06, 0.88, 0.65);
    craniumGroup.add(socket);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0045, 8, 20), craniumMat);
    rim.position.set(s * 0.030, 1.655, 0.084);
    rim.scale.set(1.08, 0.9, 0.7);
    rim.rotation.y = s * 0.22;
    craniumGroup.add(rim);
  }

  const nasal = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.026, 6), socketMat);
  nasal.position.set(0, 1.628, 0.088);
  nasal.scale.set(0.95, 1.0, 0.45);
  craniumGroup.add(nasal);

  tagObject(craniumGroup, 'crane', 'squelette');
  sys.add(craniumGroup);

  // ---- 2. MANDIBULE — ISOLÉE ----
  const mandibleGroup = new THREE.Group();
  const mandibleMat = cloneMat(mats.bone);
  const mandible = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.056, 1.628, 0.004),
        new THREE.Vector3(-0.052, 1.578, 0.018),
        new THREE.Vector3(-0.030, 1.564, 0.068),
        new THREE.Vector3(0, 1.560, 0.082),
        new THREE.Vector3(0.030, 1.564, 0.068),
        new THREE.Vector3(0.052, 1.578, 0.018),
        new THREE.Vector3(0.056, 1.628, 0.004),
      ],
      (t) => 0.011 + Math.sin(t * Math.PI) * 0.005,
      28,
      10
    ),
    mandibleMat
  );
  const teeth = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.006, 8, 18, Math.PI), cloneMat(mats.tendon));
  teeth.position.set(0, 1.588, 0.056);
  teeth.rotation.x = Math.PI / 2;
  mandibleGroup.add(mandible, teeth);
  tagObject(mandibleGroup, 'mandibule', 'squelette');
  sys.add(mandibleGroup);

  // ---- 3. RACHIS EN 4 SEGMENTS DISTINCTS ----
  const cervGroup = new THREE.Group();
  const thorGroup = new THREE.Group();
  const lumbGroup = new THREE.Group();
  const cervMat = cloneMat(mats.bone);
  const thorMat = cloneMat(mats.bone);
  const lumbMat = cloneMat(mats.bone);
  const cervDisc = cloneMat(mats.disc);
  const thorDisc = cloneMat(mats.disc);
  const lumbDisc = cloneMat(mats.disc);

  const totalVerts = 24; // 0..4 = L5..L1, 5..16 = T12..T1, 17..23 = C7..C1
  for (let i = 0; i < totalVerts; i++) {
    const t = i / (totalVerts - 1);
    const y = 0.885 + t * 0.645;
    let z = -0.078;
    if (t < 0.25) z += Math.sin((t / 0.25) * Math.PI) * 0.024;
    else if (t < 0.72) z -= Math.sin(((t - 0.25) / 0.47) * Math.PI) * 0.028;
    else z += Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.018;

    const targetGroup = i < 5 ? lumbGroup : i < 17 ? thorGroup : cervGroup;
    const vMat = i < 5 ? lumbMat : i < 17 ? thorMat : cervMat;
    const dMat = i < 5 ? lumbDisc : i < 17 ? thorDisc : cervDisc;

    const rx = 0.029 - t * 0.011;
    const rz = 0.024 - t * 0.009;
    const h = 0.021 - t * 0.006;

    const vBody = new THREE.Mesh(new THREE.CylinderGeometry(rx, rx * 1.04, h, 14), vMat);
    vBody.scale.set(1.0, 1.0, rz / rx);
    vBody.position.set(0, y, z);
    targetGroup.add(vBody);

    if (i < totalVerts - 1) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rx * 1.02, rx * 1.02, h * 0.34, 14), dMat);
      disc.scale.set(1.0, 1.0, rz / rx);
      disc.position.set(0, y + h * 0.68, z);
      targetGroup.add(disc);
    }

    const spinous = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.012, 0.024 + (1 - t) * 0.01),
      vMat
    );
    spinous.position.set(0, y - 0.004, z - rz - 0.013);
    spinous.rotation.x = t > 0.25 && t < 0.72 ? 0.55 : 0.2;
    targetGroup.add(spinous);

    for (const s of [-1, 1]) {
      const trans = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.006, 0.028 + (1 - t) * 0.014, 6),
        vMat
      );
      trans.rotation.z = s * (Math.PI / 2 - 0.15);
      trans.position.set(s * (rx + 0.011), y, z - rz * 0.45);
      targetGroup.add(trans);
    }
  }
  tagObject(cervGroup, 'vertebres-cervicales', 'squelette');
  tagObject(thorGroup, 'vertebres-thoraciques', 'squelette');
  tagObject(lumbGroup, 'vertebres-lombales', 'squelette');
  sys.add(cervGroup, thorGroup, lumbGroup);

  // Sacrum & Coccyx — ISOLÉS
  const sacrumGroup = new THREE.Group();
  const sacrumMat = cloneMat(mats.bone);
  const sacrumGeo = createLoftedGeometry(
    [
      { y: 0.72, rx: 0.012, rz: 0.008, oz: -0.068 },
      { y: 0.76, rx: 0.024, rz: 0.014, oz: -0.088 },
      { y: 0.82, rx: 0.044, rz: 0.022, oz: -0.095 },
      { y: 0.875, rx: 0.056, rz: 0.028, oz: -0.082 },
    ],
    16,
    true
  );
  sacrumGroup.add(new THREE.Mesh(sacrumGeo, sacrumMat));
  // Sacral foramina indentations for realism
  for (let row = 0; row < 3; row++) {
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), cloneMat(mats.boneDarkSocket));
      f.position.set(s * (0.022 - row * 0.004), 0.852 - row * 0.026, -0.064 - row * 0.004);
      sacrumGroup.add(f);
    }
  }
  tagObject(sacrumGroup, 'sacrum', 'squelette');
  sys.add(sacrumGroup);

  // ---- 4. STERNUM — ISOLÉ ----
  const sternumGroup = new THREE.Group();
  const sternMat = cloneMat(mats.bone);
  const sternCartMat = cloneMat(mats.boneCartilage);
  const manubrium = new THREE.Mesh(
    createLoftedGeometry(
      [
        { y: 1.325, rx: 0.019, rz: 0.009, oz: 0.098 },
        { y: 1.375, rx: 0.032, rz: 0.011, oz: 0.086 },
        { y: 1.392, rx: 0.028, rz: 0.010, oz: 0.082 },
      ],
      14,
      true
    ),
    sternMat
  );
  const sternalBody = new THREE.Mesh(
    createLoftedGeometry(
      [
        { y: 1.185, rx: 0.016, rz: 0.007, oz: 0.111 },
        { y: 1.245, rx: 0.021, rz: 0.008, oz: 0.109 },
        { y: 1.325, rx: 0.019, rz: 0.008, oz: 0.098 },
      ],
      14,
      true
    ),
    sternMat
  );
  const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.032, 8), sternCartMat);
  xiphoid.position.set(0, 1.168, 0.110);
  xiphoid.rotation.x = Math.PI;
  xiphoid.scale.set(1, 1, 0.45);
  sternumGroup.add(manubrium, sternalBody, xiphoid);
  tagObject(sternumGroup, 'sternum', 'squelette');
  sys.add(sternumGroup);

  // ---- 5. CÔTES (12 paires + cartilages costaux) — ISOLÉES ----
  const ribsGroup = new THREE.Group();
  const ribBoneMat = cloneMat(mats.bone);
  const ribCartMat = cloneMat(mats.boneCartilage);
  for (let r = 0; r < 12; r++) {
    const t = r / 11;
    const backY = 1.40 - r * 0.028;
    const frontY = 1.37 - r * 0.027;
    const widthProfile = 0.095 + Math.sin(Math.min(1, t * 1.18) * Math.PI * 0.85) * 0.082;
    const depthBack = -0.092 - Math.sin(t * Math.PI) * 0.012;
    const depthFront = 0.085 + Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.72) * 0.032;

    const isTrue = r < 7;
    const isFalse = r >= 7 && r < 10;
    const isFloating = r >= 10;

    for (const s of [-1, 1]) {
      const endX = isFloating ? s * (widthProfile * 0.78) : isFalse ? s * 0.072 : s * 0.056;
      const endZ = isFloating ? -0.01 : isFalse ? depthFront * 0.78 : depthFront * 0.88;
      const endY = isFloating ? backY - 0.045 : frontY;

      const ribPts = [
        new THREE.Vector3(s * 0.022, backY, depthBack),
        new THREE.Vector3(s * (widthProfile * 0.78), backY - 0.012, depthBack * 0.55),
        new THREE.Vector3(s * widthProfile, (backY + endY) * 0.5 - 0.012, 0.0),
        new THREE.Vector3(s * (widthProfile * 0.80), endY - 0.008, depthFront * 0.62),
        new THREE.Vector3(endX, endY, endZ),
      ];
      ribsGroup.add(
        new THREE.Mesh(
          createVariableTube(ribPts, () => (r < 2 ? 0.0072 : 0.0062), 20, 8),
          ribBoneMat
        )
      );

      if (isTrue) {
        const sternTargetY = 1.375 - r * 0.0285;
        const sternTargetZ = r === 0 ? 0.086 : 0.098 + (r / 6) * 0.012;
        const cartPts = [
          new THREE.Vector3(endX, endY, endZ),
          new THREE.Vector3(s * 0.036, (endY + sternTargetY) * 0.5, (endZ + sternTargetZ) * 0.5 + 0.006),
          new THREE.Vector3(s * 0.019, sternTargetY, sternTargetZ),
        ];
        ribsGroup.add(new THREE.Mesh(createVariableTube(cartPts, () => 0.006, 10, 8), ribCartMat));
      } else if (isFalse) {
        const archPts = [
          new THREE.Vector3(endX, endY, endZ),
          new THREE.Vector3(s * 0.056, endY + 0.022, endZ + 0.014),
          new THREE.Vector3(s * 0.024, 1.186 + (9 - r) * 0.005, 0.106),
        ];
        ribsGroup.add(new THREE.Mesh(createVariableTube(archPts, () => 0.0055, 10, 8), ribCartMat));
      }
    }
  }
  tagObject(ribsGroup, 'cotes', 'squelette');
  sys.add(ribsGroup);

  // ---- 6. CLAVICULES — ISOLÉES ----
  const clavGroup = new THREE.Group();
  const clavMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const clavPts = [
      new THREE.Vector3(s * 0.024, 1.388, 0.082),
      new THREE.Vector3(s * 0.095, 1.404, 0.088),
      new THREE.Vector3(s * 0.165, 1.406, 0.045),
      new THREE.Vector3(s * 0.212, 1.398, 0.005),
    ];
    clavGroup.add(
      new THREE.Mesh(
        createVariableTube(clavPts, (t) => 0.010 - Math.sin(t * Math.PI) * 0.002 + (t > 0.85 ? 0.003 : 0), 18, 10),
        clavMat
      )
    );
  }
  tagObject(clavGroup, 'clavicule', 'squelette');
  sys.add(clavGroup);

  // ---- 7. SCAPULAS (Omoplates avec épine dorsale & acromion) — ISOLÉES ----
  const scapGroup = new THREE.Group();
  const scapMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const scapulaShape = new THREE.Shape();
    scapulaShape.moveTo(0, 0);
    scapulaShape.lineTo(s * 0.095, 0.022);
    scapulaShape.lineTo(s * 0.112, -0.022);
    scapulaShape.lineTo(s * 0.018, -0.155);
    scapulaShape.closePath();
    const scapGeo = new THREE.ExtrudeGeometry(scapulaShape, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    const scap = new THREE.Mesh(scapGeo, scapMat);
    scap.position.set(s * 0.068, 1.368, -0.108);
    scap.rotation.y = s * -0.22;
    scapGroup.add(scap);

    // Épine de la scapula + acromion
    const spineRidge = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.072, 1.335, -0.118),
          new THREE.Vector3(s * 0.148, 1.365, -0.106),
          new THREE.Vector3(s * 0.214, 1.394, -0.016),
        ],
        (t) => 0.0085 + t * 0.003,
        14,
        8
      ),
      scapMat
    );
    scapGroup.add(spineRidge);
  }
  tagObject(scapGroup, 'scapula', 'squelette');
  sys.add(scapGroup);

  // ---- 8. HUMÉRUS — ISOLÉ ----
  const humerusGroup = new THREE.Group();
  const humMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.027, 18, 16), humMat);
    humHead.position.set(s * 0.222, 1.372, -0.008);
    humerusGroup.add(humHead);

    const humShaft = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 1.115, rx: 0.028, rz: 0.017, ox: s * 0.275, oz: -0.010 },
          { y: 1.148, rx: 0.018, rz: 0.014, ox: s * 0.270, oz: -0.008 },
          { y: 1.245, rx: 0.0145, rz: 0.0155, ox: s * 0.256, oz: -0.006 },
          { y: 1.335, rx: 0.018, rz: 0.018, ox: s * 0.240, oz: -0.006 },
          { y: 1.368, rx: 0.025, rz: 0.024, ox: s * 0.232, oz: -0.008 },
        ],
        18,
        true
      ),
      humMat
    );
    humerusGroup.add(humShaft);
  }
  tagObject(humerusGroup, 'humerus', 'squelette');
  sys.add(humerusGroup);

  // ---- 9. RADIUS (latéral, côté pouce) — ISOLÉ ----
  const radiusGroup = new THREE.Group();
  const radMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const radHead = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.010, 0.010, 12), radMat);
    radHead.position.set(s * 0.286, 1.112, -0.006);
    radiusGroup.add(radHead);

    const radShaft = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.286, 1.108, -0.006),
          new THREE.Vector3(s * 0.308, 0.99, 0.006),
          new THREE.Vector3(s * 0.318, 0.862, 0.010),
        ],
        (t) => 0.008 + (t > 0.78 ? 0.0055 : 0),
        16,
        10
      ),
      radMat
    );
    radiusGroup.add(radShaft);
  }
  tagObject(radiusGroup, 'radius', 'squelette');
  sys.add(radiusGroup);

  // ---- 10. ULNA / CUBITUS (médial, olécrâne au coude) — ISOLÉ ----
  const ulnaGroup = new THREE.Group();
  const ulnMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const olecranon = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), ulnMat);
    olecranon.position.set(s * 0.264, 1.124, -0.017);
    ulnaGroup.add(olecranon);

    const ulnShaft = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.264, 1.120, -0.015),
          new THREE.Vector3(s * 0.281, 0.99, -0.004),
          new THREE.Vector3(s * 0.294, 0.865, 0.002),
        ],
        (t) => 0.011 - t * 0.004,
        16,
        10
      ),
      ulnMat
    );
    ulnaGroup.add(ulnShaft);
  }
  tagObject(ulnaGroup, 'ulna', 'squelette');
  sys.add(ulnaGroup);

  // ---- 11. OS DE LA MAIN (Carpe, 5 métacarpes, phalanges & pouce) — ISOLÉS ----
  const handGroup = new THREE.Group();
  const handMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    // Carpus cluster
    const carpus = new THREE.Mesh(
      createSculptedBlob(0.014, 0.015, 0.028, () => {}, 12, 10),
      handMat
    );
    carpus.position.set(s * 0.306, 0.848, 0.006);
    handGroup.add(carpus);

    // 4 fingers
    for (let f = -1.5; f <= 1.5; f += 1) {
      const finger = new THREE.Mesh(
        createVariableTube(
          [
            new THREE.Vector3(s * 0.308, 0.838, 0.006 + f * 0.011),
            new THREE.Vector3(s * 0.314, 0.785, 0.010 + f * 0.013),
            new THREE.Vector3(s * 0.317, 0.728 + Math.abs(f) * 0.014, 0.012 + f * 0.014),
          ],
          (t) => 0.0052 - t * 0.0014,
          10,
          6
        ),
        handMat
      );
      handGroup.add(finger);
    }
    // Distinct angled thumb
    const thumb = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.312, 0.835, 0.024),
          new THREE.Vector3(s * 0.320, 0.798, 0.044),
        ],
        (t) => 0.0056 - t * 0.0012,
        8,
        6
      ),
      handMat
    );
    handGroup.add(thumb);
  }
  tagObject(handGroup, 'os-main', 'squelette');
  sys.add(handGroup);

  // ---- 12. BASSIN (Os coxaux) — ISOLÉ ----
  const pelvisGroup = new THREE.Group();
  const pelvisMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const iliumGeo = createSculptedBlob(
      0.065,
      0.095,
      0.088,
      (v) => {
        v.x *= 0.42;
        if (v.y > 0) {
          v.z *= 1.18;
          v.x += s * Math.pow(v.y / 0.095, 1.4) * 0.036;
        }
        if (v.y < 0) v.z *= 0.72;
      },
      22,
      18
    );
    const ilium = new THREE.Mesh(iliumGeo, pelvisMat);
    ilium.position.set(s * 0.112, 0.855, -0.015);
    ilium.rotation.y = s * -0.46;
    ilium.rotation.z = s * -0.22;
    pelvisGroup.add(ilium);

    const pubicArch = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.105, 0.80, -0.008),
          new THREE.Vector3(s * 0.072, 0.735, -0.035),
          new THREE.Vector3(s * 0.045, 0.74, 0.025),
          new THREE.Vector3(s * 0.012, 0.768, 0.066),
        ],
        (t) => 0.015 + Math.sin(t * Math.PI) * 0.005,
        18,
        10
      ),
      pelvisMat
    );
    pelvisGroup.add(pubicArch);

    const acet = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 10, 18), pelvisMat);
    acet.position.set(s * 0.112, 0.785, -0.002);
    acet.rotation.y = Math.PI / 2 + s * 0.25;
    pelvisGroup.add(acet);
  }
  const symphysis = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.016), cloneMat(mats.disc));
  symphysis.position.set(0, 0.768, 0.066);
  pelvisGroup.add(symphysis);
  tagObject(pelvisGroup, 'bassin', 'squelette');
  sys.add(pelvisGroup);

  // ---- 13. FÉMUR — ISOLÉ ----
  const femurGroup = new THREE.Group();
  const femurMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 18, 16), femurMat);
    head.position.set(s * 0.106, 0.785, -0.002);
    femurGroup.add(head);

    const neck = new THREE.Mesh(
      createVariableTube(
        [new THREE.Vector3(s * 0.106, 0.785, -0.002), new THREE.Vector3(s * 0.146, 0.752, -0.002)],
        () => 0.0155,
        8,
        12
      ),
      femurMat
    );
    femurGroup.add(neck);

    const troch = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), femurMat);
    troch.position.set(s * 0.152, 0.758, -0.008);
    troch.scale.set(0.9, 1.25, 0.9);
    femurGroup.add(troch);

    const shaft = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 0.425, rx: 0.036, rz: 0.028, ox: s * 0.112, oz: -0.004 },
          { y: 0.468, rx: 0.024, rz: 0.022, ox: s * 0.115, oz: 0.0 },
          { y: 0.59, rx: 0.017, rz: 0.018, ox: s * 0.125, oz: 0.008 },
          { y: 0.71, rx: 0.020, rz: 0.020, ox: s * 0.140, oz: 0.002 },
          { y: 0.755, rx: 0.024, rz: 0.022, ox: s * 0.146, oz: -0.002 },
        ],
        18,
        true
      ),
      femurMat
    );
    femurGroup.add(shaft);
  }
  tagObject(femurGroup, 'femur', 'squelette');
  sys.add(femurGroup);

  // ---- 14. PATELLA (Rotule) — ISOLÉE ----
  const patellaGroup = new THREE.Group();
  const patMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const patella = new THREE.Mesh(createSculptedBlob(0.021, 0.023, 0.012, () => {}, 16, 14), patMat);
    patella.position.set(s * 0.112, 0.435, 0.036);
    patellaGroup.add(patella);
  }
  tagObject(patellaGroup, 'patella', 'squelette');
  sys.add(patellaGroup);

  // ---- 15. TIBIA — ISOLÉ ----
  const tibiaGroup = new THREE.Group();
  const tibiaMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const tibia = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 0.055, rx: 0.023, rz: 0.020, ox: s * 0.102, oz: 0.0 },
          { y: 0.14, rx: 0.015, rz: 0.016, ox: s * 0.105, oz: 0.002 },
          { y: 0.28, rx: 0.018, rz: 0.020, ox: s * 0.106, oz: 0.004 },
          { y: 0.39, rx: 0.032, rz: 0.024, ox: s * 0.108, oz: -0.002 },
        ],
        16,
        true
      ),
      tibiaMat
    );
    tibiaGroup.add(tibia);
  }
  tagObject(tibiaGroup, 'tibia', 'squelette');
  sys.add(tibiaGroup);

  // ---- 16. FIBULA (Péroné) — ISOLÉE ----
  const fibulaGroup = new THREE.Group();
  const fibMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const fibula = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.138, 0.382, -0.014),
          new THREE.Vector3(s * 0.136, 0.21, -0.012),
          new THREE.Vector3(s * 0.130, 0.044, -0.008),
        ],
        (t) => (t < 0.09 || t > 0.89 ? 0.0115 : 0.0072),
        16,
        10
      ),
      fibMat
    );
    fibulaGroup.add(fibula);
  }
  tagObject(fibulaGroup, 'fibula', 'squelette');
  sys.add(fibulaGroup);

  // ---- 17. OS DU PIED (Tarse, métatarses & orteils) — ISOLÉS ----
  const footGroup = new THREE.Group();
  const footMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const calcaneus = new THREE.Mesh(
      createSculptedBlob(0.022, 0.022, 0.036, () => {}, 14, 12),
      footMat
    );
    calcaneus.position.set(s * 0.106, 0.022, -0.018);
    footGroup.add(calcaneus);

    const tarsus = new THREE.Mesh(
      createSculptedBlob(0.028, 0.022, 0.056, (v) => {
        if (v.z > 0) v.y -= v.z * 0.18;
      }, 16, 12),
      footMat
    );
    tarsus.position.set(s * 0.106, 0.030, 0.026);
    footGroup.add(tarsus);

    for (let m = -2; m <= 2; m += 1) {
      const meta = new THREE.Mesh(
        createVariableTube(
          [
            new THREE.Vector3(s * (0.108 + m * 0.0095), 0.024, 0.042),
            new THREE.Vector3(s * (0.108 + m * 0.0115), 0.011, 0.122 - Math.abs(m) * 0.008),
          ],
          (t) => (m === -2 ? 0.0068 : 0.005) - t * 0.0008,
          8,
          6
        ),
        footMat
      );
      footGroup.add(meta);
    }
  }
  tagObject(footGroup, 'os-pied', 'squelette');
  sys.add(footGroup);

  return sys;
}
