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
  // Positioned anatomically in middle mediastinum, tilted downward/forward/left
  const H = new THREE.Vector3(0.022, 1.248, 0.048);
  heartAssembly.position.copy(H);

  // Anterior wall group (can fade/hide during "Coupe cœur (Valves)")
  const anteriorShell = new THREE.Group();
  anteriorShell.name = 'heart-anterior-shell';
  const cutawayInterior = new THREE.Group();
  cutawayInterior.name = 'heart-cutaway-interior';
  cutawayInterior.visible = false;

  // ---- VENTRICULE GAUCHE (épais, forme l'apex du cœur) ----
  const lvMat = cloneMat(mats.heartMuscleLv);
  const lvGeo = createSculptedBlob(
    0.036,
    0.056,
    0.038,
    (v) => {
      // Taper down to realistic cardiac apex pointing left/anterior/down
      if (v.y < 0) {
        const t = Math.min(1, -v.y / 0.056);
        v.x = v.x * (1 - t * 0.56) + t * 0.026;
        v.z = v.z * (1 - t * 0.52) + t * 0.014;
      }
      // Slight indentation on septal face
      if (v.x < 0) v.x *= 0.85;
    },
    28,
    24
  );
  const lvMesh = new THREE.Mesh(lvGeo, lvMat);
  lvMesh.position.set(0.028, -0.028, -0.002);
  lvMesh.rotation.z = 0.24;
  tagObject(lvMesh, 'ventricule-gauche', 'cardio');
  anteriorShell.add(lvMesh);

  // ---- VENTRICULE DROIT (plus antérieur et triangulaire) ----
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
      // Infundibulum taper up toward pulmonary trunk
      if (v.y > 0.015 && v.x > -0.01) {
        v.x += (v.y - 0.015) * 0.25;
      }
    },
    28,
    22
  );
  const rvMesh = new THREE.Mesh(rvGeo, rvMat);
  rvMesh.position.set(-0.002, -0.026, 0.022);
  rvMesh.rotation.z = 0.28;
  tagObject(rvMesh, 'ventricule-droit', 'cardio');
  anteriorShell.add(rvMesh);

  // ---- ATRIUM DROIT + AURICULE ----
  const raGroup = new THREE.Group();
  const raMat = cloneMat(mats.heartAtriumR);
  const raBody = new THREE.Mesh(
    createSculptedBlob(0.028, 0.032, 0.026, (v) => {
      if (v.z > 0.01 && v.y > 0) v.x += 0.008; // right auricle wrap
    }, 22, 18),
    raMat
  );
  raBody.position.set(-0.034, 0.018, 0.006);
  const rAuricle = new THREE.Mesh(
    createSculptedBlob(0.018, 0.013, 0.016, () => {}, 16, 12),
    raMat
  );
  rAuricle.position.set(-0.022, 0.028, 0.024);
  raGroup.add(raBody, rAuricle);
  tagObject(raGroup, 'oreillette-droite', 'cardio');
  heartAssembly.add(raGroup);

  // ---- ATRIUM GAUCHE + AURICULE (face postérieure) ----
  const laGroup = new THREE.Group();
  const laMat = cloneMat(mats.heartAtriumL);
  const laBody = new THREE.Mesh(
    createSculptedBlob(0.030, 0.026, 0.024, () => {}, 22, 18),
    laMat
  );
  laBody.position.set(0.024, 0.024, -0.024);
  const lAuricle = new THREE.Mesh(
    createSculptedBlob(0.016, 0.012, 0.014, () => {}, 16, 12),
    laMat
  );
  lAuricle.position.set(0.044, 0.028, 0.006);
  laGroup.add(laBody, lAuricle);
  tagObject(laGroup, 'oreillette-gauche', 'cardio');
  heartAssembly.add(laGroup);

  // ---- INTERIOR CUTAWAY (exposed when "Coupe cœur" is active) ----
  // Posterior muscular back shell showing thick LV wall vs thin RV wall (wide enough to enclose both valves)
  const backShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 28, 22, Math.PI, Math.PI),
    mats.heartInterior
  );
  backShell.position.set(0.006, -0.018, -0.004);
  backShell.scale.set(1.06, 1.15, 0.80);
  backShell.rotation.z = 0.22;
  cutawayInterior.add(backShell);

  // Outer muscular rim framing the cutaway cleanly
  const cutawayRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.0065, 10, 32),
    cloneMat(mats.heartMuscleLv)
  );
  cutawayRim.position.set(0.006, -0.018, 0.004);
  cutawayRim.scale.set(1.04, 1.13, 0.65);
  cutawayRim.rotation.z = 0.22;
  cutawayInterior.add(cutawayRim);

  // Thick interventricular septum separating LV and RV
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

  // Helper to build realistic multi-leaflet valves with chordae tendineae
  const makeAVValve = (
    pos: THREE.Vector3,
    leaflets: number,
    radius: number,
    id: string
  ) => {
    const g = new THREE.Group();
    g.position.copy(pos);
    const vMat = cloneMat(mats.valveLeaflet);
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

      // Chordae tendineae descending to papillary muscles (kept cleanly inside chamber)
      for (const offset of [-0.18, 0.18]) {
        const chordPts = [
          new THREE.Vector3(Math.cos(a + offset) * radius * 0.45, -0.015, Math.sin(a + offset) * radius * 0.45),
          new THREE.Vector3(Math.cos(a) * radius * 0.56, -0.034, Math.sin(a) * radius * 0.38),
        ];
        g.add(new THREE.Mesh(createVariableTube(chordPts, () => 0.001, 6, 4), mats.chordae));
      }
      // Papillary muscle cone
      const pap = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.017, 8), mats.heartMuscleLv);
      pap.position.set(Math.cos(a) * radius * 0.58, -0.042, Math.sin(a) * radius * 0.40);
      g.add(pap);
    }

    tagObject(g, id, 'cardio');
    return g;
  };

  // Valve mitrale (2 cuspides - LEFT)
  const mitralValve = makeAVValve(new THREE.Vector3(0.028, 0.006, 0.008), 2, 0.0155, 'valve-mitrale');
  cutawayInterior.add(mitralValve);

  // Valve tricuspide (3 cuspides - RIGHT)
  const tricuspidValve = makeAVValve(new THREE.Vector3(-0.015, 0.002, 0.012), 3, 0.016, 'valve-tricuspide');
  cutawayInterior.add(tricuspidValve);

  // Valve aortique (3 cuspides sigmoïdes)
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

  // ---- ARTÈRES CORONAIRES (hugging anterior interventricular groove & right margin) ----
  const coroGroup = new THREE.Group();
  const coroMat = cloneMat(mats.coronary);
  // IVA (interventriculaire antérieure)
  const lad = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.014, 0.018, 0.030),
        new THREE.Vector3(0.018, -0.006, 0.044),
        new THREE.Vector3(0.028, -0.034, 0.046),
        new THREE.Vector3(0.040, -0.062, 0.032),
      ],
      (t) => 0.0032 - t * 0.0014,
      20,
      8
    ),
    coroMat
  );
  // Diagonal branch
  const diag = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.021, -0.016, 0.044),
        new THREE.Vector3(0.042, -0.028, 0.038),
        new THREE.Vector3(0.056, -0.044, 0.022),
      ],
      (t) => 0.0022 - t * 0.0009,
      12,
      6
    ),
    coroMat
  );
  // Right coronary artery
  const rca = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.004, 0.016, 0.028),
        new THREE.Vector3(-0.024, 0.002, 0.036),
        new THREE.Vector3(-0.028, -0.024, 0.034),
        new THREE.Vector3(-0.012, -0.046, 0.034),
      ],
      (t) => 0.0028 - t * 0.001,
      18,
      8
    ),
    coroMat
  );
  // Veine interventriculaire antérieure (subtle blue companion)
  const civ = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0.010, 0.012, 0.032),
        new THREE.Vector3(0.014, -0.012, 0.046),
        new THREE.Vector3(0.024, -0.038, 0.047),
      ],
      () => 0.0018,
      14,
      6
    ),
    mats.vein
  );
  coroGroup.add(lad, diag, rca, civ);
  tagObject(coroGroup, 'arteres-coronaires', 'cardio');
  anteriorShell.add(coroGroup);

  // ---- TRONC PULMONAIRE (bifurcation en T nette devant l'aorte) ----
  const pulmGroup = new THREE.Group();
  const pulmMat = cloneMat(mats.vein); // carries deoxygenated blood!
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

  // ---- AORTE (crosse + 3 branches + descendante thoraco-abdominale) ----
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
  // 3 classic aortic arch branches!
  const bct = new THREE.Mesh(
    createVariableTube(
      [new THREE.Vector3(-0.006, 0.092, -0.004), new THREE.Vector3(-0.026, 0.145, -0.008)],
      () => 0.0075,
      10,
      10
    ),
    aoMat
  );
  const lcc = new THREE.Mesh(
    createVariableTube(
      [new THREE.Vector3(0.003, 0.097, -0.009), new THREE.Vector3(0.024, 0.175, -0.016)],
      () => 0.0062,
      10,
      10
    ),
    aoMat
  );
  const lsc = new THREE.Mesh(
    createVariableTube(
      [new THREE.Vector3(0.008, 0.092, -0.020), new THREE.Vector3(0.068, 0.135, -0.024)],
      () => 0.0064,
      10,
      10
    ),
    aoMat
  );
  aortaGroup.add(aortaArch, bct, lcc, lsc);
  tagObject(aortaGroup, 'aorte', 'cardio');
  heartAssembly.add(aortaGroup);

  // ---- VEINES CAVES SUP & INF + 4 VEINES PULMONAIRES ----
  const svc = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.038, 0.034, 0.002),
        new THREE.Vector3(-0.042, 0.135, -0.006),
      ],
      () => 0.011,
      10,
      10
    ),
    mats.vein
  );
  const ivc = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.032, -0.012, -0.012),
        new THREE.Vector3(-0.036, -0.18, -0.042),
        new THREE.Vector3(-0.030, -0.34, -0.048),
      ],
      () => 0.012,
      16,
      10
    ),
    mats.vein
  );
  heartAssembly.add(svc, ivc);

  for (const [sx, sy] of [
    [-0.04, 0.03],
    [-0.04, 0.015],
    [0.062, 0.032],
    [0.062, 0.016],
  ]) {
    const pv = new THREE.Mesh(
      createVariableTube(
        [new THREE.Vector3(0.024, sy, -0.026), new THREE.Vector3(sx, sy, -0.024)],
        () => 0.0055,
        6,
        8
      ),
      mats.artery
    );
    heartAssembly.add(pv);
  }

  heartAssembly.add(anteriorShell, cutawayInterior);
  sys.add(heartAssembly);

  // ---- Peripheral major arterial context (world coords) ----
  for (const s of [-1, 1]) {
    const carotid = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.026, 1.38, 0.034),
          new THREE.Vector3(s * 0.028, 1.56, 0.012),
        ],
        () => 0.0048,
        10,
        8
      ),
      mats.artery
    );
    const iliacArt = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(0.004, 0.908, -0.004),
          new THREE.Vector3(s * 0.064, 0.78, 0.018),
          new THREE.Vector3(s * 0.092, 0.56, 0.024),
          new THREE.Vector3(s * 0.094, 0.36, 0.016),
        ],
        (t) => 0.007 - t * 0.0025,
        18,
        8
      ),
      mats.artery
    );
    const iliacVein = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(-0.008, 0.908, 0.002),
          new THREE.Vector3(s * 0.076, 0.78, 0.012),
          new THREE.Vector3(s * 0.102, 0.56, 0.018),
        ],
        (t) => 0.0075 - t * 0.0025,
        16,
        8
      ),
      mats.vein
    );
    sys.add(carotid, iliacArt, iliacVein);
  }

  return { group: sys, heartAssembly, anteriorShell, cutawayInterior };
}

export function buildNervousSystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'nerveux';

  // Build left & right sculpted cerebral hemispheres per lobe with gyri/sulci PBR textures
  const makeHemisphereLobe = (
    rx: number,
    ry: number,
    rz: number,
    pos: [number, number, number],
    mat: THREE.Material,
    id: string,
    deform?: (v: THREE.Vector3, side: number) => void
  ) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const geo = createSculptedBlob(
        rx,
        ry,
        rz,
        (v) => {
          // Flat medial longitudinal fissure wall
          if (s * v.x < -0.004) v.x *= 0.25;
          // Organic gentle cortical undulations
          v.x += Math.sin(v.y * 120 + v.z * 90) * 0.0018;
          v.y += Math.cos(v.x * 110 + v.z * 110) * 0.0018;
          deform?.(v, s);
        },
        24,
        20
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(s * pos[0], pos[1], pos[2]);
      g.add(mesh);
    }
    tagObject(g, id, 'nerveux');
    return g;
  };

  // Lobe frontal
  sys.add(
    makeHemisphereLobe(0.041, 0.049, 0.056, [0.024, 1.690, 0.028], cloneMat(mats.brainFrontal), 'lobe-frontal')
  );
  // Lobe pariétal
  sys.add(
    makeHemisphereLobe(0.042, 0.048, 0.052, [0.025, 1.706, -0.022], cloneMat(mats.brainParietal), 'lobe-parietal')
  );
  // Lobe temporal
  sys.add(
    makeHemisphereLobe(0.030, 0.031, 0.056, [0.044, 1.652, -0.006], cloneMat(mats.brainTemporal), 'lobe-temporal')
  );
  // Lobe occipital
  sys.add(
    makeHemisphereLobe(0.035, 0.038, 0.042, [0.020, 1.672, -0.068], cloneMat(mats.brainOccipital), 'lobe-occipital')
  );

  // Foliated bi-hemispheric Cervelet + vermis
  const cerebGroup = new THREE.Group();
  const cMat = cloneMat(mats.cerebellum);
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(
      createSculptedBlob(0.028, 0.022, 0.028, () => {}, 22, 16),
      cMat
    );
    ch.position.set(s * 0.024, 1.602, -0.062);
    cerebGroup.add(ch);
  }
  const vermis = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 12), cMat);
  vermis.position.set(0, 1.602, -0.068);
  vermis.scale.set(0.75, 1.1, 1.25);
  cerebGroup.add(vermis);
  tagObject(cerebGroup, 'cervelet', 'nerveux');
  sys.add(cerebGroup);

  // Tronc cérébral différencié (mésencéphale -> pont renflé -> moelle allongée)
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

  // Moelle épinière (ends at L1-L2!) + queue de cheval + nerfs sciatiques
  const cordGroup = new THREE.Group();
  const cordMat = cloneMat(mats.nerve);
  const cordCurve = [
    new THREE.Vector3(0, 1.555, -0.044),
    new THREE.Vector3(0, 1.44, -0.068),
    new THREE.Vector3(0, 1.26, -0.095),
    new THREE.Vector3(0, 1.07, -0.072), // Cône médullaire (L1-L2)
  ];
  cordGroup.add(new THREE.Mesh(createVariableTube(cordCurve, (t) => 0.0085 - t * 0.003, 28, 10), cordMat));

  // Queue de cheval
  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(i * 0.003, 1.07, -0.072),
          new THREE.Vector3(i * 0.008, 0.94, -0.065),
          new THREE.Vector3(i * 0.014, 0.81, -0.078),
        ],
        () => 0.0018,
        12,
        6
      ),
      cordMat
    );
    cordGroup.add(strand);
  }

  // Exiting spinal nerve pairs + sciatic nerves
  for (const s of [-1, 1]) {
    for (let r = 0; r < 9; r++) {
      const y = 1.48 - r * 0.05;
      const root = new THREE.Mesh(
        createVariableTube(
          [
            new THREE.Vector3(0, y, -0.076),
            new THREE.Vector3(s * 0.055, y - 0.018, -0.055),
          ],
          () => 0.0018,
          6,
          6
        ),
        cordMat
      );
      cordGroup.add(root);
    }
    const sciatic = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.025, 0.84, -0.066),
          new THREE.Vector3(s * 0.115, 0.72, -0.048),
          new THREE.Vector3(s * 0.118, 0.44, -0.036),
          new THREE.Vector3(s * 0.112, 0.16, -0.028),
        ],
        (t) => 0.004 - t * 0.0018,
        18,
        6
      ),
      cordMat
    );
    cordGroup.add(sciatic);
  }

  tagObject(cordGroup, 'moelle-epiniere', 'nerveux');
  sys.add(cordGroup);

  return sys;
}

export function buildRespiratorySystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'respiratoire';

  // Larynx + Trachée with 14 white C-rings + Carène + bronchial tree
  const tracheeGroup = new THREE.Group();
  const trMat = cloneMat(mats.trachea);
  const larynx = new THREE.Mesh(
    createLoftedGeometry(
      [
        { y: 1.46, rx: 0.015, rz: 0.014, oz: 0.016 },
        { y: 1.495, rx: 0.021, rz: 0.019, oz: 0.022 },
        { y: 1.52, rx: 0.016, rz: 0.015, oz: 0.018 },
      ],
      16,
      true
    ),
    mats.boneCartilage
  );
  tracheeGroup.add(larynx);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.0145, 0.155, 16), trMat);
  tube.position.set(0, 1.385, 0.014);
  tracheeGroup.add(tube);

  for (let i = 0; i < 12; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.0155, 0.0026, 6, 18, Math.PI * 1.45),
      mats.boneCartilage
    );
    ring.position.set(0, 1.32 + i * 0.012, 0.014);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = -Math.PI * 0.22;
    tracheeGroup.add(ring);
  }

  // Primary bronchi bifurcating at carina (T4-T5)
  for (const s of [-1, 1]) {
    const bronchus = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(0, 1.312, 0.014),
          new THREE.Vector3(s * 0.048, 1.288 - (s < 0 ? 0.008 : 0), 0.010),
          new THREE.Vector3(s * 0.095, 1.258, 0.008),
        ],
        (t) => 0.011 - t * 0.004,
        12,
        10
      ),
      trMat
    );
    tracheeGroup.add(bronchus);
  }
  tagObject(tracheeGroup, 'trachee', 'respiratoire');
  sys.add(tracheeGroup);

  // Poumon droit (3 lobes, oblique + horizontal fissures, concave diaphragmatic base)
  const lungRGroup = new THREE.Group();
  const lrMat = cloneMat(mats.lungRight);
  const lrGeo = createSculptedBlob(
    0.072,
    0.132,
    0.076,
    (v) => {
      // Narrow rounded apex
      if (v.y > 0) {
        const t = v.y / 0.132;
        v.x *= 1 - t * 0.42;
        v.z *= 1 - t * 0.34;
      }
      // Concave base resting on right diaphragm dome
      if (v.y < -0.085) {
        v.y += Math.max(0, 0.04 - Math.hypot(v.x, v.z)) * 0.8;
      }
      // Flat medial mediastinal surface
      if (v.x > 0.028) v.x = 0.028 + (v.x - 0.028) * 0.4;
    },
    32,
    26
  );
  const lrMesh = new THREE.Mesh(lrGeo, lrMat);
  lrMesh.position.set(-0.094, 1.252, 0.008);
  // Subtle fissures
  const fOblR = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.0022, 6, 28, Math.PI * 1.1),
    mats.lungFissure
  );
  fOblR.position.set(-0.096, 1.235, 0.010);
  fOblR.rotation.set(0.68, -0.3, 0.45);
  const fHorR = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.0022, 6, 24, Math.PI * 0.65),
    mats.lungFissure
  );
  fHorR.position.set(-0.095, 1.268, 0.018);
  fHorR.rotation.set(Math.PI / 2, 0.08, -0.5);
  lungRGroup.add(lrMesh, fOblR, fHorR);
  tagObject(lungRGroup, 'poumon-droit', 'respiratoire');
  sys.add(lungRGroup);

  // Poumon gauche (2 lobes, DEEP cardiac notch cradling the heart!)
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
      // Deep cardiac notch (incisure cardiaque) on lower medial-anterior border
      if (v.x < 0.01 && v.y < 0.025 && v.y > -0.10 && v.z > -0.02) {
        const dist = Math.hypot(v.x + 0.02, v.y + 0.035);
        if (dist < 0.075) {
          v.x += (0.075 - dist) * 0.52;
        }
      }
      if (v.y < -0.085) {
        v.y += Math.max(0, 0.04 - Math.hypot(v.x, v.z)) * 0.8;
      }
    },
    32,
    26
  );
  const llMesh = new THREE.Mesh(llGeo, llMat);
  llMesh.position.set(0.098, 1.250, 0.008);
  const fOblL = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.0022, 6, 26, Math.PI * 1.1),
    mats.lungFissure
  );
  fOblL.position.set(0.100, 1.236, 0.010);
  fOblL.rotation.set(0.72, 0.3, -0.45);
  lungLGroup.add(llMesh, fOblL);
  tagObject(lungLGroup, 'poumon-gauche', 'respiratoire');
  sys.add(lungLGroup);

  // Diaphragme en double coupole (droite légèrement plus haute à cause du foie)
  const diaphGroup = new THREE.Group();
  const dMat = cloneMat(mats.diaphragm);
  for (const s of [-1, 1]) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.42),
      dMat
    );
    dome.position.set(s * 0.064, s < 0 ? 1.072 : 1.058, 0.006);
    dome.scale.set(1.06, 0.62, 0.88);
    diaphGroup.add(dome);
  }
  const centralTendon = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 18, 10),
    mats.tendon
  );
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

  // ---- FOIE asymétrique (grand lobe droit, lobe gauche effilé) + Vésicule biliaire ----
  const liverGroup = new THREE.Group();
  const livMat = cloneMat(mats.liver);
  const liverGeo = createSculptedBlob(
    0.105,
    0.058,
    0.068,
    (v) => {
      // Taper left lobe across midline
      if (v.x > 0) {
        const t = Math.min(1, v.x / 0.105);
        v.y *= 1 - t * 0.56;
        v.z *= 1 - t * 0.48;
        v.y += t * 0.022;
      }
      // Slight concave inferior border
      if (v.y < -0.02 && v.x > -0.03) {
        v.y += 0.012;
      }
    },
    30,
    24
  );
  const liverMesh = new THREE.Mesh(liverGeo, livMat);
  liverMesh.position.set(-0.048, 1.062, 0.040);
  liverMesh.rotation.z = 0.08;
  liverGroup.add(liverMesh);

  // Pear-shaped green gallbladder
  const gb = new THREE.Mesh(
    createSculptedBlob(0.013, 0.024, 0.013, (v) => {
      if (v.y > 0) v.x *= 0.65;
    }, 16, 12),
    mats.gallbladder
  );
  gb.position.set(-0.042, 1.012, 0.066);
  gb.rotation.z = 0.35;
  liverGroup.add(gb);
  tagObject(liverGroup, 'foie', 'digestif');
  sys.add(liverGroup);

  // ---- ESTOMAC en J + Œsophage ----
  const stomachGroup = new THREE.Group();
  const stMat = cloneMat(mats.stomach);
  const esoph = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(0, 1.44, -0.008),
        new THREE.Vector3(-0.004, 1.24, -0.022),
        new THREE.Vector3(0.018, 1.09, 0.018),
      ],
      () => 0.009,
      20,
      10
    ),
    mats.esophagus
  );
  stomachGroup.add(esoph);

  const stPts = [
    new THREE.Vector3(0.018, 1.088, 0.028), // cardia
    new THREE.Vector3(0.062, 1.095, 0.032), // fundus dome
    new THREE.Vector3(0.078, 1.032, 0.042), // greater curvature / body
    new THREE.Vector3(0.056, 0.976, 0.044), // antrum
    new THREE.Vector3(0.012, 0.985, 0.030), // pylorus
  ];
  const stomachMesh = new THREE.Mesh(
    createVariableTube(
      stPts,
      (t) => 0.014 + Math.sin(t * Math.PI) * 0.030,
      26,
      16
    ),
    stMat
  );
  stomachGroup.add(stomachMesh);
  tagObject(stomachGroup, 'estomac', 'digestif');
  sys.add(stomachGroup);

  // ---- PANCRÉAS + RATE ----
  const pancGroup = new THREE.Group();
  const pMat = cloneMat(mats.pancreas);
  const pancreas = new THREE.Mesh(
    createVariableTube(
      [
        new THREE.Vector3(-0.012, 0.982, 0.002), // tête dans le cadre duodénal
        new THREE.Vector3(0.026, 0.992, -0.002), // corps
        new THREE.Vector3(0.088, 1.012, -0.012), // queue vers la rate
      ],
      (t) => 0.019 - t * 0.008,
      16,
      12
    ),
    pMat
  );
  pancGroup.add(pancreas);

  // Spleen (rate) tucked left of stomach
  const spleen = new THREE.Mesh(
    createSculptedBlob(0.028, 0.044, 0.034, () => {}, 20, 16),
    mats.spleen
  );
  spleen.position.set(0.112, 1.055, -0.014);
  spleen.rotation.z = -0.3;
  pancGroup.add(spleen);
  tagObject(pancGroup, 'pancreas', 'digestif');
  sys.add(pancGroup);

  // ---- INTESTIN GRÊLE (méandres) & CÔLON (haustrations) ----
  const intestGroup = new THREE.Group();
  const colMat = cloneMat(mats.colon);
  const siMat = cloneMat(mats.smallIntestine);

  // Duodenum C-loop around pancreatic head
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
  intestGroup.add(duodenum);

  // Haustrated colon frame (ascending -> transverse -> descending -> sigmoid -> rectum)
  const colonPts = [
    new THREE.Vector3(-0.088, 0.845, 0.038), // caecum
    new THREE.Vector3(-0.095, 0.975, 0.032), // hepatic flexure
    new THREE.Vector3(-0.010, 0.962, 0.056), // transverse drape
    new THREE.Vector3(0.092, 0.992, 0.032),  // splenic flexure
    new THREE.Vector3(0.094, 0.855, 0.026),  // descending colon
    new THREE.Vector3(0.038, 0.808, 0.022),  // sigmoid
    new THREE.Vector3(0.0, 0.768, -0.022),   // rectum
  ];
  const colonMesh = new THREE.Mesh(
    createVariableTube(
      colonPts,
      (t) => 0.021 + Math.sin(t * 48) * 0.0038, // subtle authentic haustrations!
      64,
      14
    ),
    colMat
  );
  intestGroup.add(colonMesh);

  // Sinuous small intestine coils filling the center frame
  const siPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const x = Math.sin(t * Math.PI * 5.2) * (0.058 - Math.abs(t - 0.5) * 0.025);
    const y = 0.935 - t * 0.115 + Math.cos(t * Math.PI * 10.4) * 0.010;
    const z = 0.044 + Math.cos(t * Math.PI * 5.2) * 0.014;
    siPts.push(new THREE.Vector3(x, y, z));
  }
  intestGroup.add(new THREE.Mesh(createVariableTube(siPts, () => 0.0135, 68, 12), siMat));

  tagObject(intestGroup, 'intestins', 'digestif');
  sys.add(intestGroup);

  // ---- REINS EN HARICOT + SURRÉNALES + URETÈRES + VESSIE ----
  const renalGroup = new THREE.Group();
  const kMat = cloneMat(mats.kidney);

  for (const s of [-1, 1]) {
    const isRight = s < 0;
    const y = isRight ? 0.986 : 1.008; // rein droit légèrement plus bas !
    const kGeo = createSculptedBlob(
      0.025,
      0.046,
      0.022,
      (v) => {
        // Bean curvature: concave medial hilum indentation
        const midFactor = Math.max(0, 1 - Math.abs(v.y) / 0.036);
        if (s * v.x < 0) {
          v.x += s * midFactor * 0.012;
        } else {
          v.x += s * midFactor * 0.004;
        }
      },
      22,
      18
    );
    const kidney = new THREE.Mesh(kGeo, kMat);
    kidney.position.set(s * 0.064, y, -0.042);
    kidney.rotation.z = s * -0.14;
    renalGroup.add(kidney);

    // Golden adrenal gland cap
    const adrenal = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.018, 10), mats.adrenal);
    adrenal.position.set(s * 0.056, y + 0.048, -0.042);
    adrenal.scale.set(1.1, 0.8, 0.65);
    renalGroup.add(adrenal);

    // Ureter descending to bladder
    const ureter = new THREE.Mesh(
      createVariableTube(
        [
          new THREE.Vector3(s * 0.048, y - 0.004, -0.036),
          new THREE.Vector3(s * 0.034, 0.86, -0.022),
          new THREE.Vector3(s * 0.016, 0.772, 0.032),
        ],
        () => 0.0028,
        14,
        6
      ),
      mats.ureter
    );
    renalGroup.add(ureter);
  }

  // Urinary bladder
  const bladder = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 14), mats.bladder);
  bladder.position.set(0, 0.768, 0.038);
  bladder.scale.set(1.05, 0.85, 0.95);
  renalGroup.add(bladder);

  tagObject(renalGroup, 'reins', 'digestif');
  sys.add(renalGroup);

  return sys;
}

export function buildMuscularSystem(mats: AnatomyMaterialBank): THREE.Group {
  const sys = new THREE.Group();
  sys.name = 'musculaire';

  // Fan-shaped Grand pectoral
  const pecGroup = new THREE.Group();
  const pecMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(
      createSculptedBlob(
        0.095,
        0.068,
        0.032,
        (v) => {
          // Fan wider medially on sternum, taper laterally toward humerus
          if (s * v.x > 0) {
            v.y *= 0.58;
            v.z -= 0.016;
          }
        },
        24,
        18
      ),
      pecMat
    );
    pec.position.set(s * 0.094, 1.305, 0.092);
    pec.rotation.y = s * 0.24;
    pec.rotation.z = s * 0.08;
    pecGroup.add(pec);
  }
  tagObject(pecGroup, 'pectoral', 'musculaire');
  sys.add(pecGroup);

  // Tri-headed Deltoïde capping shoulder
  const deltGroup = new THREE.Group();
  const deltMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    const delt = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 1.26, rx: 0.022, rz: 0.022, ox: s * 0.262, oz: -0.004 }, // insertion
          { y: 1.33, rx: 0.044, rz: 0.052, ox: s * 0.258, oz: -0.006 },
          { y: 1.385, rx: 0.052, rz: 0.058, ox: s * 0.242, oz: -0.008 },
          { y: 1.422, rx: 0.036, rz: 0.038, ox: s * 0.215, oz: -0.008 },
        ],
        20,
        true
      ),
      deltMat
    );
    deltGroup.add(delt);
  }
  tagObject(deltGroup, 'deltoide', 'musculaire');
  sys.add(deltGroup);

  // Biceps brachial
  const bicGroup = new THREE.Group();
  const bicMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    const bic = new THREE.Mesh(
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
    );
    bicGroup.add(bic);
  }
  tagObject(bicGroup, 'biceps', 'musculaire');
  sys.add(bicGroup);

  // Droit de l'abdomen + ligne blanche + obliques
  const absGroup = new THREE.Group();
  const absMat = cloneMat(mats.muscle);
  for (let row = 0; row < 4; row++) {
    const y = 1.125 - row * 0.068;
    const h = row === 3 ? 0.095 : 0.056;
    for (const s of [-1, 1]) {
      const ab = new THREE.Mesh(
        createSculptedBlob(0.038, h * 0.5, 0.018, () => {}, 16, 12),
        absMat
      );
      ab.position.set(s * 0.044, y - (row === 3 ? 0.02 : 0), 0.094 - row * 0.004);
      absGroup.add(ab);
    }
  }
  const lineaAlba = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.29, 0.008), mats.tendon);
  lineaAlba.position.set(0, 1.01, 0.096);
  absGroup.add(lineaAlba);

  // External obliques framing waist
  for (const s of [-1, 1]) {
    const obl = new THREE.Mesh(
      createSculptedBlob(0.038, 0.135, 0.062, () => {}, 18, 14),
      absMat
    );
    obl.position.set(s * 0.128, 0.99, 0.024);
    obl.rotation.z = s * 0.14;
    absGroup.add(obl);
  }
  tagObject(absGroup, 'abdominaux', 'musculaire');
  sys.add(absGroup);

  // Quadriceps fémoral (sculpted bellies + patellar tendon)
  const quadGroup = new THREE.Group();
  const qMat = cloneMat(mats.muscle);
  for (const s of [-1, 1]) {
    // Rectus femoris + vasti
    const rectus = new THREE.Mesh(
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
    );
    const vastusLat = new THREE.Mesh(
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
    );
    const vastusMed = new THREE.Mesh(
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
    );
    // Patellar tendon
    const pTendon = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.042, 0.008), mats.tendon);
    pTendon.position.set(s * 0.112, 0.415, 0.036);
    quadGroup.add(rectus, vastusLat, vastusMed, pTendon);

    // Gastrocnemius calves for visual completeness
    const calf = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 0.14, rx: 0.018, rz: 0.020, ox: s * 0.108, oz: -0.028 },
          { y: 0.28, rx: 0.046, rz: 0.046, ox: s * 0.112, oz: -0.032 },
          { y: 0.37, rx: 0.032, rz: 0.030, ox: s * 0.112, oz: -0.024 },
        ],
        16,
        true
      ),
      qMat
    );
    quadGroup.add(calf);
  }
  tagObject(quadGroup, 'quadriceps', 'musculaire');
  sys.add(quadGroup);

  return sys;
}
