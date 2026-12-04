// Cinema VFX Library synthesizing Reference Video DNA + Douyin Vibe + code-animation-prompts (O75, O96, A5).
import { clamp, easeOutCubic, easeOutExpo, hash1, lerp, mixColor, mulberry32, rgba, smoothstep, TAU } from '../core/math.js';

export const SERIF_FONT = '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", Georgia, serif';
export const SANS_FONT = '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", system-ui, sans-serif';

/**
 * Draw 3-layer parallax dark city skyline (directly honoring the reference video's skyline
 * while adding atmospheric depth and dynamic lit-window warmth).
 */
export function drawCitySkyline(ctx, {
  w = 1920,
  h = 1080,
  groundY = 820,
  scrollX = 0,
  litRatio = 0.25, // 0 = pitch black ghost city (Act III), 1 = warm dawn celebration (Act VI)
  tint = '#161518',
  windowColor = '#FFD27D',
  rimColor = 'rgba(255,220,160,0.08)',
  alpha = 1,
}) {
  ctx.save();
  ctx.globalAlpha *= alpha;

  const layers = [
    { speed: 0.18, count: 22, minH: 180, maxH: 430, minW: 70, maxW: 135, shade: 0.45, seed: 11 },
    { speed: 0.36, count: 18, minH: 120, maxH: 320, minW: 85, maxW: 155, shade: 0.72, seed: 37 },
    { speed: 0.62, count: 14, minH: 75, maxH: 210, minW: 95, maxW: 180, shade: 1.0, seed: 73 },
  ];

  for (const lay of layers) {
    const r = mulberry32(lay.seed);
    const span = w + 700;
    const offset = ((scrollX * lay.speed) % span + span) % span;
    for (let i = 0; i < lay.count; i++) {
      const bw = lerp(lay.minW, lay.maxW, r());
      const bh = lerp(lay.minH, lay.maxH, r());
      const baseX = (i / lay.count) * span + r() * 35;
      let bx = baseX - offset;
      if (bx < -bw - 80) bx += span;
      if (bx > w + 80) bx -= span;

      const by = groundY - bh;
      ctx.fillStyle = mixColor('#090A0E', tint, lay.shade);
      ctx.fillRect(bx, by, bw, bh + 4);

      // Crisp subtle roofline rim (reference style)
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh);

      // Tiny warm glowing windows
      if (litRatio > 0.01) {
        const cols = Math.max(2, Math.floor((bw - 18) / 18));
        const rows = Math.max(3, Math.floor((bh - 24) / 22));
        for (let rr = 0; rr < rows; rr++) {
          for (let cc = 0; cc < cols; cc++) {
            const hVal = hash1(lay.seed * 997 + i * 131 + rr * 31 + cc * 7);
            if (hVal < litRatio * 0.48) {
              const wx = bx + 11 + cc * ((bw - 22) / cols);
              const wy = by + 14 + rr * ((bh - 28) / rows);
              const flick = 0.55 + 0.45 * hash1(hVal * 1000);
              ctx.fillStyle = rgba(windowColor, flick * clamp(litRatio * 1.15) * (0.45 + 0.55 * lay.shade));
              ctx.fillRect(wx, wy, 6.5, 8.5);
            }
          }
        }
      }
    }
  }
  ctx.restore();
}

/**
 * Draw metallic linked chain with optional crimson tag plaque (iconic reference video motif!).
 */
export function drawChainWithPlaque(ctx, {
  x0, y0, x1, y1,
  sag = 18,
  label = '',
  labelT = 0.45,
  tension = 0.0, // 0..1 vibrates fiercely before snapping
  broken = 0.0,  // 0 = intact, >0 = snapped and recoiling away
  time = 0,
  seed = 1,
  layer = 'both', // 'links' | 'plaque' | 'both'
}) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  if (dist < 4) return;
  const links = Math.max(6, Math.floor(dist / 22));

  const ptAt = (u) => {
    const bx = lerp(x0, x1, u);
    const by = lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag * (1 - tension * 0.85);
    const vib = tension > 0.05 ? Math.sin(time * 58 + u * 24 + seed) * tension * 5.5 : 0;
    return { x: bx, y: by + vib };
  };

  ctx.save();
  // When broken > 0, chain snaps near u=0.82 and whips back toward anchor
  const snapU = 0.82;
  const drawSpan = broken > 0 ? Math.max(0.05, snapU * (1 - broken * 0.65)) : 1.0;

  if (layer !== 'plaque') {
    for (let i = 0; i < links; i++) {
      const u0 = i / links;
      const u1 = (i + 1) / links;
      if (u0 > drawSpan) continue;
      const p0 = ptAt(u0);
      const p1 = ptAt(Math.min(u1, drawSpan));
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5 + (broken > 0 ? broken * broken * u0 * 240 : 0);
      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      const linkCol = i % 2 === 0 ? '#A5A8B0' : '#7C8088';
      ctx.strokeStyle = tension > 0.6 ? mixColor(linkCol, '#FF6B4A', (tension - 0.6) * 2) : linkCol;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, i % 2 === 0 ? 5.8 : 3.4, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Crimson shackle ring at hero end when intact
    if (broken <= 0.02) {
      ctx.save();
      ctx.strokeStyle = '#C92A2A';
      ctx.shadowColor = '#FF3838';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x1, y1, 10, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Crimson tag plaque (always kept upright, rendered cleanly above chain links!)
  if (layer !== 'links' && label && labelT < drawSpan) {
    const p = ptAt(labelT);
    const p2 = ptAt(Math.min(1, labelT + 0.04));
    let ang = Math.atan2(p2.y - p.y, p2.x - p.x);
    if (ang > Math.PI / 2) ang -= Math.PI;
    if (ang < -Math.PI / 2) ang += Math.PI;
    const dropY = broken > 0 ? broken * broken * 260 : 0;
    const spin = broken > 0 ? broken * (seed % 2 === 0 ? 1.8 : -1.8) : 0;

    ctx.save();
    ctx.translate(p.x, p.y + dropY);
    ctx.rotate(ang + spin);
    ctx.globalAlpha = clamp(1 - broken * 1.15);

    ctx.font = `700 28px ${SERIF_FONT}`;
    const tw = ctx.measureText(label).width;
    const padX = 20;
    const bw = tw + padX * 2;
    const bh = 46;

    ctx.shadowColor = 'rgba(205, 32, 42, 0.65)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#8E161A';
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 5);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 110, 110, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFF5F0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 2);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * O96 Oppenheimer-inspired incandescent fiery halo & billowing ember ring.
 */
export function drawO96FireHalo(ctx, { x, y, radius, intensity = 1, time = 0, seed = 96 }) {
  if (intensity <= 0.01 || radius <= 2) return;
  ctx.save();

  // Outer warm halation spill
  const gOuter = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius * 2.1);
  gOuter.addColorStop(0, rgba('#FFF8E4', 0.65 * intensity));
  gOuter.addColorStop(0.28, rgba('#FF9A50', 0.42 * intensity));
  gOuter.addColorStop(0.62, rgba('#C83E1B', 0.16 * intensity));
  gOuter.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gOuter;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.1, 0, TAU);
  ctx.fill();

  // Textured billowing fire blobs along ring (no smooth plastic CG sphere!)
  const r = mulberry32(seed);
  ctx.globalCompositeOperation = 'lighter';
  const blobs = 44;
  for (let i = 0; i < blobs; i++) {
    const baseAng = (i / blobs) * TAU + time * (0.25 + r() * 0.35) * (i % 2 === 0 ? 1 : -1);
    const radJit = radius * (0.68 + 0.42 * Math.sin(time * 3.1 + i * 1.7 + r() * 6));
    const bx = x + Math.cos(baseAng) * radJit;
    const by = y + Math.sin(baseAng) * radJit * 0.92;
    const br = radius * (0.18 + r() * 0.24);
    const g = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    const hot = i % 3 === 0;
    g.addColorStop(0, rgba(hot ? '#FFF7DC' : '#FFAD5A', 0.28 * intensity));
    g.addColorStop(0.5, rgba('#FF6E24', 0.14 * intensity));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * O75 Chicago-inspired volumetric spotlight cone cutting through dark haze.
 */
export function drawSpotlightCone(ctx, {
  topX, topY, botX, botY,
  topW = 36, botW = 340,
  color = '#D0202A',
  alpha = 0.45,
}) {
  if (alpha <= 0.005) return;
  ctx.save();
  const grad = ctx.createLinearGradient(topX, topY, botX, botY);
  grad.addColorStop(0, rgba(color, alpha * 1.15));
  grad.addColorStop(0.55, rgba(color, alpha * 0.55));
  grad.addColorStop(1, rgba(color, 0.02));

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(topX - topW / 2, topY);
  ctx.lineTo(topX + topW / 2, topY);
  ctx.lineTo(botX + botW / 2, botY);
  ctx.lineTo(botX - botW / 2, botY);
  ctx.closePath();
  ctx.fill();

  // Floor light pool
  const pool = ctx.createRadialGradient(botX, botY, 8, botX, botY, botW * 0.55);
  pool.addColorStop(0, rgba(color, alpha * 0.72));
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pool;
  ctx.save();
  ctx.translate(botX, botY);
  ctx.scale(1, 0.18);
  ctx.beginPath();
  ctx.arc(0, 0, botW * 0.55, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Expanding luminous shockwave ring.
 */
export function drawShockwave(ctx, { x, y, progress, maxR = 780, color = '#FFE3A3', width = 18, alpha = 1 }) {
  if (progress <= 0 || progress >= 1) return;
  const e = easeOutExpo(progress);
  const r = lerp(24, maxR, e);
  const a = (1 - progress) * (1 - progress) * alpha;
  ctx.save();
  ctx.strokeStyle = rgba(color, a);
  ctx.shadowColor = color;
  ctx.shadowBlur = 28;
  ctx.lineWidth = Math.max(1.5, width * (1 - progress * 0.85));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();

  // Secondary thinner inner echo ring
  if (progress > 0.08) {
    ctx.strokeStyle = rgba('#FFFFFF', a * 0.65);
    ctx.lineWidth = Math.max(1, width * 0.35 * (1 - progress));
    ctx.beginPath();
    ctx.arc(x, y, r * 0.82, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Jagged deterministic lightning / space-fracture bolt.
 */
export function drawLightning(ctx, { x0, y0, x1, y1, color = '#FFF5D6', glow = '#FFD166', width = 4, jitter = 36, seed = 1, alpha = 1 }) {
  if (alpha <= 0.01) return;
  const r = mulberry32(seed);
  const steps = 14;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 24;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < steps; i++) {
    const u = i / steps;
    const envelope = Math.sin(u * Math.PI);
    const px = lerp(x0, x1, u) + (r() - 0.5) * 2 * jitter * envelope;
    const py = lerp(y0, y1, u) + (r() - 0.5) * 2 * jitter * envelope;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/**
 * Deterministic A5-style text-to-particle cache & renderer.
 * Samples glyph pixels once per text key and smoothly disperses/reforms them!
 */
const textParticleCache = new Map();

function getTextParticles(text, fontSize, maxPts = 900) {
  const key = `${text}_${fontSize}`;
  if (textParticleCache.has(key)) return textParticleCache.get(key);

  const cw = Math.ceil(fontSize * text.length * 1.35 + 80);
  const ch = Math.ceil(fontSize * 1.5);
  const oc = document.createElement('canvas');
  oc.width = cw;
  oc.height = ch;
  const ox = oc.getContext('2d');
  ox.fillStyle = '#fff';
  ox.font = `900 ${fontSize}px ${SERIF_FONT}`;
  ox.textAlign = 'center';
  ox.textBaseline = 'middle';
  ox.fillText(text, cw / 2, ch / 2);

  const data = ox.getImageData(0, 0, cw, ch).data;
  const step = Math.max(2, Math.round(fontSize / 30));
  const raw = [];
  for (let y = 0; y < ch; y += step) {
    for (let x = 0; x < cw; x += step) {
      if (data[(y * cw + x) * 4 + 3] > 120) {
        raw.push([x - cw / 2, y - ch / 2]);
      }
    }
  }

  const r = mulberry32(text.charCodeAt(0) * 997 + fontSize);
  const out = [];
  const count = Math.min(maxPts, raw.length);
  for (let i = 0; i < count; i++) {
    const pick = raw[Math.floor((i / count) * raw.length)];
    const ang = r() * TAU;
    const spd = 120 + r() * 440;
    out.push({
      ox: pick[0],
      oy: pick[1],
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - r() * 160,
      size: 1.8 + r() * 2.6,
      delay: r() * 0.25,
    });
  }
  textParticleCache.set(key, out);
  return out;
}

export function drawParticleText(ctx, {
  text,
  x,
  y,
  fontSize = 180,
  scatter = 0, // 0 = crisp text, 0..1 = exploding/dispersing particles
  colorA = '#FFF1D6',
  colorB = '#FF8A3D',
  alpha = 1,
  time = 0,
}) {
  if (alpha <= 0.01) return;
  const pts = getTextParticles(text, fontSize);

  ctx.save();
  // Crisp solid glyph layer fades out as scatter increases
  if (scatter < 0.28) {
    const solidA = (1 - smoothstep(0.02, 0.28, scatter)) * alpha;
    ctx.globalAlpha = solidA;
    ctx.font = `900 ${fontSize}px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colorA;
    ctx.shadowColor = colorB;
    ctx.shadowBlur = 24;
    ctx.fillText(text, x, y);
  }

  // Particle dispersion layer
  if (scatter > 0.01) {
    const pAlphaBase = smoothstep(0.0, 0.12, scatter) * (1 - smoothstep(0.65, 1.0, scatter)) * alpha;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const u = clamp((scatter - p.delay * 0.45) / (1 - p.delay * 0.45));
      if (u <= 0) continue;
      const e = easeOutCubic(u);
      const px = x + p.ox + p.vx * e + Math.sin(time * 4 + i) * 3 * e;
      const py = y + p.oy + p.vy * e - 40 * e * e;
      ctx.fillStyle = mixColor(colorA, colorB, clamp(u * 1.4), pAlphaBase);
      ctx.fillRect(px, py, p.size * (1 - u * 0.45), p.size * (1 - u * 0.45));
    }
  }
  ctx.restore();
}

/**
 * Ambient rising embers / golden dust / snow particles (100% deterministic function of time).
 */
export function drawAmbientParticles(ctx, {
  w = 1920,
  h = 1080,
  count = 90,
  time = 0,
  vx = 28,
  vy = -55,
  color = '#FFD166',
  alpha = 0.6,
  sizeMin = 1.5,
  sizeMax = 4.5,
  streak = 0, // >0 draws slanted motion-blur streaks (snow/wind/sparks)
  seed = 42,
}) {
  if (alpha <= 0.005) return;
  const r = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const depth = 0.35 + r() * 0.95; // parallax depth
    const x0 = r() * w;
    const y0 = r() * h;
    const sz = lerp(sizeMin, sizeMax, r()) * depth;
    const phase = r() * TAU;

    const px = ((x0 + vx * time * depth + Math.sin(time * 1.8 + phase) * 18) % w + w) % w;
    const py = ((y0 + vy * time * depth + Math.cos(time * 1.4 + phase) * 12) % h + h) % h;
    const tw = 0.45 + 0.55 * Math.sin(time * 3.5 + phase);
    const a = alpha * tw * clamp(depth);

    if (streak > 0) {
      ctx.strokeStyle = rgba(color, a);
      ctx.lineWidth = Math.max(1, sz * 0.55);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - vx * streak * 0.025 * depth, py - vy * streak * 0.025 * depth);
      ctx.stroke();
    } else {
      ctx.fillStyle = rgba(color, a);
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Subtle IMAX film grain + cinema vignette + edge chromatic aberration flash.
 */
let grainCanvas = null;
export function drawCinemaGrade(ctx, { w = 1920, h = 1080, time = 0, vignette = 0.52, warmGlow = 0 }) {
  // Vignette
  ctx.save();
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, h * 0.25, w * 0.5, h * 0.5, w * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.7, `rgba(0,0,0,${(vignette * 0.35).toFixed(3)})`);
  vig.addColorStop(1, `rgba(0,0,0,${vignette.toFixed(3)})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Optional warm dawn atmospheric bloom
  if (warmGlow > 0.01) {
    ctx.globalCompositeOperation = 'screen';
    const wg = ctx.createRadialGradient(w * 0.5, h * 0.38, 10, w * 0.5, h * 0.45, w * 0.65);
    wg.addColorStop(0, rgba('#FFE0A3', 0.32 * warmGlow));
    wg.addColorStop(0.5, rgba('#FF8A38', 0.14 * warmGlow));
    wg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle deterministic film grain tile (generated once, offset by frame index)
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 160;
    grainCanvas.height = 160;
    const gx = grainCanvas.getContext('2d');
    const img = gx.createImageData(160, 160);
    const r = mulberry32(2026);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r() > 0.5 ? 255 : 0;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 14;
    }
    gx.putImageData(img, 0, 0);
  }
  const fIdx = Math.floor(time * 30);
  const ox = Math.floor(hash1(fIdx * 17.3) * 160);
  const oy = Math.floor(hash1(fIdx * 29.7) * 160);
  ctx.globalAlpha = 0.24;
  for (let y = -oy; y < h; y += 160) {
    for (let x = -ox; x < w; x += 160) {
      ctx.drawImage(grainCanvas, x, y);
    }
  }
  ctx.restore();
}

/**
 * Cinema-scope Anamorphic Horizontal Lens Flare streak for high-impact visual texture!
 */
export function drawAnamorphicFlare(ctx, {
  x,
  y,
  intensity = 1.0,
  width = 1500,
  height = 18,
  color = '#FFD88A',
  coreColor = '#FFFFFF',
}) {
  if (intensity <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Wide subtle cinema streak
  const gx = ctx.createLinearGradient(x - width * 0.5, y, x + width * 0.5, y);
  gx.addColorStop(0, 'rgba(0,0,0,0)');
  gx.addColorStop(0.28, rgba(color, 0.14 * intensity));
  gx.addColorStop(0.5, rgba(coreColor, 0.72 * intensity));
  gx.addColorStop(0.72, rgba(color, 0.14 * intensity));
  gx.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = gx;
  ctx.beginPath();
  ctx.ellipse(x, y, width * 0.5, Math.max(2, height * intensity), 0, 0, TAU);
  ctx.fill();

  // Razor-thin hot center beam
  ctx.fillStyle = rgba(coreColor, 0.65 * intensity);
  ctx.beginPath();
  ctx.ellipse(x, y, width * 0.34, Math.max(1.2, height * 0.24 * intensity), 0, 0, TAU);
  ctx.fill();

  // Warm central bloom star
  const bloomR = 65 + 95 * intensity;
  const rg = ctx.createRadialGradient(x, y, 2, x, y, bloomR);
  rg.addColorStop(0, rgba(coreColor, 0.65 * intensity));
  rg.addColorStop(0.35, rgba(color, 0.28 * intensity));
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(x, y, bloomR, 0, TAU);
  ctx.fill();

  ctx.restore();
}

/**
 * Drifting Volumetric Ground Fog / Atmospheric Mist layer for deep 2.5D film separation.
 */
export function drawGroundFog(ctx, {
  w = 1920,
  groundY = 780,
  time = 0,
  color = '#FFE0A3',
  alpha = 0.14,
  speed = 28,
  height = 170,
  seed = 77,
}) {
  if (alpha <= 0.004) return;
  const r = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const bw = 520 + r() * 480;
    const bh = height * (0.65 + r() * 0.55);
    const span = w + bw * 1.4;
    const px = (((i * 310 + r() * 200 - time * speed * (0.7 + r() * 0.6)) % span) + span) % span - bw * 0.5;
    const py = groundY - bh * 0.22 + (r() - 0.5) * 32;
    const g = ctx.createRadialGradient(px, py, bw * 0.05, px, py, bw * 0.5);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.55, rgba(color, alpha * 0.4));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, bh / bw);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, bw * 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Foreground Out-of-Focus Cinema Bokeh Motes (1.8x depth parallax for true lens dimensionality).
 */
export function drawForegroundBokeh(ctx, {
  w = 1920,
  h = 1080,
  time = 0,
  count = 14,
  color = '#FFD88A',
  alpha = 0.16,
  vx = -42,
  vy = -26,
  seed = 909,
}) {
  if (alpha <= 0.004) return;
  const r = mulberry32(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const rad = 16 + r() * 34;
    const x0 = r() * w;
    const y0 = r() * h;
    const ph = r() * TAU;
    const px = ((x0 + vx * time * (1.2 + r() * 0.8)) % (w + 120) + (w + 120)) % (w + 120) - 60;
    const py = ((y0 + vy * time * (1.1 + r() * 0.7)) % (h + 120) + (h + 120)) % (h + 120) - 60;
    const a = alpha * (0.45 + 0.55 * Math.sin(time * 2.1 + ph));
    const g = ctx.createRadialGradient(px, py, rad * 0.15, px, py, rad);
    g.addColorStop(0, rgba(color, a * 0.75));
    g.addColorStop(0.65, rgba(color, a * 0.35));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Explosive Spark Fountain Burst (for chain snaps, hard footsteps, and impact hits).
 */
export function drawSparkBurst(ctx, {
  x,
  y,
  dt = 0,
  dur = 0.75,
  count = 24,
  color = '#FFD479',
  spread = 360,
  gravity = 520,
  seed = 1,
}) {
  if (dt <= 0 || dt >= dur) return;
  const u = dt / dur;
  const r = mulberry32(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const a = r() * TAU;
    const spd = (0.3 + r() * 0.9) * spread;
    const vx = Math.cos(a) * spd;
    const vy = Math.sin(a) * spd - 90;
    const px = x + vx * dt;
    const py = y + vy * dt + 0.5 * gravity * dt * dt;
    const pxPrev = x + vx * Math.max(0, dt - 0.032);
    const pyPrev = y + vy * Math.max(0, dt - 0.032) + 0.5 * gravity * Math.pow(Math.max(0, dt - 0.032), 2);
    const alpha = (1 - u) * (1 - u);
    ctx.strokeStyle = rgba(i % 3 === 0 ? '#FFFFFF' : color, alpha);
    ctx.lineWidth = Math.max(1.2, (2.8 - u * 1.8));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pxPrev, pyPrev);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  ctx.restore();
}

