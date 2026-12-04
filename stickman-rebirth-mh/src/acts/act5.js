// Act V (41.40s - 55.20s): 100 Crushing Falls -> Anti-Gravity Molten Cracks & 101 Forge -> 53.00s Nuclear Impact Stand-Up!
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
import { drawStickman } from '../entities/stickman.js';
import {
  drawAmbientParticles,
  drawAnamorphicFlare,
  drawForegroundBokeh,
  drawGroundFog,
  drawLightning,
  drawShockwave,
  drawSparkBurst,
  SERIF_FONT,
} from '../vfx/effects.js';

const FLOOR_CRACKS = (() => {
  const r = mulberry32(505);
  const arr = [];
  for (let i = 0; i < 16; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    const pts = [[0, 0]];
    let cx = (r() - 0.5) * 40;
    let cy = 0;
    for (let k = 1; k <= 5; k++) {
      cx += dir * (45 + r() * 75);
      cy += 14 + r() * 26;
      pts.push([cx, cy]);
    }
    arr.push(pts);
  }
  return arr;
})();

const LEV_ROCKS = (() => {
  const r = mulberry32(5101);
  const arr = [];
  for (let i = 0; i < 34; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = 960 + side * (75 + r() * 680);
    const sz = 7 + r() * 20;
    arr.push({
      x,
      sz,
      liftSpeed: 42 + r() * 115,
      rotSpd: (r() - 0.5) * 2.5,
      phase: r() * TAU,
      hot: r() > 0.45,
    });
  }
  return arr;
})();

// Fall beat sequence: rapid-cut escalation 01 -> 14 -> 39 -> 73 -> 99 -> 100
const FALL_BEATS = [
  { t: 41.55, num: '01', hitDir: -1 },
  { t: 42.20, num: '14', hitDir: 1 },
  { t: 42.90, num: '39', hitDir: -1 },
  { t: 43.65, num: '73', hitDir: 1 },
  { t: 44.45, num: '99', hitDir: -1 },
  { t: 45.50, num: '100', hitDir: 0 },
];

export function renderAct5(ctx, t, w, h) {
  const forge101T = 50.00;
  const standT = 53.00;
  const cx = w * 0.5;
  const groundY = 785;

  const isImpact = t >= standT && t < standT + 0.105; // 3-frame razor B&W Impact Frame on "站起来"!

  // Determine current colossal counter string & color
  let counterStr = '01';
  let lastFallT = 41.55;
  for (const fb of FALL_BEATS) {
    if (t >= fb.t) {
      counterStr = fb.num;
      lastFallT = fb.t;
    }
  }
  const is101 = t >= forge101T;
  if (is101) counterStr = '101';

  // Camera framing: slams on each fall -> tight claustrophobic push-in on kneeling hero -> explosive wide reveal on 53.00s!
  let camZoom = 1.0;
  let camY = 0;
  if (t < 46.2) {
    const slamBounce = pulse(t, lastFallT, 0.02, 0.25) * 0.09;
    camZoom = 1.02 + slamBounce;
    camY = 12;
  } else if (t < standT) {
    const pushU = smoothstep(46.2, 52.8, t);
    camZoom = lerp(1.04, 1.38, pushU) + pulse(t, forge101T, 0.02, 0.3) * 0.08;
    camY = lerp(12, -38, pushU);
  } else {
    const standU = invLerp(standT, 55.2, t);
    camZoom = lerp(1.36, 0.96, easeOutExpo(standU));
    camY = lerp(-30, 8, easeOutCubic(standU));
  }

  let shakeAmp =
    pulse(t, 42.20, 0.02, 0.22) * 18 +
    pulse(t, 43.65, 0.02, 0.24) * 22 +
    pulse(t, 44.45, 0.02, 0.24) * 24 +
    pulse(t, 45.50, 0.02, 0.38) * 34 +
    pulse(t, forge101T, 0.02, 0.35) * 30 +
    pulse(t, standT, 0.02, 0.6) * 52;

  // Heartbeat tremor during 46.2 - 52.0s
  if (t >= 46.2 && t < 51.8) {
    shakeAmp += (pulse(t, 46.5, 0.02, 0.14) + pulse(t, 47.55, 0.02, 0.14) + pulse(t, 48.55, 0.02, 0.14)) * 7;
  }
  const shk = cameraShake(t, shakeAmp);

  // Background fill
  if (isImpact) {
    ctx.fillStyle = '#FAF8F0';
    ctx.fillRect(0, 0, w, h);
  } else {
    const moltenRatio = smoothstep(47.2, 53.6, t);
    const hushDim = t >= 51.8 && t < standT ? smoothstep(51.8, 52.7, t) * 0.45 : 0;
    const bg = ctx.createRadialGradient(cx, groundY - 120, 40, cx, groundY - 120, w * 0.72);
    bg.addColorStop(0, mixColor('#1A090B', '#33220E', moltenRatio));
    bg.addColorStop(0.55, mixColor('#0A0608', '#150E09', moltenRatio));
    bg.addColorStop(1, '#040406');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (hushDim > 0.01) {
      ctx.fillStyle = `rgba(0,0,0,${hushDim.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  ctx.save();
  ctx.translate(w * 0.5 + shk.x, h * 0.5 + camY + shk.y);
  ctx.rotate(shk.rot);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w * 0.5, -h * 0.5);

  // 1. COLOSSAL BACKGROUND COUNTER ("01..100" crimson -> shatters into blazing platinum "101" at 50.00s!)
  if (!isImpact) {
    const slamScale = is101
      ? lerp(1.32, 1.04, easeOutExpo(invLerp(forge101T, forge101T + 0.7, t)))
      : lerp(1.18, 1.0, easeOutExpo(invLerp(lastFallT, lastFallT + 0.35, t)));
    const numAlpha = is101
      ? 0.44 + pulse(t, forge101T, 0.02, 0.5) * 0.4 + pulse(t, standT, 0.02, 0.6) * 0.35
      : 0.24 + pulse(t, lastFallT, 0.02, 0.3) * 0.28;

    ctx.save();
    ctx.translate(cx, 415);
    ctx.scale(slamScale, slamScale);
    ctx.font = `900 ${is101 ? 320 : 300}px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = is101 ? rgba('#FFF3CC', numAlpha) : rgba('#D0202A', numAlpha);
    ctx.shadowColor = is101 ? '#FFB833' : '#FF2430';
    ctx.shadowBlur = is101 ? 58 : 34;
    ctx.fillText(counterStr, 0, 0);

    // Subtle label above counter ("第" ... "次") — safely below top letterbox even at max zoom
    ctx.font = `700 34px ${SERIF_FONT}`;
    ctx.fillStyle = is101 ? rgba('#FFE6A8', numAlpha * 0.92) : rgba('#E05058', numAlpha * 0.85);
    ctx.fillText(is101 ? '第  一  百  零  一  次' : '跌  倒  计  数', 0, -162);
    ctx.restore();
  }

  // 2. Towering Platinum-Gold Pillar of Light blasting skyward on 53.00s "然后，站起来"!
  if (t >= standT) {
    const pU = easeOutExpo(invLerp(standT, standT + 0.55, t));
    const pillarW = lerp(420, 290, invLerp(standT, 55.2, t)) * pU;
    ctx.save();
    if (isImpact) {
      ctx.fillStyle = '#09090D';
      ctx.fillRect(cx - pillarW * 0.45, -100, pillarW * 0.9, groundY + 120);
    } else {
      const pg = ctx.createLinearGradient(cx - pillarW, 0, cx + pillarW, 0);
      pg.addColorStop(0, 'rgba(255, 200, 90, 0)');
      pg.addColorStop(0.28, 'rgba(255, 196, 86, 0.32)');
      pg.addColorStop(0.5, 'rgba(255, 250, 232, 0.78)');
      pg.addColorStop(0.72, 'rgba(255, 196, 86, 0.32)');
      pg.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = pg;
      ctx.fillRect(cx - pillarW, -150, pillarW * 2, groundY + 160);
    }
    ctx.restore();
  }

  // 3. Crushing Crimson Lightning Strikes during the 100 Falls (41.55 - 45.8s)
  if (t < 46.2) {
    for (let i = 0; i < FALL_BEATS.length; i++) {
      const fb = FALL_BEATS[i];
      if (t >= fb.t && t < fb.t + 0.34) {
        const a = 1 - (t - fb.t) / 0.34;
        drawLightning(ctx, {
          x0: cx + fb.hitDir * 140,
          y0: -140,
          x1: cx,
          y1: groundY - 40,
          color: '#FFE0E0',
          glow: '#FF2A36',
          width: 6.5,
          jitter: 48,
          seed: 500 + i * 37,
          alpha: a,
        });
        drawShockwave(ctx, {
          x: cx,
          y: groundY,
          progress: (t - fb.t) / 0.42,
          maxR: 380 + i * 55,
          color: '#E63946',
          width: 14,
          alpha: 0.75,
        });
      }
    }
  }

  // 4. Cracked Ground Plane -> Flooding with Incandescent Molten Gold (47.0 - 55.2s)!
  const crackProgress = smoothstep(41.6, 45.8, t);
  const moltenGlow = smoothstep(46.8, 51.0, t);

  ctx.save();
  ctx.fillStyle = isImpact ? '#0A0A0D' : '#0A090C';
  ctx.fillRect(-350, groundY, w + 700, 420);

  // Horizon line
  ctx.strokeStyle = isImpact
    ? '#0A0A0D'
    : mixColor('#B82930', '#FFE6A3', moltenGlow, 0.78);
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-350, groundY);
  ctx.lineTo(w + 350, groundY);
  ctx.stroke();

  // Jagged crater cracks beneath hero
  for (let i = 0; i < FLOOR_CRACKS.length; i++) {
    const pts = FLOOR_CRACKS[i];
    if (i / FLOOR_CRACKS.length > crackProgress) continue;
    ctx.strokeStyle = isImpact
      ? '#FAF8F0'
      : mixColor('#7A1C22', '#FFD670', moltenGlow);
    ctx.shadowColor = isImpact ? 'rgba(0,0,0,0)' : mixColor('#D0202A', '#FF9A3C', moltenGlow);
    ctx.shadowBlur = 8 + moltenGlow * 22;
    ctx.lineWidth = 2.0 + moltenGlow * 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + pts[0][0], groundY + pts[0][1]);
    for (let k = 1; k < pts.length; k++) {
      ctx.lineTo(cx + pts[k][0], groundY + pts[k][1]);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 5. Anti-Gravity Levitating Debris Rocks (47.5 - 55.2s)
  if (t >= 47.4) {
    const levDt = t - 47.4;
    const blastBoost = t >= standT ? easeOutExpo(invLerp(standT, standT + 0.9, t)) * 340 : 0;
    for (const rk of LEV_ROCKS) {
      const py = groundY - rk.liftSpeed * Math.pow(levDt, 1.15) - blastBoost;
      if (py < -80) continue;
      const px = rk.x + (t >= standT ? Math.sign(rk.x - cx) * blastBoost * 0.45 : Math.sin(t * 2 + rk.phase) * 8);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * rk.rotSpd + rk.phase);
      ctx.fillStyle = isImpact ? '#0A0A0D' : '#19161D';
      ctx.strokeStyle = isImpact ? '#0A0A0D' : (rk.hot ? '#FFB347' : '#5E5566');
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-rk.sz, -rk.sz * 0.4);
      ctx.lineTo(0, -rk.sz);
      ctx.lineTo(rk.sz * 0.9, -rk.sz * 0.2);
      ctx.lineTo(rk.sz * 0.5, rk.sz * 0.8);
      ctx.lineTo(-rk.sz * 0.7, rk.sz * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. HERO CHOREOGRAPHY:
  // 41.40 - 46.20s: Slammed down repeatedly, trying to push back up between impacts, ending battered on one knee at 45.50s
  // 46.20 - 52.99s: Straining on battered knee, trembling with determination, head slowly lifting as golden fire gathers
  // 53.00 - 55.20s: EXPLOSIVE HEROIC STAND-UP! Straight spine, head held high, golden scarf surging skyward!
  let heroPose;
  let heroY = groundY;
  let heroX = cx;

  if (t < 46.2) {
    const dtFall = t - lastFallT;
    const slamDown = easeOutExpo(invLerp(0, 0.16, dtFall));
    const staggerBack = smoothstep(0.25, 0.72, dtFall) * (t < 45.5 ? 1 : 0);
    const crouchDepth = lerp(38, 0, staggerBack) * slamDown;
    heroPose = {
      hipY: -82 + crouchDepth,
      lean: lerp(0.18, 0.72, slamDown * (1 - staggerBack * 0.5)),
      headTilt: lerp(0.1, 0.45, slamDown * (1 - staggerBack * 0.4)),
      fFoot: { x: 34, y: 0 },
      bFoot: { x: -34, y: 0 },
      fHand: { x: 46, y: lerp(-78, -4, slamDown * (1 - staggerBack * 0.6)) },
      bHand: { x: -24, y: lerp(-80, -14, slamDown * (1 - staggerBack * 0.6)) },
    };
  } else if (t < standT) {
    // Straining one-knee brace -> slowly lifting head & clenching fist before the explosion
    const liftHead = smoothstep(48.0, 52.2, t);
    const tremble = Math.sin(t * 48) * (1 - liftHead * 0.6) * 2.2;
    heroX = cx + tremble;
    heroPose = {
      hipY: lerp(-42, -56, liftHead),
      lean: lerp(0.68, 0.36, liftHead),
      headTilt: lerp(0.42, -0.18, liftHead),
      fFoot: { x: 34, y: 0 },
      bFoot: { x: -38, y: -4 },
      fHand: { x: lerp(58, 54, liftHead), y: lerp(-2, -6, liftHead) },
      bHand: { x: lerp(-28, -38, liftHead), y: lerp(-58, -70, liftHead) },
    };
  } else {
    // 53.00s: EXPLOSIVE HEROIC STAND-UP!
    const su = easeOutExpo(invLerp(standT, standT + 0.48, t));
    heroPose = {
      hipY: lerp(-56, -94, su),
      lean: lerp(0.36, -0.05, su),
      headTilt: lerp(-0.18, -0.12, su),
      fFoot: { x: lerp(38, 28, su), y: 0 },
      bFoot: { x: lerp(-36, -28, su), y: 0 },
      fHand: { x: lerp(42, 48, su), y: lerp(-16, -86, su) },
      bHand: { x: lerp(-32, -46, su), y: lerp(-62, -88, su) },
    };
  }

  drawStickman(ctx, {
    x: heroX,
    y: heroY,
    scale: 1.24,
    facing: 1,
    time: t,
    ...heroPose,
    bodyColor: '#FFFDF5',
    backColor: '#999384',
    glowColor: '#FFE59E',
    glowStrength: 20 + smoothstep(49.5, 53.5, t) * 24,
    heartGlow: 0.55 + smoothstep(47.0, 52.8, t) * 0.75 + pulse(t, standT, 0.02, 0.9) * 0.8,
    heartColor: '#FFF4C4',
    hasScarf: true,
    scarfGold: 1.0, // Pure golden scarf earned in Act IV!
    scarfWind: 1.15 + smoothstep(49.5, 53.5, t) * 1.4,
    scarfLift: smoothstep(48.5, 53.5, t) * 0.95, // Surging upward with rising energy!
    fireAura: smoothstep(50.0, 53.4, t) * 1.1,
    inverted: isImpact,
    eyesGlow: smoothstep(49.2, 50.4, t),
  });

  // 7. Rising golden energy ribbons spiraling around hero during 48.2 - 53.0s charge-up!
  if (!isImpact && t >= 48.2 && t < standT + 1.2) {
    const spiralA = smoothstep(48.2, 49.8, t) * (1 - smoothstep(standT + 0.3, standT + 1.2, t));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < 3; s++) {
      ctx.strokeStyle = rgba(s === 0 ? '#FFF6D6' : '#FFB84D', spiralA * (0.55 - s * 0.12));
      ctx.shadowColor = '#FF9F3D';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 3.2 - s * 0.6;
      ctx.beginPath();
      for (let k = 0; k <= 28; k++) {
        const u = k / 28;
        const ang = u * TAU * 1.8 - t * 6.5 + s * (TAU / 3);
        const rad = lerp(175, 42, u) * (1 - smoothstep(51.8, standT, t) * 0.45);
        const sx = cx + Math.cos(ang) * rad;
        const sy = groundY - u * 380 + Math.sin(ang) * 24;
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Molten steam & dust mist rising along cracked earth
  if (!isImpact) {
    drawGroundFog(ctx, {
      w,
      groundY,
      time: t,
      color: mixColor('#A82028', '#FFB852', moltenGlow),
      alpha: 0.15,
      speed: 22,
      height: 150,
      seed: 515,
    });
  }

  // 8. 50.00s & 53.00s Shockwaves + Anamorphic Cinema Flares + Screen-Splitting Lightning!
  if (t >= forge101T && t < forge101T + 1.1 && !isImpact) {
    drawShockwave(ctx, {
      x: cx,
      y: 415,
      progress: (t - forge101T) / 1.1,
      maxR: 980,
      color: '#FFE194',
      width: 24,
      alpha: 0.92,
    });
    drawAnamorphicFlare(ctx, {
      x: cx,
      y: 415,
      intensity: pulse(t, forge101T, 0.02, 0.45),
      width: 1700,
      height: 20,
      color: '#FFD478',
    });
  }
  if (t >= standT) {
    if (isImpact) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.15;
        drawLightning(ctx, {
          x0: cx,
          y0: groundY - 110,
          x1: cx + Math.cos(a) * 1200,
          y1: groundY - 110 + Math.sin(a) * 760,
          color: '#0A0A0D',
          glow: 'rgba(0,0,0,0)',
          width: 8,
          jitter: 62,
          seed: 5300 + i * 29,
        });
      }
    } else {
      drawShockwave(ctx, {
        x: cx,
        y: groundY - 110,
        progress: clamp((t - standT) / 1.35),
        maxR: 1380,
        color: '#FFF4CC',
        width: 34,
        alpha: 1.0,
      });
      drawSparkBurst(ctx, {
        x: cx,
        y: groundY - 80,
        dt: t - standT,
        dur: 1.2,
        count: 48,
        color: '#FFE499',
        spread: 740,
        gravity: 340,
        seed: 530,
      });
      drawAnamorphicFlare(ctx, {
        x: cx,
        y: groundY - 115,
        intensity: pulse(t, standT + 0.10, 0.02, 0.65) * 1.25,
        width: 1920,
        height: 26,
        color: '#FFE296',
      });
      if (t < standT + 0.55) {
        const la = 1 - (t - standT) / 0.55;
        drawLightning(ctx, { x0: cx - 40, y0: groundY, x1: cx - 320, y1: -140, color: '#FFFDF2', glow: '#FFC847', width: 5, jitter: 55, seed: 531, alpha: la });
        drawLightning(ctx, { x0: cx + 40, y0: groundY, x1: cx + 340, y1: -140, color: '#FFFDF2', glow: '#FFC847', width: 5, jitter: 55, seed: 532, alpha: la });
      }
    }
  }

  // Rising golden sparks accelerating upward + foreground bokeh
  if (!isImpact) {
    drawAmbientParticles(ctx, {
      w,
      h,
      count: t >= standT ? 175 : 95,
      time: t,
      vx: 10,
      vy: t >= standT ? -240 : -75,
      color: t < forge101T ? '#FF6B5A' : '#FFE08A',
      alpha: 0.76,
      sizeMin: 1.5,
      sizeMax: 4.5,
      streak: t >= standT ? 0.65 : 0,
      seed: 555,
    });
    drawForegroundBokeh(ctx, {
      w,
      h,
      time: t,
      count: 10,
      color: t < forge101T ? '#E63946' : '#FFD882',
      alpha: 0.14,
      vx: 14,
      vy: -65,
      seed: 565,
    });
  }

  ctx.restore();
}
