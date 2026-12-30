/**
 * Reusable 30-finger realistic grip angle presets for MoveRight offline clip bakers.
 * Grounded directly in upstream `human-muscle-rig` (`chin_up_hang` 14 mm bar wrap)
 * and verified against every finger joint's physiological DOF limits in human-muscle-rig.json.
 *
 * Joint names per side (`_l` / `_r`):
 *   index_01..03, middle_01..03, ring_01..03, little_01..03 (12) + thumb_01..03 (3) = 15/side = 30 total.
 */

function bilateral(spec) {
  const out = {};
  for (const [base, dofs] of Object.entries(spec)) {
    out[`${base}_l`] = { ...dofs };
    out[`${base}_r`] = { ...dofs };
  }
  return out;
}

/**
 * Tight cylindrical bar/handle power grip (derived directly from upstream `chin_up_hang`, r ≈ 14–16 mm).
 * Wraps all 4 fingers firmly around the bar and locks the opposing thumb across the grip.
 */
export const CYLINDER_POWER_GRIP = bilateral({
  index_01: { flexion: 69 },
  index_02: { flexion: 62 },
  index_03: { flexion: 36 },
  middle_01: { flexion: 70 },
  middle_02: { flexion: 79 },
  middle_03: { flexion: 39 },
  ring_01: { flexion: 68 },
  ring_02: { flexion: 60 },
  ring_03: { flexion: 48 },
  little_01: { flexion: 59 },
  little_02: { flexion: 36 },
  little_03: { flexion: 60 },
  thumb_01: { flexion: -3, abduction: 27, rotation: -5 },
  thumb_02: { flexion: 25 },
  thumb_03: { flexion: 47 },
});

/**
 * Dan John Goblet Dumbbell rim-cupping grip:
 * Palms sit flush under the top hex plate (R = 74 mm, y = 0);
 * MCP knuckles (*_01) bridge under the hex rim while PIP (*_02) and DIP (*_03)
 * curl cleanly UPWARD around the front/outer hex facets, and thumbs (x ≈ ±90 mm)
 * hug inward against the left/right hex side walls — cradling the bell securely
 * with zero flat-tray extension and zero penetration.
 */
export const GOBLET_CUP_GRIP = bilateral({
  index_01: { flexion: 8 },
  index_02: { flexion: 58 },
  index_03: { flexion: 42 },
  middle_01: { flexion: 6 },
  middle_02: { flexion: 60 },
  middle_03: { flexion: 44 },
  ring_01: { flexion: 6 },
  ring_02: { flexion: 52 },
  ring_03: { flexion: 40 },
  little_01: { flexion: 6 },
  little_02: { flexion: 42 },
  little_03: { flexion: 36 },
  thumb_01: { flexion: 12, abduction: 18, rotation: 16 },
  thumb_02: { flexion: 30 },
  thumb_03: { flexion: 36 },
});

/**
 * List of all 30 finger bone names (15 left + 15 right).
 */
export const ALL_30_FINGER_JOINTS = Object.keys(CYLINDER_POWER_GRIP);
