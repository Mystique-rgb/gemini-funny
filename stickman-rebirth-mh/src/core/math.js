// Deterministic math, easing, PRNG, color interpolation, and 2-bone IK utilities.

export const TAU = Math.PI * 2;

export function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function invLerp(a, b, v) {
  if (b === a) return 0;
  return clamp((v - a) / (b - a), 0, 1);
}

export function remap(a, b, c, d, v) {
  return lerp(c, d, invLerp(a, b, v));
}

export function smoothstep(edge0, edge1, x) {
  const t = invLerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  t = clamp(t);
  return 1 - Math.pow(1 - t, 3);
}

export function easeInCubic(t) {
  t = clamp(t);
  return t * t * t;
}

export function easeInOutCubic(t) {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutExpo(t) {
  t = clamp(t);
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function easeOutBack(t, s = 1.70158) {
  t = clamp(t);
  const u = t - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
}

export function pulse(t, center, rise = 0.08, decay = 0.38) {
  if (t < center - rise) return 0;
  if (t < center) return easeOutCubic((t - (center - rise)) / rise);
  const dt = t - center;
  if (dt > decay * 4) return 0;
  return Math.exp(-dt / Math.max(0.01, decay));
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixColor(hexA, hexB, t, alpha = 1) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const k = clamp(t);
  const r = Math.round(lerp(r1, r2, k));
  const g = Math.round(lerp(g1, g2, k));
  const b = Math.round(lerp(b1, b2, k));
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

export function rgba(hex, alpha = 1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${clamp(alpha).toFixed(3)})`;
}

/**
 * Analytical 2-bone IK solver in 2D screen coordinates (Y down).
 * bendDir: +1 or -1 chooses knee/elbow bend direction.
 */
export function solveIK(x0, y0, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - x0;
  const dy = ty - y0;
  const rawDist = Math.hypot(dx, dy) || 0.0001;
  const maxReach = (l1 + l2) * 0.996;
  const minReach = Math.abs(l1 - l2) + 0.001;
  const dist = clamp(rawDist, minReach, maxReach);
  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const angleA = Math.acos(cosA);
  const jointAngle = baseAngle + bendDir * angleA;
  const jx = x0 + Math.cos(jointAngle) * l1;
  const jy = y0 + Math.sin(jointAngle) * l1;
  const ex = x0 + (dx / rawDist) * dist;
  const ey = y0 + (dy / rawDist) * dist;
  return { jx, jy, ex, ey };
}

/**
 * Deterministic multi-frequency camera shake returning { x, y, rot }.
 */
export function cameraShake(t, intensity = 0) {
  if (intensity <= 0.001) return { x: 0, y: 0, rot: 0 };
  const x =
    (Math.sin(t * 73.1) * 0.55 + Math.sin(t * 131.7 + 1.2) * 0.3 + Math.cos(t * 211.3) * 0.15) *
    intensity;
  const y =
    (Math.cos(t * 67.9 + 0.5) * 0.55 + Math.sin(t * 149.3 + 2.1) * 0.3 + Math.sin(t * 197.1) * 0.15) *
    intensity;
  const rot = Math.sin(t * 59.3 + 0.8) * intensity * 0.00045;
  return { x, y, rot };
}
