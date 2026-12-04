// Act IV (29.80s - 41.40s): O75 Chicago Red-Black Spotlights + Crimson Insult Arrow Barrage -> 36.50s Become Your Own Light!
import {
  cameraShake,
  clamp,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  easeOutExpo,
  invLerp,
  lerp,
  mixColor,
  mulberry32,
  pulse,
  rgba,
  smoothstep,
  TAU,
} from '../core/math.js';
import { drawStickman, stridePose } from '../entities/stickman.js';
import {
  drawAmbientParticles,
  drawAnamorphicFlare,
  drawForegroundBokeh,
  drawGroundFog,
  drawShockwave,
  drawSparkBurst,
  drawSpotlightCone,
  SERIF_FONT,
} from '../vfx/effects.js';

const INSULTS = [
  '异想天开',
  '不行',
  '放弃吧',
  '可笑',
  '不可能',
  '自不量力',
  '撑不住了',
  '没用的',
  '别做梦了',
  '差不多得了',
  '何必呢',
  '认命吧',
  '太晚了',
  '你做不到',
];

const ARROWS = (() => {
  const r = mulberry32(404);
  // Stratified Y lanes per side so insult words NEVER collide visually!
  const leftLanes = [205, 295, 385, 475, 565, 250, 340, 430, 520];
  const rightLanes = [225, 315, 405, 495, 585, 270, 360, 450, 540];
  const arr = [];
  for (let i = 0; i < 18; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const laneIdx = Math.floor(i / 2);
    const laneY = side < 0 ? leftLanes[laneIdx] : rightLanes[laneIdx];
    const startX = side < 0 ? -160 - r() * 180 : 2080 + r() * 180;
    const launchAt = 31.35 + (i / 18) * 3.25;
    const speed = 0.76 + r() * 0.28;
    arr.push({
      text: INSULTS[i % INSULTS.length],
      side,
      startX,
      startY: laneY + (r() - 0.5) * 26,
      targetY: laneY + (520 - laneY) * 0.22,
      launchAt,
      speed,
      seed: i * 31 + 7,
      fontSize: 28 + Math.floor(r() * 10),
    });
  }
  return arr;
})();

const SPOTS = [
  { x: 260, onAt: 29.95 },
  { x: 580, onAt: 30.35 },
  { x: 1340, onAt: 30.75 },
  { x: 1660, onAt: 31.15 },
];

export function renderAct4(ctx, t, w, h) {
  const burstT = 36.50;
  const cx = w * 0.5;
  const groundY = 780;

  // Background: pitch-black O75 Broadway/theatre void -> warm golden aura after burstT
  const burstU = invLerp(burstT, burstT + 1.4, t);
  const bg = ctx.createRadialGradient(cx, groundY - 120, 30, cx, groundY - 120, w * 0.7);
  bg.addColorStop(0, mixColor('#150608', '#261D10', easeOutCubic(burstU)));
  bg.addColorStop(0.55, '#090608');
  bg.addColorStop(1, '#040406');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Camera zoom: tightens during bullet-time siege -> breathes open on golden light burst
  const siegeTight = smoothstep(31.5, 36.4, t);
  const camZoom =
    t < burstT
      ? lerp(1.0, 1.18, siegeTight)
      : lerp(1.24, 1.0, easeOutExpo(invLerp(burstT, 40.5, t)));

  const shakeAmp =
    pulse(t, 29.95, 0.02, 0.16) * 8 +
    pulse(t, 30.75, 0.02, 0.16) * 8 +
    pulse(t, burstT, 0.02, 0.52) * 34;
  const shk = cameraShake(t, shakeAmp);

  ctx.save();
  ctx.translate(w * 0.5 + shk.x, h * 0.5 + shk.y);
  ctx.rotate(shk.rot);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w * 0.5, -h * 0.5);

  // 1. O75 Crimson Volumetric Spotlights snapping on (and extinguishing when hero becomes light!)
  const crimsonFade = 1 - smoothstep(burstT, burstT + 0.55, t);
  for (const sp of SPOTS) {
    if (t < sp.onAt) continue;
    const snapOn = smoothstep(sp.onAt, sp.onAt + 0.08, t);
    const flicker = 0.92 + 0.08 * Math.sin(t * 23 + sp.x);
    drawSpotlightCone(ctx, {
      topX: sp.x + (cx - sp.x) * 0.15,
      topY: -120,
      botX: sp.x,
      botY: groundY + 12,
      topW: 44,
      botW: 320,
      color: '#D0202A',
      alpha: 0.42 * snapOn * flicker * crimsonFade,
    });
  }

  // Looming dark shadow crowd silhouettes with red rim light inside the crimson spotlights (O75 motif!)
  if (crimsonFade > 0.02) {
    for (let i = 0; i < SPOTS.length; i++) {
      const sp = SPOTS[i];
      if (t < sp.onAt + 0.1) continue;
      const a = smoothstep(sp.onAt + 0.1, sp.onAt + 0.45, t) * crimsonFade * 0.85;
      const facing = sp.x < cx ? 1 : -1;
      drawStickman(ctx, {
        x: sp.x,
        y: groundY,
        scale: 1.16,
        facing,
        time: t + i,
        hipY: -90,
        lean: 0.16,
        headTilt: 0.05,
        fFoot: { x: 20, y: 0 },
        bFoot: { x: -20, y: 0 },
        // Straight accusing pointing arm directed sharply at our hero!
        fHand: { x: 67, y: -138 + Math.sin(t * 5 + i) * 2.5 },
        bHand: { x: -16, y: -90 },
        elbowBend: 1,
        bodyColor: '#0E090C',
        backColor: '#080507',
        glowColor: '#FF2A36',
        glowStrength: 16,
        heartGlow: 0,
        hasScarf: false,
        alpha: a,
      });
    }
  }

  // 2. O75 Warm-White Hero Follow-Spot dropping from heaven at 36.50s!
  if (t >= burstT - 0.15) {
    const heroSpot = easeOutExpo(invLerp(burstT - 0.1, burstT + 0.55, t));
    drawSpotlightCone(ctx, {
      topX: cx,
      topY: -140,
      botX: cx + lerp(0, 150, smoothstep(38.2, 41.4, t)),
      botY: groundY + 18,
      topW: 90,
      botW: 540 * heroSpot,
      color: '#FFF1D6',
      alpha: 0.56 * heroSpot,
    });
  }

  // 3. Glossy Black Stage Floor with subtle reflection
  ctx.save();
  ctx.fillStyle = '#070609';
  ctx.fillRect(-300, groundY, w + 600, 350);
  ctx.strokeStyle = mixColor('#D0202A', '#FFE3A8', easeOutCubic(burstU), 0.65);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-300, groundY);
  ctx.lineTo(w + 300, groundY);
  ctx.stroke();
  ctx.restore();

  // 4. Hero Choreography:
  // 29.80 - 35.40s: Walks steadily to center despite spotlight siege
  // 35.40 - 36.50s: Stops, bows head as heart compresses in bullet-time
  // 36.50 - 38.40s: Snaps head up, arms open as radiant golden light explodes outward!
  // 38.40 - 41.40s: Walks forward confidently radiating molten-gold scarf & aura
  let heroX = cx;
  let heroPose;
  if (t < 33.4) {
    const wu = invLerp(29.8, 33.4, t);
    const dist = easeOutCubic(wu) * 210;
    heroX = cx - 210 + dist;
    const wp = stridePose(dist / 24, { stride: 32, lift: 14, lean: 0.12, armSwing: 24, mode: 'walk' });
    // Smooth deceleration into confident standing halt at t = 33.4s
    const stopBlend = smoothstep(32.5, 33.4, t);
    heroPose = {
      hipY: lerp(wp.hipY, -88, stopBlend),
      lean: lerp(wp.lean, 0.08, stopBlend),
      headTilt: lerp(wp.headTilt, 0.04, stopBlend),
      fFoot: { x: lerp(wp.fFoot.x, 22, stopBlend), y: lerp(wp.fFoot.y, 0, stopBlend) },
      bFoot: { x: lerp(wp.bFoot.x, -22, stopBlend), y: lerp(wp.bFoot.y, 0, stopBlend) },
      fFootAngle: lerp(wp.fFootAngle, 0, stopBlend),
      bFootAngle: lerp(wp.bFootAngle, 0, stopBlend),
      fHand: { x: lerp(wp.fHand.x, 22, stopBlend), y: lerp(wp.fHand.y, -84, stopBlend) },
      bHand: { x: lerp(wp.bHand.x, -20, stopBlend), y: lerp(wp.bHand.y, -84, stopBlend) },
    };
  } else if (t < burstT) {
    const prepU = smoothstep(34.5, burstT, t);
    heroPose = {
      hipY: lerp(-88, -82, prepU),
      lean: lerp(0.08, 0.2, prepU),
      headTilt: lerp(0.05, 0.34, prepU),
      fFoot: { x: 22, y: 0 },
      bFoot: { x: -22, y: 0 },
      fHand: { x: lerp(24, 14, prepU), y: lerp(-82, -104, prepU) },
      bHand: { x: lerp(-22, -14, prepU), y: lerp(-82, -102, prepU) },
    };
  } else if (t < 38.5) {
    const au = easeOutExpo(invLerp(burstT, 37.3, t));
    heroPose = {
      hipY: lerp(-82, -92, au),
      lean: lerp(0.2, -0.06, au),
      headTilt: lerp(0.34, -0.18, au),
      fFoot: { x: 26, y: 0 },
      bFoot: { x: -26, y: 0 },
      fHand: { x: lerp(14, 52, au), y: lerp(-104, -108, au) },
      bHand: { x: lerp(-14, -50, au), y: lerp(-102, -108, au) },
    };
  } else {
    const wu = invLerp(38.5, 41.4, t);
    const dist = easeInCubic(clamp(wu * 1.15)) * 210;
    heroX = cx + dist;
    const wp = stridePose(dist / 24, { stride: 34, lift: 15, lean: 0.12, armSwing: 26, mode: 'walk' });
    const startBlend = smoothstep(0, 0.18, wu);
    heroPose = {
      hipY: lerp(-90, wp.hipY, startBlend),
      lean: lerp(-0.04, wp.lean, startBlend),
      headTilt: lerp(-0.14, wp.headTilt, startBlend),
      fFoot: { x: lerp(26, wp.fFoot.x, startBlend), y: lerp(0, wp.fFoot.y, startBlend) },
      bFoot: { x: lerp(-26, wp.bFoot.x, startBlend), y: lerp(0, wp.bFoot.y, startBlend) },
      fFootAngle: lerp(0, wp.fFootAngle, startBlend),
      bFootAngle: lerp(0, wp.bFootAngle, startBlend),
      fHand: { x: lerp(42, wp.fHand.x, startBlend), y: lerp(-102, wp.fHand.y, startBlend) },
      bHand: { x: lerp(-40, wp.bHand.x, startBlend), y: lerp(-102, wp.bHand.y, startBlend) },
    };
  }

  // Scarf permanently transforms from crimson -> pure blazing molten gold on burstT!
  const scarfGold = lerp(0.38, 1.0, easeOutCubic(invLerp(burstT, burstT + 0.9, t)));

  // Soft stage reflection
  ctx.save();
  ctx.translate(0, groundY * 2 + 8);
  ctx.scale(1, -0.45);
  drawStickman(ctx, {
    x: heroX,
    y: groundY,
    scale: 1.15,
    facing: 1,
    time: t,
    ...heroPose,
    bodyColor: '#FFE5B4',
    backColor: '#887B64',
    glowStrength: 10,
    heartGlow: 0.6,
    hasScarf: true,
    scarfGold,
    scarfWind: 1.4,
    alpha: 0.22,
  });
  ctx.restore();

  drawStickman(ctx, {
    x: heroX,
    y: groundY,
    scale: 1.15,
    facing: 1,
    time: t,
    ...heroPose,
    bodyColor: '#FFFBF0',
    backColor: '#999487',
    glowColor: '#FFE4A3',
    glowStrength: 20 + burstU * 18,
    heartGlow: 0.65 + smoothstep(35.0, burstT, t) * 0.55 + pulse(t, burstT, 0.03, 0.9) * 0.6,
    heartColor: '#FFF2B2',
    hasScarf: true,
    scarfGold,
    scarfWind: 1.2 + pulse(t, burstT, 0.04, 1.0) * 1.9,
    scarfLift: pulse(t, burstT, 0.04, 0.9) * 0.65,
    fireAura: easeOutCubic(burstU) * 0.85,
    eyesGlow: smoothstep(burstT - 0.05, burstT + 0.3, t),
  });

  // 5. Crimson Insult-Word Arrows flying inward -> Shattering into Golden-Red A5 Stardust at 36.50s!
  const shieldProgress = invLerp(burstT, burstT + 1.15, t);
  const shieldR = lerp(24, 1250, easeOutExpo(shieldProgress));

  for (const ar of ARROWS) {
    if (t < ar.launchAt) continue;

    // Bullet-time dilation between 35.3s and 36.5s!
    const effTime = t < 35.3 ? t : t < burstT ? 35.3 + (t - 35.3) * 0.14 : 35.3 + (burstT - 35.3) * 0.14 + (t - burstT) * 0.25;
    const flyU = clamp((effTime - ar.launchAt) * ar.speed * 0.42, 0, 0.88);
    const stopX = cx + ar.side * 125;
    const ax = lerp(ar.startX, stopX, easeOutCubic(flyU));
    const ay = lerp(ar.startY, ar.targetY, easeOutCubic(flyU));
    const ang = Math.atan2(ar.targetY - ar.startY, stopX - ar.startX);

    const distToHero = Math.hypot(ax - cx, ay - (groundY - 125));
    const hitByWave = t >= burstT && shieldR >= distToHero;

    if (!hitByWave) {
      // Intact glowing crimson insult-arrow
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      // Arrow shaft / laser trail
      const tg = ctx.createLinearGradient(-130, 0, 45, 0);
      tg.addColorStop(0, 'rgba(208, 32, 42, 0)');
      tg.addColorStop(0.75, 'rgba(255, 58, 68, 0.78)');
      tg.addColorStop(1, '#FFD4D4');
      ctx.strokeStyle = tg;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-130, 0);
      ctx.lineTo(48, 0);
      ctx.stroke();

      // Razor arrowhead
      ctx.fillStyle = '#FF4D5A';
      ctx.beginPath();
      ctx.moveTo(56, 0);
      ctx.lineTo(38, -7);
      ctx.lineTo(38, 7);
      ctx.closePath();
      ctx.fill();

      // Keep insult text upright for instant legibility
      ctx.rotate(-ang);
      ctx.font = `700 ${ar.fontSize}px ${SERIF_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#D0202A';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#FF5C66';
      ctx.fillText(ar.text, 0, -22);
      ctx.restore();
    } else {
      // Shattered into glowing golden-red A5 stardust particles!
      const sDt = clamp((t - burstT - (distToHero / 1250) * 0.25) / 1.35);
      if (sDt > 0 && sDt < 1) {
        const pr = mulberry32(ar.seed);
        const fade = 1 - smoothstep(0.35, 1.0, sDt);
        for (let k = 0; k < 18; k++) {
          const pa = pr() * TAU;
          const pSpd = 60 + pr() * 240;
          const px = ax + Math.cos(pa) * pSpd * easeOutCubic(sDt) + ar.side * 90 * sDt;
          const py = ay + Math.sin(pa) * pSpd * easeOutCubic(sDt) - 60 * sDt;
          const sz = (2.2 + pr() * 3.5) * (1 - sDt * 0.5);
          ctx.fillStyle = mixColor('#FF5A4E', '#FFF2B2', clamp(sDt * 1.4), fade);
          ctx.fillRect(px, py, sz, sz);
        }
      }
    }
  }

  // Stage haze mist (crimson during siege -> warm golden aura post-awakening)
  drawGroundFog(ctx, {
    w,
    groundY,
    time: t,
    color: mixColor('#B81D28', '#FFE099', easeOutCubic(burstU)),
    alpha: 0.14,
    speed: 24,
    height: 155,
    seed: 444,
  });

  // Radiant golden shockwave + anamorphic lens flare + crystal spark burst at 36.50s!
  if (t >= burstT) {
    drawShockwave(ctx, {
      x: cx,
      y: groundY - 125,
      progress: shieldProgress,
      maxR: 1250,
      color: '#FFF1C2',
      width: 28,
      alpha: 0.96,
    });
    drawSparkBurst(ctx, {
      x: cx,
      y: groundY - 125,
      dt: t - burstT,
      dur: 1.1,
      count: 38,
      color: '#FFE599',
      spread: 620,
      gravity: 160,
      seed: 365,
    });
    const flare = pulse(t, burstT, 0.03, 0.55) * 1.15;
    if (flare > 0.02) {
      drawAnamorphicFlare(ctx, { x: cx, y: groundY - 125, intensity: flare, width: 1820, height: 22, color: '#FFE49E' });
    }
  }

  // Floating dust motes inside spotlights (crimson before burst -> golden stardust post-awakening)
  drawAmbientParticles(ctx, {
    w,
    h,
    count: t >= burstT ? 130 : 75,
    time: t,
    vx: t >= burstT ? 22 : -10,
    vy: t >= burstT ? -82 : -22,
    color: t >= burstT ? '#FFE39E' : '#FF5A66',
    alpha: t >= burstT ? easeOutCubic(burstU) * 0.82 : 0.36,
    sizeMin: 1.4,
    sizeMax: 4.2,
    seed: 409,
  });

  if (t >= burstT) {
    drawForegroundBokeh(ctx, {
      w,
      h,
      time: t,
      count: 10,
      color: '#FFE39E',
      alpha: easeOutCubic(burstU) * 0.16,
      vx: 26,
      vy: -38,
      seed: 419,
    });
  }

  ctx.restore();
}
