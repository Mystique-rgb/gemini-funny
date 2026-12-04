// Act II (8.80s - 22.80s): Steep 30° Chained Climb vs Passive Valley Crowd -> Chain Shatter -> Abyss Leap!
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
  drawChainWithPlaque,
  drawCitySkyline,
  drawForegroundBokeh,
  drawGroundFog,
  drawShockwave,
  drawSparkBurst,
  SERIF_FONT,
} from '../vfx/effects.js';

const CHAIN_DEFS = [
  { label: '安逸', breakAt: 18.55, attach: 'bFoot', anchorOff: [-580, 325], labelT: 0.34 },
  { label: '懒惰', breakAt: 18.55, attach: 'fFoot', anchorOff: [-410, 260], labelT: 0.64 },
  { label: '内耗', breakAt: 19.35, attach: 'hip', anchorOff: [-650, 255], labelT: 0.28 },
  { label: '借口', breakAt: 19.35, attach: 'hip', anchorOff: [-470, 175], labelT: 0.62 },
  { label: '怯懦', breakAt: 20.15, attach: 'shoulder', anchorOff: [-620, 125], labelT: 0.32 },
  { label: '拖延', breakAt: 20.15, attach: 'shoulder', anchorOff: [-440, 52], labelT: 0.64 },
];

const CROWD = (() => {
  const r = mulberry32(202);
  const arr = [];
  for (let i = 0; i < 11; i++) {
    arr.push({
      x: 240 + i * 145 + (r() - 0.5) * 45,
      scale: 0.56 + r() * 0.14,
      slouch: r() > 0.35,
      phase: r() * TAU,
      phoneGlow: r() > 0.3,
    });
  }
  return arr;
})();

export function renderAct2(ctx, t, w, h) {
  const lt = t - 8.8; // 0 .. 14.0s
  const surgeStart = 7.2; // t = 16.0s
  const leapStart = 11.95; // t = 20.75s
  const landAt = 13.15; // t = 21.95s

  // Background deep charcoal transitioning from warm embers to dark indigo night
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#07080D');
  bg.addColorStop(0.55, '#101016');
  bg.addColorStop(1, '#08080A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Camera dynamics: wide contrast framing -> dynamic upward tilt & push during chain break & abyss leap
  const surgeU = smoothstep(surgeStart, leapStart, lt);
  const leapU = invLerp(leapStart, landAt, lt);
  const camZoom = lerp(0.96, 1.15, surgeU) - Math.sin(leapU * Math.PI) * 0.1;
  const camX = lerp(40, -140, smoothstep(0, 12.5, lt));
  const camY = lerp(10, -55, smoothstep(6.5, 13.0, lt));

  const shakeAmp =
    pulse(t, 18.55, 0.02, 0.28) * 20 +
    pulse(t, 19.35, 0.02, 0.28) * 22 +
    pulse(t, 20.15, 0.02, 0.35) * 30 +
    pulse(t, 21.95, 0.02, 0.32) * 24;
  const shk = cameraShake(t, shakeAmp);

  ctx.save();
  ctx.translate(w * 0.5 + camX + shk.x, h * 0.5 + camY + shk.y);
  ctx.rotate(shk.rot);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w * 0.5, -h * 0.5);

  // 1. Distant dark city skyline (muted warm windows echoing reference video)
  drawCitySkyline(ctx, {
    w: w + 400,
    h,
    groundY: 880,
    scrollX: lt * 32,
    litRatio: 0.22,
    tint: '#1A1715',
    windowColor: '#C99E5C',
    alpha: 0.65,
  });

  // 2. LOWER CONTRAST LAYER: Valley floor + passive gray stickmen scrolling in dim comfort blue glow
  const valleyY = 885;
  ctx.save();
  ctx.fillStyle = '#09090D';
  ctx.fillRect(-300, valleyY, w + 900, 320);
  ctx.strokeStyle = 'rgba(130, 150, 180, 0.16)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-300, valleyY);
  ctx.lineTo(w + 600, valleyY);
  ctx.stroke();

  // Subtle contrast label in valley background
  if (lt < 9.5) {
    const la = smoothstep(0.4, 1.4, lt) * (1 - smoothstep(7.2, 9.2, lt)) * 0.22;
    ctx.font = `700 42px ${SERIF_FONT}`;
    ctx.fillStyle = rgba('#8FA3BF', la);
    ctx.textAlign = 'left';
    ctx.fillText('沉 沦 · 舒 适 区', 260, valleyY - 125);
  }

  // Passive crowd: hunched/slouched in early Act II, then looking UP in awe after leap!
  const lookUp = smoothstep(leapStart - 0.3, leapStart + 0.6, lt);
  for (const c of CROWD) {
    const cx = c.x - lt * 12;
    // Dim cold phone glow in front of slouched crowd
    if (c.phoneGlow && lookUp < 0.7) {
      const pg = ctx.createRadialGradient(cx + 22, valleyY - 52, 2, cx + 22, valleyY - 52, 42);
      pg.addColorStop(0, rgba('#6DA8FF', 0.22 * (1 - lookUp)));
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(cx + 22, valleyY - 52, 42, 0, TAU);
      ctx.fill();
    }

    drawStickman(ctx, {
      x: cx,
      y: valleyY,
      scale: c.scale,
      facing: 1,
      time: t + c.phase,
      hipY: c.slouch ? lerp(-62, -84, lookUp) : -84,
      lean: c.slouch ? lerp(0.32, -0.14, lookUp) : lerp(0.15, -0.16, lookUp),
      headTilt: lerp(0.42, -0.45, lookUp),
      fFoot: { x: 18, y: 0 },
      bFoot: { x: -16, y: 0 },
      fHand: c.slouch ? { x: lerp(28, 22, lookUp), y: lerp(-58, -88, lookUp) } : { x: 16, y: -74 },
      bHand: c.slouch ? { x: lerp(22, -16, lookUp), y: lerp(-56, -86, lookUp) } : { x: -14, y: -74 },
      bodyColor: '#484C58',
      backColor: '#2E313B',
      glowColor: 'rgba(0,0,0,0)',
      glowStrength: 0,
      heartGlow: 0,
      hasScarf: false,
      alpha: 0.78,
    });
  }
  ctx.restore();

  // 3. UPPER HEROIC LAYER: Steep ascending dark ridge (left -> cliff crest) + Abyss Gap + High Cloud Plateau (right)
  // Slope runs from (x=180, y=770) up to cliff edge (x=1140, y=425)
  const slopeX0 = 140;
  const slopeY0 = 785;
  const crestX = 1150;
  const crestY = 430;
  const slopeAngle = Math.atan2(crestY - slopeY0, crestX - slopeX0); // ~ -19.4° visual dramatic climb

  // Plateau on far right across the chasm
  const platX0 = 1520;
  const platY = 395;

  // Draw steep dark ridge polygon (extended deep below bottom edge for full-bleed 16:9!)
  ctx.save();
  ctx.fillStyle = '#0D0C10';
  ctx.beginPath();
  ctx.moveTo(-280, h + 300);
  ctx.lineTo(-280, slopeY0 + 145);
  ctx.lineTo(slopeX0, slopeY0);
  ctx.lineTo(crestX, crestY);
  ctx.lineTo(crestX + 35, h + 300);
  ctx.closePath();
  ctx.fill();

  // Crisp luminous ridge edge (reference road line upgraded to dramatic incline!)
  ctx.strokeStyle = rgba('#F5E6C8', 0.62);
  ctx.shadowColor = '#FFD27D';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(slopeX0 - 180, slopeY0 + 62);
  ctx.lineTo(crestX, crestY);
  ctx.stroke();

  // Subtle distance tick marks along slope
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(245, 230, 200, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const u = i / 16;
    const tx = lerp(slopeX0, crestX, u);
    const ty = lerp(slopeY0, crestY, u);
    ctx.beginPath();
    ctx.moveTo(tx, ty + 2);
    ctx.lineTo(tx - 10, ty + 20);
    ctx.stroke();
  }

  // Far right cloud plateau across abyss
  ctx.fillStyle = '#0E0E13';
  ctx.beginPath();
  ctx.moveTo(platX0, platY);
  ctx.lineTo(w + 500, platY - 12);
  ctx.lineTo(w + 500, platY + 560);
  ctx.lineTo(platX0 - 25, platY + 560);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = rgba('#FFE7B3', 0.78);
  ctx.shadowColor = '#FFD166';
  ctx.shadowBlur = 14;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(platX0, platY);
  ctx.lineTo(w + 500, platY - 12);
  ctx.stroke();
  ctx.restore();

  // 4. HERO CHOREOGRAPHY:
  // 0..11.95s: Gritty uphill climb from u=0.22 to u=0.98 along slope (accelerates after surgeStart=7.2s)
  // 11.95..13.15s: High-arc mid-air leap from crest to right plateau!
  // 13.15..14.0s: Dynamic power landing & stride forward!
  let heroX, heroY, heroPose, heroFire = 0;
  if (lt < leapStart) {
    const slowPart = invLerp(0, surgeStart, lt) * 0.56;
    const fastPart = easeInCubic(invLerp(surgeStart, leapStart, lt)) * 0.42;
    const slopeU = 0.20 + slowPart + fastPart;
    heroX = lerp(slopeX0, crestX - 18, slopeU);
    heroY = lerp(slopeY0, crestY + 6, slopeU);

    const isSurging = lt >= surgeStart;
    // Lock phase to exact uphill distance traveled along the ridge (zero slipping!)
    const distUp = Math.hypot(heroX - slopeX0, heroY - slopeY0);
    const phase = distUp / (isSurging ? 26 : 22);
    heroPose = stridePose(phase, {
      stride: isSurging ? 42 : 31,
      lift: isSurging ? 24 : 16,
      lean: isSurging ? 0.36 : 0.46, // authentic uphill torso lean into chains
      armSwing: isSurging ? 38 : 24,
      crouch: isSurging ? 4 : 8,
      groundSlope: slopeAngle, // keeps BOTH feet flush on the 20° uphill rock!
      mode: isSurging ? 'sprint' : 'climb',
    });
    heroFire = smoothstep(18.4, 20.5, t) * 0.55;
  } else if (lt < landAt) {
    // Soaring leap across the chasm!
    const u = invLerp(leapStart, landAt, lt);
    heroX = lerp(crestX - 10, platX0 + 135, u);
    const arcY = Math.sin(u * Math.PI) * 235;
    heroY = lerp(crestY, platY, u) - arcY;
    heroPose = {
      hipY: -86,
      lean: lerp(0.55, 0.22, u),
      headTilt: -0.1,
      fFoot: { x: 46, y: -28 },
      bFoot: { x: -48, y: -12 },
      fHand: { x: 54, y: -125 },
      bHand: { x: -42, y: -92 },
    };
    heroFire = 0.72;

    // Motion-blur luminous afterimages during the leap!
    for (let g = 1; g <= 4; g++) {
      const gu = Math.max(0, u - g * 0.065);
      const gx = lerp(crestX - 10, platX0 + 135, gu);
      const gy = lerp(crestY, platY, gu) - Math.sin(gu * Math.PI) * 235;
      drawStickman(ctx, {
        x: gx,
        y: gy,
        scale: 1.05,
        facing: 1,
        time: t - g * 0.06,
        ...heroPose,
        bodyColor: '#FFD68A',
        backColor: '#C89B54',
        glowStrength: 10,
        heartGlow: 0,
        hasScarf: false,
        alpha: 0.28 * (1 - g / 5),
      });
    }
  } else {
    // Power landing & heroic stride on the plateau
    const u = invLerp(landAt, 14.0, lt);
    heroX = platX0 + 135 + u * 150;
    heroY = platY;
    const landCrouch = (1 - easeOutCubic(invLerp(0, 0.35, u))) * 24;
    const wp = stridePose((u * 150) / 24, {
      stride: 34,
      lift: 16,
      lean: 0.16,
      armSwing: 26,
      crouch: landCrouch,
      mode: 'walk',
    });
    heroPose = wp;
    heroFire = 0.45 * (1 - u * 0.4);
  }

  // Draw hero & get world-space anchors for chains
  const anchors = drawStickman(ctx, {
    x: heroX,
    y: heroY,
    scale: 1.06,
    facing: 1,
    time: t,
    ...heroPose,
    glowColor: '#FFE1A3',
    glowStrength: 18 + heroFire * 14,
    heartGlow: 0.4 + smoothstep(16.0, 20.5, t) * 0.55,
    hasScarf: true,
    scarfGold: 0.22 + smoothstep(18.5, 21.5, t) * 0.38,
    scarfWind: 1.3 + smoothstep(16.0, 21.0, t) * 1.4,
    scarfLift: lt >= leapStart && lt < landAt ? -0.35 : 0.15,
    fireAura: heroFire,
    eyesGlow: smoothstep(16.5, 20.0, t),
  });

  // 5. Six Crimson Chains + Reference-style Tag Plaques (two-pass: all links first, then all plaques cleanly on top!)
  for (const pass of ['links', 'plaque']) {
    CHAIN_DEFS.forEach((cd, idx) => {
      const pt = anchors[cd.attach] || anchors.hip;
      const tension = smoothstep(cd.breakAt - 2.2, cd.breakAt, t);
      const broken = t >= cd.breakAt ? clamp((t - cd.breakAt) / 1.15) : 0;

      const ax = Math.min(heroX - 110, heroX + cd.anchorOff[0]);
      const ay = heroY + cd.anchorOff[1];

      if (broken < 0.99) {
        drawChainWithPlaque(ctx, {
          x0: ax,
          y0: ay,
          x1: pt.x,
          y1: pt.y,
          sag: 12,
          label: cd.label,
          labelT: cd.labelT,
          tension,
          broken,
          time: t,
          seed: idx + 21,
          layer: pass,
        });
      }

      if (pass === 'plaque' && t >= cd.breakAt && t < cd.breakAt + 0.85) {
        const sx = lerp(ax, pt.x, 0.8);
        const sy = lerp(ay, pt.y, 0.8);
        drawShockwave(ctx, {
          x: sx,
          y: sy,
          progress: clamp((t - cd.breakAt) / 0.65),
          maxR: 210,
          color: '#FF9A4D',
          width: 11,
          alpha: 0.88,
        });
        drawSparkBurst(ctx, {
          x: sx,
          y: sy,
          dt: t - cd.breakAt,
          dur: 0.85,
          count: 26,
          color: '#FFD270',
          spread: 460,
          gravity: 540,
          seed: 220 + idx * 17,
        });
      }
    });
  }

  // Valley mist separating passive crowd from heroic slope + anamorphic flare on chain snap climax
  drawGroundFog(ctx, {
    w,
    groundY: valleyY,
    time: t,
    color: '#6C84AD',
    alpha: 0.13,
    speed: 22,
    height: 150,
    seed: 222,
  });

  const snapFlare =
    pulse(t, 18.55, 0.02, 0.25) * 0.65 +
    pulse(t, 19.35, 0.02, 0.25) * 0.75 +
    pulse(t, 20.15, 0.02, 0.35) * 0.95;
  if (snapFlare > 0.02) {
    drawAnamorphicFlare(ctx, { x: heroX, y: heroY - 95, intensity: snapFlare, width: 1450, height: 15, color: '#FFB85C' });
  }

  // Landing shockwave + dust sparks on right plateau
  if (lt >= landAt && lt < landAt + 0.85) {
    drawShockwave(ctx, {
      x: platX0 + 135,
      y: platY,
      progress: (lt - landAt) / 0.85,
      maxR: 290,
      color: '#FFE099',
      width: 14,
      alpha: 0.85,
    });
    drawSparkBurst(ctx, {
      x: platX0 + 135,
      y: platY,
      dt: lt - landAt,
      dur: 0.75,
      count: 22,
      color: '#FFE19C',
      spread: 360,
      gravity: 480,
      seed: 299,
    });
  }

  // Wind sparks & foreground out-of-focus embers
  drawAmbientParticles(ctx, {
    w,
    h,
    count: 95,
    time: t,
    vx: -140,
    vy: -42,
    color: '#FFC46B',
    alpha: 0.58,
    sizeMin: 1.4,
    sizeMax: 3.6,
    streak: 0.45,
    seed: 204,
  });

  drawForegroundBokeh(ctx, {
    w,
    h,
    time: t,
    count: 9,
    color: '#FFB866',
    alpha: 0.12,
    vx: -75,
    vy: -20,
    seed: 245,
  });

  ctx.restore();
}
