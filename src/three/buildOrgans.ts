import * as THREE from 'three';
import type { AnatomyMaterialBank } from './proceduralTextures';
import {
  cloneMat,
  createLoftedGeometry,
  createSculptedBlob,
  createVariableTube,
  tagObject,
} from './geometryHelpers';

export interface CardioBuildResult {
  group: THREE.Group;
  heartAssembly: THREE.Group;
  anteriorShell: THREE.Group;
  cutawayInterior: THREE.Group;
}

export function buildCardioSystem(mats: AnatomyMaterialBank): CardioBuildResult {
  const sys = new THREE.Group();
  sys.name = 'cardio';

  const heartAssembly = new THREE.Group();
  heartAssembly.name = 'heart-assembly';
  const H = new THREE.Vector3(0.022, 1.248, 0.048);
  heartAssembly.position.copy(H);

  const anteriorShell = new THREE.Group();
  anteriorShell.name = 'heart-anterior-shell';
  const cutawayInterior = new THREE.Group();
  cutawayInterior.name = 'heart-cutaway-interior';
  cutawayInterior.visible = false;

  // ---- VENTRICULE GAUCHE (épais, apex incliné à gauche) ----
  const lvMat = cloneMat(mats.heartMuscleLv);
  const lvGeo = createSculptedBlob(
    0.036,
    0.056,
    0.038,
    (v) => {
      if (v.y < 0) {
        const t = Math.min(1, -v.y / 0.056);
        v.x = v.x * (1 - t * 0.56) + t * 0.026;
        v.z = v.z * (1 - t * 0.52) + t * 0.014;
      }
      if (v.x < 0) v.x *= 0.85;
    },
    30,
    26
  );
  const lvMesh = new THREE.Mesh(lvGeo, lvMat);
  lvMesh.position.set(0.028, -0.028, -0.002);
  lvMesh.rotation.z = 0.24;
  tagObject(lvMesh, 'ventricule-gauche', 'cardio');
  anteriorShell.add(lvMesh);

  // ---- VENTRICULE DROIT ----
  const rvMat = cloneMat(mats.heartMuscleRv);
  const rvGeo = createSculptedBlob(
    0.034,
    0.048,
    0.032,
    (v) => {
      if (v.y < 0) {
        const t = Math.min(1, -v.y / 0.048);
        v.x = v.x * (1 - t * 0.58) + t * 0.022;
        v.z *= 1 - t * 0.52;
      }
      if (v.y > 0.015 && v.x > -0.01) {
        v.x += (v.y - 0.015) * 0.25;
      }
    },
    30,
    24
  );
  const rvMesh = new THREE.Mesh(rvGeo, rvMat);
  rvMesh.position.set(-0.002, -0.026, 0.022);
  rvMesh.rotation.z = 0.28;
  tagObject(rvMesh, 'ventricule-droit', 'cardio');
  anteriorShell.add(rvMesh);

  // Subtle epicardial fat cushion hugging interventricular groove (medical realism)
  const fatMat = cloneMat(mats.epicardialFat);
  const fatGroove = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.013, 0.014, 0.034),
        new THREE.Vector3(0.019, -0.012, 0.044),
        new THREE.Vector3(0.030, -0.042, 0.043),
      ],
      (t) => 0.0068 - t * 0.0032,
      16,
      8
    ),
    fatMat
  );
  tagObject(fatGroove, 'arteres-coronaires', 'cardio');
  anteriorShell.add(fatGroove);

  // ---- ATRIUM DROIT + AURICULE ----
  const raGroup = new THREE.Group();
  const raMat = cloneMat(mats.heartAtriumR);
  const raBody = new THREE.Mesh(
    createSculptedBlob(0.028, 0.032, 0.026, (v) => {
      if (v.z > 0.01 && v.y > 0) v.x += 0.008;
    }, 24, 20),
    raMat
  );
  raBody.position.set(-0.034, 0.018, 0.006);
  const rAuricle = new THREE.Mesh(createSculptedBlob(0.018, 0.013, 0.016, () => {}, 16, 12), raMat);
  rAuricle.position.set(-0.022, 0.028, 0.024);
  raGroup.add(raBody, rAuricle);
  tagObject(raGroup, 'oreillette-droite', 'cardio');
  heartAssembly.add(raGroup);

  // ---- ATRIUM GAUCHE + AURICULE ----
  const laGroup = new THREE.Group();
  const laMat = cloneMat(mats.heartAtriumL);
  const laBody = new THREE.Mesh(createSculptedBlob(0.030, 0.026, 0.024, () => {}, 24, 20), laMat);
  laBody.position.set(0.024, 0.024, -0.024);
  const lAuricle = new THREE.Mesh(createSculptedBlob(0.016, 0.012, 0.014, () => {}, 16, 12), laMat);
  lAuricle.position.set(0.044, 0.028, 0.006);
  laGroup.add(laBody, lAuricle);
  tagObject(laGroup, 'oreillette-gauche', 'cardio');
  heartAssembly.add(laGroup);

  // ---- INTERIOR CUTAWAY (exposed when "Coupe cœur (Valves)" is active) ----
  const backShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 28, 22, Math.PI, Math.PI),
    cloneMat(mats.heartInterior)
  );
  backShell.position.set(0.006, -0.018, -0.004);
  backShell.scale.set(1.06, 1.15, 0.80);
  backShell.rotation.z = 0.22;
  cutawayInterior.add(backShell);

  const cutawayRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.0065, 10, 32),
    cloneMat(mats.heartMuscleLv)
  );
  cutawayRim.position.set(0.006, -0.018, 0.004);
  cutawayRim.scale.set(1.04, 1.13, 0.65);
  cutawayRim.rotation.z = 0.22;
  cutawayInterior.add(cutawayRim);

  const septum = new THREE.Mesh(
    createLoftedGeometry(
      [
        { y: -0.072, rx: 0.009, rz: 0.018, ox: 0.036, oz: 0.002 },
        { y: -0.042, rx: 0.011, rz: 0.026, ox: 0.019, oz: 0.002 },
        { y: -0.002, rx: 0.008, rz: 0.028, ox: 0.004, oz: 0.004 },
      ],
      14,
      true
    ),
    cloneMat(mats.heartMuscleLv)
  );
  cutawayInterior.add(septum);

  const makeAVValve = (pos: THREE.Vector3, leaflets: number, radius: number, id: string) => {
    const g = new THREE.Group();
    g.position.copy(pos);
    const vMat = cloneMat(mats.valveLeaflet);
    const cMat = cloneMat(mats.chordae);
    const pMat = cloneMat(mats.heartMuscleLv);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.0032, 8, 22), vMat);
    ring.rotation.x = Math.PI / 2 - 0.18;
    g.add(ring);

    for (let i = 0; i < leaflets; i++) {
      const a = (i / leaflets) * Math.PI * 2 + 0.35;
      const cusp = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.72, 0.017, 12, 1, true, 0, Math.PI * 1.1),
        vMat
      );
      cusp.rotation.x = Math.PI;
      cusp.rotation.y = a;
      cusp.position.set(Math.cos(a) * radius * 0.22, -0.009, Math.sin(a) * radius * 0.22);
      g.add(cusp);

      for (const offset of [-0.18, 0.18]) {
        const chordPts = [
          new THREE.Vector3(Math.cos(a + offset) * radius * 0.45, -0.015, Math.sin(a + offset) * radius * 0.45),
          new THREE.Vector3(Math.cos(a) * radius * 0.56, -0.034, Math.sin(a) * radius * 0.38),
        ];
        g.add(new THREE.Mesh(createVariableTube(chordPts, () => 0.001, 6, 4), cMat));
      }
      const pap = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.017, 8), pMat);
      pap.position.set(Math.cos(a) * radius * 0.58, -0.042, Math.sin(a) * radius * 0.40);
      g.add(pap);
    }

    tagObject(g, id, 'cardio');
    return g;
  };

  cutawayInterior.add(makeAVValve(new THREE.Vector3(0.028, 0.006, 0.008), 2, 0.0155, 'valve-mitrale'));
  cutawayInterior.add(makeAVValve(new THREE.Vector3(-0.015, 0.002, 0.012), 3, 0.016, 'valve-tricuspide'));

  const aorticValveGroup = new THREE.Group();
  aorticValveGroup.position.set(0.008, 0.026, 0.006);
  const aoVMat = cloneMat(mats.valveLeaflet);
  const aoRing = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0028, 8, 20), aoVMat);
  aoRing.rotation.x = Math.PI / 2;
  aorticValveGroup.add(aoRing);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const pocket = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8, 0, Math.PI), aoVMat);
    pocket.position.set(Math.cos(a) * 0.0065, 0, Math.sin(a) * 0.0065);
    pocket.rotation.x = Math.PI / 2;
    pocket.rotation.z = -a;
    aorticValveGroup.add(pocket);
  }
  tagObject(aorticValveGroup, 'valve-aortique', 'cardio');
  cutawayInterior.add(aorticValveGroup);

  // ---- ARTÈRES CORONAIRES ----
  const coroGroup = new THREE.Group();
  const coroMat = cloneMat(mats.coronary);
  const lad = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.014, 0.018, 0.032),
        new THREE.Vector3(0.018, -0.006, 0.048),
        new THREE.Vector3(0.028, -0.034, 0.049),
        new THREE.Vector3(0.040, -0.062, 0.034),
      ],
      (t) => 0.0033 - t * 0.0014,
      22,
      8
    ),
    coroMat
  );
  const diag = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.021, -0.016, 0.048),
        new THREE.Vector3(0.042, -0.028, 0.040),
        new THREE.Vector3(0.056, -0.044, 0.024),
      ],
      (t) => 0.0023 - t * 0.0009,
      12,
      6
    ),
    coroMat
  );
  const rca = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.004, 0.016, 0.030),
        new THREE.Vector3(-0.024, 0.002, 0.038),
        new THREE.Vector3(-0.028, -0.024, 0.036),
        new THREE.Vector3(-0.012, -0.046, 0.036),
      ],
      (t) => 0.0029 - t * 0.001,
      18,
      8
    ),
    coroMat
  );
  coroGroup.add(lad, diag, rca);
  tagObject(coroGroup, 'arteres-coronaires', 'cardio');
  anteriorShell.add(coroGroup);

  // ---- TRONC PULMONAIRE ----
  const pulmGroup = new THREE.Group();
  const pulmMat = cloneMat(mats.vein);
  const pulmTrunk = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.004, 0.012, 0.028),
        new THREE.Vector3(0.006, 0.046, 0.026),
        new THREE.Vector3(0.012, 0.068, 0.008),
      ],
      () => 0.0135,
      16,
      12
    ),
    pulmMat
  );
  const pulmRight = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.012, 0.068, 0.008),
        new THREE.Vector3(-0.036, 0.064, -0.012),
        new THREE.Vector3(-0.088, 0.042, -0.018),
      ],
      (t) => 0.0105 - t * 0.002,
      14,
      10
    ),
    pulmMat
  );
  const pulmLeft = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.012, 0.068, 0.008),
        new THREE.Vector3(0.056, 0.066, -0.010),
        new THREE.Vector3(0.092, 0.048, -0.016),
      ],
      (t) => 0.0105 - t * 0.002,
      14,
      10
    ),
    pulmMat
  );
  pulmGroup.add(pulmTrunk, pulmRight, pulmLeft);
  tagObject(pulmGroup, 'tronc-pulmonaire', 'cardio');
  heartAssembly.add(pulmGroup);

  // ---- AORTE (crosse + 3 branches + descendante) ----
  const aortaGroup = new THREE.Group();
  const aoMat = cloneMat(mats.artery);
  const aortaArch = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.008, 0.024, 0.005),
        new THREE.Vector3(0.012, 0.072, 0.006),
        new THREE.Vector3(-0.004, 0.098, -0.012),
        new THREE.Vector3(-0.022, 0.078, -0.042),
        new THREE.Vector3(-0.022, -0.08, -0.056),
        new THREE.Vector3(-0.018, -0.34, -0.052),
      ],
      (t) => 0.0155 - t * 0.004,
      36,
      14
    ),
    aoMat
  );
  const bct = new THREE.Mesh(
    createVariableTube([new THREE.Vector3(-0.006, 0.092, -0.004), new THREE.Vector3(-0.026, 0.145, -0.008)], () => 0.0075, 10, 10),
    aoMat
  );
  const lcc = new THREE.Mesh(
    createVariableTube([new THREE.Vector3(0.003, 0.097, -0.009), new THREE.Vector3(0.024, 0.175, -0.016)], () => 0.0062, 10, 10),
    aoMat
  );
  const lsc = new THREE.Mesh(
    createVariableTube([new THREE.Vector3(0.008, 0.092, -0.020), new THREE.Vector3(0.068, 0.135, -0.024)], () => 0.0064, 10, 10),
    aoMat
  );
  aortaGroup.add(aortaArch, bct, lcc, lsc);
  tagObject(aortaGroup, 'aorte', 'cardio');
  heartAssembly.add(aortaGroup);

  // ---- VEINES CAVES (sup. & inf.) — ISOLÉES ----
  const vcGroup = new THREE.Group();
  const vcMat = cloneMat(mats.vein);
  const svc = new THREE.Mesh(
    createVariableTube([new THREE.Vector3(-0.038, 0.034, 0.002), new THREE.Vector3(-0.042, 0.135, -0.006)], () => 0.011, 10, 10),
    vcMat
  );
  const ivc = new THREE.Mesh(
    createVariableTube(
      [new THREE.Vector3(-0.032, -0.012, -0.012), new THREE.Vector3(-0.036, -0.18, -0.042), new THREE.Vector3(-0.030, -0.34, -0.048)],
      () => 0.012,
      16,
      10
    ),
    vcMat
  );
  vcGroup.add(svc, ivc);
  tagObject(vcGroup, 'veines-caves', 'cardio');
  heartAssembly.add(vcGroup);

  // 4 pulmonary veins attached to left atrium
  for (const [sx, sy] of [
    [-0.04, 0.03],
    [-0.04, 0.015],
    [0.062, 0.032],
    [0.062, 0.016],
  ]) {
    const pv = new THREE.Mesh(
      createVariableTube([new THREE.Vector3(0.024, sy, -0.026), new THREE.Vector3(sx, sy, -0.024)], () => 0.0055, 6, 8),
      cloneMat(mats.artery)
    );
    tagObject(pv, 'oreillette-gauche', 'cardio');
    heartAssembly.add(pv);
  }

  heartAssembly.add(anteriorShell, cutawayInterior);
  sys.add(heartAssembly);

  // Peripheral arterial/venous context tagged to aorte / veines-caves
  for (const s of [-1, 1]) {
    const carotid = new THREE.Mesh(
      createVariableTube([new THREE.Vector3(s * 0.026, 1.38, 0.034), new THREE.Vector3(s * 0.028, 1.56, 0.012)], () => 0.0048, 10, 8),
      cloneMat(mats.artery)
    );
    tagObject(carotid, 'aorte', 'cardio');
    const iliacArt = new THREE.Mesh(
      createVariableTube(
        [new THREE.Vector3(0.004, 0.908, -0.004), new THREE.Vector3(s * 0.064, 0.78, 0.018), new THREE.Vector3(s * 0.092, 0.56, 0.024), new THREE.Vector3(s * 0.094, 0.36, 0.016)],
        (t) => 0.007 - t * 0.0025,
        18,
        8
      ),
      cloneMat(mats.artery)
    );
    tagObject(iliacArt, 'aorte', 'cardio');
    const iliacVein = new THREE.Mesh(
      createVariableTube(
        [new THREE.Vector3(-0.008, 0.908, 0.002), new THREE.Vector3(s * 0.076, 0.78, 0.012), new THREE.Vector3(s * 0.102, 0.56, 0.018)],
        (t) => 0.0075 - t * 0.0025,
        16,
        8
      ),
      cloneMat(mats.vein)
    );
    tagObject(iliacVein, 'veines-caves', 'cardio');
    sys.add(carotid, iliacArt, iliacVein);
  }

  return { group: sys, heartAssembly, anteriorShell, cutawayInterior };
}

export function buildNervousSystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'nerveux';

  // Sculpted unified bilateral cerebrum with subtle cortical folding per lobe
  const makeHemisphereLobe = (
    rx: number,
    ry: number,
    rz: number,
    pos: [number, number, number],
    mat: THREE.Material,
    id: string
  ) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const geo = createSculptedBlob(
        rx,
        ry,
        rz,
        (v) => {
          if (s * v.x < -0.003) v.x *= 0.22;
          // 3D gyral/sulcal undulating relief so brain silhouette looks genuinely folded
          const fold =
            Math.sin(v.y * 165 + v.z * 115) * 0.0026 +
            Math.cos(v.x * 145 - v.z * 135) * 0.0020;
          v.x += Math.sign(v.x || 1) * fold * 0.6;
          v.y += fold * 0.65;
          v.z += fold * 0.5;
        },
        30,
        24
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(s * pos[0], pos[1], pos[2]);
      g.add(mesh);
    }
    tagObject(g, id, 'nerveux');
    return g;
  };

  sys.add(makeHemisphereLobe(0.044, 0.052, 0.060, [0.024, 1.690, 0.026], cloneMat(mats.brainFrontal), 'lobe-frontal'));
  sys.add(makeHemisphereLobe(0.045, 0.051, 0.056, [0.025, 1.706, -0.024], cloneMat(mats.brainParietal), 'lobe-parietal'));
  sys.add(makeHemisphereLobe(0.032, 0.034, 0.060, [0.044, 1.652, -0.004], cloneMat(mats.brainTemporal), 'lobe-temporal'));
  sys.add(makeHemisphereLobe(0.038, 0.040, 0.046, [0.020, 1.672, -0.068], cloneMat(mats.brainOccipital), 'lobe-occipital'));

  // Foliated Cervelet
  const cerebGroup = new THREE.Group();
  const cMat = cloneMat(mats.cerebellum);
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(createSculptedBlob(0.030, 0.024, 0.030, () => {}, 24, 18), cMat);
    ch.position.set(s * 0.024, 1.602, -0.062);
    cerebGroup.add(ch);
  }
  const vermis = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 12), cMat);
  vermis.position.set(0, 1.602, -0.068);
  vermis.scale.set(0.75, 1.1, 1.25);
  cerebGroup.add(vermis);
  tagObject(cerebGroup, 'cervelet', 'nerveux');
  sys.add(cerebGroup);

  // Tronc cérébral
  const stemGroup = new THREE.Group();
  const sMat = cloneMat(mats.brainstem);
  const midbrain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.028, 14), sMat);
  midbrain.position.set(0, 1.635, -0.024);
  midbrain.rotation.x = 0.22;
  const pons = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 14), sMat);
  pons.position.set(0, 1.612, -0.022);
  pons.scale.set(1.06, 0.85, 0.96);
  const medulla = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.0095, 0.044, 14), sMat);
  medulla.position.set(0, 1.576, -0.036);
  medulla.rotation.x = 0.14;
  stemGroup.add(midbrain, pons, medulla);
  tagObject(stemGroup, 'tronc-cerebral', 'nerveux');
  sys.add(stemGroup);

  // Moelle épinière + queue de cheval + racines spinales
  const cordGroup = new THREE.Group();
  const cordMat = cloneMat(mats.nerve);
  const cordCurve = [
    new THREE.Vector3(0, 1.555, -0.044),
    new THREE.Vector3(0, 1.44, -0.068),
    new THREE.Vector3(0, 1.26, -0.095),
    new THREE.Vector3(0, 1.07, -0.072),
  ];
  cordGroup.add(new THREE.Mesh(createVariableTube(cordCurve, (t) => 0.0085 - t * 0.003, 28, 10), cordMat));

  for (let i = -2; i <= 2; i++) {
    cordGroup.add(
      new THREE.Mesh(
        createVariableTube(
          [new THREE.Vector3(i * 0.003, 1.07, -0.072), new THREE.Vector3(i * 0.008, 0.94, -0.065), new THREE.Vector3(i * 0.014, 0.81, -0.078)],
          () => 0.0018,
          12,
          6
        ),
        cordMat
      )
    );
  }
  for (const s of [-1, 1]) {
    for (let r = 0; r < 9; r++) {
      const y = 1.48 - r * 0.05;
      cordGroup.add(
        new THREE.Mesh(
          createVariableTube([new THREE.Vector3(0, y, -0.076), new THREE.Vector3(s * 0.055, y - 0.018, -0.055)], () => 0.0018, 6, 6),
          cordMat
        )
      );
    }
    cordGroup.add(
      new THREE.Mesh(
        createVariableTube(
          [new THREE.Vector3(s * 0.025, 0.84, -0.066), new THREE.Vector3(s * 0.115, 0.72, -0.048), new THREE.Vector3(s * 0.118, 0.44, -0.036), new THREE.Vector3(s * 0.112, 0.16, -0.028)],
          (t) => 0.004 - t * 0.0018,
          18,
          6
        ),
        cordMat
      )
    );
  }
  tagObject(cordGroup, 'moelle-epiniere', 'nerveux');
  sys.add(cordGroup);

  return sys;
}

export function buildRespiratorySystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'respiratoire';

  // ---- LARYNX — ISOLÉ ----
  const larynxGroup = new THREE.Group();
  const larynxMat = cloneMat(mats.boneCartilage);
  const larynx = new THREE.Mesh(
    createLoftedGeometry(
      [
        { y: 1.46, rx: 0.015, rz: 0.014, oz: 0.016 },
        { y: 1.495, rx: 0.022, rz: 0.020, oz: 0.023 },
        { y: 1.522, rx: 0.016, rz: 0.015, oz: 0.018 },
      ],
      16,
      true
    ),
    larynxMat
  );
  larynxGroup.add(larynx);
  tagObject(larynxGroup, 'larynx', 'respiratoire');
  sys.add(larynxGroup);

  // ---- TRACHÉE — ISOLÉE ----
  const tracheeGroup = new THREE.Group();
  const trMat = cloneMat(mats.trachea);
  const trRingMat = cloneMat(mats.boneCartilage);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.0145, 0.145, 16), trMat);
  tube.position.set(0, 1.388, 0.014);
  tracheeGroup.add(tube);
  for (let i = 0; i < 12; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0026, 6, 18, Math.PI * 1.45), trRingMat);
    ring.position.set(0, 1.325 + i * 0.0115, 0.014);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = -Math.PI * 0.22;
    tracheeGroup.add(ring);
  }
  tagObject(tracheeGroup, 'trachee', 'respiratoire');
  sys.add(tracheeGroup);

  // ---- BRONCHES SOUCHES & ARBRE BRONCHIQUE — ISOLÉES ----
  const bronchesGroup = new THREE.Group();
  const brMat = cloneMat(mats.trachea);
  for (const s of [-1, 1]) {
    const primary = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(0, 1.312, 0.014),
          new THREE.Vector3(s * 0.048, 1.288 - (s < 0 ? 0.008 : 0), 0.010),
          new THREE.Vector3(s * 0.098, 1.256, 0.008),
        ],
        (t) => 0.0115 - t * 0.0045,
        14,
        10
      ),
      brMat
    );
    bronchesGroup.add(primary);
    // Secondary lobar twigs for realistic silhouette when isolated
    for (const dy of [0.032, -0.028]) {
      bronchesGroup.add(
        new THREE.Mesh(
          createVariableTube(
            [
              new THREE.Vector3(s * 0.068, 1.272, 0.008),
              new THREE.Vector3(s * 0.112, 1.272 + dy, 0.006),
            ],
            (t) => 0.006 - t * 0.0025,
            8,
            8
          ),
          brMat
        )
      );
    }
  }
  tagObject(bronchesGroup, 'bronches', 'respiratoire');
  sys.add(bronchesGroup);

  // ---- POUMON DROIT (3 lobes, 2 scissures) ----
  const lungRGroup = new THREE.Group();
  const lrMat = cloneMat(mats.lungRight);
  const lrGeo = createSculptedBlob(
    0.072,
    0.132,
    0.076,
    (v) => {
      if (v.y > 0) {
        const t = v.y / 0.132;
        v.x *= 1 - t * 0.42;
        v.z *= 1 - t * 0.34;
      }
      if (v.y < -0.085) v.y += Math.max(0, 0.04 - Math.hypot(v.x, v.z)) * 0.8;
      if (v.x > 0.028) v.x = 0.028 + (v.x - 0.028) * 0.4;
    },
    32,
    26
  );
  const lrMesh = new THREE.Mesh(lrGeo, lrMat);
  lrMesh.position.set(-0.094, 1.252, 0.008);
  const fOblR = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0022, 6, 28, Math.PI * 1.1), cloneMat(mats.lungFissure));
  fOblR.position.set(-0.096, 1.235, 0.010);
  fOblR.rotation.set(0.68, -0.3, 0.45);
  const fHorR = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0022, 6, 24, Math.PI * 0.65), cloneMat(mats.lungFissure));
  fHorR.position.set(-0.095, 1.268, 0.018);
  fHorR.rotation.set(Math.PI / 2, 0.08, -0.5);
  lungRGroup.add(lrMesh, fOblR, fHorR);
  tagObject(lungRGroup, 'poumon-droit', 'respiratoire');
  sys.add(lungRGroup);

  // ---- POUMON GAUCHE (2 lobes + incisure cardiaque) ----
  const lungLGroup = new THREE.Group();
  const llMat = cloneMat(mats.lungLeft);
  const llGeo = createSculptedBlob(
    0.068,
    0.130,
    0.074,
    (v) => {
      if (v.y > 0) {
        const t = v.y / 0.130;
        v.x *= 1 - t * 0.42;
        v.z *= 1 - t * 0.34;
      }
      if (v.x < 0.01 && v.y < 0.025 && v.y > -0.10 && v.z > -0.02) {
        const dist = Math.hypot(v.x + 0.02, v.y + 0.035);
        if (dist < 0.075) v.x += (0.075 - dist) * 0.52;
      }
      if (v.y < -0.085) v.y += Math.max(0, 0.04 - Math.hypot(v.x, v.z)) * 0.8;
    },
    32,
    26
  );
  const llMesh = new THREE.Mesh(llGeo, llMat);
  llMesh.position.set(0.098, 1.250, 0.008);
  const fOblL = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0022, 6, 26, Math.PI * 1.1), cloneMat(mats.lungFissure));
  fOblL.position.set(0.100, 1.236, 0.010);
  fOblL.rotation.set(0.72, 0.3, -0.45);
  lungLGroup.add(llMesh, fOblL);
  tagObject(lungLGroup, 'poumon-gauche', 'respiratoire');
  sys.add(lungLGroup);

  // ---- DIAPHRAGME ----
  const diaphGroup = new THREE.Group();
  const dMat = cloneMat(mats.diaphragm);
  for (const s of [-1, 1]) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), dMat);
    dome.position.set(s * 0.064, s < 0 ? 1.072 : 1.058, 0.006);
    dome.scale.set(1.06, 0.62, 0.88);
    diaphGroup.add(dome);
  }
  const centralTendon = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 10), cloneMat(mats.tendon));
  centralTendon.position.set(0, 1.106, 0.016);
  centralTendon.scale.set(1.25, 0.16, 0.72);
  diaphGroup.add(centralTendon);
  tagObject(diaphGroup, 'diaphragme', 'respiratoire');
  sys.add(diaphGroup);

  return sys;
}

export function buildDigestifSystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'digestif';

  // ---- ŒSOPHAGE — ISOLÉ ----
  const esophGroup = new THREE.Group();
  const esoph = new THREE.Mesh(
    createVariableTube(
      [new THREE.Vector3(0, 1.44, -0.008), new THREE.Vector3(-0.004, 1.24, -0.022), new THREE.Vector3(0.018, 1.09, 0.018)],
      () => 0.0095,
      20,
      10
    ),
    cloneMat(mats.esophagus)
  );
  esophGroup.add(esoph);
  tagObject(esophGroup, 'oesophage', 'digestif');
  sys.add(esophGroup);

  // ---- FOIE (avec ligament falciforme) — ISOLÉ ----
  const liverGroup = new THREE.Group();
  const livMat = cloneMat(mats.liver);
  const liverGeo = createSculptedBlob(
    0.105,
    0.058,
    0.068,
    (v) => {
      if (v.x > 0) {
        const t = Math.min(1, v.x / 0.105);
        v.y *= 1 - t * 0.56;
        v.z *= 1 - t * 0.48;
        v.y += t * 0.022;
      }
      if (v.y < -0.02 && v.x > -0.03) v.y += 0.012;
    },
    30,
    24
  );
  const liverMesh = new THREE.Mesh(liverGeo, livMat);
  liverMesh.position.set(-0.048, 1.062, 0.040);
  liverMesh.rotation.z = 0.08;
  liverGroup.add(liverMesh);
  // Ligament falciforme dividing right & left lobes
  const falciform = new THREE.Mesh(
    createVariableTube(
      [new THREE.Vector3(-0.016, 1.112, 0.072), new THREE.Vector3(-0.012, 1.068, 0.095), new THREE.Vector3(-0.008, 1.028, 0.082)],
      () => 0.003,
      10,
      6
    ),
    cloneMat(mats.falciformLigament)
  );
  liverGroup.add(falciform);
  tagObject(liverGroup, 'foie', 'digestif');
  sys.add(liverGroup);

  // ---- VÉSICULE BILIAIRE — ISOLÉE ----
  const gbGroup = new THREE.Group();
  const gbMat = cloneMat(mats.gallbladder);
  const gb = new THREE.Mesh(
    createSculptedBlob(0.014, 0.025, 0.014, (v) => {
      if (v.y > 0) v.x *= 0.65;
    }, 18, 14),
    gbMat
  );
  gb.position.set(-0.042, 1.012, 0.068);
  gb.rotation.z = 0.35;
  const cysticDuct = new THREE.Mesh(
    createVariableTube([new THREE.Vector3(-0.036, 1.032, 0.062), new THREE.Vector3(-0.018, 1.012, 0.036)], () => 0.0028, 8, 6),
    gbMat
  );
  gbGroup.add(gb, cysticDuct);
  tagObject(gbGroup, 'vesicule-biliaire', 'digestif');
  sys.add(gbGroup);

  // ---- ESTOMAC — ISOLÉ ----
  const stomachGroup = new THREE.Group();
  const stMat = cloneMat(mats.stomach);
  const stomachMesh = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.018, 1.088, 0.028),
        new THREE.Vector3(0.062, 1.095, 0.032),
        new THREE.Vector3(0.078, 1.032, 0.042),
        new THREE.Vector3(0.056, 0.976, 0.044),
        new THREE.Vector3(0.012, 0.985, 0.030),
      ],
      (t) => 0.014 + Math.sin(t * Math.PI) * 0.030,
      26,
      16
    ),
    stMat
  );
  stomachGroup.add(stomachMesh);
  tagObject(stomachGroup, 'estomac', 'digestif');
  sys.add(stomachGroup);

  // ---- PANCRÉAS — ISOLÉ ----
  const pancGroup = new THREE.Group();
  const pMat = cloneMat(mats.pancreas);
  const pancreas = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.012, 0.982, 0.002),
        new THREE.Vector3(0.026, 0.992, -0.002),
        new THREE.Vector3(0.088, 1.012, -0.012),
      ],
      (t) => 0.019 - t * 0.0075 + Math.sin(t * 28) * 0.0018,
      24,
      12
    ),
    pMat
  );
  pancGroup.add(pancreas);
  tagObject(pancGroup, 'pancreas', 'digestif');
  sys.add(pancGroup);

  // ---- RATE — ISOLÉE ----
  const spleenGroup = new THREE.Group();
  const spleen = new THREE.Mesh(createSculptedBlob(0.028, 0.044, 0.034, () => {}, 22, 18), cloneMat(mats.spleen));
  spleen.position.set(0.112, 1.055, -0.014);
  spleen.rotation.z = -0.3;
  spleenGroup.add(spleen);
  tagObject(spleenGroup, 'rate', 'digestif');
  sys.add(spleenGroup);

  // ---- INTESTIN GRÊLE (duodénum + jéjunum/iléon) — ISOLÉ ----
  const siGroup = new THREE.Group();
  const siMat = cloneMat(mats.smallIntestine);
  const duodenum = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.012, 0.985, 0.028),
        new THREE.Vector3(-0.028, 0.985, 0.006),
        new THREE.Vector3(-0.032, 0.946, -0.006),
        new THREE.Vector3(0.016, 0.944, 0.004),
      ],
      () => 0.0125,
      16,
      10
    ),
    siMat
  );
  const siPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const x = Math.sin(t * Math.PI * 5.2) * (0.058 - Math.abs(t - 0.5) * 0.025);
    const y = 0.935 - t * 0.115 + Math.cos(t * Math.PI * 10.4) * 0.010;
    const z = 0.044 + Math.cos(t * Math.PI * 5.2) * 0.014;
    siPts.push(new THREE.Vector3(x, y, z));
  }
  siGroup.add(duodenum, new THREE.Mesh(createVariableTube(siPts, () => 0.0135, 68, 12), siMat));
  tagObject(siGroup, 'intestin-grele', 'digestif');
  sys.add(siGroup);

  // ---- CÔLON (haustré + taenia coli) — ISOLÉ ----
  const colGroup = new THREE.Group();
  const colMat = cloneMat(mats.colon);
  const colonPts = [
    new THREE.Vector3(-0.088, 0.845, 0.038),
    new THREE.Vector3(-0.095, 0.975, 0.032),
    new THREE.Vector3(-0.010, 0.962, 0.056),
    new THREE.Vector3(0.092, 0.992, 0.032),
    new THREE.Vector3(0.094, 0.855, 0.026),
    new THREE.Vector3(0.038, 0.808, 0.022),
    new THREE.Vector3(0.0, 0.768, -0.022),
  ];
  const colonMesh = new THREE.Mesh(
    createVariableTube(colonPts, (t) => 0.021 + Math.sin(t * 48) * 0.0038, 64, 14),
    colMat
  );
  const taeniaPts = colonPts.map((p) => new THREE.Vector3(p.x, p.y, p.z + 0.019));
  const taenia = new THREE.Mesh(
    createVariableTube(taeniaPts, () => 0.0032, 48, 6),
    cloneMat(mats.taeniaColi)
  );
  colGroup.add(colonMesh, taenia);
  tagObject(colGroup, 'colon', 'digestif');
  sys.add(colGroup);

  // ---- REIN DROIT & REIN GAUCHE — STRICTEMENT SÉPARÉS ----
  for (const s of [-1, 1]) {
    const isRight = s < 0;
    const y = isRight ? 0.986 : 1.008;
    const kGroup = new THREE.Group();
    const kMat = cloneMat(mats.kidney);
    const kGeo = createSculptedBlob(
      0.026,
      0.047,
      0.023,
      (v) => {
        const midFactor = Math.max(0, 1 - Math.abs(v.y) / 0.036);
        if (s * v.x < 0) v.x += s * midFactor * 0.013;
        else v.x += s * midFactor * 0.004;
      },
      24,
      20
    );
    const kidney = new THREE.Mesh(kGeo, kMat);
    kidney.position.set(s * 0.064, y, -0.042);
    kidney.rotation.z = s * -0.14;
    const adrenal = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.018, 10), cloneMat(mats.adrenal));
    adrenal.position.set(s * 0.056, y + 0.049, -0.042);
    adrenal.scale.set(1.1, 0.8, 0.65);
    kGroup.add(kidney, adrenal);
    tagObject(kGroup, isRight ? 'rein-droit' : 'rein-gauche', 'digestif');
    sys.add(kGroup);
  }

  // ---- URETÈRES — ISOLÉS ----
  const ureterGroup = new THREE.Group();
  const uMat = cloneMat(mats.ureter);
  for (const s of [-1, 1]) {
    const y = s < 0 ? 0.986 : 1.008;
    ureterGroup.add(
      new THREE.Mesh(
        createVariableTube(
          [new THREE.Vector3(s * 0.048, y - 0.004, -0.036), new THREE.Vector3(s * 0.034, 0.86, -0.022), new THREE.Vector3(s * 0.016, 0.772, 0.032)],
          () => 0.0032,
          14,
          6
        ),
        uMat
      )
    );
  }
  tagObject(ureterGroup, 'ureteres', 'digestif');
  sys.add(ureterGroup);

  // ---- VESSIE — ISOLÉE ----
  const bladderGroup = new THREE.Group();
  const bladder = new THREE.Mesh(new THREE.SphereGeometry(0.028, 18, 16), cloneMat(mats.bladder));
  bladder.position.set(0, 0.768, 0.038);
  bladder.scale.set(1.06, 0.86, 0.96);
  bladderGroup.add(bladder);
  tagObject(bladderGroup, 'vessie', 'digestif');
  sys.add(bladderGroup);

  return sys;
}

export function buildMuscularSystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'musculaire';

  // Grand pectoral
  const pecGroup = new THREE.Group();
  const pecMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(
      createSculptedBlob(0.095, 0.068, 0.032, (v) => {
        if (s * v.x > 0) {
          v.y *= 0.58;
          v.z -= 0.016;
        }
      }, 24, 18),
      pecMat
    );
    pec.position.set(s * 0.094, 1.305, 0.092);
    pec.rotation.y = s * 0.24;
    pec.rotation.z = s * 0.08;
    pecGroup.add(pec);
  }
  tagObject(pecGroup, 'pectoral', 'musculaire');
  sys.add(pecGroup);

  // Deltoïde
  const deltGroup = new THREE.Group();
  const deltMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    deltGroup.add(
      new THREE.Mesh(
        createLoftedGeometry(
          [
            { y: 1.26, rx: 0.022, rz: 0.022, ox: s * 0.262, oz: -0.004 },
            { y: 1.33, rx: 0.044, rz: 0.052, ox: s * 0.258, oz: -0.006 },
            { y: 1.385, rx: 0.052, rz: 0.058, ox: s * 0.242, oz: -0.008 },
            { y: 1.422, rx: 0.036, rz: 0.038, ox: s * 0.215, oz: -0.008 },
          ],
          20,
          true
        ),
        deltMat
      )
    );
  }
  tagObject(deltGroup, 'deltoide', 'musculaire');
  sys.add(deltGroup);

  // Biceps brachial
  const bicGroup = new THREE.Group();
  const bicMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    bicGroup.add(
      new THREE.Mesh(
        createLoftedGeometry(
          [
            { y: 1.135, rx: 0.016, rz: 0.016, ox: s * 0.278, oz: 0.012 },
            { y: 1.21, rx: 0.034, rz: 0.036, ox: s * 0.268, oz: 0.018 },
            { y: 1.285, rx: 0.028, rz: 0.030, ox: s * 0.256, oz: 0.014 },
            { y: 1.33, rx: 0.016, rz: 0.016, ox: s * 0.246, oz: 0.006 },
          ],
          18,
          true
        ),
        bicMat
      )
    );
  }
  tagObject(bicGroup, 'biceps', 'musculaire');
  sys.add(bicGroup);

  // Droit de l'abdomen — ISOLÉ
  const absGroup = new THREE.Group();
  const absMat = cloneMat(mats.muscle);
  for (let row = 0; row < 4; row++) {
    const y = 1.125 - row * 0.068;
    const h = row === 3 ? 0.095 : 0.056;
    for (const s of [-1, 1]) {
      const ab = new THREE.Mesh(createSculptedBlob(0.038, h * 0.5, 0.018, () => {}, 16, 12), absMat);
      ab.position.set(s * 0.044, y - (row === 3 ? 0.02 : 0), 0.094 - row * 0.004);
      absGroup.add(ab);
    }
  }
  const lineaAlba = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.29, 0.008), cloneMat(mats.tendon));
  lineaAlba.position.set(0, 1.01, 0.096);
  absGroup.add(lineaAlba);
  tagObject(absGroup, 'abdominaux', 'musculaire');
  sys.add(absGroup);

  // Obliques externes — ISOLÉS
  const oblGroup = new THREE.Group();
  const oblMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    const obl = new THREE.Mesh(createSculptedBlob(0.038, 0.135, 0.062, () => {}, 18, 14), oblMat);
    obl.position.set(s * 0.128, 0.99, 0.024);
    obl.rotation.z = s * 0.14;
    oblGroup.add(obl);
  }
  tagObject(oblGroup, 'obliques', 'musculaire');
  sys.add(oblGroup);

  // Quadriceps fémoral — ISOLÉ
  const quadGroup = new THREE.Group();
  const qMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    quadGroup.add(
      new THREE.Mesh(
        createLoftedGeometry(
          [
            { y: 0.455, rx: 0.022, rz: 0.018, ox: s * 0.112, oz: 0.032 },
            { y: 0.57, rx: 0.042, rz: 0.038, ox: s * 0.116, oz: 0.044 },
            { y: 0.69, rx: 0.038, rz: 0.034, ox: s * 0.118, oz: 0.036 },
            { y: 0.77, rx: 0.022, rz: 0.022, ox: s * 0.118, oz: 0.024 },
          ],
          18,
          true
        ),
        qMat
      ),
      new THREE.Mesh(
        createLoftedGeometry(
          [
            { y: 0.46, rx: 0.024, rz: 0.022, ox: s * 0.138, oz: 0.016 },
            { y: 0.60, rx: 0.040, rz: 0.046, ox: s * 0.148, oz: 0.008 },
            { y: 0.73, rx: 0.028, rz: 0.030, ox: s * 0.146, oz: 0.002 },
          ],
          16,
          true
        ),
        qMat
      ),
      new THREE.Mesh(
        createLoftedGeometry(
          [
            { y: 0.455, rx: 0.026, rz: 0.024, ox: s * 0.088, oz: 0.024 },
            { y: 0.55, rx: 0.032, rz: 0.034, ox: s * 0.084, oz: 0.018 },
            { y: 0.66, rx: 0.022, rz: 0.026, ox: s * 0.086, oz: 0.012 },
          ],
          16,
          true
        ),
        qMat
      )
    );
    const pTendon = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.042, 0.008), cloneMat(mats.tendon));
    pTendon.position.set(s * 0.112, 0.415, 0.036);
    quadGroup.add(pTendon);
  }
  tagObject(quadGroup, 'quadriceps', 'musculaire');
  sys.add(quadGroup);

  // Mollets (Triceps sural + tendon d'Achille) — ISOLÉS
  const calfGroup = new THREE.Group();
  const calfMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    calfGroup.add(
      new THREE.Mesh(
        createLoftedGeometry(
          [
            { y: 0.14, rx: 0.018, rz: 0.020, ox: s * 0.108, oz: -0.028 },
            { y: 0.28, rx: 0.046, rz: 0.046, ox: s * 0.112, oz: -0.032 },
            { y: 0.37, rx: 0.032, rz: 0.030, ox: s * 0.112, oz: -0.024 },
          ],
          16,
          true
        ),
        calfMat
      )
    );
    const achilles = new THREE.Mesh(
      createVariableTube([new THREE.Vector3(s * 0.108, 0.15, -0.030), new THREE.Vector3(s * 0.106, 0.032, -0.042)], () => 0.0068, 8, 6),
      cloneMat(mats.tendon)
    );
    calfGroup.add(achilles);
  }
  tagObject(calfGroup, 'mollets', 'musculaire');
  sys.add(calfGroup);

  return sys;
}
