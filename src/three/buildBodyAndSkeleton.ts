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
      { y: 0.86, rx: 0.182, rz: 0.108, oz: -0.004 }, // hips / iliac crest
      { y: 0.96, rx: 0.152, rz: 0.098, oz: 0.0 },    // waist taper
      { y: 1.07, rx: 0.156, rz: 0.104, oz: 0.004 },  // lower ribcage
      { y: 1.19, rx: 0.178, rz: 0.116, oz: 0.008 },  // mid chest
      { y: 1.31, rx: 0.212, rz: 0.118, oz: 0.006 },  // pectorals / upper chest
      { y: 1.40, rx: 0.228, rz: 0.102, oz: -0.006 }, // shoulders / clavicles
      { y: 1.45, rx: 0.145, rz: 0.075, oz: -0.008 }, // trapezius slope
      { y: 1.49, rx: 0.068, rz: 0.068, oz: -0.01 },  // lower neck
      { y: 1.56, rx: 0.058, rz: 0.061, oz: -0.008 }, // upper neck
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
      // Narrow jaw slightly below center
      if (v.y < 0) {
        const t = Math.min(1, -v.y / 0.128);
        v.x *= 1 - t * 0.34;
        if (v.z > 0) v.z *= 1 - t * 0.18;
        // Chin protrusion
        if (v.y < -0.085 && v.z > 0.02) v.z += 0.014;
      }
      // Occiput curve
      if (v.z < 0 && v.y > -0.02 && v.y < 0.07) {
        v.z -= 0.014;
      }
      // Subtle nose bridge profile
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

  // Seamless upper limbs (deltoid -> bicep -> elbow -> forearm -> wrist -> hand)
  for (const s of [-1, 1]) {
    const armGeo = createLoftedGeometry(
      [
        { y: 0.72, rx: 0.022, rz: 0.036, ox: s * 0.315, oz: 0.014 }, // fingers tip
        { y: 0.80, rx: 0.026, rz: 0.044, ox: s * 0.312, oz: 0.012 }, // palm
        { y: 0.86, rx: 0.025, rz: 0.030, ox: s * 0.306, oz: 0.006 }, // wrist
        { y: 1.00, rx: 0.038, rz: 0.039, ox: s * 0.292, oz: -0.004 }, // mid forearm
        { y: 1.11, rx: 0.041, rz: 0.042, ox: s * 0.276, oz: -0.01 },  // elbow
        { y: 1.24, rx: 0.049, rz: 0.052, ox: s * 0.264, oz: -0.006 }, // bicep belly
        { y: 1.36, rx: 0.062, rz: 0.062, ox: s * 0.238, oz: -0.008 }, // deltoid cap
        { y: 1.42, rx: 0.048, rz: 0.048, ox: s * 0.212, oz: -0.008 }, // acromion merge
      ],
      22,
      true
    );
    group.add(new THREE.Mesh(armGeo, mats.shell));

    // Seamless lower limbs (ankle -> calf -> knee -> thigh -> hip)
    const legGeo = createLoftedGeometry(
      [
        { y: 0.045, rx: 0.038, rz: 0.044, ox: s * 0.105, oz: 0.0 },   // ankle
        { y: 0.18, rx: 0.045, rz: 0.049, ox: s * 0.108, oz: -0.008 }, // lower calf
        { y: 0.30, rx: 0.058, rz: 0.065, ox: s * 0.112, oz: -0.016 }, // gastrocnemius
        { y: 0.41, rx: 0.053, rz: 0.056, ox: s * 0.112, oz: -0.002 }, // knee
        { y: 0.56, rx: 0.072, rz: 0.076, ox: s * 0.116, oz: 0.002 },  // mid thigh
        { y: 0.72, rx: 0.088, rz: 0.090, ox: s * 0.114, oz: -0.004 }, // upper thigh / glute
        { y: 0.79, rx: 0.082, rz: 0.084, ox: s * 0.105, oz: -0.006 }, // hip merge
      ],
      24,
      true
    );
    group.add(new THREE.Mesh(legGeo, mats.shell));

    // Sculpted arched foot
    const footGeo = createSculptedBlob(
      0.048,
      0.036,
      0.118,
      (v) => {
        if (v.y < -0.01) v.y = -0.026; // flat sole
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

  // ---- 1. CRÂNE DÉTAILLÉ ----
  const skullGroup = new THREE.Group();
  const boneSkullMat = cloneMat(mats.bone);

  // Neurocranium (vault)
  const craniumGeo = createSculptedBlob(
    0.082,
    0.092,
    0.102,
    (v) => {
      if (v.z < -0.02) v.z -= 0.012; // occipital curve
      if (v.y < -0.025 && v.z > 0.02) {
        // Taper face toward maxilla
        v.x *= 0.84;
      }
      if (v.y > 0.02 && v.z > 0.065) {
        // Gentle supraorbital brow ridge
        v.z += Math.max(0, 0.01 - Math.abs(v.y - 0.036)) * 0.7;
      }
    },
    28,
    24
  );
  const cranium = new THREE.Mesh(craniumGeo, boneSkullMat);
  cranium.position.set(0, 1.682, -0.012);
  skullGroup.add(cranium);

  // Maxilla & cheekbones
  const maxilla = new THREE.Mesh(
    createSculptedBlob(0.056, 0.042, 0.048, (v) => {
      if (v.y < -0.015) v.x *= 0.78;
    }, 20, 16),
    boneSkullMat
  );
  maxilla.position.set(0, 1.618, 0.046);
  skullGroup.add(maxilla);

  for (const s of [-1, 1]) {
    // Zygomatic arches (cheekbones)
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
      boneSkullMat
    );
    skullGroup.add(zygo);

    // Orbital rims & recessed dark eye sockets
    const socket = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 16, 14),
      mats.boneDarkSocket
    );
    socket.position.set(s * 0.030, 1.655, 0.074);
    socket.scale.set(1.06, 0.88, 0.65);
    skullGroup.add(socket);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.0225, 0.0045, 8, 20),
      boneSkullMat
    );
    rim.position.set(s * 0.030, 1.655, 0.084);
    rim.scale.set(1.08, 0.9, 0.7);
    rim.rotation.y = s * 0.22;
    skullGroup.add(rim);
  }

  // Piriform nasal cavity
  const nasal = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.026, 6), mats.boneDarkSocket);
  nasal.position.set(0, 1.628, 0.088);
  nasal.scale.set(0.95, 1.0, 0.45);
  skullGroup.add(nasal);

  // Articulated U-shaped mandible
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
    boneSkullMat
  );
  skullGroup.add(mandible);

  // Subtle dental arch
  const teeth = new THREE.Mesh(
    new THREE.TorusGeometry(0.031, 0.006, 8, 18, Math.PI),
    mats.tendon
  );
  teeth.position.set(0, 1.588, 0.056);
  teeth.rotation.x = Math.PI / 2;
  skullGroup.add(teeth);

  tagObject(skullGroup, 'crane', 'squelette');
  sys.add(skullGroup);

  // ---- 2. RACHIS ARTICULÉ (24 vertèbres + disques + sacrum) ----
  const spineGroup = new THREE.Group();
  const spineBoneMat = cloneMat(mats.bone);
  const discMat = cloneMat(mats.disc);

  const totalVerts = 24; // 7C + 12T + 5L
  for (let i = 0; i < totalVerts; i++) {
    const t = i / (totalVerts - 1);
    const y = 0.885 + t * 0.645; // L5 at 0.885 -> C1 at 1.53
    // True anatomical S-curve (lumbar lordosis, thoracic kyphosis, cervical lordosis)
    let z = -0.078;
    if (t < 0.25) z += Math.sin((t / 0.25) * Math.PI) * 0.024; // lumbar forward curve
    else if (t < 0.72) z -= Math.sin(((t - 0.25) / 0.47) * Math.PI) * 0.028; // thoracic back curve
    else z += Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.018; // cervical forward curve

    // Larger vertebral bodies in lumbar region, smaller in cervical
    const rx = 0.029 - t * 0.011;
    const rz = 0.024 - t * 0.009;
    const h = 0.021 - t * 0.006;

    const vBody = new THREE.Mesh(
      new THREE.CylinderGeometry(rx, rx * 1.04, h, 14),
      spineBoneMat
    );
    vBody.scale.set(1.0, 1.0, rz / rx);
    vBody.position.set(0, y, z);
    spineGroup.add(vBody);

    // Intervertebral disc
    if (i < totalVerts - 1) {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(rx * 1.02, rx * 1.02, h * 0.34, 14),
        discMat
      );
      disc.scale.set(1.0, 1.0, rz / rx);
      disc.position.set(0, y + h * 0.68, z);
      spineGroup.add(disc);
    }

    // Posterior spinous process (apophyse épineuse)
    const spinous = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.012, 0.024 + (1 - t) * 0.01),
      spineBoneMat
    );
    spinous.position.set(0, y - 0.004, z - rz - 0.013);
    spinous.rotation.x = t > 0.25 && t < 0.72 ? 0.55 : 0.2;
    spineGroup.add(spinous);

    // Lateral transverse processes
    for (const s of [-1, 1]) {
      const trans = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.006, 0.028 + (1 - t) * 0.014, 6),
        spineBoneMat
      );
      trans.rotation.z = s * (Math.PI / 2 - 0.15);
      trans.position.set(s * (rx + 0.011), y, z - rz * 0.45);
      spineGroup.add(trans);
    }
  }

  // Sculpted triangular sacrum + coccyx
  const sacrumGeo = createLoftedGeometry(
    [
      { y: 0.72, rx: 0.012, rz: 0.008, oz: -0.068 }, // coccyx tip
      { y: 0.76, rx: 0.024, rz: 0.014, oz: -0.088 },
      { y: 0.82, rx: 0.044, rz: 0.022, oz: -0.095 },
      { y: 0.875, rx: 0.056, rz: 0.028, oz: -0.082 },
    ],
    16,
    true
  );
  spineGroup.add(new THREE.Mesh(sacrumGeo, spineBoneMat));

  tagObject(spineGroup, 'rachis', 'squelette');
  sys.add(spineGroup);

  // ---- 3. CAGE THORACIQUE (12 paires de côtes, cartilages, sternum, clavicules, scapulas) ----
  const ribGroup = new THREE.Group();
  const ribBoneMat = cloneMat(mats.bone);
  const cartMat = cloneMat(mats.boneCartilage);

  // Sternum: manubrium + body + xiphoid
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
    ribBoneMat
  );
  ribGroup.add(manubrium);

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
    ribBoneMat
  );
  ribGroup.add(sternalBody);

  const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.032, 8), cartMat);
  xiphoid.position.set(0, 1.168, 0.110);
  xiphoid.rotation.x = Math.PI;
  xiphoid.scale.set(1, 1, 0.45);
  ribGroup.add(xiphoid);

  // 12 anatomically swept pairs of ribs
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
      const ribMesh = new THREE.Mesh(
        createVariableTube(ribPts, () => (r < 2 ? 0.0072 : 0.0062), 20, 8),
        ribBoneMat
      );
      ribGroup.add(ribMesh);

      // Translucent costal cartilage connecting true/false ribs to sternum/costal arch
      if (isTrue) {
        const sternTargetY = 1.375 - r * 0.0285;
        const sternTargetZ = r === 0 ? 0.086 : 0.098 + (r / 6) * 0.012;
        const cartPts = [
          new THREE.Vector3(endX, endY, endZ),
          new THREE.Vector3(s * 0.036, (endY + sternTargetY) * 0.5, (endZ + sternTargetZ) * 0.5 + 0.006),
          new THREE.Vector3(s * 0.019, sternTargetY, sternTargetZ),
        ];
        ribGroup.add(new THREE.Mesh(createVariableTube(cartPts, () => 0.006, 10, 8), cartMat));
      } else if (isFalse) {
        const archPts = [
          new THREE.Vector3(endX, endY, endZ),
          new THREE.Vector3(s * 0.056, endY + 0.022, endZ + 0.014),
          new THREE.Vector3(s * 0.024, 1.186 + (9 - r) * 0.005, 0.106),
        ];
        ribGroup.add(new THREE.Mesh(createVariableTube(archPts, () => 0.0055, 10, 8), cartMat));
      }
    }
  }

  // S-shaped clavicles + dorsal triangular scapulas
  for (const s of [-1, 1]) {
    const clavPts = [
      new THREE.Vector3(s * 0.024, 1.388, 0.082),
      new THREE.Vector3(s * 0.095, 1.402, 0.088),
      new THREE.Vector3(s * 0.165, 1.405, 0.045),
      new THREE.Vector3(s * 0.212, 1.398, 0.005),
    ];
    ribGroup.add(
      new THREE.Mesh(
        createVariableTube(clavPts, (t) => 0.0095 - Math.sin(t * Math.PI) * 0.002, 16, 8),
        ribBoneMat
      )
    );

    const scapulaShape = new THREE.Shape();
    scapulaShape.moveTo(0, 0);
    scapulaShape.lineTo(s * 0.095, 0.02);
    scapulaShape.lineTo(s * 0.105, -0.02);
    scapulaShape.lineTo(s * 0.018, -0.15);
    scapulaShape.closePath();
    const scapGeo = new THREE.ExtrudeGeometry(scapulaShape, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    const scap = new THREE.Mesh(scapGeo, ribBoneMat);
    scap.position.set(s * 0.068, 1.365, -0.108);
    scap.rotation.y = s * -0.22;
    ribGroup.add(scap);
  }

  tagObject(ribGroup, 'sternum-cotes', 'squelette');
  sys.add(ribGroup);

  // ---- 4. BASSIN (ailes iliaques, ischium, pubis, symphyse) ----
  const pelvisGroup = new THREE.Group();
  const pelvisMat = cloneMat(mats.bone);

  for (const s of [-1, 1]) {
    // Flared iliac wing
    const iliumGeo = createSculptedBlob(
      0.065,
      0.095,
      0.088,
      (v) => {
        // Flatten laterally into a curved fan-like blade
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

    // Pubic & ischial arch curving toward symphysis
    const pubicArch = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.105, 0.80, -0.008), // acetabulum
          new THREE.Vector3(s * 0.072, 0.735, -0.035), // ischial tuberosity
          new THREE.Vector3(s * 0.045, 0.74, 0.025),
          new THREE.Vector3(s * 0.012, 0.768, 0.066), // pubic symphysis
        ],
        (t) => 0.015 + Math.sin(t * Math.PI) * 0.005,
        18,
        10
      ),
      pelvisMat
    );
    pelvisGroup.add(pubicArch);

    // Acetabulum rim socket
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

  // ---- 5. HUMÉRUS + RADIUS/ULNA + MAIN ----
  const armBoneGroup = new THREE.Group();
  const armMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    // Humérus profilé avec tête, col et condyles distaux
    const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 14), armMat);
    humHead.position.set(s * 0.222, 1.372, -0.008);
    armBoneGroup.add(humHead);

    const humShaft = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 1.115, rx: 0.026, rz: 0.016, ox: s * 0.275, oz: -0.010 }, // distal epicondyles
          { y: 1.148, rx: 0.018, rz: 0.014, ox: s * 0.270, oz: -0.008 },
          { y: 1.245, rx: 0.014, rz: 0.015, ox: s * 0.256, oz: -0.006 }, // mid shaft
          { y: 1.335, rx: 0.017, rz: 0.017, ox: s * 0.240, oz: -0.006 }, // surgical neck
          { y: 1.368, rx: 0.025, rz: 0.024, ox: s * 0.232, oz: -0.008 },
        ],
        16,
        true
      ),
      armMat
    );
    armBoneGroup.add(humShaft);

    // Parallel Radius (latéral) & Ulna (médial)
    const radius = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.285, 1.112, -0.008),
          new THREE.Vector3(s * 0.304, 0.99, 0.004),
          new THREE.Vector3(s * 0.316, 0.865, 0.008),
        ],
        (t) => 0.0085 + (t > 0.8 ? 0.004 : 0),
        14,
        8
      ),
      armMat
    );
    const ulna = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.264, 1.12, -0.015), // olecranon
          new THREE.Vector3(s * 0.282, 0.99, -0.004),
          new THREE.Vector3(s * 0.296, 0.865, 0.002),
        ],
        (t) => 0.0105 - t * 0.0035,
        14,
        8
      ),
      armMat
    );
    armBoneGroup.add(radius, ulna);

    // Metacarpals / fingers
    for (let f = -1.5; f <= 1.5; f += 1) {
      const finger = new THREE.Mesh(
        createVariableTube(
          [
            new THREE.Vector3(s * (0.306 + f * 0.002), 0.85, 0.006 + f * 0.011),
            new THREE.Vector3(s * (0.316 + f * 0.002), 0.745 + Math.abs(f) * 0.012, 0.012 + f * 0.014),
          ],
          () => 0.0048,
          6,
          6
        ),
        armMat
      );
      armBoneGroup.add(finger);
    }
  }
  tagObject(armBoneGroup, 'humerus', 'squelette');
  sys.add(armBoneGroup);

  // ---- 6. FÉMUR (tête, col ~128°, grand trochanter, diaphyse, condyles + patella) ----
  const femurGroup = new THREE.Group();
  const femurMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    // Femoral head inside acetabulum
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 18, 16), femurMat);
    head.position.set(s * 0.106, 0.785, -0.002);
    femurGroup.add(head);

    // Angled femoral neck
    const neck = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.106, 0.785, -0.002),
          new THREE.Vector3(s * 0.146, 0.752, -0.002),
        ],
        () => 0.0155,
        8,
        12
      ),
      femurMat
    );
    femurGroup.add(neck);

    // Greater trochanter bump
    const troch = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), femurMat);
    troch.position.set(s * 0.152, 0.758, -0.008);
    troch.scale.set(0.9, 1.25, 0.9);
    femurGroup.add(troch);

    // Contoured diaphysis + distal condyles
    const shaft = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 0.425, rx: 0.036, rz: 0.028, ox: s * 0.112, oz: -0.004 }, // condyles
          { y: 0.468, rx: 0.024, rz: 0.022, ox: s * 0.115, oz: 0.0 },
          { y: 0.59, rx: 0.017, rz: 0.018, ox: s * 0.125, oz: 0.008 },  // bowed mid-shaft
          { y: 0.71, rx: 0.020, rz: 0.020, ox: s * 0.140, oz: 0.002 },
          { y: 0.755, rx: 0.024, rz: 0.022, ox: s * 0.146, oz: -0.002 },
        ],
        18,
        true
      ),
      femurMat
    );
    femurGroup.add(shaft);

    // Patella (rotule)
    const patella = new THREE.Mesh(
      createSculptedBlob(0.019, 0.021, 0.011, () => {}, 14, 12),
      femurMat
    );
    patella.position.set(s * 0.112, 0.435, 0.036);
    femurGroup.add(patella);
  }
  tagObject(femurGroup, 'femur', 'squelette');
  sys.add(femurGroup);

  // ---- 7. TIBIA, FIBULA & PIED ----
  const tibiaGroup = new THREE.Group();
  const tibiaMat = cloneMat(mats.bone);
  for (const s of [-1, 1]) {
    const tibia = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 0.055, rx: 0.022, rz: 0.019, ox: s * 0.102, oz: 0.0 }, // medial malleolus
          { y: 0.14, rx: 0.015, rz: 0.016, ox: s * 0.105, oz: 0.002 },
          { y: 0.28, rx: 0.018, rz: 0.020, ox: s * 0.106, oz: 0.004 }, // tibial crest
          { y: 0.39, rx: 0.032, rz: 0.024, ox: s * 0.108, oz: -0.002 }, // tibial plateau
        ],
        16,
        true
      ),
      tibiaMat
    );
    tibiaGroup.add(tibia);

    // Slender lateral fibula with lower malleolus
    const fibula = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.138, 0.382, -0.014),
          new THREE.Vector3(s * 0.136, 0.21, -0.012),
          new THREE.Vector3(s * 0.130, 0.044, -0.008), // lateral malleolus (lower!)
        ],
        (t) => (t < 0.08 || t > 0.9 ? 0.011 : 0.0068),
        14,
        8
      ),
      tibiaMat
    );
    tibiaGroup.add(fibula);

    // Arched foot skeleton
    const tarsus = new THREE.Mesh(
      createSculptedBlob(0.028, 0.022, 0.068, (v) => {
        if (v.z > 0) v.y -= v.z * 0.18;
      }, 16, 12),
      tibiaMat
    );
    tarsus.position.set(s * 0.106, 0.028, 0.026);
    tibiaGroup.add(tarsus);

    for (let m = -1.5; m <= 1.5; m += 1) {
      const meta = new THREE.Mesh(
        createVariableTube(
          [
            new THREE.Vector3(s * (0.108 + m * 0.011), 0.024, 0.04),
            new THREE.Vector3(s * (0.108 + m * 0.013), 0.012, 0.118 - Math.abs(m) * 0.008),
          ],
          () => 0.0052,
          6,
          6
        ),
        tibiaMat
      );
      tibiaGroup.add(meta);
    }
  }
  tagObject(tibiaGroup, 'tibia', 'squelette');
  sys.add(tibiaGroup);

  return sys;
}
