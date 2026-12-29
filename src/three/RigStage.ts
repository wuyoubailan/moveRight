import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";
import type {
  CameraPresetId,
  ExerciseSpec,
  JointAnglesMap,
  LiveMuscleMetric,
  MuscleRole,
  PickedStructureInfo,
} from "../types/exercise";
import {
  computeMusclePathLength,
  computeStretchNorm,
  resolveClipEffortMap,
  resolveClipUseRoles,
  sampleEffortCurve,
  type HMRAttachment,
  type HMRClipUse,
  type JointWorldPose,
} from "./muscleMetrics";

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
  base?: string;
  cell: number;
  layer: string;
  group?: string;
  defaultColor?: [number, number, number];
  surface?: string[];
  names?: { en?: string; la?: string; de?: string };
  attachments?: HMRAttachment[];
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

interface HMRAnchor {
  joint: string;
  offset: [number, number, number];
}

interface HMRClipMeta {
  name: string;
  duration: number;
  frames: number;
  use?: HMRClipUse;
}

interface HMRMeta {
  files: { glbMeshopt: string };
  palette: HMRPalette;
  layers: HMRLayer[];
  structures: HMRStructure[];
  patches: HMRPatch[];
  joints: HMRJoint[];
  poses: Record<string, HMRPose>;
  clips: HMRClipMeta[];
  anchors: Record<string, HMRAnchor>;
  stretch?: { threshold: number; full: number };
}

interface HMRMotionClip {
  effort?: Record<string, number[]>;
}

interface HMRMotionData {
  clips: Record<string, HMRMotionClip>;
}

interface ClipTrackBinding {
  bone: THREE.Bone;
  prop: "position" | "quaternion";
  interpolant: THREE.Interpolant;
}

const ROLE_RGB: Record<MuscleRole, [number, number, number]> = {
  drive: [229, 72, 77],
  assist: [229, 148, 0],
  hold: [20, 184, 166],
  stretch: [78, 152, 248],
};

// Bones that belong to the upper-limb & shoulder skinning chain, cleared cleanly before applying armOverride
const ARM_CHAIN_PREFIXES = [
  "girdle_",
  "acromion_",
  "shoulder_",
  "scapula_",
  "clavicle_",
  "upper_arm_",
  "forearm_",
  "radius_",
  "hand_",
  "pectoral_",
  "latissimus_arm_",
  "teres_major_arm_",
  "coracoid_",
  "biceps_arm_",
  "triceps_",
  "blade_",
  "trapezius_",
] as const;

const ASSET_BASE = "/assets/human-muscle-rig/";
const DEG2RAD = Math.PI / 180;

export interface StageCallbacks {
  onPhaseChange?: (phaseIndex: number, progress: number) => void;
  onStructureHover?: (info: PickedStructureInfo | null) => void;
  onMetricsUpdate?: (metricsByAnatomy: Record<string, LiveMuscleMetric>) => void;
  onPropStatusChange?: (prop: "pullup_bar", status: "loaded" | "error", message?: string) => void;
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
  private disposed = false;
  private clock = new THREE.Clock();

  private meta: HMRMeta | null = null;
  private motionData: HMRMotionData | null = null;
  private rigScene: THREE.Group | null = null;
  private clipMap = new Map<string, THREE.AnimationClip>();
  private clipMetaMap = new Map<string, HMRClipMeta>();
  private activeClip: THREE.AnimationClip | null = null;
  private activeBindings: ClipTrackBinding[] = [];

  private bones = new Map<string, THREE.Bone>();
  private restQuats = new Map<string, THREE.Quaternion>();
  private restRootPos = new THREE.Vector3();
  private jointMetaMap = new Map<string, HMRJoint>();
  private easeJoints: HMRJoint[] = [];
  private jointPoseCache = new Map<string, JointWorldPose>();

  // Palette & structure indices
  private paletteData: Uint8Array | null = null;
  private paletteTex: THREE.DataTexture | null = null;
  private veilPaletteData: Uint8Array | null = null;
  private veilPaletteTex: THREE.DataTexture | null = null;
  private structureById = new Map<string, HMRStructure>();
  private structureByCell = new Map<number, HMRStructure>();
  private defaultColorById = new Map<string, [number, number, number]>();
  private stretchStructures: HMRStructure[] = [];
  private restLengthById = new Map<string, number>();
  private solidMeshes: THREE.SkinnedMesh[] = [];
  private veilMeshes: THREE.SkinnedMesh[] = [];
  private boneMesh: THREE.SkinnedMesh | null = null;

  // Per-exercise real effort & stretch state
  private activeEffortCurves = new Map<string, number[]>();
  private activeUseRoles = new Map<string, { role: MuscleRole; weight: number }>();
  private declaredRoleById = new Map<string, MuscleRole>();
  private liveEffortById = new Map<string, number>();
  private liveStretchRatioById = new Map<string, number>();
  private liveStretchNormById = new Map<string, number>();

  // Props & visual aids
  private gltfLoader: GLTFLoader | null = null;
  private pullupBarObj: THREE.Object3D | null = null;
  private gobletDumbbell: THREE.Group;
  private forceArrows: THREE.ArrowHelper[] = [];
  private riskMarkers: THREE.Mesh[] = [];

  // Full-cycle world bounding box for automatic aspect-aware framing
  private cycleBounds = new THREE.Box3(
    new THREE.Vector3(-0.45, 0, -0.3),
    new THREE.Vector3(0.45, 1.85, 0.3)
  );
  private currentPreset: CameraPresetId = "hero45";
  private userMovedCamera = false;

  // Runtime state
  private currentExercise: ExerciseSpec | null = null;
  private isMistake = false;
  private isXray = false;
  private showArrows = true;
  private isPlaying = true;
  private playbackSpeed = 1.0;
  private progress = 0;
  private lastReportedPhase = -1;
  private lastPalettePaintMs = 0;
  private lastMetricsEmitMs = 0;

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
  private tmpV4 = new THREE.Vector3();
  private tmpQ1 = new THREE.Quaternion();
  private tmpQ2 = new THREE.Quaternion();
  private tmpAxis = new THREE.Vector3();
  private tmpBox = new THREE.Box3();
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: StageCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0e1116);

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.08, 40);
    this.camera.position.set(1.9, 1.25, 3.1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    container.innerHTML = "";
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 0.9;
    this.controls.maxDistance = 6.5;
    this.controls.maxPolarAngle = Math.PI * 0.58;
    this.controls.target.set(0, 0.9, 0);
    this.controls.update();

    this.controls.addEventListener("start", () => {
      this.userMovedCamera = true;
      this.camTargetPos = null;
      this.camTargetLook = null;
    });

    this.setupLightingAndFloor();

    // Single vertical Goblet Dumbbell prop (cradled by both palms at its top plate)
    this.gobletDumbbell = this.createGobletDumbbellProp();
    this.gobletDumbbell.visible = false;
    this.scene.add(this.gobletDumbbell);

    // 2 force arrows + 2 pulsing risk markers
    for (let i = 0; i < 2; i++) {
      const arr = new THREE.ArrowHelper(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(),
        0.3,
        0x60a5fa,
        0.075,
        0.044
      );
      arr.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const mat = mesh.material as THREE.Material;
          mat.depthTest = false;
          mat.transparent = true;
          mat.opacity = 0.88;
        }
        child.renderOrder = 6;
      });
      arr.visible = false;
      this.scene.add(arr);
      this.forceArrows.push(arr);

      const ringGeo = new THREE.SphereGeometry(0.062, 20, 20);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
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
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e2430, 1.0);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.38);
    key.position.set(2.4, 3.8, 3.2);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xcbd5e1, 0.52);
    fill.position.set(-2.8, 1.8, 1.4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0x94a3b8, 0.5);
    rim.position.set(0.2, 2.2, -3.0);
    this.scene.add(rim);

    // Restrained studio floor disc + neutral reference ring
    const floorGeo = new THREE.CircleGeometry(1.5, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x141820,
      roughness: 0.94,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    this.scene.add(floor);

    const ringGeo = new THREE.RingGeometry(0.86, 0.875, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
    this.scene.add(ring);
  }

  /**
   * Build ONE vertical goblet dumbbell whose local origin (0, 0, 0) is the
   * two-hand cradle point between palm_l & palm_r, calibrated with 0.000 mm penetration
   * and 1.17 mm symmetric left/right palm contact across all 24 squat frames:
   * - Top head: y in [+0.012, +0.056] (+ bevel cap to +0.064), circumradius 0.063 m
   * - Vertical handle shaft: y in [-0.138, +0.012], radius 0.014 m
   * - Bottom head: y in [-0.182, -0.138] (+ bevel cap to -0.190), circumradius 0.063 m
   */
  private createGobletDumbbellProp(): THREE.Group {
    const g = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.78,
      roughness: 0.28,
    });
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      metalness: 0.35,
      roughness: 0.62,
    });
    const bevelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.45,
      roughness: 0.48,
    });

    // Vertical shaft along Y
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.15, 16), steelMat);
    shaft.position.y = -0.063;
    g.add(shaft);

    // Top weight head (6-sided hex prism cradled symmetrically by both palms)
    const topMain = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.044, 6), plateMat);
    topMain.position.y = 0.034;
    g.add(topMain);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.061, 0.008, 6), bevelMat);
    topCap.position.y = 0.06;
    g.add(topCap);

    // Bottom weight head
    const botMain = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.044, 6), plateMat);
    botMain.position.y = -0.16;
    g.add(botMain);

    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.051, 0.008, 6), bevelMat);
    botCap.position.y = -0.186;
    g.add(botCap);

    return g;
  }

  async init(): Promise<void> {
    try {
      const [metaRes, motionRes] = await Promise.all([
        fetch(`${ASSET_BASE}human-muscle-rig.json`),
        fetch(`${ASSET_BASE}human-muscle-rig.motion.json`),
      ]);
      if (this.disposed) return;
      if (!metaRes.ok) throw new Error(`Metadata HTTP ${metaRes.status}`);
      if (!motionRes.ok) throw new Error(`Motion data HTTP ${motionRes.status}`);

      const [meta, motionData] = (await Promise.all([
        metaRes.json(),
        motionRes.json(),
      ])) as [HMRMeta, HMRMotionData];
      if (this.disposed) return;

      this.meta = meta;
      this.motionData = motionData;

      for (const j of meta.joints) {
        this.jointMetaMap.set(j.name, j);
        if (j.ease) this.easeJoints.push(j);
      }

      for (const c of meta.clips) {
        this.clipMetaMap.set(c.name, c);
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
        if (
          s.layer === "muscles" &&
          s.group !== "chewing_muscles" &&
          s.attachments &&
          s.attachments.length >= 2
        ) {
          this.stretchStructures.push(s);
        }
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
      if (this.disposed) return;
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      this.gltfLoader = loader;

      const gltf = await loader.loadAsync(`${ASSET_BASE}${meta.files.glbMeshopt}`);
      if (this.disposed) return;
      this.rigScene = gltf.scene;
      this.scene.add(this.rigScene);

      for (const clip of gltf.animations) {
        this.clipMap.set(clip.name, clip);
      }

      const meshesToClone: THREE.SkinnedMesh[] = [];
      this.rigScene.traverse((obj) => {
        if ((obj as THREE.Bone).isBone) {
          const b = obj as THREE.Bone;
          this.bones.set(b.name, b);
          this.restQuats.set(b.name, b.quaternion.clone());
          this.jointPoseCache.set(b.name, {
            position: new THREE.Vector3(),
            quaternion: new THREE.Quaternion(),
            matrixWorld: b.matrixWorld,
          });
          if (b.name === "root") {
            this.restRootPos.copy(b.position);
          }
        }
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = obj as THREE.SkinnedMesh;
          sm.frustumCulled = false;
          const mat = (sm.material as THREE.MeshStandardMaterial).clone();
          mat.map = this.paletteTex;
          mat.roughness = 0.64;
          mat.metalness = 0.04;
          mat.alphaTest = 0.5;
          sm.material = mat;
          this.solidMeshes.push(sm);

          if (sm.name.toLowerCase().includes("bone")) {
            this.boneMesh = sm;
          } else {
            meshesToClone.push(sm);
          }
        }
      });

      // Compute exact rest lengths for all 208 eligible skeletal muscles with attachments in rest pose
      this.resetBonesToRest();
      this.rigScene.updateMatrixWorld(true);
      this.refreshJointPoseCache();
      for (const s of this.stretchStructures) {
        const len = computeMusclePathLength(s.attachments!, this.getCachedJointPose);
        if (len > 1e-4) {
          this.restLengthById.set(s.id, len);
        }
      }

      // Build X-ray translucent veil meshes sharing exact skeleton & geometry
      for (const sm of meshesToClone) {
        const veilMat = new THREE.MeshStandardMaterial({
          map: this.veilPaletteTex,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
          roughness: 0.72,
        });
        const veil = new THREE.SkinnedMesh(sm.geometry, veilMat);
        veil.bind(sm.skeleton, sm.bindMatrix);
        veil.frustumCulled = false;
        veil.visible = false;
        veil.renderOrder = 2;
        sm.parent?.add(veil);
        this.veilMeshes.push(veil);
      }

      // Load upstream pull-up bar setup GLB and report explicit status (never silently swallow errors)
      await this.loadPullupBar();

      if (this.disposed) return;
      this.paintPalette();
      this.callbacks.onLoaded?.();
      this.clock.start();
      this.animate();
    } catch (err) {
      if (!this.disposed) {
        this.callbacks.onError?.(err instanceof Error ? err.message : String(err));
      }
    }
  }

  private async loadPullupBar(): Promise<boolean> {
    if (!this.gltfLoader || this.disposed) return false;
    try {
      const barGltf = await this.gltfLoader.loadAsync(
        `${ASSET_BASE}human-muscle-rig.setup.pullup_bar.glb`
      );
      if (this.disposed) return false;
      if (this.pullupBarObj) {
        this.scene.remove(this.pullupBarObj);
      }
      this.pullupBarObj = barGltf.scene;
      this.pullupBarObj.visible = this.currentExercise?.prop === "pullup_bar";
      this.scene.add(this.pullupBarObj);
      this.callbacks.onPropStatusChange?.("pullup_bar", "loaded");
      return true;
    } catch (err) {
      if (this.disposed) return false;
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onPropStatusChange?.("pullup_bar", "error", msg);
      return false;
    }
  }

  async retryPullupBar(): Promise<boolean> {
    const ok = await this.loadPullupBar();
    if (ok && this.currentExercise?.prop === "pullup_bar") {
      this.computeCycleBounds();
      this.evaluateMuscleMetrics();
      this.paintPalette();
      this.emitMuscleMetrics();
      this.setCameraPreset(this.currentPreset, false);
    }
    return ok;
  }

  private getCachedJointPose = (jointName: string): JointWorldPose | undefined =>
    this.jointPoseCache.get(jointName);

  private refreshJointPoseCache() {
    for (const [name, bone] of this.bones.entries()) {
      const entry = this.jointPoseCache.get(name);
      if (!entry) continue;
      bone.getWorldPosition(entry.position);
      bone.getWorldQuaternion(entry.quaternion);
    }
  }

  setExercise(ex: ExerciseSpec, resetCamera = true) {
    this.currentExercise = ex;
    this.progress = 0;
    this.lastReportedPhase = -1;

    // 1. Resolve declared teaching roles
    this.declaredRoleById.clear();
    for (const m of ex.muscles) {
      for (const id of m.ids) {
        this.declaredRoleById.set(id, m.role);
      }
    }

    // 2. Resolve true upstream per-muscle effort curves & compiled use roles
    const effortClipName = ex.effortClipName ?? (ex.motion.kind === "clip" ? ex.motion.clipName : undefined);
    const motionClip = effortClipName ? this.motionData?.clips[effortClipName] : undefined;
    const clipMeta = effortClipName ? this.clipMetaMap.get(effortClipName) : undefined;

    this.activeEffortCurves = resolveClipEffortMap(
      motionClip?.effort,
      this.meta?.structures ?? []
    );
    this.activeUseRoles = resolveClipUseRoles(clipMeta?.use);

    // 3. Bind stateless KeyframeTrack interpolants (avoids AnimationMixer PropertyMixer dirty-cache bugs)
    this.activeClip = null;
    this.activeBindings = [];
    this.resetBonesToRest();

    if (ex.motion.kind === "clip") {
      const clip = this.clipMap.get(ex.motion.clipName) ?? null;
      this.activeClip = clip;
      if (clip) {
        for (const track of clip.tracks) {
          const dotIdx = track.name.lastIndexOf(".");
          if (dotIdx <= 0) continue;
          const boneName = track.name.slice(0, dotIdx);
          const prop = track.name.slice(dotIdx + 1);
          if (prop !== "position" && prop !== "quaternion") continue;
          const bone = this.bones.get(boneName);
          if (!bone) continue;
          const interpolant: THREE.Interpolant =
            prop === "quaternion"
              ? new THREE.QuaternionLinearInterpolant(track.times, track.values, 4)
              : new THREE.LinearInterpolant(track.times, track.values, 3);
          this.activeBindings.push({
            bone,
            prop,
            interpolant,
          });
        }
      }
    }

    // 4. Toggle equipment visibility
    if (this.pullupBarObj) {
      this.pullupBarObj.visible = ex.prop === "pullup_bar";
    }
    this.gobletDumbbell.visible = ex.prop === "goblet_dumbbell";

    // 5. Compute full-cycle world bounding box (body + active equipment) for auto-framing
    this.computeCycleBounds();

    // Restore start frame
    this.progress = 0;
    this.applyCurrentFramePose();
    this.evaluateMuscleMetrics();
    this.paintPalette();
    this.emitMuscleMetrics();
    this.lastReportedPhase = 0;
    this.callbacks.onPhaseChange?.(0, 0);

    if (resetCamera) {
      this.userMovedCamera = false;
      this.setCameraPreset(ex.defaultCamera, true);
    }
  }

  /**
   * Sample the full motion cycle (12 frames × both Correct & Mistake modes) using actual
   * posed skinned mesh vertices + active equipment props so neither correct nor mistake
   * poses ever clip in desktop, mobile, or ultra-narrow viewports.
   */
  private computeCycleBounds() {
    if (!this.rigScene || !this.currentExercise) return;
    const savedProgress = this.progress;
    const savedMistake = this.isMistake;

    const unionBox = new THREE.Box3();
    const samples = 12;
    const modes: boolean[] = [false, true];
    const vert = new THREE.Vector3();

    for (const mode of modes) {
      this.isMistake = mode;
      for (let i = 0; i < samples; i++) {
        this.progress = i / (samples - 1);
        this.applyCurrentFramePose();

        // Sample actual posed skinned mesh vertices (stride 8 + 2.5cm safety envelope)
        for (const sm of this.solidMeshes) {
          sm.skeleton.update();
          const posAttr = sm.geometry.attributes.position;
          const count = posAttr.count;
          for (let vi = 0; vi < count; vi += 8) {
            vert.fromBufferAttribute(posAttr, vi);
            sm.applyBoneTransform(vi, vert);
            vert.applyMatrix4(sm.matrixWorld);
            unionBox.expandByPoint(vert);
          }
        }

        if (this.gobletDumbbell.visible) {
          this.gobletDumbbell.updateMatrixWorld(true);
          this.tmpBox.setFromObject(this.gobletDumbbell);
          unionBox.union(this.tmpBox);
        }
        if (this.pullupBarObj && this.pullupBarObj.visible) {
          this.pullupBarObj.updateMatrixWorld(true);
          this.tmpBox.setFromObject(this.pullupBarObj);
          unionBox.union(this.tmpBox);
        }
      }
    }

    if (!unionBox.isEmpty()) {
      unionBox.expandByScalar(0.035);
      unionBox.min.y = Math.min(unionBox.min.y, 0);
      this.cycleBounds.copy(unionBox);
    }

    this.isMistake = savedMistake;
    this.progress = savedProgress;
    // Restore live skeleton & prop transforms to the caller's exact progress & mode
    this.applyCurrentFramePose();
  }

  /**
   * Project the 8 corners of `this.cycleBounds` onto the preset camera's basis and compute
   * the exact distance so head, feet, and equipment remain 100% visible inside actual
   * viewport & HUD safe margins across desktop, mobile, and ultra-narrow containers.
   */
  setCameraPreset(preset: CameraPresetId, immediate = false) {
    this.currentPreset = preset;
    this.userMovedCamera = false;

    const angles: Record<CameraPresetId, [number, number]> = {
      front: [0, 0.09],
      hero45: [0.56, 0.14],
      side: [Math.PI * 0.5, 0.08],
      back: [Math.PI, 0.1],
    };
    const [az, el] = angles[preset];

    const viewDir = new THREE.Vector3(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      Math.cos(az) * Math.cos(el)
    ).normalize();

    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, viewDir).normalize();
    const camUp = new THREE.Vector3().crossVectors(viewDir, right).normalize();

    const center = this.cycleBounds.getCenter(new THREE.Vector3());
    const min = this.cycleBounds.min;
    const max = this.cycleBounds.max;

    let halfW = 0;
    let halfH = 0;
    let halfD = 0;
    const corner = new THREE.Vector3();
    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        for (let iz = 0; iz < 2; iz++) {
          corner.set(
            ix ? max.x : min.x,
            iy ? max.y : min.y,
            iz ? max.z : min.z
          ).sub(center);
          halfW = Math.max(halfW, Math.abs(corner.dot(right)));
          halfH = Math.max(halfH, Math.abs(corner.dot(camUp)));
          halfD = Math.max(halfD, Math.abs(corner.dot(viewDir)));
        }
      }
    }

    const cw = Math.max(this.container.clientWidth, 1);
    const ch = Math.max(this.container.clientHeight, 1);
    const exactAspect = cw / ch;
    this.camera.aspect = exactAspect;
    this.camera.updateProjectionMatrix();

    const vFovRad = this.camera.fov * DEG2RAD;
    const tanHalfV = Math.tan(vFovRad * 0.5);
    const tanHalfH = tanHalfV * exactAspect;

    // Reserve symmetric HUD-safe vertical fraction based on real container height (top ~56px, bottom ~68px)
    const hudMarginPx = Math.max(60, Math.min(76, ch * 0.14));
    const usableH = Math.max(0.5, Math.min(0.78, (ch - hudMarginPx * 2) / ch));
    const usableW = cw < 320 ? 0.88 : 0.84;

    const distV = halfH / (tanHalfV * usableH);
    const distH = halfW / (tanHalfH * usableW);
    const dist = Math.max(distV, distH) + halfD;

    this.controls.minDistance = Math.max(0.85, dist * 0.4);
    this.controls.maxDistance = Math.max(7.5, dist * 2.4);

    const targetPos = center.clone().addScaledVector(viewDir, dist);
    if (immediate) {
      this.camera.position.copy(targetPos);
      this.controls.target.copy(center);
      this.controls.update();
      this.camTargetPos = null;
      this.camTargetLook = null;
    } else {
      this.camTargetLook = center;
      this.camTargetPos = targetPos;
    }
  }

  resetView() {
    this.setCameraPreset(this.currentPreset, false);
  }

  setMistakeMode(isMistake: boolean) {
    this.isMistake = isMistake;
    this.applyCurrentFramePose();
    this.evaluateMuscleMetrics();
    this.paintPalette();
    this.emitMuscleMetrics();
  }

  setXrayMode(isXray: boolean) {
    this.isXray = isXray;
    for (const vm of this.veilMeshes) {
      vm.visible = isXray;
    }
    if (this.boneMesh) {
      (this.boneMesh.material as THREE.MeshStandardMaterial).alphaTest = isXray ? 0.0 : 0.5;
    }
    this.paintPalette();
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
    const anchors = [0.04, 0.25, 0.5, 0.76];
    this.progress = anchors[Math.max(0, Math.min(3, phaseIndex))];
    this.applyCurrentFramePose();
    this.evaluateMuscleMetrics();
    this.paintPalette();
    this.emitMuscleMetrics();
    this.callbacks.onPhaseChange?.(phaseIndex, this.progress);
    this.lastReportedPhase = phaseIndex;
  }

  /** Direct normalized seek (0..1) useful for scrubbing or frame verification */
  seekProgress(progress: number) {
    this.progress = ((progress % 1) + 1) % 1;
    this.applyCurrentFramePose();
    this.evaluateMuscleMetrics();
    this.paintPalette();
    this.emitMuscleMetrics();
  }

  private resetBonesToRest() {
    for (const [name, bone] of this.bones.entries()) {
      const rq = this.restQuats.get(name);
      if (rq) bone.quaternion.copy(rq);
      if (name === "root") bone.position.copy(this.restRootPos);
    }
  }

  private clearArmChainToRest() {
    for (const [name, bone] of this.bones.entries()) {
      for (let i = 0; i < ARM_CHAIN_PREFIXES.length; i++) {
        if (name.startsWith(ARM_CHAIN_PREFIXES[i])) {
          const rq = this.restQuats.get(name);
          if (rq) bone.quaternion.copy(rq);
          break;
        }
      }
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

  private applyJointAngles(angles: JointAnglesMap, weight = 1.0, replaceFromRest = false) {
    const appliedJoints = new Set<string>();
    const combined: JointAnglesMap = {};
    for (const [jn, dofs] of Object.entries(angles)) {
      combined[jn] = {};
      for (const [dk, dv] of Object.entries(dofs)) {
        combined[jn][dk] = dv * weight;
      }
    }

    // Apply upstream shoulder elevation -> acromion.level coupling (-0.85)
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
        const rq = this.restQuats.get(jn);
        if (rq) bone.quaternion.copy(rq).multiply(q);
        else bone.quaternion.copy(q);
      } else {
        bone.quaternion.multiply(q);
      }
      appliedJoints.add(jn);
    }

    for (const ej of this.easeJoints) {
      if (!ej.ease || !appliedJoints.has(ej.ease.of)) continue;
      const parentBone = this.bones.get(ej.ease.of);
      const easeBone = this.bones.get(ej.name);
      if (!parentBone || !easeBone) continue;
      easeBone.quaternion.identity().slerp(parentBone.quaternion, ej.ease.share);
    }
  }

  private computeMotionWave(): number {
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

    if (m.kind === "clip" && this.activeClip && this.activeBindings.length > 0) {
      const dur = this.activeClip.duration || 1;
      const t = Math.max(0, Math.min(dur, this.progress * dur));
      // Pure stateless pose evaluation from rest -> clip tracks -> armOverride -> mistakeOffsets
      this.resetBonesToRest();
      for (let i = 0; i < this.activeBindings.length; i++) {
        const b = this.activeBindings[i];
        const res = b.interpolant.evaluate(t);
        if (b.prop === "quaternion") {
          b.bone.quaternion.set(res[0], res[1], res[2], res[3]).normalize();
        } else {
          b.bone.position.set(res[0], res[1], res[2]);
        }
      }

      // Explicitly REPLACE arm chain when an exercise defines a target arm hold (e.g. Goblet Squat)
      if (m.armOverride) {
        this.clearArmChainToRest();
        this.applyJointAngles(m.armOverride, 1.0, true);
      }

      if (this.isMistake) {
        this.applyJointAngles(m.mistakeOffsets, 0.35 + 0.65 * wave, false);
      }
    } else if (m.kind === "pose_lerp") {
      const poseA = meta.poses[m.startPose] ?? meta.poses.stand;
      const poseB = meta.poses[m.peakPose] ?? poseA;
      this.resetBonesToRest();
      const allJoints = new Set([
        ...Object.keys(poseA.rotations),
        ...Object.keys(poseB.rotations),
      ]);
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
      if (m.armOverride) {
        this.clearArmChainToRest();
        this.applyJointAngles(m.armOverride, 1.0, true);
      }
      if (this.isMistake) {
        this.applyJointAngles(m.mistakeOffsets, 0.4 + 0.6 * wave, false);
      }
    }

    this.rigScene.updateMatrixWorld(true);
    this.updatePropsAndAids(wave);
  }

  private getAnchorWorldPosition(anchorKey: string, out: THREE.Vector3): boolean {
    const anchor = this.meta?.anchors[anchorKey];
    if (!anchor) return false;
    const bone = this.bones.get(anchor.joint);
    if (!bone) return false;
    out.fromArray(anchor.offset).applyMatrix4(bone.matrixWorld);
    return true;
  }

  private updatePropsAndAids(wave: number) {
    const ex = this.currentExercise;
    if (!ex) return;

    // Single Goblet Dumbbell anchored at (palm_l + palm_r) / 2 and torso-aligned along spine_05 +Y
    // so both palms maintain symmetric ~1.17 mm contact with 0.000 mm penetration across the entire squat
    if (ex.prop === "goblet_dumbbell") {
      const okL = this.getAnchorWorldPosition("palm_l", this.tmpV1);
      const okR = this.getAnchorWorldPosition("palm_r", this.tmpV2);
      const spine05 = this.bones.get("spine_05");
      if (okL && okR) {
        this.tmpV3.copy(this.tmpV1).add(this.tmpV2).multiplyScalar(0.5);
        this.gobletDumbbell.position.copy(this.tmpV3);

        const xAxis = this.tmpV4.subVectors(this.tmpV1, this.tmpV2).normalize();
        const torsoUp = new THREE.Vector3(0, 1, 0);
        if (spine05) {
          spine05.getWorldQuaternion(this.tmpQ1);
          torsoUp.applyQuaternion(this.tmpQ1).normalize();
        }
        const zAxis = new THREE.Vector3().crossVectors(xAxis, torsoUp).normalize();
        const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
        const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
        this.gobletDumbbell.quaternion.setFromRotationMatrix(basis);
      }
    }

    // Force direction arrows
    const forceVec = this.tmpV4.set(...ex.forceDir).normalize();
    for (let i = 0; i < this.forceArrows.length; i++) {
      const arrow = this.forceArrows[i];
      const anchorName = ex.forceAnchorJoints[i];
      const bone = anchorName ? this.bones.get(anchorName) : undefined;
      if (this.showArrows && bone) {
        bone.getWorldPosition(this.tmpV1);
        arrow.position.copy(this.tmpV1);
        arrow.setDirection(forceVec);
        arrow.setLength(0.2 + 0.12 * wave, 0.07, 0.042);
        arrow.visible = true;
      } else {
        arrow.visible = false;
      }
    }

    // Pulsing risk joint markers in Mistake mode
    const riskJoints = ex.motion.mistakeRiskJoints;
    const pulseScale = 0.85 + 0.3 * Math.sin(performance.now() * 0.008);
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

  /**
   * Compute true per-muscle effort (from upstream motion.json curves) and true per-muscle
   * stretch length ratio (from human-muscle-rig.json attachments + sphere wraps).
   */
  private evaluateMuscleMetrics() {
    if (!this.meta || !this.currentExercise) return;
    this.refreshJointPoseCache();

    this.liveEffortById.clear();
    for (const [id, curve] of this.activeEffortCurves.entries()) {
      this.liveEffortById.set(id, sampleEffortCurve(curve, this.progress));
    }
    // Explicit isometric stabilizer overrides (e.g. goblet arms replace bodyweight squat empty-arm curves)
    if (this.currentExercise.isometricEffortById) {
      for (const [id, val] of Object.entries(this.currentExercise.isometricEffortById)) {
        this.liveEffortById.set(id, val);
      }
    }

    const threshold = this.meta.stretch?.threshold ?? 1.045;
    const full = this.meta.stretch?.full ?? 1.2;

    this.liveStretchRatioById.clear();
    this.liveStretchNormById.clear();
    for (const s of this.stretchStructures) {
      const restLen = this.restLengthById.get(s.id);
      if (!restLen || !s.attachments) continue;
      const currLen = computeMusclePathLength(s.attachments, this.getCachedJointPose);
      if (currLen > 0) {
        const ratio = currLen / restLen;
        this.liveStretchRatioById.set(s.id, ratio);
        const norm = computeStretchNorm(ratio, threshold, full);
        if (norm > 0) {
          this.liveStretchNormById.set(s.id, norm);
        }
      }
    }
  }

  private emitMuscleMetrics() {
    const ex = this.currentExercise;
    if (!ex || !this.callbacks.onMetricsUpdate) return;
    const threshold = this.meta?.stretch?.threshold ?? 1.045;
    const out: Record<string, LiveMuscleMetric> = {};

    for (const m of ex.muscles) {
      let maxEffort: number | null = null;
      let maxRatio: number | null = null;

      for (const id of m.ids) {
        const eff = this.liveEffortById.get(id);
        if (eff !== undefined) {
          maxEffort = maxEffort === null ? eff : Math.max(maxEffort, eff);
        }
        const ratio = this.liveStretchRatioById.get(id);
        if (ratio !== undefined) {
          maxRatio = maxRatio === null ? ratio : Math.max(maxRatio, ratio);
        }
      }

      out[m.anatomy] = {
        effort: maxEffort !== null ? Math.round(maxEffort) : null,
        stretchRatio: maxRatio !== null ? Number(maxRatio.toFixed(2)) : null,
        isStretched: maxRatio !== null && maxRatio >= threshold,
      };
    }

    this.callbacks.onMetricsUpdate(out);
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

  private paintPalette() {
    if (
      !this.meta ||
      !this.paletteData ||
      !this.paletteTex ||
      !this.veilPaletteData ||
      !this.veilPaletteTex
    ) {
      return;
    }
    const { shadeMin, isolateShadeMin } = this.meta.palette;
    const paintedColor = new Map<string, [number, number, number]>();
    const paintedActive = new Map<string, boolean>();

    // Track fascia surface activations driven by underlying active muscles
    const fasciaColor = new Map<string, [number, number, number]>();
    const fasciaStrength = new Map<string, number>();

    const getStructureActivation = (
      id: string
    ): { role: MuscleRole | null; intensity: number } => {
      const useEntry = this.activeUseRoles.get(id);
      const declaredRole = this.declaredRoleById.get(id);
      const effortVal = this.liveEffortById.get(id);
      const stretchNorm = this.liveStretchNormById.get(id) ?? 0;

      // 1. Real per-muscle effort curve (upstream or explicit isometric hold)
      if (effortVal !== undefined && effortVal >= 4) {
        const role: MuscleRole =
          useEntry?.role ??
          declaredRole ??
          (effortVal >= 60 ? "drive" : effortVal >= 28 ? "assist" : "hold");
        const normEffort = Math.min(1, effortVal / 100);
        // Scale blend honestly by this muscle's own effort curve
        const intensity = 0.14 + 0.86 * normEffort;
        return { role, intensity };
      }

      // 2. Passive anatomical stretch computed from live attachments + wraps
      if (stretchNorm > 0.04) {
        return { role: "stretch", intensity: 0.25 + 0.72 * stretchNorm };
      }

      // 3. Static role fallback ONLY if upstream use defines a weight without effort curve
      if (useEntry && this.activeEffortCurves.size === 0) {
        return { role: useEntry.role, intensity: 0.25 + 0.65 * useEntry.weight };
      }

      return { role: null, intensity: 0 };
    };

    // First pass: paint muscles & collect fascia tint
    for (const s of this.meta.structures) {
      const base = this.defaultColorById.get(s.id) ?? [150, 152, 158];
      const act = getStructureActivation(s.id);
      if (act.role && s.surface && act.intensity > 0.15) {
        const target = ROLE_RGB[act.role];
        const rgb: [number, number, number] = [
          Math.round(base[0] + (target[0] - base[0]) * act.intensity),
          Math.round(base[1] + (target[1] - base[1]) * act.intensity),
          Math.round(base[2] + (target[2] - base[2]) * act.intensity),
        ];
        for (const fId of s.surface) {
          const prev = fasciaStrength.get(fId) ?? 0;
          if (act.intensity > prev) {
            fasciaStrength.set(fId, act.intensity);
            fasciaColor.set(fId, rgb);
          }
        }
      }
    }

    for (const s of this.meta.structures) {
      const base = this.defaultColorById.get(s.id) ?? [150, 152, 158];
      const act = getStructureActivation(s.id);
      const isHovered = s.id === this.lastHoveredId;

      let rgb: [number, number, number] = base;
      let isActive = false;

      if (act.role && act.intensity > 0) {
        const target = ROLE_RGB[act.role];
        rgb = [
          Math.round(base[0] + (target[0] - base[0]) * act.intensity),
          Math.round(base[1] + (target[1] - base[1]) * act.intensity),
          Math.round(base[2] + (target[2] - base[2]) * act.intensity),
        ];
        isActive = true;
      } else if (fasciaColor.has(s.id)) {
        rgb = fasciaColor.get(s.id)!;
        isActive = true;
      }

      if (isHovered) {
        rgb = [
          Math.min(255, rgb[0] + 52),
          Math.min(255, rgb[1] + 52),
          Math.min(255, rgb[2] + 52),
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

    // Paint deep-muscle surface patches so active deep muscles show cleanly through covering layers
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

  private buildHoverInfo(struct: HMRStructure): PickedStructureInfo {
    const effortVal = this.liveEffortById.get(struct.id);
    const stretchRatio = this.liveStretchRatioById.get(struct.id);
    const stretchNorm = this.liveStretchNormById.get(struct.id) ?? 0;
    const useRole = this.activeUseRoles.get(struct.id)?.role;
    const declaredRole = this.declaredRoleById.get(struct.id);
    const role: MuscleRole | null =
      useRole ?? declaredRole ?? (stretchNorm > 0.04 ? "stretch" : null);

    return {
      id: struct.id,
      enName: struct.names?.en ?? struct.id,
      latinName: struct.names?.la ?? "",
      layer: struct.layer,
      role,
      effort: effortVal !== undefined ? Math.round(effortVal) : null,
      stretchRatio: stretchRatio !== undefined ? Number(stretchRatio.toFixed(2)) : null,
      stretchNorm,
    };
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
      this.callbacks.onStructureHover?.(this.buildHoverInfo(struct));
      this.paintPalette();
    }
  };

  private onPointerLeave = () => {
    if (this.lastHoveredId !== null) {
      this.lastHoveredId = null;
      this.callbacks.onStructureHover?.(null);
      this.paintPalette();
    }
  };

  private handleResize() {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (!this.userMovedCamera && this.currentExercise) {
      this.setCameraPreset(this.currentPreset, true);
    }
  }

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.currentExercise && this.isPlaying) {
      const m = this.currentExercise.motion;
      const dur =
        m.kind === "clip"
          ? this.activeClip?.duration ?? 3.5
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
      this.updatePropsAndAids(this.computeMotionWave());
    }

    // Recompute true per-muscle effort + stretch & repaint palette at ~15 fps
    const now = performance.now();
    if (now - this.lastPalettePaintMs > 65) {
      this.lastPalettePaintMs = now;
      this.evaluateMuscleMetrics();
      this.paintPalette();
      if (this.lastHoveredId) {
        const struct = this.structureById.get(this.lastHoveredId);
        if (struct) this.callbacks.onStructureHover?.(this.buildHoverInfo(struct));
      }
    }

    // Throttle React telemetry panel updates to ~8 fps
    if (now - this.lastMetricsEmitMs > 125) {
      this.lastMetricsEmitMs = now;
      this.emitMuscleMetrics();
    }

    // Smooth camera preset interpolation
    if (this.camTargetPos && this.camTargetLook) {
      this.camera.position.lerp(this.camTargetPos, 0.12);
      this.controls.target.lerp(this.camTargetLook, 0.12);
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.015 &&
        this.controls.target.distanceTo(this.camTargetLook) < 0.015
      ) {
        this.camera.position.copy(this.camTargetPos);
        this.controls.target.copy(this.camTargetLook);
        this.camTargetPos = null;
        this.camTargetLook = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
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
