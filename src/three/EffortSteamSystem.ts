import * as THREE from "three";

const MAX_PARTICLES = 96;

/**
 * Single-batch GPU "Engine-Roar" Effort Steam Particle System (M2-03 Pilot).
 *
 * Design & performance guarantees (docs/SPEC.md §5.5):
 * - Exactly ONE THREE.Points draw call when active (0 draw calls when hidden/dismissed).
 * - Zero per-frame JS heap allocations (all state stored in pre-allocated typed arrays).
 * - depthTest: true, depthWrite: false so steam respects body occlusion without Z-fighting.
 * - Immediately hidden and cleared whenever any dismissal gate triggers:
 *   paused/scrubbing, X-Ray mode, Mistake mode, prefers-reduced-motion: reduce, or user toggle OFF.
 */
export class EffortSteamSystem {
  public readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly spriteTex: THREE.CanvasTexture | null;

  // Pre-allocated GPU attribute buffers
  private readonly positions = new Float32Array(MAX_PARTICLES * 3);
  private readonly alphas = new Float32Array(MAX_PARTICLES);
  private readonly sizes = new Float32Array(MAX_PARTICLES);
  private readonly heats = new Float32Array(MAX_PARTICLES);
  private readonly angles = new Float32Array(MAX_PARTICLES);

  // Pre-allocated CPU physics state (zero GC)
  private readonly velocities = new Float32Array(MAX_PARTICLES * 3);
  private readonly ages = new Float32Array(MAX_PARTICLES);
  private readonly lifetimes = new Float32Array(MAX_PARTICLES);
  private readonly baseSizes = new Float32Array(MAX_PARTICLES);
  private readonly spinRates = new Float32Array(MAX_PARTICLES);

  private readonly posAttr: THREE.BufferAttribute;
  private readonly alphaAttr: THREE.BufferAttribute;
  private readonly sizeAttr: THREE.BufferAttribute;
  private readonly heatAttr: THREE.BufferAttribute;
  private readonly angleAttr: THREE.BufferAttribute;

  private spawnAccumulator = 0;
  private nextSlot = 0;
  private rngState = 0x51a7b3c9;
  private activeCount = 0;

  constructor(pixelRatio = 1) {
    this.geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.alphaAttr = new THREE.BufferAttribute(this.alphas, 1);
    this.sizeAttr = new THREE.BufferAttribute(this.sizes, 1);
    this.heatAttr = new THREE.BufferAttribute(this.heats, 1);
    this.angleAttr = new THREE.BufferAttribute(this.angles, 1);

    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr.setUsage(THREE.DynamicDrawUsage);
    this.heatAttr.setUsage(THREE.DynamicDrawUsage);
    this.angleAttr.setUsage(THREE.DynamicDrawUsage);

    this.geometry.setAttribute("position", this.posAttr);
    this.geometry.setAttribute("aAlpha", this.alphaAttr);
    this.geometry.setAttribute("aSize", this.sizeAttr);
    this.geometry.setAttribute("aHeat", this.heatAttr);
    this.geometry.setAttribute("aAngle", this.angleAttr);

    this.spriteTex = EffortSteamSystem.createSteamSpriteTexture();

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: this.spriteTex },
        uPixelRatio: { value: Math.min(pixelRatio, 2) },
      },
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        attribute float aSize;
        attribute float aHeat;
        attribute float aAngle;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vHeat;
        varying float vCos;
        varying float vSin;

        void main() {
          vAlpha = aAlpha;
          vHeat = aHeat;
          vCos = cos(aAngle);
          vSin = sin(aAngle);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float dist = max(0.5, -mvPosition.z);
          gl_PointSize = clamp((aSize * uPixelRatio * 290.0) / dist, 0.0, 140.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vAlpha;
        varying float vHeat;
        varying float vCos;
        varying float vSin;

        void main() {
          if (vAlpha <= 0.004) discard;
          vec2 centered = gl_PointCoord - vec2(0.5);
          vec2 rotUv = vec2(
            centered.x * vCos - centered.y * vSin,
            centered.x * vSin + centered.y * vCos
          ) + vec2(0.5);
          float mask = texture2D(uMap, clamp(rotUv, 0.0, 1.0)).a;
          float alpha = mask * vAlpha;
          if (alpha <= 0.004) discard;
          // Crisp high-energy vapor core -> subtle warm engine-roar tint at peak concentric drive
          vec3 coolVapor = vec3(0.86, 0.91, 0.97);
          vec3 hotVapor = vec3(1.0, 0.85, 0.72);
          vec3 col = mix(coolVapor, hotVapor, vHeat);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = "effort_steam_points";
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
    this.points.visible = false;
  }

  private static createSteamSpriteTexture(): THREE.CanvasTexture | null {
    if (typeof document === "undefined") return null;
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);
    // Layered soft billowing lobes so each sprite reads as energetic vapor, not a hard dot
    const lobes: [number, number, number, number][] = [
      [32, 32, 26, 0.58],
      [25, 29, 17, 0.42],
      [40, 31, 16, 0.38],
      [32, 24, 15, 0.36],
      [31, 39, 15, 0.32],
    ];
    for (let i = 0; i < lobes.length; i++) {
      const [cx, cy, r, peak] = lobes[i];
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${peak})`);
      grad.addColorStop(0.55, `rgba(255, 255, 255, ${peak * 0.45})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  /** Fast deterministic PRNG (xorshift32) with zero allocations */
  private nextRand(): number {
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x >>> 0;
    return (this.rngState & 0xffff) / 0xffff;
  }

  setPixelRatio(pixelRatio: number) {
    this.material.uniforms.uPixelRatio.value = Math.min(pixelRatio, 2);
  }

  clear() {
    this.spawnAccumulator = 0;
    this.activeCount = 0;
    this.lifetimes.fill(0);
    this.ages.fill(0);
    this.alphas.fill(0);
    this.sizes.fill(0);
    this.alphaAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.points.visible = false;
  }

  /**
   * Advance the single-batch GPU particle buffer in-place.
   * @param dt Frame delta seconds
   * @param shouldRender True only when pilot enabled AND none of the 4 dismissal conditions hold
   * @param intensity Normalized [0..1] engine-roar drive intensity (effort + concentric surge)
   * @param emitterXYZ Flat Float32Array [x0,y0,z0, x1,y1,z1, ...] of world emitter positions
   * @param emitterCount Number of valid emitters in emitterXYZ
   */
  update(
    dt: number,
    shouldRender: boolean,
    intensity: number,
    emitterXYZ: Float32Array,
    emitterCount: number
  ) {
    if (!shouldRender) {
      if (this.points.visible || this.activeCount > 0) {
        this.clear();
      }
      return;
    }

    this.points.visible = true;
    const clampedIntensity = Math.max(0, Math.min(1, intensity));

    // Spawn energetic billowing plumes when muscle effort & concentric drive rise
    if (emitterCount > 0 && clampedIntensity > 0.14) {
      // 18 puffs/sec at mild load -> up to 68 puffs/sec at peak concentric surge
      const spawnRate = 16 + clampedIntensity * clampedIntensity * 54;
      this.spawnAccumulator += dt * spawnRate;
      const toSpawn = Math.min(8, Math.floor(this.spawnAccumulator));
      this.spawnAccumulator -= toSpawn;

      for (let s = 0; s < toSpawn; s++) {
        const slot = this.nextSlot;
        this.nextSlot = (this.nextSlot + 1) % MAX_PARTICLES;

        const emIdx = (slot % emitterCount) * 3;
        const jx = (this.nextRand() - 0.5) * 0.11;
        const jy = (this.nextRand() - 0.35) * 0.09;
        const jz = (this.nextRand() - 0.5) * 0.11;

        const p3 = slot * 3;
        this.positions[p3] = emitterXYZ[emIdx] + jx;
        this.positions[p3 + 1] = emitterXYZ[emIdx + 1] + jy;
        this.positions[p3 + 2] = emitterXYZ[emIdx + 2] + jz;

        // Outward-and-upward pressurized vapor jet feel ("engine roar")
        const outSignX = emitterXYZ[emIdx] >= 0 ? 1 : -1;
        this.velocities[p3] = outSignX * (0.08 + this.nextRand() * 0.16) + (this.nextRand() - 0.5) * 0.08;
        this.velocities[p3 + 1] = 0.28 + clampedIntensity * 0.42 + this.nextRand() * 0.18;
        this.velocities[p3 + 2] = (this.nextRand() - 0.45) * 0.16;

        this.ages[slot] = 0;
        this.lifetimes[slot] = 0.58 + this.nextRand() * 0.48;
        this.baseSizes[slot] = 0.13 + clampedIntensity * 0.16 + this.nextRand() * 0.09;
        this.heats[slot] = Math.min(1, clampedIntensity * (0.65 + this.nextRand() * 0.45));
        this.angles[slot] = this.nextRand() * Math.PI * 2;
        this.spinRates[slot] = (this.nextRand() - 0.5) * 1.4;
      }
    }

    // Integrate all active slots in-place (zero allocations)
    let alive = 0;
    const drag = Math.max(0, 1 - dt * 1.35);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const life = this.lifetimes[i];
      if (life <= 0) {
        this.alphas[i] = 0;
        this.sizes[i] = 0;
        continue;
      }
      const age = this.ages[i] + dt;
      if (age >= life) {
        this.lifetimes[i] = 0;
        this.alphas[i] = 0;
        this.sizes[i] = 0;
        continue;
      }
      this.ages[i] = age;
      alive++;

      const p3 = i * 3;
      this.velocities[p3] *= drag;
      this.velocities[p3 + 1] = this.velocities[p3 + 1] * drag + 0.14 * dt; // Buoyancy
      this.velocities[p3 + 2] *= drag;

      this.positions[p3] += this.velocities[p3] * dt;
      this.positions[p3 + 1] += this.velocities[p3 + 1] * dt;
      this.positions[p3 + 2] += this.velocities[p3 + 2] * dt;

      const u = age / life;
      // Fast billow punch-in (0..0.18), sustained engine plume, soft dissolve (0.45..1.0)
      const fadeIn = u < 0.18 ? u / 0.18 : 1.0;
      const fadeOut = 1.0 - u * u;
      this.alphas[i] = fadeIn * fadeOut * (0.28 + 0.34 * this.heats[i]);
      this.sizes[i] = this.baseSizes[i] * (0.55 + 1.55 * Math.sqrt(u));
      this.angles[i] += this.spinRates[i] * dt;
    }

    this.activeCount = alive;
    this.posAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.heatAttr.needsUpdate = true;
    this.angleAttr.needsUpdate = true;
  }

  getActiveParticleCount(): number {
    return this.activeCount;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.spriteTex?.dispose();
  }
}
