// MotionHarness Standard Scene Entry — 《蜕变 · 第101次》 (62.0s, 1920x1080)
// 100% deterministic prepareFrame(time), zero rAF waits, synchronous layout flush per Windows rules.
import { clamp, rgba, smoothstep } from './core/math.js';
import { ACTS, BAR_H, DURATION, getActiveSubtitle, H, W } from './core/timeline.js';
import { renderAct1 } from './acts/act1.js';
import { renderAct2 } from './acts/act2.js';
import { renderAct3 } from './acts/act3.js';
import { renderAct4 } from './acts/act4.js';
import { renderAct5 } from './acts/act5.js';
import { renderAct6 } from './acts/act6.js';
import { drawCinemaGrade, SERIF_FONT } from './vfx/effects.js';

function renderActByTime(ctx, t, w, h) {
  if (t < ACTS[0].end) renderAct1(ctx, t, w, h);
  else if (t < ACTS[1].end) renderAct2(ctx, t, w, h);
  else if (t < ACTS[2].end) renderAct3(ctx, t, w, h);
  else if (t < ACTS[3].end) renderAct4(ctx, t, w, h);
  else if (t < ACTS[4].end) renderAct5(ctx, t, w, h);
  else renderAct6(ctx, t, w, h);
}

/**
 * Full-bleed 16:9 subtitles: NO top/bottom black letterbox bars!
 * Uses a soft transparent-to-dark bottom atmospheric scrim so the scene fills 100% of 1920x1080
 * while keeping centered white Songti subtitles crisp and effortlessly readable.
 */
function drawFullBleedSubtitles(ctx, t, w, h) {
  ctx.save();

  // Subtle bottom readability gradient scrim (zero hard black bar!)
  const scrim = ctx.createLinearGradient(0, h - 165, 0, h);
  scrim.addColorStop(0, 'rgba(4, 4, 6, 0)');
  scrim.addColorStop(0.55, 'rgba(4, 4, 6, 0.34)');
  scrim.addColorStop(1, 'rgba(4, 4, 6, 0.68)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h - 165, w, 165);

  const sub = getActiveSubtitle(t);
  if (sub && sub.alpha > 0.01) {
    const cy = h - 68;
    const fontSize = 40;
    ctx.font = `600 ${fontSize}px ${SERIF_FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const fullText = sub.text;
    const accent = sub.accent || '';
    const idx = accent ? fullText.indexOf(accent) : -1;

    const totalW = ctx.measureText(fullText).width;
    let curX = (w - totalW) * 0.5;

    ctx.globalAlpha = clamp(sub.alpha);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
    ctx.shadowBlur = 16;

    if (idx >= 0) {
      const before = fullText.slice(0, idx);
      const mid = fullText.slice(idx, idx + accent.length);
      const after = fullText.slice(idx + accent.length);

      if (before) {
        ctx.fillStyle = '#F7F4EB';
        ctx.fillText(before, curX, cy);
        curX += ctx.measureText(before).width;
      }

      ctx.save();
      ctx.fillStyle = '#FFE29E';
      ctx.shadowColor = 'rgba(255, 196, 86, 0.65)';
      ctx.shadowBlur = 18;
      ctx.fillText(mid, curX, cy);
      ctx.restore();
      curX += ctx.measureText(mid).width;

      if (after) {
        ctx.fillStyle = '#F7F4EB';
        ctx.fillText(after, curX, cy);
      }
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F7F4EB';
      ctx.fillText(fullText, w * 0.5, cy);
    }
  }
  ctx.restore();
}

/**
 * Clean cinematic cut transitions between acts (brief atmospheric dip / warm flash).
 */
function drawActTransitions(ctx, t, w, h) {
  const cuts = [8.8, 22.8, 29.8, 41.4, 55.2];
  for (const c of cuts) {
    const dist = Math.abs(t - c);
    if (dist < 0.24) {
      const k = 1 - dist / 0.24;
      ctx.save();
      // Cut to Act VI uses a bright golden flash; earlier cuts use crisp dark blink
      if (c === 55.2) {
        ctx.fillStyle = rgba('#FFF2CC', k * k * 0.72);
      } else {
        ctx.fillStyle = `rgba(4,4,6,${(k * k * 0.88).toFixed(3)})`;
      }
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // Opening fade-in (0.00 - 0.28s) & closing fade-out (61.35 - 62.0s)
  if (t < 0.28) {
    ctx.fillStyle = `rgba(4,4,6,${(1 - t / 0.28).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (t > DURATION - 0.65) {
    const out = smoothstep(DURATION - 0.65, DURATION, t);
    ctx.fillStyle = `rgba(4,4,6,${out.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

export default function createScene({ root, width = W, height = H, pixelRatio = 1 }) {
  const dpr = Math.max(1, Math.min(2, pixelRatio || 1));

  root.style.position = 'relative';
  root.style.width = `${width}px`;
  root.style.height = `${height}px`;
  root.style.overflow = 'hidden';
  root.style.background = '#050507';

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.display = 'block';
  root.append(canvas);

  const ctx = canvas.getContext('2d', { alpha: false });

  function renderAt(time) {
    const t = clamp(Number.isFinite(time) ? time : 0, 0, DURATION);
    ctx.setTransform(dpr * (width / W), 0, 0, dpr * (height / H), 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1. Active Act visual scene
    renderActByTime(ctx, t, W, H);

    // 2. Cinema grade (vignette, subtle IMAX grain, dawn atmospheric bloom)
    const warmBloom = t >= 59.0 ? smoothstep(59.0, 60.5, t) * 0.7 : 0;
    drawCinemaGrade(ctx, { w: W, h: H, time: t, vignette: 0.48, warmGlow: warmBloom });

    // 3. Act-to-act transitions
    drawActTransitions(ctx, t, W, H);

    // 4. Full-bleed centered Songti subtitles (no black letterbox bars!)
    drawFullBleedSubtitles(ctx, t, W, H);

    // Synchronous layout flush (per Windows MotionHarness rule: NO requestAnimationFrame wait!)
    void root.offsetHeight;
  }

  // Initial frame
  renderAt(0);

  return {
    prepareFrame(time) {
      renderAt(time);
    },
    dispose() {
      canvas.remove();
    },
  };
}
