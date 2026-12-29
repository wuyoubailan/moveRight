import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";
import type {
  CameraPresetId,
  ExerciseSpec,
  JointAnglesMap,
  MuscleRole,
  PickedStructureInfo,
} from "../types/exercise";

interface HMRPalette {
  cells: number;
  cellPixels: number;
  rows: number;
  width: number;
  height: number;
  shadeMin: number;
  isolateShadeMin: number;
}

interface HMRLayer {
  id: string;
  index: number;
  defaultColor: [number, number, number];
}

interface HMRStructure {
  id: string;
  cell: number;
  layer: string;
  defaultColor?: [number, number, number];
  surface?: string[];
  names?: { en?: string; la?: string; de?: string };
}

interface HMRPatch {
  cell: number;
  covering: string;
  deep: string[];
}

interface HMRJoint {
  name: string;
  parent?: string;
  dof?: Record<string, [number, number, number]>;
  ease?: { of: string; share: number };
}

interface HMRPose {
  rotations: Record<string, [number, number, number, number]>;
  rootTranslation: [number, number, number];
}

interface HMRMeta {
  files: { glbMeshopt: string };
  palette: HMRPalette;
  layers: HMRLayer[];
  structures: HMRStructure[];
  patches: HMRPatch[];
  joints: HMRJoint[];
  poses: Record<string, HMRPose>;
  drivers?: {
    with?: Record<string, Record<string, number>>;
  };
}

const ROLE_RGB: Record<MuscleRole, [number, number, number]> = {
  drive: [248, 68, 72],
  assist: [245, 162, 22],
  hold: [34, 211, 238],
  stretch: [96, 165, 250],
};

const ASSET_BASE = "/assets/human-muscle-rig/";
const DEG2RAD = Math.PI / 180;

export interface StageCallbacks {
  onPhaseChange?: (phaseIndex: number, progress: number) => void;
  onStructureHover?: (info: PickedStructureInfo | null) => void;
  onLoaded?: () => void;
  onError?: (msg: string) => void;
}

export class RigStage {
  private container: HTMLElement;
  private callbacks: StageCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private rafId = 0;
  private clock = new THREE.Clock();

  private meta: HMRMeta | null = null;
  private rigScene: THREE.Group | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private clipMap = new Map<string, THREE.AnimationClip>();
  private activeAction: THREE.AnimationAction | null = null;

  private bones = new Map<string, THREE.Bone>();
  private restQuats = new Map<string, THREE.Quaternion>();
  private restRootPos = new THREE.Vector3();
  private jointMetaMap = new Map<string, HMRJoint>();
  private easeJoints: HMRJoint[] = [];

  private paletteData: Uint8Array | null = null;
  private paletteTex: THREE.DataTexture | null = null;
  private veilPaletteData: Uint8Array | null = null;
  private veilPaletteTex: THREE.DataTexture | null = null;
  private structureById = new Map<string, HMRStructure>();
  private structureByCell = new Map<number, HMRStructure>();
  private defaultColorById = new Map<string, [number, number, number]>();
  private solidMeshes: THREE.SkinnedMesh[] = [];
  private veilMeshes: THREE.SkinnedMesh[] = [];
  private boneMesh: THREE.SkinnedMesh | null = null;

  // Props & visual aids
  private pullupBarObj: THREE.Object3D | null = null;
  private dumbbellLeft: THREE.Group;
  private dumbbellRight: THREE.Group;
  private twisterGroup: THREE.Group;
  private twisterSpringMesh: THREE.Mesh;
  private twisterHandleL: THREE.Mesh;
  private twisterHandleR: THREE.Mesh;
  private forceArrows: THREE.ArrowHelper[] = [];
  private riskMarkers: THREE.Mesh[] = [];

  // Runtime state
  private currentExercise: ExerciseSpec | null = null;
  private isMistake = false;
  private isXray = false;
  private showArrows = true;
  private isPlaying = true;
  private playbackSpeed = 1.0;
  private progress = 0; // 0..1 normalized cycle
  private lastReportedPhase = -1;
  private lastPalettePaintMs = 0;
  private activeRoleById = new Map<string, MuscleRole>();

  // Camera transition
  private camTargetPos: THREE.Vector3 | null = null;
  private camTargetLook: THREE.Vector3 | null = null;

  // Raycaster for 328-structure picking via palette cell UV
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private lastHoveredId: string | null = null;

  // Scratch vectors/quats to avoid per-frame GC
  private tmpV1 = new THREE.Vector3();
  private tmpV2 = new THREE.Vector3();
  private tmpV3 = new THREE.Vector3();
  private tmpQ1 = new THREE.Quaternion();
  private tmpQ2 = new THREE.Quaternion();
  private tmpAxis = new THREE.Vector3();
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: StageCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090e1a);

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.08, 40);
    this.camera.position.set(1.85, 1.38, 2.78);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 1.1;
    this.controls.maxDistance = 4.6;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.target.set(0, 0.96, 0);
    this.controls.update();

    this.controls.addEventListener("start", () => {
      this.camTargetPos = null;
      this.camTargetLook = null;
    });

    this.setupLightingAndFloor();

    // Build reusable 3D home equipment props
    this.dumbbellLeft = this.createDumbbellProp();
    this.dumbbellRight = this.createDumbbellProp();
    this.dumbbellLeft.visible = false;
    this.dumbbellRight.visible = false;
    this.scene.add(this.dumbbellLeft, this.dumbbellRight);

    const tw = this.createPowerTwisterProp();
    this.twisterGroup = tw.group;
    this.twisterSpringMesh = tw.spring;
    this.twisterHandleL = tw.handleL;
    this.twisterHandleR = tw.handleR;
    this.twisterGroup.visible = false;
    this.scene.add(this.twisterGroup);

    // 2 force arrows + 2 pulsing risk rings
    for (let i = 0; i < 2; i++) {
      const arr = new THREE.ArrowHelper(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(),
        0.32,
        0x38bdf8,
        0.085,
        0.05
      );
      arr.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const mat = mesh.material as THREE.Material;
          mat.depthTest = false;
          mat.transparent = true;
          mat.opacity = 0.92;
        }
        child.renderOrder = 6;
      });
      arr.visible = false;
      this.scene.add(arr);
      this.forceArrows.push(arr);

      const ringGeo = new THREE.SphereGeometry(0.068, 20, 20);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.45,
        depthTest: false,
      });
      const marker = new THREE.Mesh(ringGeo, ringMat);
      marker.visible = false;
      this.scene.add(marker);
      this.riskMarkers.push(marker);
    }

    this.renderer.domElement.addEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.addEventListener("pointerleave", this.onPointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
  }

  private setupLightingAndFloor() {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.05);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(2.4, 3.8, 3.2);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.58);
    fill.position.set(-2.8, 1.8, 1.4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(0.2, 2.2, -3.0);
    this.scene.add(rim);

    // Subtle studio floor ring & radial grid
    const floorGeo = new THREE.CircleGeometry(1.55, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.92,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    this.scene.add(floor);

    const ringGeo = new THREE.RingGeometry(0.88, 0.9, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
    this.scene.add(ring);
  }

  private createDumbbellProp(): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.72,
      roughness: 0.28,
    });
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.35,
      roughness: 0.55,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 14), metal);
    bar.rotation.z = Math.PI / 2;
    g.add(bar);

    for (const side of [-1, 1]) {
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.032, 18), plateMat);
      inner.rotation.z = Math.PI / 2;
      inner.position.x = side * 0.095;
      g.add(inner);

      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.026, 18), plateMat);
      outer.rotation.z = Math.PI / 2;
      outer.position.x = side * 0.128;
      g.add(outer);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.004, 8, 20), accentMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.x = side * 0.142;
      g.add(collar);
    }
    return g;
  }

  private createPowerTwisterProp() {
    const group = new THREE.Group();
    const springMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.22,
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.65,
      metalness: 0.2,
    });
    const defaultCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.24, 0, 0),
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0.24, 0, 0)
    );
    const spring = new THREE.Mesh(new THREE.TubeGeometry(defaultCurve, 24, 0.018, 12, false), springMat);
    const handleGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.13, 12);
    const handleL = new THREE.Mesh(handleGeo, handleMat);
    const handleR = new THREE.Mesh(handleGeo, handleMat);
    group.add(spring, handleL, handleR);
    return { group, spring, handleL, handleR };
  }

  async init(): Promise<void> {
    try {
      const metaRes = await fetch(`${ASSET_BASE}human-muscle-rig.json`);
      if (!metaRes.ok) throw new Error(`Metadata HTTP ${metaRes.status}`);
      const meta: HMRMeta = await metaRes.json();
      this.meta = meta;

      for (const j of meta.joints) {
        this.jointMetaMap.set(j.name, j);
        if (j.ease) this.easeJoints.push(j);
      }

      const layerColor = new Map<string, [number, number, number]>(
        meta.layers.map((l) => [l.id, l.defaultColor])
      );
      for (const s of meta.structures) {
        this.structureById.set(s.id, s);
        this.structureByCell.set(s.cell, s);
        this.defaultColorById.set(
          s.id,
          s.defaultColor ?? layerColor.get(s.layer) ?? [150, 152, 158]
        );
      }

      // Initialize palette DataTextures (solid + translucent veil for X-ray)
      const { width, height } = meta.palette;
      this.paletteData = new Uint8Array(width * height * 4);
      this.paletteTex = new THREE.DataTexture(this.paletteData, width, height, THREE.RGBAFormat);
      this.paletteTex.colorSpace = THREE.SRGBColorSpace;
      this.paletteTex.flipY = false;
      this.paletteTex.minFilter = THREE.LinearFilter;
      this.paletteTex.magFilter = THREE.LinearFilter;
      this.paletteTex.generateMipmaps = false;

      this.veilPaletteData = new Uint8Array(width * height * 4);
      this.veilPaletteTex = new THREE.DataTexture(
        this.veilPaletteData,
        width,
        height,
        THREE.RGBAFormat
      );
      this.veilPaletteTex.colorSpace = THREE.SRGBColorSpace;
      this.veilPaletteTex.flipY = false;
      this.veilPaletteTex.minFilter = THREE.LinearFilter;
      this.veilPaletteTex.magFilter = THREE.LinearFilter;
      this.veilPaletteTex.generateMipmaps = false;

      await MeshoptDecoder.ready;
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      const gltf = await loader.loadAsync(`${ASSET_BASE}${meta.files.glbMeshopt}`);
      this.rigScene = gltf.scene;
      this.scene.add(this.rigScene);

      // Register clips embedded inside human-muscle-rig.meshopt.glb
      for (const clip of gltf.animations) {
        this.clipMap.set(clip.name, clip);
      }
      this.mixer = new THREE.AnimationMixer(this.rigScene);

      // Index bones & bind palette textures + create X-ray veil meshes
      const meshesToClone: THREE.SkinnedMesh[] = [];
      this.rigScene.traverse((obj) => {
        if ((obj as THREE.Bone).isBone) {
          const b = obj as THREE.Bone;
          this.bones.set(b.name, b);
          this.restQuats.set(b.name, b.quaternion.clone());
          if (b.name === "root") {
            this.restRootPos.copy(b.position);
          }
        }
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = obj as THREE.SkinnedMesh;
          sm.frustumCulled = false;
          const mat = (sm.material as THREE.MeshStandardMaterial).clone();
          mat.map = this.paletteTex;
          mat.roughness = 0.62;
          mat.metalness = 0.05;
          mat.alphaTest = 0.5;
          sm.material = mat;
          this.solidMeshes.push(sm);

          const lowerName = sm.name.toLowerCase();
          if (lowerName.includes("bone")) {
            this.boneMesh = sm;
          } else {
            meshesToClone.push(sm);
          }
        }
      });

      // Build X-ray translucent veil meshes sharing the exact skeleton & geometry
      for (const sm of meshesToClone) {
        const veilMat = new THREE.MeshStandardMaterial({
          map: this.veilPaletteTex,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
          roughness: 0.7,
        });
        const veil = new THREE.SkinnedMesh(sm.geometry, veilMat);
        veil.bind(sm.skeleton, sm.bindMatrix);
        veil.frustumCulled = false;
        veil.visible = false;
        veil.renderOrder = 2;
        sm.parent?.add(veil);
        this.veilMeshes.push(veil);
      }

      // Load upstream pull-up bar setup GLB asynchronously (non-blocking)
      loader
        .loadAsync(`${ASSET_BASE}human-muscle-rig.setup.pullup_bar.glb`)
        .then((barGltf) => {
          this.pullupBarObj = barGltf.scene;
          this.pullupBarObj.visible = this.currentExercise?.prop === "pullup_bar";
          this.scene.add(this.pullupBarObj);
        })
        .catch(() => {
          // Optional setup asset; fallback not needed
        });

      this.paintPalette(0.6);
      this.callbacks.onLoaded?.();
      this.clock.start();
      this.animate();
    } catch (err) {
      this.callbacks.onError?.(err instanceof Error ? err.message : String(err));
    }
  }

  setExercise(ex: ExerciseSpec, resetCamera = true) {
    this.currentExercise = ex;
    this.progress = 0;
    this.lastReportedPhase = -1;

    // Build active muscle role lookup
    this.activeRoleById.clear();
    for (const m of ex.muscles) {
      for (const id of m.ids) {
        this.activeRoleById.set(id, m.role);
      }
    }

    // Stop any previous glTF AnimationAction
    if (this.activeAction) {
      this.activeAction.stop();
      this.activeAction = null;
    }

    // Reset bones cleanly to rest pose first
    this.resetBonesToRest();

    // Activate glTF baked clip if this exercise uses an upstream clip
    if (ex.motion.kind === "clip" && this.mixer) {
      const clip = this.clipMap.get(ex.motion.clipName);
      if (clip) {
        this.activeAction = this.mixer.clipAction(clip);
        this.activeAction.reset();
        this.activeAction.play();
      }
    }

    // Toggle equipment visibility
    if (this.pullupBarObj) {
      this.pullupBarObj.visible = ex.prop === "pullup_bar";
    }
    this.dumbbellLeft.visible = ex.prop === "dumbbell";
    this.dumbbellRight.visible = ex.prop === "dumbbell";
    this.twisterGroup.visible = ex.prop === "power_twister";

    if (resetCamera) {
      this.setCameraPreset(ex.defaultCamera);
    }
    this.applyCurrentFramePose();
    this.paintPalette(0.65);
  }

  setMistakeMode(isMistake: boolean) {
    this.isMistake = isMistake;
    this.applyCurrentFramePose();
  }

  setXrayMode(isXray: boolean) {
    this.isXray = isXray;
    for (const vm of this.veilMeshes) {
      vm.visible = isXray;
    }
    if (this.boneMesh) {
      (this.boneMesh.material as THREE.MeshStandardMaterial).alphaTest = 0.0;
    }
    this.paintPalette(this.computeEffortPulse());
  }

  setShowArrows(show: boolean) {
    this.showArrows = show;
    for (const a of this.forceArrows) {
      a.visible = show && Boolean(this.currentExercise);
    }
  }

  setPlaying(playing: boolean) {
    this.isPlaying = playing;
  }

  setSpeed(speed: number) {
    this.playbackSpeed = speed;
  }

  seekToPhase(phaseIndex: number) {
    // 4 phases: 0=Prep(0.05), 1=Concentric(0.32), 2=Peak(0.55), 3=Eccentric(0.82)
    const anchors = [0.04, 0.3, 0.52, 0.8];
    this.progress = anchors[Math.max(0, Math.min(3, phaseIndex))];
    this.applyCurrentFramePose();
    this.paintPalette(this.computeEffortPulse());
    this.callbacks.onPhaseChange?.(phaseIndex, this.progress);
    this.lastReportedPhase = phaseIndex;
  }

  setCameraPreset(preset: CameraPresetId) {
    const isFloor =
      this.currentExercise?.id === "standard_push_up" ||
      this.currentExercise?.id === "forearm_plank" ||
      this.currentExercise?.id === "glute_bridge" ||
      this.currentExercise?.id === "crunch";
    const isHigh = this.currentExercise?.prop === "pullup_bar";

    const lookY = isFloor ? 0.36 : isHigh ? 1.24 : 0.88;
    const dist = isHigh ? 3.55 : isFloor ? 2.85 : 3.2;

    const angles: Record<CameraPresetId, [number, number]> = {
      front: [0, 0.14],
      hero45: [0.58, 0.18],
      side: [Math.PI * 0.48, 0.12],
      back: [Math.PI, 0.16],
    };
    const [az, el] = angles[preset];
    this.camTargetLook = new THREE.Vector3(0, lookY, 0);
    this.camTargetPos = new THREE.Vector3(
      Math.sin(az) * Math.cos(el) * dist,
      lookY + Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist
    );
  }

  private resetBonesToRest() {
    for (const [name, bone] of this.bones.entries()) {
      const rq = this.restQuats.get(name);
      if (rq) bone.quaternion.copy(rq);
      if (name === "root") bone.position.copy(this.restRootPos);
    }
  }

  private applyPoseObject(pose: HMRPose) {
    this.resetBonesToRest();
    for (const [name, qArr] of Object.entries(pose.rotations)) {
      const b = this.bones.get(name);
      if (b) b.quaternion.fromArray(qArr);
    }
    const root = this.bones.get("root");
    if (root) {
      root.position
        .copy(this.restRootPos)
        .add(this.tmpV1.fromArray(pose.rootTranslation));
    }
  }

  private composeJointRotation(jointName: string, dofDeg: Record<string, number>): THREE.Quaternion {
    const jm = this.jointMetaMap.get(jointName);
    const out = new THREE.Quaternion();
    if (!jm?.dof) return out;
    for (const [dofName, axis] of Object.entries(jm.dof)) {
      const deg = dofDeg[dofName];
      if (!deg) continue;
      this.tmpAxis.fromArray(axis).normalize();
      this.tmpQ2.setFromAxisAngle(this.tmpAxis, deg * DEG2RAD);
      out.multiply(this.tmpQ2);
    }
    return out;
  }

  private applyJointAnglesAdditive(angles: JointAnglesMap, weight = 1.0, replaceFromRest = false) {
    const appliedJoints = new Set<string>();
    const combined: JointAnglesMap = {};
    for (const [jn, dofs] of Object.entries(angles)) {
      combined[jn] = {};
      for (const [dk, dv] of Object.entries(dofs)) {
        combined[jn][dk] = dv * weight;
      }
    }

    // Apply upstream shoulder elevation -> acromion.level coupling (-0.85) so shoulders don't detach
    for (const side of ["l", "r"]) {
      const elev = combined[`shoulder_${side}`]?.elevation;
      if (elev) {
        const acKey = `acromion_${side}`;
        combined[acKey] = combined[acKey] ?? {};
        combined[acKey].level = (combined[acKey].level ?? 0) + elev * -0.85;
      }
    }

    for (const [jn, dofs] of Object.entries(combined)) {
      const bone = this.bones.get(jn);
      if (!bone) continue;
      const q = this.composeJointRotation(jn, dofs);
      if (replaceFromRest) {
        bone.quaternion.copy(q);
      } else {
        bone.quaternion.multiply(q);
      }
      appliedJoints.add(jn);
    }

    // Update ease in-between joints smoothly
    for (const ej of this.easeJoints) {
      if (!ej.ease || !appliedJoints.has(ej.ease.of)) continue;
      const parentBone = this.bones.get(ej.ease.of);
      const easeBone = this.bones.get(ej.name);
      if (!parentBone || !easeBone) continue;
      easeBone.quaternion.identity().slerp(parentBone.quaternion, ej.ease.share);
    }
  }

  private computeEffortPulse(): number {
    // Smooth concentric -> peak hold -> eccentric activation curve over progress 0..1
    const p = this.progress;
    if (p < 0.12) return 0.25;
    if (p < 0.45) return 0.25 + 0.75 * ((p - 0.12) / 0.33);
    if (p < 0.62) return 1.0;
    return 1.0 - 0.75 * ((p - 0.62) / 0.38);
  }

  private computeMotionWave(): number {
    // Smooth 0 -> 1 -> hold -> 0 motion curve for procedural & pose_lerp exercises
    const p = this.progress;
    if (p < 0.1) return 0;
    if (p < 0.45) {
      const t = (p - 0.1) / 0.35;
      return 0.5 - 0.5 * Math.cos(Math.PI * t);
    }
    if (p < 0.6) return 1;
    const t = (p - 0.6) / 0.4;
    return 0.5 + 0.5 * Math.cos(Math.PI * t);
  }

  private applyCurrentFramePose() {
    const ex = this.currentExercise;
    const meta = this.meta;
    if (!ex || !meta || !this.rigScene) return;

    const m = ex.motion;
    const wave = this.computeMotionWave();

    if (m.kind === "clip" && this.activeAction && this.mixer) {
      const dur = this.activeAction.getClip().duration || 1;
      this.activeAction.time = this.progress * dur;
      this.mixer.update(0);
      if (this.isMistake) {
        this.applyJointAnglesAdditive(m.mistakeOffsets, 0.35 + 0.65 * wave, false);
      }
    } else if (m.kind === "pose_lerp") {
      const poseA = meta.poses[m.startPose] ?? meta.poses.stand;
      const poseB = meta.poses[m.peakPose] ?? poseA;
      this.resetBonesToRest();
      const allJoints = new Set([...Object.keys(poseA.rotations), ...Object.keys(poseB.rotations)]);
      for (const jn of allJoints) {
        const bone = this.bones.get(jn);
        if (!bone) continue;
        const qA = poseA.rotations[jn]
          ? this.tmpQ1.fromArray(poseA.rotations[jn])
          : this.tmpQ1.identity();
        const qB = poseB.rotations[jn]
          ? this.tmpQ2.fromArray(poseB.rotations[jn])
          : this.tmpQ2.identity();
        bone.quaternion.copy(qA).slerp(qB, wave);
      }
      const root = this.bones.get("root");
      if (root) {
        this.tmpV1.fromArray(poseA.rootTranslation);
        this.tmpV2.fromArray(poseB.rootTranslation);
        root.position.copy(this.restRootPos).add(this.tmpV1.lerp(this.tmpV2, wave));
      }
      if (m.peakAngles) {
        this.applyJointAnglesAdditive(m.peakAngles, wave, false);
      }
      if (this.isMistake) {
        this.applyJointAnglesAdditive(m.mistakeOffsets, 0.4 + 0.6 * wave, false);
      }
    } else if (m.kind === "procedural") {
      const base = meta.poses[m.basePose] ?? meta.poses.stand;
      this.applyPoseObject(base);

      // Interpolate startAngles -> peakAngles
      const interp: JointAnglesMap = {};
      const jointKeys = new Set([
        ...Object.keys(m.startAngles),
        ...Object.keys(m.peakAngles),
      ]);
      for (const jn of jointKeys) {
        const sDofs = m.startAngles[jn] ?? {};
        const pDofs = m.peakAngles[jn] ?? {};
        const dofKeys = new Set([...Object.keys(sDofs), ...Object.keys(pDofs)]);
        interp[jn] = {};
        for (const dk of dofKeys) {
          const a = sDofs[dk] ?? 0;
          const b = pDofs[dk] ?? a;
          interp[jn][dk] = a + (b - a) * wave;
        }
      }
      this.applyJointAnglesAdditive(interp, 1.0, true);

      if (m.rootEulerDeg) {
        const root = this.bones.get("root");
        if (root) {
          const euler = new THREE.Euler(
            m.rootEulerDeg[0] * DEG2RAD,
            m.rootEulerDeg[1] * DEG2RAD,
            m.rootEulerDeg[2] * DEG2RAD
          );
          root.quaternion.multiply(this.tmpQ1.setFromEuler(euler));
        }
      }
      if (m.rootOffset) {
        const root = this.bones.get("root");
        if (root) {
          root.position.add(this.tmpV1.fromArray(m.rootOffset));
        }
      }
      if (this.isMistake) {
        this.applyJointAnglesAdditive(m.mistakeOffsets, 0.45 + 0.55 * wave, false);
      }
    }

    this.rigScene.updateMatrixWorld(true);
    this.updatePropsAndAids(wave);
  }

  private updatePropsAndAids(wave: number) {
    const ex = this.currentExercise;
    if (!ex) return;

    const handL = this.bones.get("hand_l");
    const handR = this.bones.get("hand_r");

    if (ex.prop === "dumbbell" && handL && handR) {
      handL.getWorldPosition(this.tmpV1);
      handL.getWorldQuaternion(this.tmpQ1);
      this.dumbbellLeft.position.copy(this.tmpV1).add(new THREE.Vector3(0, -0.04, 0.03));
      this.dumbbellLeft.quaternion.copy(this.tmpQ1);

      handR.getWorldPosition(this.tmpV2);
      handR.getWorldQuaternion(this.tmpQ2);
      this.dumbbellRight.position.copy(this.tmpV2).add(new THREE.Vector3(0, -0.04, 0.03));
      this.dumbbellRight.quaternion.copy(this.tmpQ2);
    }

    if (ex.prop === "power_twister" && handL && handR) {
      handL.getWorldPosition(this.tmpV1);
      handR.getWorldPosition(this.tmpV2);
      const mid = this.tmpV3.copy(this.tmpV1).add(this.tmpV2).multiplyScalar(0.5);
      const bendAmp = 0.04 + 0.16 * wave;
      if (ex.twisterBendDir === "down") {
        mid.y -= bendAmp;
        mid.z += 0.04;
      } else if (ex.twisterBendDir === "overhead") {
        mid.y += bendAmp;
        mid.z += 0.03;
      } else {
        mid.y += bendAmp;
        mid.z += 0.05;
      }

      const curve = new THREE.QuadraticBezierCurve3(
        this.tmpV1.clone(),
        mid.clone(),
        this.tmpV2.clone()
      );
      this.twisterSpringMesh.geometry.dispose();
      this.twisterSpringMesh.geometry = new THREE.TubeGeometry(curve, 24, 0.017, 10, false);

      // Align handles along curve tangents at t=0 and t=1
      const tanL = curve.getTangent(0.05).normalize();
      const tanR = curve.getTangent(0.95).normalize();
      const up = new THREE.Vector3(0, 1, 0);
      this.twisterHandleL.position.copy(this.tmpV1);
      this.twisterHandleL.quaternion.setFromUnitVectors(up, tanL);
      this.twisterHandleR.position.copy(this.tmpV2);
      this.twisterHandleR.quaternion.setFromUnitVectors(up, tanR);
    }

    // Force direction arrows
    const forceVec = new THREE.Vector3(...ex.forceDir).normalize();
    for (let i = 0; i < this.forceArrows.length; i++) {
      const arrow = this.forceArrows[i];
      const anchorName = ex.forceAnchorJoints[i];
      const bone = anchorName ? this.bones.get(anchorName) : undefined;
      if (this.showArrows && bone) {
        bone.getWorldPosition(this.tmpV1);
        arrow.position.copy(this.tmpV1);
        arrow.setDirection(forceVec);
        arrow.setLength(0.2 + 0.14 * wave, 0.075, 0.045);
        arrow.visible = true;
      } else {
        arrow.visible = false;
      }
    }

    // Pulsing risk joint spheres in Mistake mode
    const riskJoints = ex.motion.mistakeRiskJoints;
    const pulseScale = 0.85 + 0.35 * Math.sin(performance.now() * 0.008);
    for (let i = 0; i < this.riskMarkers.length; i++) {
      const marker = this.riskMarkers[i];
      const jn = riskJoints[i];
      const bone = jn ? this.bones.get(jn) : undefined;
      if (this.isMistake && bone) {
        bone.getWorldPosition(this.tmpV1);
        marker.position.copy(this.tmpV1);
        marker.scale.setScalar(pulseScale);
        marker.visible = true;
      } else {
        marker.visible = false;
      }
    }
  }

  private paintCell(
    buf: Uint8Array,
    cell: number,
    rgb: [number, number, number],
    alpha: number,
    floor: number
  ) {
    const pal = this.meta!.palette;
    for (let row = 0; row < pal.rows; row++) {
      const f = floor + (1 - floor) * (row / (pal.rows - 1));
      const r = Math.round(rgb[0] * f);
      const g = Math.round(rgb[1] * f);
      const b = Math.round(rgb[2] * f);
      for (let p = 0; p < pal.cellPixels; p++) {
        const idx = (row * pal.width + cell * pal.cellPixels + p) * 4;
        buf[idx] = r;
        buf[idx + 1] = g;
        buf[idx + 2] = b;
        buf[idx + 3] = alpha;
      }
    }
  }

  private paintPalette(effort: number) {
    if (!this.meta || !this.paletteData || !this.paletteTex || !this.veilPaletteData || !this.veilPaletteTex) {
      return;
    }
    const { shadeMin, isolateShadeMin } = this.meta.palette;
    const paintedColor = new Map<string, [number, number, number]>();
    const paintedActive = new Map<string, boolean>();

    // Track fascia surface activations
    const fasciaRole = new Map<string, MuscleRole>();
    for (const s of this.meta.structures) {
      const role = this.activeRoleById.get(s.id);
      if (role && s.surface) {
        for (const fId of s.surface) {
          if (!fasciaRole.has(fId) || role === "drive") {
            fasciaRole.set(fId, role);
          }
        }
      }
    }

    for (const s of this.meta.structures) {
      const base = this.defaultColorById.get(s.id) ?? [150, 152, 158];
      const role = this.activeRoleById.get(s.id) ?? fasciaRole.get(s.id);
      const isHovered = s.id === this.lastHoveredId;

      let rgb: [number, number, number] = base;
      let isActive = false;

      if (role) {
        const target = ROLE_RGB[role];
        const blend = role === "hold" ? 0.65 + 0.25 * effort : 0.38 + 0.62 * effort;
        rgb = [
          Math.round(base[0] + (target[0] - base[0]) * blend),
          Math.round(base[1] + (target[1] - base[1]) * blend),
          Math.round(base[2] + (target[2] - base[2]) * blend),
        ];
        isActive = true;
      }
      if (isHovered) {
        rgb = [
          Math.min(255, rgb[0] + 55),
          Math.min(255, rgb[1] + 55),
          Math.min(255, rgb[2] + 55),
        ];
      }

      paintedColor.set(s.id, rgb);
      paintedActive.set(s.id, isActive);

      const solidAlpha =
        !this.isXray || s.layer === "bones" || isActive || isHovered ? 255 : 0;
      const floor = this.isXray && isActive ? isolateShadeMin : shadeMin;
      this.paintCell(this.paletteData, s.cell, rgb, solidAlpha, floor);
      this.paintCell(this.veilPaletteData, s.cell, base, 255, shadeMin);
    }

    // Paint deep-muscle surface patches so deep muscles shine through covering tissue
    for (const patch of this.meta.patches) {
      let chosen: [number, number, number] | null = null;
      let active = false;
      for (const deepId of patch.deep) {
        if (paintedActive.get(deepId)) {
          chosen = paintedColor.get(deepId) ?? null;
          active = true;
          break;
        }
      }
      if (!chosen) {
        chosen = paintedColor.get(patch.covering) ?? [150, 152, 158];
        active = Boolean(paintedActive.get(patch.covering));
      }
      const alpha = !this.isXray || active ? 255 : 0;
      this.paintCell(this.paletteData, patch.cell, chosen, alpha, shadeMin);
      this.paintCell(this.veilPaletteData, patch.cell, [150, 152, 158], 255, shadeMin);
    }

    this.paletteTex.needsUpdate = true;
    this.veilPaletteTex.needsUpdate = true;
  }

  private onPointerMove = (e: PointerEvent) => {
    if (!this.meta || this.solidMeshes.length === 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.solidMeshes, false);
    const hit = hits.find((h) => h.uv);
    if (!hit || !hit.uv) {
      if (this.lastHoveredId !== null) {
        this.lastHoveredId = null;
        this.callbacks.onStructureHover?.(null);
      }
      return;
    }

    const cell = Math.floor(hit.uv.x * this.meta.palette.cells);
    const struct = this.structureByCell.get(cell);
    if (!struct) return;
    if (struct.id !== this.lastHoveredId) {
      this.lastHoveredId = struct.id;
      this.callbacks.onStructureHover?.({
        id: struct.id,
        enName: struct.names?.en ?? struct.id,
        latinName: struct.names?.la ?? "",
        layer: struct.layer,
        role: this.activeRoleById.get(struct.id) ?? null,
      });
    }
  };

  private onPointerLeave = () => {
    if (this.lastHoveredId !== null) {
      this.lastHoveredId = null;
      this.callbacks.onStructureHover?.(null);
    }
  };

  private handleResize() {
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 320);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.currentExercise && this.isPlaying) {
      const m = this.currentExercise.motion;
      const dur =
        m.kind === "clip"
          ? this.activeAction?.getClip().duration ?? 3.5
          : m.durationSec;
      this.progress = (this.progress + (dt * this.playbackSpeed) / dur) % 1;
      this.applyCurrentFramePose();

      const phaseIdx =
        this.progress < 0.14 ? 0 : this.progress < 0.48 ? 1 : this.progress < 0.64 ? 2 : 3;
      if (phaseIdx !== this.lastReportedPhase) {
        this.lastReportedPhase = phaseIdx;
        this.callbacks.onPhaseChange?.(phaseIdx, this.progress);
      }
    } else if (this.currentExercise && this.isMistake) {
      // Keep pulsing risk spheres animated even when paused
      this.updatePropsAndAids(this.computeMotionWave());
    }

    // Repaint dynamic muscle heat palette at ~15 fps (per upstream recommendation)
    const now = performance.now();
    if (now - this.lastPalettePaintMs > 65) {
      this.lastPalettePaintMs = now;
      this.paintPalette(this.computeEffortPulse());
    }

    // Smooth camera preset interpolation
    if (this.camTargetPos && this.camTargetLook) {
      this.camera.position.lerp(this.camTargetPos, 0.1);
      this.controls.target.lerp(this.camTargetLook, 0.1);
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.02 &&
        this.controls.target.distanceTo(this.camTargetLook) < 0.02
      ) {
        this.camTargetPos = null;
        this.camTargetLook = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.removeEventListener("pointerleave", this.onPointerLeave);
    this.controls.dispose();
    this.paletteTex?.dispose();
    this.veilPaletteTex?.dispose();
    this.renderer.dispose();
  }
}
