// Act VI (55.20s - 62.00s): Blazing Comet Charge -> 59.00s Sky-Dome Obsidian Shatter -> O96 Golden Dawn & Lit City!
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
  drawCitySkyline,
  drawForegroundBokeh,
  drawGroundFog,
  drawLightning,
  drawO96FireHalo,
  drawShockwave,
  drawSparkBurst,
  SERIF_FONT,
} from '../vfx/effects.js';

// Precompute obsidian sky-dome glass shards that shatter outward at 59.00s
const SKY_SHARDS = (() => {
  const r = mulberry32(6006);
  const arr = [];
  for (let i = 0; i < 42; i++) {
    const x0 = (i % 7) * (1920 / 6) + (r() - 0.5) * 180;
    const y0 = Math.floor(i / 7) * 135 + 60 + (r() - 0.5) * 70;
    const ang = Math.atan2(y0 - 380, x0 - 960) + (r() - 0.5) * 0.4;
    const spd = 340 + r() * 880;
    const rad = 55 + r() * 95;
    const verts = [];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + r() * 0.35;
      verts.push([Math.cos(a) * rad * (0.65 + r() * 0.45), Math.sin(a) * rad * (0.55 + r() * 0.45)]);
    }
    arr.push({ x0, y0, ang, spd, rotSpd: (r() - 0.5) * 5.2, verts });
  }
  return arr;
})();

export function renderAct6(ctx, t, w, h) {
  const shatterT = 59.00;
  const lt = t - 55.2; // 0 .. 6.8s
  const isImpact = t >= shatterT && t < shatterT + 0.085; // crisp 2-frame B&W impact on sky break!
  const dawnU = easeOutCubic(invLerp(shatterT, 61.2, t));

  // Camera: dynamic heroic chase -> explosive punch at 59.0s -> serene wide pull-back to final summit tableau
  let camZoom = 1.0;
  let camY = 0;
  if (t < shatterT) {
    const u = invLerp(55.2, shatterT, t);
    camZoom = lerp(1.02, 1.22, easeInCubic(u));
    camY = lerp(15, -45, u);
  } else {
    const u = invLerp(shatterT, 62.0, t);
    camZoom = lerp(1.26, 0.94, easeOutCubic(u));
    camY = lerp(-35, 10, easeOutCubic(u));
  }

  const shakeAmp =
    pulse(t, shatterT, 0.02, 0.55) * 46 +
    (t < shatterT ? smoothstep(56.5, shatterT, t) * 6 : 0);
  const shk = cameraShake(t, shakeAmp);

  // 1. Sky Background: Pitch-black storm -> Blazing O96 Golden Dawn Sunrise!
  if (isImpact) {
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, w, h);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, mixColor('#050508', '#1C1410', dawnU));
    sky.addColorStop(0.38, mixColor('#0B0A10', '#4A2612', dawnU));
    sky.addColorStop(0.72, mixColor('#141016', '#B55B22', dawnU));
    sky.addColorStop(1, '#080709');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  ctx.translate(w * 0.5 + shk.x, h * 0.5 + camY + shk.y);
  ctx.rotate(shk.rot);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w * 0.5, -h * 0.5);

  const groundY = 815;
  const sunX = w * 0.5;
  const sunY = 465;

  // 2. O96 Golden Dawn Sunburst Halo + Volumetric God-Rays erupting after 59.00s!
  if (!isImpact && t >= shatterT - 0.1) {
    drawO96FireHalo(ctx, {
      x: sunX,
      y: sunY,
      radius: lerp(140, 390, dawnU),
      intensity: easeOutExpo(invLerp(shatterT - 0.1, shatterT + 0.85, t)),
      time: t,
      seed: 696,
    });

    // Radiant god-rays fanning across the dawn sky
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI + (i / 11) * Math.PI;
      const rayA = dawnU * (0.07 + 0.04 * Math.sin(t * 2.2 + i));
      ctx.fillStyle = rgba('#FFE5A8', rayA);
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX + Math.cos(a - 0.045) * 1500, sunY + Math.sin(a - 0.045) * 1500);
      ctx.lineTo(sunX + Math.cos(a + 0.045) * 1500, sunY + Math.sin(a + 0.045) * 1500);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. City Skyline below — every window lights up in warm gold when dawn breaks!
  if (!isImpact) {
    drawCitySkyline(ctx, {
      w,
      h,
      groundY: groundY + 30,
      scrollX: lt * 24,
      litRatio: lerp(0.05, 0.96, dawnU),
      tint: mixColor('#101016', '#2A1D16', dawnU),
      windowColor: '#FFE08A',
      rimColor: rgba('#FFD98C', 0.1 + dawnU * 0.28),
      alpha: 0.92,
    });
  }

  // 4. Elevated Summit Cliff Platform
  ctx.save();
  ctx.fillStyle = isImpact ? '#09090C' : '#0B090C';
  ctx.beginPath();
  ctx.moveTo(-260, h + 200);
  ctx.lineTo(-260, groundY + 45);
  ctx.lineTo(480, groundY + 12);
  ctx.lineTo(740, groundY - 45);
  ctx.lineTo(1180, groundY - 45);
  ctx.lineTo(1440, groundY + 18);
  ctx.lineTo(w + 260, groundY + 55);
  ctx.lineTo(w + 260, h + 200);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = isImpact ? '#09090C' : rgba('#FFE6A8', 0.55 + dawnU * 0.45);
  ctx.shadowColor = '#FFC857';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-260, groundY + 45);
  ctx.lineTo(480, groundY + 12);
  ctx.lineTo(740, groundY - 45);
  ctx.lineTo(1180, groundY - 45);
  ctx.lineTo(1440, groundY + 18);
  ctx.lineTo(w + 260, groundY + 55);
  ctx.stroke();
  ctx.restore();

  const summitY = groundY - 45;

  // 5. PHASE A (55.20s - 59.00s): Blazing Comet Stickman sprinting & leaping into the Dark Obsidian Sky-Dome!
  if (t < shatterT) {
    const u = invLerp(55.2, shatterT, t);

    // Oppressive obsidian dome sealing the upper sky (cracking as hero approaches!)
    ctx.save();
    ctx.fillStyle = '#07070B';
    ctx.beginPath();
    ctx.moveTo(-200, -150);
    ctx.lineTo(w + 200, -150);
    ctx.lineTo(w + 200, 390);
    ctx.quadraticCurveTo(w * 0.5, 495, -200, 390);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba('#FF9A3C', 0.35 + u * 0.55);
    ctx.shadowColor = '#FF8A2B';
    ctx.shadowBlur = 22;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-200, 390);
    ctx.quadraticCurveTo(w * 0.5, 495, w + 200, 390);
    ctx.stroke();
    ctx.restore();

    // Hero comet trajectory: sprints across cliff (55.2-57.4s), then rockets diagonally upward into dome center (57.4-59.0s)!
    let hx, hy, pose;
    if (t < 57.4) {
      const su = invLerp(55.2, 57.4, t);
      const dist = easeInCubic(su) * 580;
      hx = 240 + dist;
      hy = lerp(groundY + 12, summitY, su);
      pose = stridePose(dist / 28, {
        stride: 46,
        lift: 28,
        lean: 0.44,
        armSwing: 40,
        crouch: 6,
        mode: 'sprint',
      });
    } else {
      const lu = invLerp(57.4, shatterT, t);
      hx = lerp(820, sunX, easeInCubic(lu));
      hy = lerp(summitY, 470, easeInCubic(lu));
      pose = {
        hipY: -86,
        lean: 0.65,
        headTilt: -0.25,
        fFoot: { x: 42, y: -32 },
        bFoot: { x: -58, y: 12 },
        fHand: { x: 74, y: -156 }, // Leading sky-shattering fist!
        bHand: { x: -48, y: -74 },
      };
    }

    // Blazing Tapered Golden Plasma Comet Wake behind hero (soft aerodynamic fire plume!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const tailX = hx - 540;
    const tailY = hy + (t >= 57.4 ? 250 : -55);
    const headWakeX = hx - 6;
    const headWakeY = hy - 96;
    const wakeGrad = ctx.createLinearGradient(tailX, tailY, headWakeX, headWakeY);
    wakeGrad.addColorStop(0, 'rgba(255, 110, 20, 0)');
    wakeGrad.addColorStop(0.45, 'rgba(255, 165, 50, 0.24)');
    wakeGrad.addColorStop(0.85, 'rgba(255, 232, 160, 0.62)');
    wakeGrad.addColorStop(1, 'rgba(255, 252, 235, 0.85)');
    ctx.fillStyle = wakeGrad;
    ctx.shadowColor = '#FF9A3C';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.moveTo(headWakeX, headWakeY - 26);
    ctx.quadraticCurveTo(lerp(headWakeX, tailX, 0.45), lerp(headWakeY, tailY, 0.45) - 34, tailX, tailY);
    ctx.quadraticCurveTo(lerp(headWakeX, tailX, 0.45), lerp(headWakeY, tailY, 0.45) + 34, headWakeX, headWakeY + 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Cracking golden stress veins on the obsidian dome right before 59.00s impact!
    if (t >= 57.6) {
      const preCrack = smoothstep(57.6, shatterT, t);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.92 + (i / 5) * Math.PI * 0.84;
        drawLightning(ctx, {
          x0: sunX,
          y0: 440,
          x1: sunX + Math.cos(a) * (160 + preCrack * 480),
          y1: 440 + Math.sin(a) * (120 + preCrack * 320),
          color: '#FFF4C8',
          glow: '#FF9A3C',
          width: 2.5 + preCrack * 3,
          jitter: 28,
          seed: 580 + i * 17,
          alpha: preCrack * 0.9,
        });
      }
    }

    // Blazing Comet Tail + 5 Luminous Afterimages (inspired by Douyin 《逆风翻盘》!)
    for (let g = 1; g <= 5; g++) {
      const dtG = g * 0.055;
      const gt = Math.max(55.2, t - dtG);
      let gx, gy;
      if (gt < 57.4) {
        const su = invLerp(55.2, 57.4, gt);
        gx = lerp(240, 820, easeInCubic(su));
        gy = lerp(groundY + 12, summitY, su);
      } else {
        const lu = invLerp(57.4, shatterT, gt);
        gx = lerp(820, sunX, easeInCubic(lu));
        gy = lerp(summitY, 470, easeInCubic(lu));
      }
      drawStickman(ctx, {
        x: gx,
        y: gy,
        scale: 1.12,
        facing: 1,
        time: gt,
        ...pose,
        bodyColor: '#FFB84D',
        backColor: '#D96B27',
        glowColor: '#FF8A2B',
        glowStrength: 18,
        heartGlow: 0,
        hasScarf: false,
        alpha: 0.36 * (1 - g / 6),
      });
    }

    drawStickman(ctx, {
      x: hx,
      y: hy,
      scale: 1.12,
      facing: 1,
      time: t,
      ...pose,
      bodyColor: '#FFFDF5',
      backColor: '#C9B58C',
      glowColor: '#FFD670',
      glowStrength: 34,
      heartGlow: 1.2,
      heartColor: '#FFF7D6',
      hasScarf: true,
      scarfGold: 1.0,
      scarfWind: 2.6,
      scarfLift: t >= 57.4 ? -0.55 : 0.25,
      scarfLen: 1.35,
      fireAura: 1.3,
      eyesGlow: 1.0,
    });

    // High-speed diagonal anime/vibe speedlines
    drawAmbientParticles(ctx, {
      w,
      h,
      count: 130,
      time: t,
      vx: -620,
      vy: t >= 57.4 ? 320 : 40,
      color: '#FFD97D',
      alpha: 0.72,
      sizeMin: 1.6,
      sizeMax: 4.0,
      streak: 1.35,
      seed: 610,
    });
  } else {
    // 6. PHASE B (59.00s - 62.00s): Obsidian Sky-Dome Shatters -> Serene Hero Summit Silhouette + Final Epitaph!
    const dt = t - shatterT;

    // Shattering obsidian sky-dome glass shards blasting away
    if (dt < 2.2) {
      const shardA = 1 - smoothstep(0.85, 2.2, dt);
      const su = easeOutCubic(clamp(dt / 2.0));
      for (const sh of SKY_SHARDS) {
        const px = sh.x0 + Math.cos(sh.ang) * sh.spd * su;
        const py = sh.y0 + Math.sin(sh.ang) * sh.spd * su + 190 * dt * dt;
        ctx.save();
        ctx.globalAlpha = shardA;
        ctx.translate(px, py);
        ctx.rotate(sh.rotSpd * dt);
        ctx.fillStyle = isImpact ? '#0A0A0D' : '#121016';
        ctx.strokeStyle = isImpact ? '#0A0A0D' : '#FFD980';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        sh.verts.forEach((v, idx) => (idx === 0 ? ctx.moveTo(v[0], v[1]) : ctx.lineTo(v[0], v[1])));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (isImpact) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        drawLightning(ctx, {
          x0: sunX,
          y0: sunY,
          x1: sunX + Math.cos(a) * 1300,
          y1: sunY + Math.sin(a) * 850,
          color: '#09090D',
          glow: 'rgba(0,0,0,0)',
          width: 8,
          jitter: 58,
          seed: 5900 + i * 23,
        });
      }
    } else {
      drawShockwave(ctx, {
        x: sunX,
        y: sunY,
        progress: clamp(dt / 1.45),
        maxR: 1550,
        color: '#FFF6D6',
        width: 36,
        alpha: 1.0,
      });
      drawSparkBurst(ctx, {
        x: sunX,
        y: sunY,
        dt,
        dur: 1.4,
        count: 52,
        color: '#FFE08A',
        spread: 860,
        gravity: 220,
        seed: 590,
      });
      drawAnamorphicFlare(ctx, {
        x: sunX,
        y: sunY,
        intensity: pulse(t, shatterT + 0.08, 0.02, 0.85) * 1.35 + dawnU * 0.28,
        width: 1920,
        height: 26,
        color: '#FFDC8A',
      });
    }

    // Warm dawn mist rolling across the summit ridge
    if (!isImpact) {
      drawGroundFog(ctx, {
        w,
        groundY: summitY + 25,
        time: t,
        color: '#FFCC75',
        alpha: 0.16 * dawnU,
        speed: 20,
        height: 165,
        seed: 666,
      });
    }

    // Hero standing serenely atop the golden cliff, facing the dawn
    const settle = easeOutExpo(invLerp(0, 0.75, dt));
    drawStickman(ctx, {
      x: sunX,
      y: summitY,
      scale: 1.14,
      facing: 1,
      time: t,
      hipY: lerp(-80, -92, settle),
      lean: lerp(0.14, -0.02, settle),
      headTilt: -0.1,
      fFoot: { x: 24, y: 0 },
      bFoot: { x: -24, y: 0 },
      fHand: { x: 30, y: -82 },
      bHand: { x: -28, y: -84 },
      bodyColor: '#FFFDF7',
      backColor: '#B8AD98',
      glowColor: '#FFE8A6',
      glowStrength: 26,
      heartGlow: 0.95,
      heartColor: '#FFF4C4',
      hasScarf: true,
      scarfGold: 1.0,
      scarfWind: 1.25,
      scarfLift: 0.22,
      scarfLen: 1.2,
      fireAura: 0.55 * (1 - smoothstep(1.2, 2.8, dt) * 0.45),
      inverted: isImpact,
      eyesGlow: 0.85,
    });

    // Refined Final Epitaph cleanly framed above sun core with high contrast (60.0 - 61.99s)
    if (!isImpact && t >= 60.0) {
      const epA = smoothstep(60.0, 60.85, t);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 74px ${SERIF_FONT}`;
      ctx.fillStyle = rgba('#FFFDF4', epA * 0.96);
      ctx.shadowColor = 'rgba(42, 18, 4, 0.85)';
      ctx.shadowBlur = 22;
      ctx.fillText('无 可 阻 挡', sunX, 215);

      ctx.font = `700 32px ${SERIF_FONT}`;
      ctx.fillStyle = rgba('#FFE8B3', epA * 0.94);
      ctx.shadowColor = 'rgba(42, 18, 4, 0.9)';
      ctx.shadowBlur = 16;
      ctx.fillText('成  为  自  己  的  光', sunX, 286);
      ctx.restore();
    }

    // Peaceful upward drifting golden dawn motes + warm foreground cinema bokeh!
    if (!isImpact) {
      drawAmbientParticles(ctx, {
        w,
        h,
        count: 155,
        time: t,
        vx: 18,
        vy: -65,
        color: '#FFF0B8',
        alpha: 0.82,
        sizeMin: 1.6,
        sizeMax: 4.4,
        seed: 620,
      });
      drawForegroundBokeh(ctx, {
        w,
        h,
        time: t,
        count: 14,
        color: '#FFE39E',
        alpha: 0.18 * dawnU,
        vx: 24,
        vy: -32,
        seed: 635,
      });
    }
  }

  ctx.restore();
}
