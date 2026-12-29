import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";
import type {
  AnatomyCalloutPin,
  BakedClipData,
  CameraPresetId,
  ExerciseSpec,
  HeatViewMode,
  JointAnglesMap,
  LiveMuscleMetric,
  MistakeVariant,
  MuscleRole,
  PickedStructureInfo,
  TrackedMuscleDetail,
} from "../types/exercise";
import { EffortSteamSystem } from "./EffortSteamSystem";
import {
  computeMusclePathLength,
  computeStretchNorm,
  mixSrgbInLinearSpace,
  NEUTRAL_MUSCLE_RGB,
  resolveClipEffortMap,
  resolveClipUseRoles,
  ROLE_PALETTE_RGB,
  sampleEffortCurve,
  type HMRAttachment,
  type HMRClipUse,
  type JointWorldPose,
  type ResolvedUseRole,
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
  side?: "l" | "r";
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
  setup?: string;
  use?: HMRClipUse;
}

interface HMRAnchor {
  joint?: string;
  offset?: [number, number, number];
  region?: string[];
}

interface HMRSetupProp {
  id: string;
  kind: "box" | "cylinder";
  at: [number, number, number];
  size?: [number, number, number];
  axis?: "x" | "y" | "z";
  radius?: number;
  length?: number;
}

interface HMRSetup {
  props: HMRSetupProp[];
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
  setups?: Record<string, HMRSetup>;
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

interface PropTrackBinding {
  pos: THREE.LinearInterpolant;
  quat: THREE.QuaternionLinearInterpolant;
}

export interface GobletPartSpec {
  name: string;
  rTop: number;
  rBot: number;
  y0: number;
  y1: number;
  segments: number;
}

export interface GobletConvexPart {
  name: string;
  /** Outward half-space planes [nx, ny, nz, d] where nx*x + ny*y + nz*z <= d is inside */
  planes: [number, number, number, number][];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

// Single source of truth for all 5 production Goblet Dumbbell CylinderGeometry parts.
// Local origin (0, 0, 0) = exact center of TOP HEX PLATE UNDERSIDE.
export const GOBLET_PART_SPECS: readonly GobletPartSpec[] = [
  { name: "goblet_shaft", rTop: 0.014, rBot: 0.014, y0: -0.142, y1: 0.0, segments: 16 },
  { name: "goblet_top_plate", rTop: 0.074, rBot: 0.074, y0: 0.0, y1: 0.052, segments: 6 },
  { name: "goblet_top_cap", rTop: 0.058, rBot: 0.07, y0: 0.052, y1: 0.06, segments: 6 },
  { name: "goblet_bottom_plate", rTop: 0.074, rBot: 0.074, y0: -0.194, y1: -0.142, segments: 6 },
  { name: "goblet_bottom_cap", rTop: 0.07, rBot: 0.058, y0: -0.202, y1: -0.194, segments: 6 },
];

// Pure-JS synchronous SHA-256 (FIPS 180-4) so skeletonSha256 verification works identically
// across HTTP/HTTPS browsers and Node/Vitest without WebCrypto secure-context restrictions.
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256HexUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, "0"))
    .join("");
}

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

const ROLE_ORDER: Record<MuscleRole, number> = {
  drive: 0,
  assist: 1,
  hold: 2,
  minor: 3,
  stretch: 4,
};

const ASSET_BASE = "/assets/human-muscle-rig/";
const DEG2RAD = Math.PI / 180;

export interface StageCallbacks {
  onPhaseChange?: (phaseIndex: number, progress: number) => void;
  onProgressUpdate?: (progress: number) => void;
  onPlayStateChange?: (playing: boolean) => void;
  onStructureHover?: (info: PickedStructureInfo | null) => void;
  onMetricsUpdate?: (metricsByAnatomy: Record<string, LiveMuscleMetric>) => void;
  onTrackedMusclesUpdate?: (muscles: TrackedMuscleDetail[]) => void;
  onCalloutPinsUpdate?: (pins: AnatomyCalloutPin[]) => void;
  onPropStatusChange?: (prop: "pullup_bar", status: "loaded" | "error", message?: string) => void;
  onClipStatusChange?: (
    clipUrl: string,
    status: "loading" | "loaded" | "error",
    message?: string
  ) => void;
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
  private bakedClipCache = new Map<string, BakedClipData>();
  private activeBakedClip: BakedClipData | null = null;
  private activeBakedPropBindings = new Map<string, PropTrackBinding>();
  private expectedSkeletonSha256 = "";
  private bakedClipLoadToken = 0;

  private static readonly STEAM_EMITTER_IDS = [
    "vastus_lateralis_l",
    "vastus_lateralis_r",
    "gluteus_maximus_l",
    "gluteus_maximus_r",
  ] as const;

  // Engine-roar motion steam pilot (single-batch GPU Points, <= 1 extra draw call)
  private steamSystem: EffortSteamSystem;
  private steamEnabled = true;
  private reducedMotion = false;
  private isScrubbing = false;
  private steamEmitterBuf = new Float32Array(12);
  private frameIntervalsMs = new Float32Array(180);
  private frameIntervalCount = 0;
  private frameIntervalCursor = 0;
  private lastRafTimestampMs = 0;
  private lastDrawCalls = 0;
  private lastSteamActive = false;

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
  private activeUseRoles = new Map<string, ResolvedUseRole>();
  private declaredRoleById = new Map<string, MuscleRole>();
  private liveEffortById = new Map<string, number>();
  private liveStretchRatioById = new Map<string, number>();
  private liveStretchNormById = new Map<string, number>();

  // Props & visual aids
  private gltfLoader: GLTFLoader | null = null;
  private pullupBarObj: THREE.Object3D | null = null;
  private gobletDumbbell: THREE.Group;
  private wallProp: THREE.Group | null = null;
  private doorwayProp: THREE.Group | null = null;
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
  private activeMistakeIndex = 0;
  private isXray = false;
  private showArrows = true;
  private heatViewMode: HeatViewMode = "effort";
  private showAnatomyPins = false;
  private focusedMuscleIds = new Set<string>();
  private isPlaying = true;
  private playbackSpeed = 1.0;
  private progress = 0;
  private lastReportedPhase = -1;
  private lastPalettePaintMs = 0;
  private lastMetricsEmitMs = 0;
  private lastPinsEmitMs = 0;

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
  private readonly steamSortedScratch = new Float32Array(180);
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

    // Single vertical Goblet Dumbbell prop (Dan John vertical palm-cupped standard, M2-03)
    this.gobletDumbbell = this.createGobletDumbbellProp();
    this.gobletDumbbell.visible = false;
    this.scene.add(this.gobletDumbbell);

    // Single-batch GPU Engine-Roar Effort Steam particle system (M2-03 pilot)
    this.steamSystem = new EffortSteamSystem(this.renderer.getPixelRatio());
    this.scene.add(this.steamSystem.points);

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
    (container as HTMLElement & { __rigStage?: RigStage }).__rigStage = this;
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

  /** Build the exact 5-part production Goblet Dumbbell group from GOBLET_PART_SPECS */
  static createGobletDumbbellGroup(): THREE.Group {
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

    for (const spec of GOBLET_PART_SPECS) {
      const mat = spec.name.includes("shaft")
        ? steelMat
        : spec.name.includes("cap")
          ? bevelMat
          : plateMat;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.rTop, spec.rBot, spec.y1 - spec.y0, spec.segments),
        mat
      );
      mesh.name = spec.name;
      mesh.position.y = (spec.y0 + spec.y1) * 0.5;
      g.add(mesh);
    }
    return g;
  }

  /** Build exact outward convex half-space polyhedra matching every face of createGobletDumbbellGroup() */
  static buildGobletConvexParts(): GobletConvexPart[] {
    return GOBLET_PART_SPECS.map((spec) => {
      const { rTop, rBot, y0, y1, segments } = spec;
      const planes: [number, number, number, number][] = [
        [0, 1, 0, y1],
        [0, -1, 0, -y0],
      ];
      const cosHalf = Math.cos(Math.PI / segments);
      const slope = -((rTop - rBot) / (y1 - y0)) * cosHalf;
      const len = Math.hypot(1, slope);
      for (let k = 0; k < segments; k++) {
        const alpha = ((k + 0.5) / segments) * Math.PI * 2;
        const u = Math.sin(alpha);
        const w = Math.cos(alpha);
        planes.push([u / len, slope / len, w / len, (rBot * cosHalf + slope * y0) / len]);
      }
      const maxR = Math.max(rTop, rBot);
      return {
        name: spec.name,
        planes,
        minX: -maxR,
        maxX: maxR,
        minY: y0,
        maxY: y1,
        minZ: -maxR,
        maxZ: maxR,
      };
    });
  }

  /** Exact signed distance to a convex half-space polyhedron (negative strictly inside) */
  static pointConvexSignedDist(x: number, y: number, z: number, part: GobletConvexPart): number {
    let maxD = -Infinity;
    for (let i = 0; i < part.planes.length; i++) {
      const p = part.planes[i];
      const d = p[0] * x + p[1] * y + p[2] * z - p[3];
      if (d > maxD) maxD = d;
    }
    return maxD;
  }

  /** Exact Sutherland-Hodgman triangle-vs-convex-polyhedron intersection test with inward tolerance inset */
  static triangleIntersectsConvex(
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    part: GobletConvexPart,
    tolM = 1e-6
  ): boolean {
    const minX = Math.min(a[0], b[0], c[0]);
    const maxX = Math.max(a[0], b[0], c[0]);
    if (maxX < part.minX + tolM || minX > part.maxX - tolM) return false;
    const minY = Math.min(a[1], b[1], c[1]);
    const maxY = Math.max(a[1], b[1], c[1]);
    if (maxY < part.minY + tolM || minY > part.maxY - tolM) return false;
    const minZ = Math.min(a[2], b[2], c[2]);
    const maxZ = Math.max(a[2], b[2], c[2]);
    if (maxZ < part.minZ + tolM || minZ > part.maxZ - tolM) return false;

    let poly: [number, number, number][] = [a, b, c];
    for (let pi = 0; pi < part.planes.length; pi++) {
      const [nx, ny, nz, dRaw] = part.planes[pi];
      const d = dRaw - tolM;
      const next: [number, number, number][] = [];
      const n = poly.length;
      if (n === 0) return false;
      let prev = poly[n - 1];
      let prevVal = nx * prev[0] + ny * prev[1] + nz * prev[2] - d;
      for (let i = 0; i < n; i++) {
        const curr = poly[i];
        const currVal = nx * curr[0] + ny * curr[1] + nz * curr[2] - d;
        if (currVal <= 0) {
          if (prevVal > 0) {
            const t = prevVal / (prevVal - currVal);
            next.push([
              prev[0] + t * (curr[0] - prev[0]),
              prev[1] + t * (curr[1] - prev[1]),
              prev[2] + t * (curr[2] - prev[2]),
            ]);
          }
          next.push(curr);
        } else if (prevVal <= 0) {
          const t = prevVal / (prevVal - currVal);
          next.push([
            prev[0] + t * (curr[0] - prev[0]),
            prev[1] + t * (curr[1] - prev[1]),
            prev[2] + t * (curr[2] - prev[2]),
          ]);
        }
        prev = curr;
        prevVal = currVal;
      }
      poly = next;
      if (poly.length === 0) return false;
    }
    return poly.length > 0;
  }

  private createGobletDumbbellProp(): THREE.Group {
    return RigStage.createGobletDumbbellGroup();
  }

  /** Compute canonical SHA-256 fingerprint of the skeleton joints matching scripts/bake_m203_clips.mjs */
  static computeSkeletonSha256(joints: HMRJoint[]): string {
    const canonical = joints.map((j) => ({
      name: j.name,
      parent: j.parent ?? null,
      dof: j.dof ?? null,
    }));
    return sha256HexUtf8(JSON.stringify(canonical));
  }

  /**
   * Build exact upstream architectural setup geometry (e.g. `wall`, `doorway`) directly from
   * `human-muscle-rig.json` setups[] coordinates so pose hold planes match to 0.0 mm.
   */
  static buildSetupGroup(setup: HMRSetup | undefined): THREE.Group | null {
    if (!setup?.props?.length) return null;
    const group = new THREE.Group();
    const fillMat = new THREE.MeshStandardMaterial({
      color: 0x263143,
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.65,
    });

    for (const p of setup.props) {
      if (p.kind === "box" && p.size) {
        const geo = new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]);
        const mesh = new THREE.Mesh(geo, fillMat);
        mesh.name = p.id;
        mesh.position.set(p.at[0], p.at[1], p.at[2]);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
        mesh.add(edges);
        group.add(mesh);
      }
    }
    group.visible = false;
    return group;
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
      this.expectedSkeletonSha256 = RigStage.computeSkeletonSha256(meta.joints);

      for (const j of meta.joints) {
        this.jointMetaMap.set(j.name, j);
        if (j.ease) this.easeJoints.push(j);
      }

      for (const c of meta.clips) {
        this.clipMetaMap.set(c.name, c);
      }

      // Build exact architectural setups (wall & doorway) from upstream coordinates
      this.wallProp = RigStage.buildSetupGroup(meta.setups?.wall);
      if (this.wallProp) this.scene.add(this.wallProp);
      this.doorwayProp = RigStage.buildSetupGroup(meta.setups?.doorway);
      if (this.doorwayProp) this.scene.add(this.doorwayProp);

      const layerColor = new Map<string, [number, number, number]>(
        meta.layers.map((l) => [l.id, l.defaultColor])
      );
      for (const s of meta.structures) {
        this.structureById.set(s.id, s);
        this.structureByCell.set(s.cell, s);
        // Use SPEC §5.2 neutral muscle base (#A6ABB3) for muscles; keep bone/connective layer colors
        const baseColor: [number, number, number] =
          s.layer === "muscles"
            ? [...NEUTRAL_MUSCLE_RGB]
            : (s.defaultColor ?? layerColor.get(s.layer) ?? [...NEUTRAL_MUSCLE_RGB]);
        this.defaultColorById.set(s.id, baseColor);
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
      this.emitCalloutPins();
      this.setCameraPreset(this.currentPreset, false);
    }
    return ok;
  }

  /**
   * Strict baked-clip schema & integrity validator: rejects unknown bones, fps/duration mismatch,
   * malformed holds, Float32 overflows, malformed tuples, missing required propTracks, or
   * skeletonSha256 mismatch BEFORE caching or binding.
   */
  static validateBakedClipData(
    raw: unknown,
    expectedSkeletonSha256: string,
    requiredPropKey?: string,
    validBoneNames?: ReadonlySet<string>
  ): BakedClipData {
    if (!raw || typeof raw !== "object") {
      throw new Error("Baked clip payload is not a JSON object");
    }
    const data = raw as Partial<BakedClipData>;
    if (typeof data.name !== "string" || data.name.length === 0) {
      throw new Error("Baked clip missing valid name");
    }
    if (typeof data.duration !== "number" || !Number.isFinite(data.duration) || data.duration <= 0) {
      throw new Error(`Invalid baked clip duration for ${data.name}`);
    }
    if (!Number.isFinite(Math.fround(data.duration)) || Math.fround(data.duration) <= 0) {
      throw new Error(`Float32-overflow or underflow duration for ${data.name}`);
    }
    if (typeof data.fps !== "number" || !Number.isFinite(data.fps) || data.fps <= 0) {
      throw new Error(`Invalid baked clip fps for ${data.name}`);
    }
    if (!Number.isFinite(Math.fround(data.fps)) || Math.fround(data.fps) <= 0) {
      throw new Error(`Float32-overflow or underflow fps for ${data.name}`);
    }
    if (typeof data.frames !== "number" || !Number.isInteger(data.frames) || data.frames < 2) {
      throw new Error(`Invalid baked clip frame count for ${data.name}`);
    }
    if (typeof data.loop !== "boolean") {
      throw new Error(`Invalid baked clip loop flag for ${data.name}`);
    }
    const expectedDur = (data.frames - 1) / data.fps;
    if (Math.abs(expectedDur - data.duration) > Math.max(0.05, 1.5 / data.fps)) {
      throw new Error(
        `Inconsistent fps/frames/duration for ${data.name}: (${data.frames}-1)/${data.fps}=${expectedDur.toFixed(3)}s != ${data.duration}s`
      );
    }
    let prevF32Time = -Infinity;
    for (let i = 0; i < data.frames; i++) {
      const t32 = Math.fround((i / (data.frames - 1)) * data.duration);
      if (!Number.isFinite(t32) || !(t32 > prevF32Time)) {
        throw new Error(`Non-monotonic or Float32-overflow timeline at frame ${i} for ${data.name}`);
      }
      prevF32Time = t32;
    }
    if (
      expectedSkeletonSha256 &&
      (typeof data.skeletonSha256 !== "string" || data.skeletonSha256 !== expectedSkeletonSha256)
    ) {
      throw new Error(
        `Skeleton SHA-256 mismatch for ${data.name}: expected ${expectedSkeletonSha256.slice(0, 12)}, got ${String(data.skeletonSha256).slice(0, 12)}`
      );
    }

    const frames = data.frames;
    const isFloat32FiniteTuple = (arr: unknown, len: number): arr is number[] =>
      Array.isArray(arr) &&
      arr.length === len &&
      arr.every(
        (v) => typeof v === "number" && Number.isFinite(v) && Number.isFinite(Math.fround(v))
      );

    if (!Array.isArray(data.rootTranslation) || data.rootTranslation.length !== frames) {
      throw new Error(`Invalid rootTranslation length for ${data.name}`);
    }
    for (let i = 0; i < frames; i++) {
      if (!isFloat32FiniteTuple(data.rootTranslation[i], 3)) {
        throw new Error(`Malformed or Float32-overflow rootTranslation[${i}] tuple for ${data.name}`);
      }
    }

    if (!data.rotations || typeof data.rotations !== "object" || Array.isArray(data.rotations)) {
      throw new Error(`Missing rotations map for ${data.name}`);
    }
    const rotEntries = Object.entries(data.rotations);
    if (rotEntries.length === 0) {
      throw new Error(`Empty rotations map for ${data.name}`);
    }
    let knownBoneTracks = 0;
    for (const [boneName, track] of rotEntries) {
      if (validBoneNames && !validBoneNames.has(boneName)) {
        throw new Error(`Unknown bone track ${boneName} in ${data.name}`);
      }
      knownBoneTracks++;
      if (!Array.isArray(track) || track.length !== frames) {
        throw new Error(`Invalid rotation track length for ${data.name}.${boneName}`);
      }
      for (let i = 0; i < frames; i++) {
        const q = track[i];
        if (!isFloat32FiniteTuple(q, 4)) {
          throw new Error(`Malformed or Float32-overflow quaternion at ${data.name}.${boneName}[${i}]`);
        }
        const normSq = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3];
        if (!Number.isFinite(normSq) || normSq < 1e-6) {
          throw new Error(`Zero-length quaternion at ${data.name}.${boneName}[${i}]`);
        }
      }
    }
    if (knownBoneTracks === 0) {
      throw new Error(`No valid bone tracks in ${data.name}`);
    }

    if (data.holds !== undefined) {
      if (!Array.isArray(data.holds)) {
        throw new Error(`Invalid holds field (must be array) for ${data.name}`);
      }
      for (let i = 0; i < data.holds.length; i++) {
        const h = data.holds[i] as unknown as Record<string, unknown>;
        if (
          !h ||
          typeof h !== "object" ||
          Array.isArray(h) ||
          typeof h.time !== "number" ||
          !Number.isFinite(h.time) ||
          h.time < 0 ||
          !h.hold ||
          typeof h.hold !== "object" ||
          Array.isArray(h.hold)
        ) {
          throw new Error(`Malformed holds[${i}] entry for ${data.name}`);
        }
        for (const val of Object.values(h.hold as Record<string, unknown>)) {
          if (typeof val !== "string" || val.length === 0) {
            throw new Error(`Malformed holds[${i}].hold value for ${data.name}`);
          }
        }
      }
    }

    if (requiredPropKey) {
      if (!data.propTracks || typeof data.propTracks !== "object" || !data.propTracks[requiredPropKey]) {
        throw new Error(`Missing required propTracks.${requiredPropKey} for ${data.name}`);
      }
    }
    if (data.propTracks !== undefined) {
      if (!data.propTracks || typeof data.propTracks !== "object" || Array.isArray(data.propTracks)) {
        throw new Error(`Invalid propTracks object for ${data.name}`);
      }
      for (const [propKey, tr] of Object.entries(data.propTracks)) {
        if (
          !tr ||
          typeof tr !== "object" ||
          !Array.isArray(tr.position) ||
          !Array.isArray(tr.quaternion) ||
          tr.position.length !== frames ||
          tr.quaternion.length !== frames
        ) {
          throw new Error(`Invalid propTracks.${propKey} length/fields for ${data.name}`);
        }
        for (let i = 0; i < frames; i++) {
          if (!isFloat32FiniteTuple(tr.position[i], 3)) {
            throw new Error(`Malformed propTracks.${propKey}.position[${i}] for ${data.name}`);
          }
          const q = tr.quaternion[i];
          if (!isFloat32FiniteTuple(q, 4) || q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3] < 1e-6) {
            throw new Error(`Malformed propTracks.${propKey}.quaternion[${i}] for ${data.name}`);
          }
        }
      }
    }

    return data as BakedClipData;
  }

  private bindBakedClip(clip: BakedClipData) {
    const frames = clip.frames;
    const times = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      times[i] = frames > 1 ? (i / (frames - 1)) * clip.duration : 0;
    }

    const nextBindings: ClipTrackBinding[] = [];
    for (const [boneName, quats] of Object.entries(clip.rotations)) {
      const bone = this.bones.get(boneName);
      if (!bone) continue;
      const values = new Float32Array(frames * 4);
      for (let i = 0; i < frames; i++) {
        const q = quats[i];
        values[i * 4] = q[0];
        values[i * 4 + 1] = q[1];
        values[i * 4 + 2] = q[2];
        values[i * 4 + 3] = q[3];
      }
      nextBindings.push({
        bone,
        prop: "quaternion",
        interpolant: new THREE.QuaternionLinearInterpolant(times, values, 4),
      });
    }

    const rootBone = this.bones.get("root");
    if (rootBone) {
      const values = new Float32Array(frames * 3);
      for (let i = 0; i < frames; i++) {
        const rt = clip.rootTranslation[i];
        values[i * 3] = this.restRootPos.x + rt[0];
        values[i * 3 + 1] = this.restRootPos.y + rt[1];
        values[i * 3 + 2] = this.restRootPos.z + rt[2];
      }
      nextBindings.push({
        bone: rootBone,
        prop: "position",
        interpolant: new THREE.LinearInterpolant(times, values, 3),
      });
    }

    const nextPropBindings = new Map<string, PropTrackBinding>();
    if (clip.propTracks) {
      for (const [propKey, track] of Object.entries(clip.propTracks)) {
        const posVals = new Float32Array(frames * 3);
        const quatVals = new Float32Array(frames * 4);
        for (let i = 0; i < frames; i++) {
          const p = track.position[i];
          posVals[i * 3] = p[0];
          posVals[i * 3 + 1] = p[1];
          posVals[i * 3 + 2] = p[2];
          const q = track.quaternion[i];
          quatVals[i * 4] = q[0];
          quatVals[i * 4 + 1] = q[1];
          quatVals[i * 4 + 2] = q[2];
          quatVals[i * 4 + 3] = q[3];
        }
        nextPropBindings.set(propKey, {
          pos: new THREE.LinearInterpolant(times, posVals, 3),
          quat: new THREE.QuaternionLinearInterpolant(times, quatVals, 4),
        });
      }
    }

    this.activeBakedClip = clip;
    this.activeBindings = nextBindings;
    this.activeBakedPropBindings = nextPropBindings;
  }

  private async loadAndApplyBakedClip(clipUrl: string, token: number, resetCamera: boolean): Promise<boolean> {
    this.callbacks.onClipStatusChange?.(clipUrl, "loading");
    try {
      const res = await fetch(clipUrl);
      if (this.disposed || token !== this.bakedClipLoadToken) return false;
      if (!res.ok) {
        throw new Error(`Baked clip HTTP ${res.status} (${clipUrl})`);
      }
      const raw = await res.json();
      if (this.disposed || token !== this.bakedClipLoadToken) return false;

      const requiredPropKey =
        this.currentExercise?.prop === "goblet_dumbbell" ? "goblet_dumbbell" : undefined;
      const validBoneNames = this.bones.size > 0 ? new Set(this.bones.keys()) : undefined;
      const data = RigStage.validateBakedClipData(
        raw,
        this.expectedSkeletonSha256,
        requiredPropKey,
        validBoneNames
      );

      // Bind BEFORE caching so failed binds can NEVER poison bakedClipCache
      this.bindBakedClip(data);
      this.bakedClipCache.set(clipUrl, data);
      this.computeCycleBounds();
      this.progress = 0;
      this.applyCurrentFramePose();
      this.evaluateMuscleMetrics();
      this.paintPalette();
      this.emitMuscleMetrics();
      this.lastReportedPhase = 0;
      this.callbacks.onPhaseChange?.(0, 0);
      this.callbacks.onProgressUpdate?.(0);
      if (resetCamera && this.currentExercise) {
        this.userMovedCamera = false;
        this.setCameraPreset(this.currentExercise.defaultCamera, true);
      }
      this.emitCalloutPins();
      this.syncTelemetryAttr();
      this.callbacks.onClipStatusChange?.(clipUrl, "loaded");
      return true;
    } catch (err) {
      if (this.disposed || token !== this.bakedClipLoadToken) return false;
      const msg = err instanceof Error ? err.message : String(err);
      this.bakedClipCache.delete(clipUrl);
      this.activeBakedClip = null;
      this.activeBindings = [];
      this.activeBakedPropBindings.clear();
      this.callbacks.onClipStatusChange?.(clipUrl, "error", msg);
      return false;
    }
  }

  async retryBakedClip(): Promise<boolean> {
    const ex = this.currentExercise;
    if (!ex || ex.motion.kind !== "baked_clip") return false;
    this.bakedClipCache.delete(ex.motion.clipUrl);
    const token = ++this.bakedClipLoadToken;
    return this.loadAndApplyBakedClip(ex.motion.clipUrl, token, true);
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

  private getActiveMistake(): MistakeVariant | null {
    const list = this.currentExercise?.motion.mistakes;
    if (!list || list.length === 0) return null;
    const idx = Math.max(0, Math.min(list.length - 1, this.activeMistakeIndex));
    return list[idx];
  }

  setExercise(ex: ExerciseSpec, resetCamera = true) {
    this.currentExercise = ex;
    this.progress = 0;
    this.activeMistakeIndex = 0;
    this.focusedMuscleIds.clear();
    this.lastReportedPhase = -1;

    // 1. Resolve declared teaching roles
    this.declaredRoleById.clear();
    for (const m of ex.muscles) {
      for (const id of m.ids) {
        this.declaredRoleById.set(id, m.role);
      }
    }

    // 2. Resolve upstream per-muscle effort curves & compiled use roles (clip, baked_clip, or static pose)
    const effortClipName =
      ex.effortClipName ?? (ex.motion.kind === "clip" ? ex.motion.clipName : undefined);
    const motionClip = effortClipName ? this.motionData?.clips[effortClipName] : undefined;
    const clipMeta = effortClipName ? this.clipMetaMap.get(effortClipName) : undefined;
    const staticPoseMeta =
      ex.motion.kind === "static_pose"
        ? this.meta?.poses[ex.motion.poseName]
        : ex.motion.kind === "baked_clip" && ex.motion.usePoseName
          ? this.meta?.poses[ex.motion.usePoseName]
          : undefined;

    this.activeEffortCurves = resolveClipEffortMap(
      motionClip?.effort,
      this.meta?.structures ?? []
    );
    this.activeUseRoles = resolveClipUseRoles(clipMeta?.use ?? staticPoseMeta?.use);

    // 3. Bind stateless KeyframeTrack interpolants
    this.activeClip = null;
    this.activeBakedClip = null;
    this.activeBindings = [];
    this.activeBakedPropBindings.clear();
    this.steamSystem.clear();
    this.resetFrameBenchmark();
    this.resetBonesToRest();

    const loadToken = ++this.bakedClipLoadToken;
    let pendingBakedClipUrl: string | null = null;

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
    } else if (ex.motion.kind === "baked_clip") {
      const cached = this.bakedClipCache.get(ex.motion.clipUrl);
      if (cached) {
        this.bindBakedClip(cached);
        this.callbacks.onClipStatusChange?.(ex.motion.clipUrl, "loaded");
      } else {
        pendingBakedClipUrl = ex.motion.clipUrl;
      }
    }

    // 4. Toggle equipment visibility
    if (this.pullupBarObj) {
      this.pullupBarObj.visible = ex.prop === "pullup_bar";
    }
    this.gobletDumbbell.visible = ex.prop === "goblet_dumbbell";
    if (this.wallProp) {
      this.wallProp.visible = ex.prop === "wall";
    }
    if (this.doorwayProp) {
      this.doorwayProp.visible = ex.prop === "doorway";
    }

    if (pendingBakedClipUrl) {
      this.syncTelemetryAttr();
      void this.loadAndApplyBakedClip(pendingBakedClipUrl, loadToken, resetCamera);
      return;
    }

    // 5. Compute full-cycle world bounding box (body + active equipment across correct & all mistakes)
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
    this.emitCalloutPins();
    this.syncTelemetryAttr();
  }

  /**
   * Sample the full motion cycle (Correct + ALL mistake variants) using actual posed skinned
   * mesh vertices + active equipment props so neither correct nor any mistake clips in any viewport.
   */
  private computeCycleBounds() {
    if (!this.rigScene || !this.currentExercise) return;
    const savedProgress = this.progress;
    const savedMistake = this.isMistake;
    const savedMistakeIdx = this.activeMistakeIndex;

    const unionBox = new THREE.Box3();
    const isStatic =
      this.currentExercise.motion.kind === "static_pose" ||
      (this.currentExercise.motion.kind === "baked_clip" &&
        Boolean(this.currentExercise.motion.isStaticHold));
    const samples = isStatic ? 1 : 12;
    const mistakeCount = this.currentExercise.motion.mistakes.length;
    const vert = new THREE.Vector3();

    const sampleCurrent = () => {
      this.applyCurrentFramePose();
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
      if (this.wallProp && this.wallProp.visible) {
        this.wallProp.updateMatrixWorld(true);
        this.tmpBox.setFromObject(this.wallProp);
        unionBox.union(this.tmpBox);
      }
      if (this.doorwayProp && this.doorwayProp.visible) {
        this.doorwayProp.updateMatrixWorld(true);
        this.tmpBox.setFromObject(this.doorwayProp);
        unionBox.union(this.tmpBox);
      }
    };

    // Correct mode
    this.isMistake = false;
    for (let i = 0; i < samples; i++) {
      this.progress = samples === 1 ? 0 : i / (samples - 1);
      sampleCurrent();
    }

    // All mistake variants
    if (mistakeCount > 0) {
      this.isMistake = true;
      for (let mi = 0; mi < mistakeCount; mi++) {
        this.activeMistakeIndex = mi;
        for (let i = 0; i < samples; i++) {
          this.progress = samples === 1 ? 0 : i / (samples - 1);
          sampleCurrent();
        }
      }
    }

    if (!unionBox.isEmpty()) {
      unionBox.expandByScalar(0.035);
      unionBox.min.y = Math.min(unionBox.min.y, 0);
      this.cycleBounds.copy(unionBox);
    }

    this.isMistake = savedMistake;
    this.activeMistakeIndex = savedMistakeIdx;
    this.progress = savedProgress;
    this.applyCurrentFramePose();
  }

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
          corner
            .set(ix ? max.x : min.x, iy ? max.y : min.y, iz ? max.z : min.z)
            .sub(center);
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

    const hudMarginPx = Math.max(60, Math.min(78, ch * 0.145));
    const usableH = Math.max(0.5, Math.min(0.76, (ch - hudMarginPx * 2) / ch));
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
    this.syncTelemetryAttr();
  }

  resetView() {
    this.setCameraPreset(this.currentPreset, false);
  }

  setMistakeMode(isMistake: boolean, mistakeIndex?: number) {
    this.isMistake = isMistake;
    if (mistakeIndex !== undefined) {
      this.activeMistakeIndex = mistakeIndex;
    }
    if (isMistake) {
      this.steamSystem.clear();
      this.lastSteamActive = false;
    }
    this.resetFrameBenchmark();
    this.applyCurrentFramePose();
    this.evaluateMuscleMetrics();
    this.paintPalette();
    this.emitMuscleMetrics();
    this.emitCalloutPins();
    this.syncTelemetryAttr();
  }

  setMistakeVariant(index: number) {
    this.activeMistakeIndex = Math.max(0, index);
    if (this.isMistake) {
      this.applyCurrentFramePose();
      this.evaluateMuscleMetrics();
      this.paintPalette();
      this.emitMuscleMetrics();
      this.emitCalloutPins();
      this.syncTelemetryAttr();
    }
  }

  setHeatViewMode(mode: HeatViewMode) {
    if (this.heatViewMode === mode) return;
    this.heatViewMode = mode;
    this.paintPalette();
    this.emitCalloutPins();
    this.syncTelemetryAttr();
  }

  setShowAnatomyPins(show: boolean) {
    this.showAnatomyPins = show;
    if (!show) {
      this.callbacks.onCalloutPinsUpdate?.([]);
    } else {
      this.emitCalloutPins();
    }
  }

  setFocusedMuscles(ids: string[] | null) {
    this.focusedMuscleIds.clear();
    if (ids) {
      for (const id of ids) this.focusedMuscleIds.add(id);
    }
    this.paintPalette();
    this.emitCalloutPins();
    this.syncTelemetryAttr();
  }

  setXrayMode(isXray: boolean) {
    this.isXray = isXray;
    if (isXray) {
      this.steamSystem.clear();
      this.lastSteamActive = false;
    }
    this.resetFrameBenchmark();
    for (const vm of this.veilMeshes) {
      vm.visible = isXray;
    }
    if (this.boneMesh) {
      (this.boneMesh.material as THREE.MeshStandardMaterial).alphaTest = isXray ? 0.0 : 0.5;
    }
    this.paintPalette();
    this.syncTelemetryAttr();
  }

  setSteamEnabled(enabled: boolean) {
    if (this.steamEnabled === enabled) return;
    this.steamEnabled = enabled;
    if (!enabled) {
      this.steamSystem.clear();
      this.lastSteamActive = false;
    }
    this.resetFrameBenchmark();
    this.syncTelemetryAttr();
  }

  setReducedMotion(reduced: boolean) {
    if (this.reducedMotion === reduced) return;
    this.reducedMotion = reduced;
    if (reduced) {
      this.steamSystem.clear();
      this.lastSteamActive = false;
    }
    this.resetFrameBenchmark();
    this.syncTelemetryAttr();
  }

  private resetFrameBenchmark() {
    this.frameIntervalCount = 0;
    this.frameIntervalCursor = 0;
    this.lastRafTimestampMs = 0;
  }

  setShowArrows(show: boolean) {
    this.showArrows = show;
    for (const a of this.forceArrows) {
      a.visible = show && Boolean(this.currentExercise) && this.currentExercise?.category !== "stretch";
    }
  }

  setPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (!playing) {
      this.steamSystem.clear();
      this.lastSteamActive = false;
    } else if (this.currentExercise) {
      const isNonLoopBaked =
        this.currentExercise.motion.kind === "baked_clip" &&
        this.activeBakedClip !== null &&
        !this.activeBakedClip.loop;
      if (isNonLoopBaked && this.progress >= 1 - 1e-6) {
        this.progress = 0;
        this.lastReportedPhase = 0;
        this.applyCurrentFramePose();
        this.evaluateMuscleMetrics();
        this.paintPalette();
        this.emitMuscleMetrics();
        this.emitCalloutPins();
        this.callbacks.onPhaseChange?.(0, 0);
        this.callbacks.onProgressUpdate?.(0);
      }
    }
    this.resetFrameBenchmark();
    this.syncTelemetryAttr();
  }

  setScrubbing(scrubbing: boolean) {
    if (this.isScrubbing === scrubbing) return;
    this.isScrubbing = scrubbing;
    if (scrubbing) {
      this.steamSystem.clear();
      this.lastSteamActive = false;
    }
    this.resetFrameBenchmark();
    this.syncTelemetryAttr();
  }

  setSpeed(speed: number) {
    this.playbackSpeed = speed;
  }

  seekToPhase(phaseIndex: number) {
    const anchors = [0.04, 0.25, 0.5, 0.76];
    this.progress = anchors[Math.max(0, Math.min(3, phaseIndex))];
    this.steamSystem.clear();
    this.applyCurrentFramePose();
    this.evaluateMuscleMetrics();
    this.paintPalette();
    this.emitMuscleMetrics();
    this.emitCalloutPins();
    this.callbacks.onPhaseChange?.(phaseIndex, this.progress);
    this.lastReportedPhase = phaseIndex;
    this.syncTelemetryAttr();
  }

  seekProgress(progress: number) {
    // Clamp strictly to [0, 1] so scrubbing all the way to 1.0 displays the exact end frame (never wraps to 0!)
    this.progress = Math.max(0, Math.min(1, progress));
    this.steamSystem.clear();
    this.applyCurrentFramePose();
    this.evaluateMuscleMetrics();
    this.paintPalette();
    this.emitMuscleMetrics();
    this.emitCalloutPins();
    const phaseIdx =
      this.progress < 0.14 ? 0 : this.progress < 0.48 ? 1 : this.progress < 0.64 ? 2 : 3;
    this.lastReportedPhase = phaseIdx;
    this.callbacks.onPhaseChange?.(phaseIdx, this.progress);
    this.callbacks.onProgressUpdate?.(this.progress);
    this.syncTelemetryAttr();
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
    const activeMistake = this.isMistake ? this.getActiveMistake() : null;

    if (m.kind === "baked_clip" && this.activeBakedClip && this.activeBindings.length > 0) {
      const dur = this.activeBakedClip.duration || 1;
      const t = m.isStaticHold ? 0 : Math.max(0, Math.min(dur, this.progress * dur));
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

      const gobletTrack = this.activeBakedPropBindings.get("goblet_dumbbell");
      if (gobletTrack) {
        const pos = gobletTrack.pos.evaluate(t);
        const quat = gobletTrack.quat.evaluate(t);
        this.gobletDumbbell.position.set(pos[0], pos[1], pos[2]);
        this.gobletDumbbell.quaternion.set(quat[0], quat[1], quat[2], quat[3]).normalize();
      }

      if (activeMistake) {
        // Record pre-mistake palm midpoint if a baked goblet track is active so mistake torso tilt
        // carries the vertical dumbbell smoothly with the hands without altering correct-mode track!
        let hasPreMid = false;
        let preMidX = 0;
        let preMidY = 0;
        let preMidZ = 0;
        if (gobletTrack) {
          this.rigScene.updateMatrixWorld(true);
          if (
            this.getAnchorWorldPosition("flat_palm_l", this.tmpV1) &&
            this.getAnchorWorldPosition("flat_palm_r", this.tmpV2)
          ) {
            hasPreMid = true;
            preMidX = (this.tmpV1.x + this.tmpV2.x) * 0.5;
            preMidY = (this.tmpV1.y + this.tmpV2.y) * 0.5;
            preMidZ = (this.tmpV1.z + this.tmpV2.z) * 0.5;
          }
        }
        const mistakeWeight = m.isStaticHold ? 1.0 : 0.35 + 0.65 * wave;
        if (activeMistake.rootOffset) {
          const rootBone = this.bones.get("root");
          if (rootBone) {
            rootBone.position.x += activeMistake.rootOffset[0] * mistakeWeight;
            rootBone.position.y += activeMistake.rootOffset[1] * mistakeWeight;
            rootBone.position.z += activeMistake.rootOffset[2] * mistakeWeight;
          }
        }
        this.applyJointAngles(activeMistake.offsets, mistakeWeight, false);
        if (hasPreMid) {
          this.rigScene.updateMatrixWorld(true);
          if (
            this.getAnchorWorldPosition("flat_palm_l", this.tmpV1) &&
            this.getAnchorWorldPosition("flat_palm_r", this.tmpV2)
          ) {
            const postMidX = (this.tmpV1.x + this.tmpV2.x) * 0.5;
            const postMidY = (this.tmpV1.y + this.tmpV2.y) * 0.5;
            const postMidZ = (this.tmpV1.z + this.tmpV2.z) * 0.5;
            this.gobletDumbbell.position.x += postMidX - preMidX;
            this.gobletDumbbell.position.y += postMidY - preMidY;
            this.gobletDumbbell.position.z += postMidZ - preMidZ;
          }
        }
      }
    } else if (m.kind === "clip" && this.activeClip && this.activeBindings.length > 0) {
      const dur = this.activeClip.duration || 1;
      const t = Math.max(0, Math.min(dur, this.progress * dur));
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

      if (m.armOverride) {
        this.clearArmChainToRest();
        this.applyJointAngles(m.armOverride, 1.0, true);
      }

      if (activeMistake) {
        const w = 0.35 + 0.65 * wave;
        if (activeMistake.rootOffset) {
          const rootBone = this.bones.get("root");
          if (rootBone) {
            rootBone.position.x += activeMistake.rootOffset[0] * w;
            rootBone.position.y += activeMistake.rootOffset[1] * w;
            rootBone.position.z += activeMistake.rootOffset[2] * w;
          }
        }
        this.applyJointAngles(activeMistake.offsets, w, false);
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
      if (activeMistake) {
        this.applyJointAngles(activeMistake.offsets, 0.4 + 0.6 * wave, false);
      }
    } else if (m.kind === "static_pose") {
      const pose = meta.poses[m.poseName] ?? meta.poses.stand;
      this.resetBonesToRest();
      for (const [jn, q] of Object.entries(pose.rotations)) {
        const bone = this.bones.get(jn);
        if (bone) bone.quaternion.fromArray(q);
      }
      const root = this.bones.get("root");
      if (root) {
        this.tmpV1.fromArray(pose.rootTranslation);
        root.position.copy(this.restRootPos).add(this.tmpV1);
      }
      if (activeMistake) {
        if (activeMistake.rootOffset) {
          const rootBone = this.bones.get("root");
          if (rootBone) {
            rootBone.position.x += activeMistake.rootOffset[0];
            rootBone.position.y += activeMistake.rootOffset[1];
            rootBone.position.z += activeMistake.rootOffset[2];
          }
        }
        this.applyJointAngles(activeMistake.offsets, 1.0, false);
      }
    }

    this.rigScene.updateMatrixWorld(true);
    this.updatePropsAndAids(wave);
  }

  private getAnchorWorldPosition(anchorKey: string, out: THREE.Vector3): boolean {
    const anchor = this.meta?.anchors[anchorKey];
    if (!anchor?.joint || !anchor.offset) return false;
    const bone = this.bones.get(anchor.joint);
    if (!bone) return false;
    out.fromArray(anchor.offset).applyMatrix4(bone.matrixWorld);
    return true;
  }

  private updatePropsAndAids(wave: number) {
    const ex = this.currentExercise;
    if (!ex) return;

    if (ex.prop === "goblet_dumbbell" && !this.activeBakedPropBindings.has("goblet_dumbbell")) {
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

    // Force direction arrows (hidden on pure stretches)
    const forceVec = this.tmpV4.set(...ex.forceDir).normalize();
    const showArrowsNow = this.showArrows && ex.category !== "stretch";
    const isStaticMotion =
      ex.motion.kind === "static_pose" ||
      (ex.motion.kind === "baked_clip" && Boolean(ex.motion.isStaticHold));
    for (let i = 0; i < this.forceArrows.length; i++) {
      const arrow = this.forceArrows[i];
      const anchorName = ex.forceAnchorJoints[i];
      const bone = anchorName ? this.bones.get(anchorName) : undefined;
      if (showArrowsNow && bone) {
        bone.getWorldPosition(this.tmpV1);
        arrow.position.copy(this.tmpV1);
        arrow.setDirection(forceVec);
        const lenWave = isStaticMotion ? 0.55 : wave;
        arrow.setLength(0.2 + 0.12 * lenWave, 0.07, 0.042);
        arrow.visible = true;
      } else {
        arrow.visible = false;
      }
    }

    // Pulsing risk joint markers in Mistake mode
    const activeMistake = this.isMistake ? this.getActiveMistake() : null;
    const riskJoints = activeMistake?.riskJoints ?? [];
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
   * Compute true per-muscle effort (upstream clip curves / static pose use weights / explicit goblet hold)
   * and true per-muscle stretch length ratio (from human-muscle-rig.json attachments + sphere wraps).
   */
  private evaluateMuscleMetrics() {
    if (!this.meta || !this.currentExercise) return;
    this.refreshJointPoseCache();

    this.liveEffortById.clear();
    if (this.activeEffortCurves.size > 0) {
      for (const [id, curve] of this.activeEffortCurves.entries()) {
        this.liveEffortById.set(id, sampleEffortCurve(curve, this.progress));
      }
    } else if (this.currentExercise.effortSource === "upstream_pose_use") {
      for (const [id, entry] of this.activeUseRoles.entries()) {
        this.liveEffortById.set(id, Math.round(entry.weight * 100));
      }
    }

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
    if (!ex) return;
    const threshold = this.meta?.stretch?.threshold ?? 1.045;

    // 1. Summary 5-6 core muscle groups
    if (this.callbacks.onMetricsUpdate) {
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

    // 2. Complete expanded list of ALL upstream tracked structures for this exercise
    if (this.callbacks.onTrackedMusclesUpdate) {
      const trackedIds = new Set<string>();
      for (const id of this.activeEffortCurves.keys()) trackedIds.add(id);
      for (const id of this.activeUseRoles.keys()) trackedIds.add(id);
      if (ex.isometricEffortById) {
        for (const id of Object.keys(ex.isometricEffortById)) trackedIds.add(id);
      }

      // For pure stretch poses without effort curves, expose all significantly stretched muscles
      if (trackedIds.size === 0) {
        for (const [id, ratio] of this.liveStretchRatioById.entries()) {
          if (ratio >= threshold) trackedIds.add(id);
        }
      }

      const details: TrackedMuscleDetail[] = [];
      for (const id of trackedIds) {
        const s = this.structureById.get(id);
        if (!s || s.layer !== "muscles") continue;
        const useEntry = this.activeUseRoles.get(id);
        const effRaw = this.liveEffortById.get(id);
        const ratioRaw = this.liveStretchRatioById.get(id);
        const isStretched = ratioRaw !== undefined && ratioRaw >= threshold;
        const declared = this.declaredRoleById.get(id);

        let role: MuscleRole;
        let upstreamRole: "drive" | "assist" | "hold" | "stretch";
        if (useEntry) {
          role = useEntry.role;
          upstreamRole = useEntry.upstreamRole;
        } else if (declared) {
          role = declared;
          upstreamRole =
            declared === "minor" ? "assist" : declared;
        } else if (effRaw !== undefined) {
          role = effRaw >= 60 ? "drive" : effRaw >= 30 ? "assist" : "minor";
          upstreamRole = effRaw >= 60 ? "drive" : "assist";
        } else {
          role = "stretch";
          upstreamRole = "stretch";
        }

        const side: "l" | "r" | null =
          s.side === "l" || id.endsWith("_l")
            ? "l"
            : s.side === "r" || id.endsWith("_r")
              ? "r"
              : null;

        details.push({
          id,
          base: s.base ?? id.replace(/_[lr]$/, ""),
          side,
          enName: s.names?.en ?? id,
          latinName: s.names?.la ?? "",
          role,
          upstreamRole,
          effort: effRaw !== undefined ? Math.round(effRaw) : null,
          stretchRatio: ratioRaw !== undefined ? Number(ratioRaw.toFixed(2)) : null,
          isStretched,
        });
      }

      details.sort((a, b) => {
        if (ex.effortSource === "unavailable") {
          return (b.stretchRatio ?? 0) - (a.stretchRatio ?? 0);
        }
        const ro = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
        if (ro !== 0) return ro;
        const eo = (b.effort ?? -1) - (a.effort ?? -1);
        if (eo !== 0) return eo;
        return a.id.localeCompare(b.id);
      });

      this.callbacks.onTrackedMusclesUpdate(details);
    }
  }

  private syncTelemetryAttr() {
    if (this.disposed || !this.currentExercise) return;
    this.container.dataset.rigTelemetry = JSON.stringify(this.getInspectionSnapshot());
    // Compute steady-state scalar percentiles without allocating recentIntervalsMs every 125 ms
    this.container.dataset.steamTelemetry = JSON.stringify(this.getSteamTelemetry(false));
  }

  getSteamTelemetry(includeIntervals = true) {
    const n = this.frameIntervalCount;
    let p50Ms = 0;
    let p95Ms = 0;
    let maxMs = 0;
    const recentIntervalsMs: number[] | undefined = includeIntervals ? [] : undefined;
    if (n > 0) {
      const cap = this.frameIntervalsMs.length;
      const start = n < cap ? 0 : this.frameIntervalCursor;
      for (let i = 0; i < n; i++) {
        const val = this.frameIntervalsMs[(start + i) % cap];
        const rounded = Math.round(val * 100) / 100;
        this.steamSortedScratch[i] = rounded;
        if (recentIntervalsMs) recentIntervalsMs.push(rounded);
        if (val > maxMs) maxMs = val;
      }
      // In-place insertion sort on small scratch slice (n <= 180) with zero heap allocations
      for (let i = 1; i < n; i++) {
        const key = this.steamSortedScratch[i];
        let j = i - 1;
        while (j >= 0 && this.steamSortedScratch[j] > key) {
          this.steamSortedScratch[j + 1] = this.steamSortedScratch[j];
          j--;
        }
        this.steamSortedScratch[j + 1] = key;
      }
      p50Ms = Number(this.steamSortedScratch[Math.min(n - 1, Math.floor(n * 0.5))].toFixed(3));
      p95Ms = Number(this.steamSortedScratch[Math.min(n - 1, Math.floor(n * 0.95))].toFixed(3));
      maxMs = Number(maxMs.toFixed(3));
    }
    return {
      pilotEligible: Boolean(this.currentExercise?.steamPilot),
      steamEnabled: this.steamEnabled,
      steamActive: this.lastSteamActive,
      steamPointsVisible: this.steamSystem.points.visible,
      steamParticles: this.steamSystem.getActiveParticleCount(),
      drawCalls: this.lastDrawCalls,
      isPlaying: this.isPlaying,
      isScrubbing: this.isScrubbing,
      isXray: this.isXray,
      isMistake: this.isMistake,
      reducedMotion: this.reducedMotion,
      frameSamples: n,
      p50Ms,
      p95Ms,
      maxMs,
      ...(recentIntervalsMs ? { recentIntervalsMs } : {}),
    };
  }

  private updateEffortSteam(dt: number) {
    const ex = this.currentExercise;
    const shouldRender = Boolean(
      ex?.steamPilot &&
        this.steamEnabled &&
        this.isPlaying &&
        !this.isScrubbing &&
        !this.isXray &&
        !this.isMistake &&
        !this.reducedMotion
    );
    this.lastSteamActive = shouldRender;
    if (!shouldRender) {
      this.steamSystem.update(dt, false, 0, this.steamEmitterBuf, 0);
      return;
    }

    // Gather 4 primary driving muscle world centroids into pre-allocated buffer (ZERO per-frame JS allocations)
    const emitterIds = RigStage.STEAM_EMITTER_IDS;
    let emitterCount = 0;
    let peakEffort = 0;
    for (let i = 0; i < emitterIds.length; i++) {
      const id = emitterIds[i];
      const eff = this.liveEffortById.get(id) ?? 0;
      if (eff > peakEffort) peakEffort = eff;
      if (this.getStructureWorldAnchor(id, this.tmpV1)) {
        const base = emitterCount * 3;
        this.steamEmitterBuf[base] = this.tmpV1.x;
        this.steamEmitterBuf[base + 1] = this.tmpV1.y;
        this.steamEmitterBuf[base + 2] = this.tmpV1.z;
        emitterCount++;
      }
    }

    // Combine live muscle effort with concentric drive surge (bottom -> stand-up phase)
    const normEffort = Math.min(1, peakEffort / 100);
    const concentricBoost =
      this.progress >= 0.44 && this.progress <= 0.88
        ? Math.sin(((this.progress - 0.44) / 0.44) * Math.PI) * 0.35
        : 0;
    const intensity = Math.min(1, normEffort * 0.85 + concentricBoost);
    this.steamSystem.update(dt, true, intensity, this.steamEmitterBuf, emitterCount);
  }

  /**
   * Compute live 3D anatomical world centroid of a structure from its attachment joints.
   */
  private getStructureWorldAnchor(id: string, out: THREE.Vector3): boolean {
    const s = this.structureById.get(id);
    if (!s?.attachments?.length) return false;
    out.set(0, 0, 0);
    let count = 0;
    for (let i = 0; i < s.attachments.length; i++) {
      const att = s.attachments[i];
      const pose = this.jointPoseCache.get(att.joint);
      if (!pose) continue;
      this.tmpV2.set(att.offset[0], att.offset[1], att.offset[2]).applyMatrix4(pose.matrixWorld);
      out.add(this.tmpV2);
      count++;
    }
    if (count === 0) return false;
    out.multiplyScalar(1 / count);
    return true;
  }

  /**
   * Project key active muscles into screen-space 3D Callout Pins with clean left/right stacks
   * and collision-free vertical relaxation so the "解剖术语" toolbar toggle produces crisp 3D labels.
   */
  private emitCalloutPins() {
    if (!this.callbacks.onCalloutPinsUpdate) return;
    if (!this.showAnatomyPins || !this.currentExercise || !this.meta) {
      this.callbacks.onCalloutPinsUpdate([]);
      return;
    }

    const cw = Math.max(this.container.clientWidth, 1);
    const ch = Math.max(this.container.clientHeight, 1);
    const ex = this.currentExercise;
    const isStretchView = this.heatViewMode === "stretch";
    const threshold = this.meta.stretch?.threshold ?? 1.045;

    const rawPins: AnatomyCalloutPin[] = [];

    for (const m of ex.muscles.slice(0, 6)) {
      let bestNdc: THREE.Vector3 | null = null;
      let maxEffort: number | null = null;
      let maxRatio: number | null = null;

      for (const id of m.ids) {
        const eff = this.liveEffortById.get(id);
        if (eff !== undefined) maxEffort = maxEffort === null ? eff : Math.max(maxEffort, eff);
        const ratio = this.liveStretchRatioById.get(id);
        if (ratio !== undefined) maxRatio = maxRatio === null ? ratio : Math.max(maxRatio, ratio);

        if (!this.getStructureWorldAnchor(id, this.tmpV1)) continue;
        this.tmpV3.copy(this.tmpV1).project(this.camera);
        if (this.tmpV3.z < -1 || this.tmpV3.z > 1) continue;
        if (!bestNdc || this.tmpV3.z < bestNdc.z) {
          bestNdc = this.tmpV3.clone();
        }
      }

      if (!bestNdc) continue;
      const anchorX = (bestNdc.x * 0.5 + 0.5) * cw;
      const anchorY = (-bestNdc.y * 0.5 + 0.5) * ch;
      if (anchorX < 8 || anchorX > cw - 8 || anchorY < 8 || anchorY > ch - 8) continue;

      const side: "left" | "right" = anchorX < cw * 0.5 ? "left" : "right";
      const displayRole: MuscleRole =
        isStretchView && maxRatio !== null && maxRatio >= threshold ? "stretch" : m.role;

      rawPins.push({
        key: m.anatomy,
        muscleIds: m.ids,
        plain: m.plain,
        anatomy: m.anatomy,
        role: displayRole,
        effort: maxEffort !== null ? Math.round(maxEffort) : null,
        stretchRatio: maxRatio !== null ? Number(maxRatio.toFixed(2)) : null,
        anchorX,
        anchorY,
        labelX: side === "left" ? 12 : cw - 12,
        labelY: anchorY,
        side,
      });
    }

    // De-overlap vertical label positions independently on left & right columns inside HUD-safe band
    const topSafe = this.isMistake ? 116 : 72;
    const bottomSafe = Math.max(topSafe + 40, ch - 88);
    const minGap = cw < 480 ? 34 : 38;

    const relaxSide = (side: "left" | "right") => {
      const subset = rawPins.filter((p) => p.side === side).sort((a, b) => a.anchorY - b.anchorY);
      if (subset.length === 0) return;
      for (const p of subset) {
        p.labelY = Math.max(topSafe, Math.min(bottomSafe, p.anchorY));
      }
      for (let i = 1; i < subset.length; i++) {
        if (subset[i].labelY < subset[i - 1].labelY + minGap) {
          subset[i].labelY = subset[i - 1].labelY + minGap;
        }
      }
      const overflow = subset[subset.length - 1].labelY - bottomSafe;
      if (overflow > 0) {
        for (const p of subset) p.labelY -= overflow;
        for (let i = subset.length - 2; i >= 0; i--) {
          if (subset[i].labelY > subset[i + 1].labelY - minGap) {
            subset[i].labelY = subset[i + 1].labelY - minGap;
          }
        }
        for (const p of subset) {
          p.labelY = Math.max(topSafe, Math.min(bottomSafe, p.labelY));
        }
      }
    };

    relaxSide("left");
    relaxSide("right");

    this.callbacks.onCalloutPinsUpdate(rawPins);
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
    const hasFocus = this.focusedMuscleIds.size > 0;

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

      // Dedicated "看拉伸" mode: highlight anatomical stretch in violet (#8052B7) without effort occlusion
      if (this.heatViewMode === "stretch") {
        if (stretchNorm > 0.04) {
          return { role: "stretch", intensity: 0.22 + 0.78 * stretchNorm };
        }
        return { role: null, intensity: 0 };
      }

      // Dedicated "看发力" mode: hue = role (crimson / blue / warm amber), saturation/depth scales with effort
      if (effortVal !== undefined && effortVal >= 4) {
        const role: MuscleRole =
          useEntry?.role ??
          declaredRole ??
          (effortVal >= 60 ? "drive" : effortVal >= 30 ? "assist" : "minor");
        const normEffort = Math.min(1, effortVal / 100);
        const intensity = 0.18 + 0.82 * normEffort;
        return { role, intensity };
      }

      // Static role fallback ONLY if upstream use defines a weight without effort curve
      if (useEntry && this.activeEffortCurves.size === 0) {
        return { role: useEntry.role, intensity: 0.22 + 0.72 * useEntry.weight };
      }

      return { role: null, intensity: 0 };
    };

    // First pass: collect fascia tint from active underlying muscles (mixed in linear RGB)
    for (const s of this.meta.structures) {
      const base = this.defaultColorById.get(s.id) ?? NEUTRAL_MUSCLE_RGB;
      const act = getStructureActivation(s.id);
      if (act.role && s.surface && act.intensity > 0.15) {
        const rgb = mixSrgbInLinearSpace(base, ROLE_PALETTE_RGB[act.role], act.intensity);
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
      const base = this.defaultColorById.get(s.id) ?? NEUTRAL_MUSCLE_RGB;
      const act = getStructureActivation(s.id);
      const isHovered = s.id === this.lastHoveredId;
      const isFocused = this.focusedMuscleIds.has(s.id);

      let rgb: [number, number, number] = base;
      let isActive = false;

      if (act.role && act.intensity > 0) {
        // Dim non-focused muscles slightly when user explicitly clicked a target muscle to locate it
        const effectiveIntensity = hasFocus && !isFocused ? act.intensity * 0.35 : act.intensity;
        rgb = mixSrgbInLinearSpace(base, ROLE_PALETTE_RGB[act.role], effectiveIntensity);
        isActive = true;
      } else if (fasciaColor.has(s.id)) {
        rgb = hasFocus && !isFocused
          ? mixSrgbInLinearSpace(base, fasciaColor.get(s.id)!, 0.35)
          : fasciaColor.get(s.id)!;
        isActive = true;
      }

      if (isFocused) {
        const focusRole: MuscleRole =
          this.heatViewMode === "stretch"
            ? "stretch"
            : (act.role ??
              this.activeUseRoles.get(s.id)?.role ??
              this.declaredRoleById.get(s.id) ??
              "drive");
        const strongTarget = ROLE_PALETTE_RGB[focusRole];
        rgb = mixSrgbInLinearSpace(strongTarget, [255, 255, 255], 0.22);
        isActive = true;
      } else if (isHovered) {
        rgb = [
          Math.min(255, rgb[0] + 52),
          Math.min(255, rgb[1] + 52),
          Math.min(255, rgb[2] + 52),
        ];
      }

      paintedColor.set(s.id, rgb);
      paintedActive.set(s.id, isActive);

      const solidAlpha =
        !this.isXray || s.layer === "bones" || isActive || isHovered || isFocused ? 255 : 0;
      const floor = (this.isXray && isActive) || isFocused ? isolateShadeMin : shadeMin;
      this.paintCell(this.paletteData, s.cell, rgb, solidAlpha, floor);
      this.paintCell(this.veilPaletteData, s.cell, base, 255, shadeMin);
    }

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
        chosen = paintedColor.get(patch.covering) ?? NEUTRAL_MUSCLE_RGB;
        active = Boolean(paintedActive.get(patch.covering));
      }
      const alpha = !this.isXray || active ? 255 : 0;
      this.paintCell(this.paletteData, patch.cell, chosen, alpha, shadeMin);
      this.paintCell(this.veilPaletteData, patch.cell, NEUTRAL_MUSCLE_RGB, 255, shadeMin);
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
      this.heatViewMode === "stretch" && stretchNorm > 0.04
        ? "stretch"
        : (useRole ?? declaredRole ?? (stretchNorm > 0.04 ? "stretch" : null));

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
    this.steamSystem.setPixelRatio(this.renderer.getPixelRatio());
    if (!this.userMovedCamera && this.currentExercise) {
      this.setCameraPreset(this.currentPreset, true);
    }
    this.emitCalloutPins();
  }

  /** Advance active dynamic playback by dt seconds (respects loop:false end-frame clamp & UI sync) */
  advancePlaybackStep(dt: number) {
    const ex = this.currentExercise;
    const isDynamicMotion =
      ex !== null &&
      ex.motion.kind !== "static_pose" &&
      !(ex.motion.kind === "baked_clip" && Boolean(ex.motion.isStaticHold));

    if (ex && this.isPlaying && !this.isScrubbing && isDynamicMotion) {
      const m = ex.motion;
      if (m.kind === "baked_clip" && !this.activeBakedClip) {
        // Hold current frame stably while async clip is fetching; never fire spurious end-of-clip stop
        return;
      }
      const dur =
        m.kind === "clip"
          ? (this.activeClip?.duration ?? 3.5)
          : m.kind === "baked_clip"
            ? (this.activeBakedClip?.duration ?? 3.6)
            : m.kind === "pose_lerp"
              ? m.durationSec
              : 3.5;
      const shouldLoop = m.kind === "baked_clip" ? Boolean(this.activeBakedClip?.loop) : true;
      const rawNext = this.progress + (dt * this.playbackSpeed) / dur;
      if (!shouldLoop && rawNext >= 1) {
        this.progress = 1;
        this.isPlaying = false;
        this.steamSystem?.clear();
        this.lastSteamActive = false;
        this.applyCurrentFramePose();
        this.lastReportedPhase = 3;
        this.callbacks.onPhaseChange?.(3, 1);
        this.callbacks.onProgressUpdate?.(1);
        this.callbacks.onPlayStateChange?.(false);
        this.syncTelemetryAttr();
        return;
      }
      this.progress = rawNext % 1;
      this.applyCurrentFramePose();

      const phaseIdx =
        this.progress < 0.14 ? 0 : this.progress < 0.48 ? 1 : this.progress < 0.64 ? 2 : 3;
      if (phaseIdx !== this.lastReportedPhase) {
        this.lastReportedPhase = phaseIdx;
        this.callbacks.onPhaseChange?.(phaseIdx, this.progress);
      }
    } else if (ex && this.isMistake) {
      this.updatePropsAndAids(this.computeMotionWave());
    }
  }

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    const now = performance.now();
    if (this.lastRafTimestampMs > 0) {
      const frameDeltaMs = now - this.lastRafTimestampMs;
      // Preserve ALL consecutive frame intervals including slow frames (no upper cutoff!)
      if (frameDeltaMs > 0) {
        this.frameIntervalsMs[this.frameIntervalCursor] = frameDeltaMs;
        this.frameIntervalCursor = (this.frameIntervalCursor + 1) % this.frameIntervalsMs.length;
        if (this.frameIntervalCount < this.frameIntervalsMs.length) {
          this.frameIntervalCount++;
        }
      }
    }
    this.lastRafTimestampMs = now;
    const dt = Math.min(this.clock.getDelta(), 0.05);

    this.advancePlaybackStep(dt);

    if (now - this.lastPalettePaintMs > 65) {
      this.lastPalettePaintMs = now;
      this.evaluateMuscleMetrics();
      this.paintPalette();
      if (this.lastHoveredId) {
        const struct = this.structureById.get(this.lastHoveredId);
        if (struct) this.callbacks.onStructureHover?.(this.buildHoverInfo(struct));
      }
    }

    this.updateEffortSteam(dt);

    if (now - this.lastMetricsEmitMs > 125) {
      this.lastMetricsEmitMs = now;
      this.emitMuscleMetrics();
      this.callbacks.onProgressUpdate?.(this.progress);
    }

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
    this.lastDrawCalls = this.renderer.info.render.calls;

    // Update 3D callout pins after camera & controls update (~25fps)
    if (this.showAnatomyPins && now - this.lastPinsEmitMs > 40) {
      this.lastPinsEmitMs = now;
      this.emitCalloutPins();
    }
  };

  /** Read-only snapshot of live 3D rig pose, progress, and active risk markers for host verification */
  getInspectionSnapshot() {
    const activeMistake = this.isMistake ? this.getActiveMistake() : null;
    const riskJoints = activeMistake?.riskJoints ?? [];
    const visibleRiskMarkers: { joint: string; pos: [number, number, number] }[] = [];
    for (let i = 0; i < this.riskMarkers.length; i++) {
      const m = this.riskMarkers[i];
      if (m.visible && riskJoints[i]) {
        visibleRiskMarkers.push({
          joint: riskJoints[i],
          pos: [+m.position.x.toFixed(3), +m.position.y.toFixed(3), +m.position.z.toFixed(3)],
        });
      }
    }
    const keyBones: Record<string, [number, number, number]> = {};
    for (const jn of ["head", "pelvis", "spine_02", "hand_l", "hand_r", "shin_l", "shin_r", "foot_l"]) {
      const b = this.bones.get(jn);
      if (!b) continue;
      b.getWorldPosition(this.tmpV1);
      keyBones[jn] = [+this.tmpV1.x.toFixed(3), +this.tmpV1.y.toFixed(3), +this.tmpV1.z.toFixed(3)];
    }
    return {
      exerciseId: this.currentExercise?.id ?? null,
      progress: Number(this.progress.toFixed(3)),
      phaseIndex: this.lastReportedPhase,
      cameraPreset: this.currentPreset,
      heatViewMode: this.heatViewMode,
      isMistake: this.isMistake,
      activeMistakeId: activeMistake?.id ?? null,
      focusedMuscleIds: [...this.focusedMuscleIds],
      visibleRiskMarkers,
      keyBones,
    };
  }

  dispose() {
    this.disposed = true;
    delete (this.container as HTMLElement & { __rigStage?: RigStage }).__rigStage;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.removeEventListener("pointerleave", this.onPointerLeave);
    this.controls.dispose();
    this.steamSystem.dispose();
    this.paletteTex?.dispose();
    this.veilPaletteTex?.dispose();
    this.renderer.dispose();
  }
}
