// Act III (22.80s - 29.80s): Glacial Abyss Blue Blizzard & Pitch-Black Ghost City — Solitary Epic Walk.
import { clamp, invLerp, lerp, mulberry32, rgba, smoothstep, TAU } from '../core/math.js';
import { drawStickman, stridePose } from '../entities/stickman.js';
import { drawAmbientParticles, drawCitySkyline, drawForegroundBokeh, drawGroundFog, SERIF_FONT } from '../vfx/effects.js';

const WIND_RIBBONS = (() => {
  const r = mulberry32(303);
  const arr = [];
  for (let i = 0; i < 16; i++) {
    arr.push({
      y: 160 + r() * 620,
      len: 260 + r() * 440,
      spd: 420 + r() * 520,
      off: r() * 2400,
      alpha: 0.08 + r() * 0.14,
      amp: 8 + r() * 18,
    });
  }
  return arr;
})();

export function renderAct3(ctx, t, w, h) {
  const lt = t - 22.8; // 0 .. 7.0s
  const u = clamp(lt / 7.0);

  // 1. Sudden emotional color drop: Glacial Abyss Blue night sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#040812');
  sky.addColorStop(0.55, '#0D192E');
  sky.addColorStop(0.82, '#1A2D4A');
  sky.addColorStop(1, '#05080F');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Distant cold pale moon haze behind skyscrapers
  const moonG = ctx.createRadialGradient(w * 0.72, 270, 12, w * 0.72, 270, 390);
  moonG.addColorStop(0, 'rgba(185, 215, 255, 0.16)');
  moonG.addColorStop(0.45, 'rgba(90, 130, 190, 0.07)');
  moonG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonG;
  ctx.fillRect(0, 0, w, h);

  // Slow contemplative wide-angle pull-out to emphasize cosmic loneliness
  const camZoom = lerp(1.04, 0.90, smoothstep(0, 1, u));
  const camY = lerp(-8, 12, u);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.5 + camY);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w * 0.5, -h * 0.5);

  const groundY = 770;

  // 2. Massive pitch-black parallax city skyline — ZERO lit windows ("无人问津")
  drawCitySkyline(ctx, {
    w,
    h,
    groundY,
    scrollX: lt * 58,
    litRatio: 0.0, // Total indifference — not a single window lit for him!
    tint: '#0F1B30',
    rimColor: 'rgba(130, 175, 235, 0.12)',
    alpha: 0.95,
  });

  // Subtle background poetic ghost text drifting in the mist
  const textA = smoothstep(0.6, 1.8, lt) * (1 - smoothstep(5.4, 6.8, lt)) * 0.14;
  if (textA > 0.005) {
    ctx.save();
    ctx.font = `900 175px ${SERIF_FONT}`;
    ctx.fillStyle = rgba('#A8C7F0', textA);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('无 人 问 津', w * 0.52 - lt * 12, 340);
    ctx.restore();
  }

  // 3. Cold icy wet road with glossy reflection!
  ctx.save();
  const roadGrad = ctx.createLinearGradient(0, groundY, 0, h + 100);
  roadGrad.addColorStop(0, '#0E192B');
  roadGrad.addColorStop(0.25, '#070C16');
  roadGrad.addColorStop(1, '#03050A');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(-200, groundY, w + 400, h - groundY + 150);

  // Crisp luminous frost horizon line + sliding perspective dashes (reference motif)
  ctx.strokeStyle = 'rgba(180, 215, 255, 0.52)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-200, groundY);
  ctx.lineTo(w + 200, groundY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(145, 185, 235, 0.24)';
  ctx.lineWidth = 2;
  const dashStep = 140;
  const dashOff = (lt * 105) % dashStep;
  for (let x = -200 - dashOff; x < w + 250; x += dashStep) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 4);
    ctx.lineTo(x - 24, groundY + 38);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Lone Hero leaning firmly into fierce headwind (phase synced to road dash speed = zero skating!)
  const heroX = lerp(w * 0.34, w * 0.58, u);
  const totalGroundDist = lt * 105 + (heroX - w * 0.34);
  const walkPose = stridePose(totalGroundDist / 22, {
    stride: 31,
    lift: 13,
    lean: 0.26, // resolute lean into icy headwind
    armSwing: 22,
    crouch: 3,
    mode: 'walk',
  });

  // Warm golden aura pool reflected on the icy road directly beneath the hero!
  const poolG = ctx.createRadialGradient(heroX, groundY + 16, 4, heroX, groundY + 16, 155);
  poolG.addColorStop(0, 'rgba(255, 206, 115, 0.28)');
  poolG.addColorStop(0.5, 'rgba(255, 165, 80, 0.08)');
  poolG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.translate(heroX, groundY + 18);
  ctx.scale(1.6, 0.28);
  ctx.fillStyle = poolG;
  ctx.beginPath();
  ctx.arc(0, 0, 155, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Soft vertical reflection of hero on icy floor
  ctx.save();
  ctx.translate(0, groundY * 2 + 6);
  ctx.scale(1, -0.58);
  drawStickman(ctx, {
    x: heroX,
    y: groundY,
    scale: 0.84,
    facing: 1,
    time: t,
    ...walkPose,
    bodyColor: 'rgba(180, 210, 245, 0.4)',
    backColor: 'rgba(110, 140, 180, 0.25)',
    glowStrength: 8,
    heartGlow: 0.5,
    hasScarf: true,
    scarfGold: 0.35,
    scarfWind: 2.35,
    alpha: 0.24,
  });
  ctx.restore();

  // Main Hero: warm luminous cream-white & glowing amber chest-core against freezing blue world
  drawStickman(ctx, {
    x: heroX,
    y: groundY,
    scale: 0.84,
    facing: 1,
    time: t,
    ...walkPose,
    bodyColor: '#F5F2E6',
    backColor: '#7C8594',
    glowColor: '#FFE2A8',
    glowStrength: 20,
    heartGlow: 0.92, // The lone warm flame in the frozen dark!
    heartColor: '#FFC857',
    hasScarf: true,
    scarfGold: 0.38,
    scarfWind: 2.45,
    scarfLift: 0.12,
  });

  // 5. Drifting frozen ground mist + sweeping translucent wind ribbons + dense 45° blizzard snow + icy bokeh
  drawGroundFog(ctx, {
    w,
    groundY,
    time: t,
    color: '#7EA8E0',
    alpha: 0.16,
    speed: 68,
    height: 155,
    seed: 313,
  });

  ctx.save();
  for (const wr of WIND_RIBBONS) {
    const rx = w + 300 - ((lt * wr.spd + wr.off) % (w + 900));
    ctx.strokeStyle = rgba('#BBD8FF', wr.alpha);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rx, wr.y);
    ctx.quadraticCurveTo(rx - wr.len * 0.5, wr.y + wr.amp * Math.sin(t * 2 + wr.off), rx - wr.len, wr.y + 42);
    ctx.stroke();
  }
  ctx.restore();

  // Foreground + midground howling snow blizzard
  drawAmbientParticles(ctx, {
    w,
    h,
    count: 195,
    time: t,
    vx: -540,
    vy: 165,
    color: '#D8EAFF',
    alpha: 0.65,
    sizeMin: 1.2,
    sizeMax: 3.4,
    streak: 0.95,
    seed: 309,
  });

  drawForegroundBokeh(ctx, {
    w,
    h,
    time: t,
    count: 10,
    color: '#A5CCF8',
    alpha: 0.13,
    vx: -185,
    vy: 55,
    seed: 333,
  });

  ctx.restore();
}
