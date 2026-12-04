// Act I (0.00s - 8.80s): Golden 5s Hook — Dark Chained Cocoon -> 3.10s Impact Shatter -> 4.90s O96 Phoenix Rebirth.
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
  drawForegroundBokeh,
  drawGroundFog,
  drawLightning,
  drawO96FireHalo,
  drawParticleText,
  drawShockwave,
  drawSparkBurst,
  SERIF_FONT,
} from '../vfx/effects.js';

// Precompute deterministic cocoon shell polygons & shards
const SHARDS = (() => {
  const r = mulberry32(1001);
  const arr = [];
  for (let i = 0; i < 38; i++) {
    const ang = (i / 38) * TAU + (r() - 0.5) * 0.25;
    const spd = 280 + r() * 980;
    const rad = 18 + r() * 44;
    const sides = 4 + Math.floor(r() * 3);
    const verts = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * TAU + r() * 0.4;
      const rr = rad * (0.55 + r() * 0.55);
      verts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    arr.push({
      ang,
      spd,
      vyBoost: -180 - r() * 320,
      rotSpd: (r() - 0.5) * 11,
      hotEdge: r() > 0.35,
      verts,
    });
  }
  return arr;
})();

const CRACKS = (() => {
  const r = mulberry32(310);
  const lines = [];
  for (let i = 0; i < 14; i++) {
    const startAng = (i / 14) * TAU + (r() - 0.5) * 0.3;
    const pts = [[0, 0]];
    let cx = 0;
    let cy = 0;
    for (let k = 1; k <= 6; k++) {
      const a = startAng + (r() - 0.5) * 0.7;
      const step = 18 + r() * 24;
      cx += Math.cos(a) * step * 0.78;
      cy += Math.sin(a) * step * 1.15;
      pts.push([cx, cy]);
    }
    lines.push({ pts, revealAt: 0.12 + (i / 14) * 2.1 });
  }
  return lines;
})();

export function renderAct1(ctx, t, w, h) {
  const shatterT = 3.10;
  const phoenixT = 4.90;
  const isImpact = t >= shatterT && t < shatterT + 0.095; // crisp 3-frame B&W impact flash!

  // Camera zoom & kinetic shake
  let camZoom = 1.0;
  let camY = 0;
  if (t < shatterT) {
    camZoom = lerp(0.96, 1.32, easeInCubic(t / shatterT));
    camY = lerp(20, -25, t / shatterT);
  } else if (t < phoenixT) {
    const u = invLerp(shatterT, phoenixT, t);
    camZoom = lerp(1.42, 1.04, easeOutExpo(u));
    camY = lerp(-35, 10, easeOutCubic(u));
  } else {
    const u = invLerp(phoenixT, 8.8, t);
    camZoom = lerp(1.14, 0.98, easeOutCubic(u));
    camY = lerp(-10, 15, u);
  }

  const shakeAmp =
    pulse(t, 0.25, 0.03, 0.2) * 8 +
    pulse(t, 1.70, 0.04, 0.28) * 16 +
    pulse(t, 2.65, 0.04, 0.3) * 14 +
    pulse(t, shatterT, 0.02, 0.45) * 42 +
    pulse(t, phoenixT, 0.03, 0.4) * 26;
  const shk = cameraShake(t, shakeAmp);

  // Background fill (pitch black void -> warm molten dark glow after shatter)
  if (isImpact) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fillRect(0, 0, w, h);
  } else {
    const heat = smoothstep(2.4, 3.6, t) * (1 - 0.35 * smoothstep(6.5, 8.8, t));
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.52, 40, w * 0.5, h * 0.52, w * 0.72);
    bg.addColorStop(0, mixColor('#100F14', '#2E160B', heat));
    bg.addColorStop(0.55, mixColor('#08080B', '#140B09', heat));
    bg.addColorStop(1, '#050507');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  ctx.translate(w * 0.5 + shk.x, h * 0.5 + camY + shk.y);
  ctx.rotate(shk.rot);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w * 0.5, -h * 0.5);

  const groundY = 775;
  const cx = w * 0.5;
  const cocoonY = 585;

  // 1. Background giant spatial monolith typography: 「蜕变」 (trembles right after shatter) & 「涅槃」 (A5 particle burst)
  if (!isImpact) {
    if (t >= shatterT && t < 5.6) {
      const u = invLerp(shatterT, 5.4, t);
      const a = smoothstep(0.0, 0.14, u) * (1 - smoothstep(0.65, 1.0, u)) * 0.28;
      const sc = lerp(1.22, 1.0, easeOutExpo(u));
      ctx.save();
      ctx.translate(cx, 370);
      ctx.scale(sc, sc);
      ctx.font = `900 280px ${SERIF_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rgba('#FFD27D', a);
      ctx.shadowColor = '#FF7B29';
      ctx.shadowBlur = 45;
      ctx.fillText('蜕 变', 0, 0);
      ctx.restore();
    }

    if (t >= phoenixT - 0.2) {
      const u = invLerp(phoenixT - 0.1, 8.5, t);
      const scatter = smoothstep(0.32, 0.96, u);
      const a = smoothstep(0.0, 0.12, u) * 0.65;
      drawParticleText(ctx, {
        text: '涅 槃',
        x: cx,
        y: 355,
        fontSize: 230,
        scatter,
        colorA: '#FFF3D1',
        colorB: '#FF6B2B',
        alpha: a,
        time: t,
      });
    }
  }

  // 2. O96 Phoenix Fire Halo & Sweeping Fire Wings behind hero (4.80s - 8.80s)
  if (!isImpact && t >= phoenixT - 0.25) {
    const pU = invLerp(phoenixT - 0.25, phoenixT + 0.85, t);
    const fadeOut = 1 - smoothstep(7.2, 8.8, t) * 0.6;
    const haloIntensity = easeOutExpo(pU) * fadeOut;
    drawO96FireHalo(ctx, {
      x: cx + lerp(0, 140, smoothstep(6.2, 8.8, t)),
      y: groundY - 120,
      radius: lerp(70, 235, easeOutExpo(pU)),
      intensity: haloIntensity * 0.95,
      time: t,
      seed: 96,
    });

    // Sweeping symbolic phoenix wing arcs
    const wingOpen = easeOutExpo(invLerp(phoenixT, phoenixT + 1.1, t));
    const wingAlpha = wingOpen * (1 - smoothstep(6.6, 8.4, t)) * 0.72;
    if (wingAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const dir of [-1, 1]) {
        for (let f = 0; f < 5; f++) {
          const span = (220 + f * 75) * wingOpen;
          const lift = (110 + f * 48) * wingOpen;
          const wave = Math.sin(t * 4.5 + f * 0.7) * 14;
          ctx.strokeStyle = rgba(f < 2 ? '#FFF3CC' : '#FF8633', wingAlpha * (1 - f * 0.15));
          ctx.shadowColor = '#FF6A1A';
          ctx.shadowBlur = 22;
          ctx.lineWidth = Math.max(2, 9 - f * 1.4);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + dir * 18, groundY - 125);
          ctx.quadraticCurveTo(
            cx + dir * span * 0.55,
            groundY - 140 - lift * 0.85 + wave,
            cx + dir * span,
            groundY - 115 - lift * (0.45 + f * 0.08) - wave
          );
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // 3. Dark cliff ledge & ground line (reference-faithful crisp horizon with cracked rim)
  ctx.save();
  ctx.fillStyle = isImpact ? '#0A0A0D' : '#0B0A0D';
  ctx.beginPath();
  ctx.moveTo(-200, h + 200);
  ctx.lineTo(-200, groundY + 12);
  ctx.lineTo(360, groundY + 4);
  ctx.lineTo(cx - 260, groundY);
  ctx.lineTo(cx + 380, groundY);
  ctx.lineTo(w + 200, groundY + 10);
  ctx.lineTo(w + 200, h + 200);
  ctx.closePath();
  ctx.fill();

  // Warm rim highlight along cliff top
  ctx.strokeStyle = isImpact ? '#0A0A0D' : rgba('#FFE2A8', 0.45 + smoothstep(2.8, 4.0, t) * 0.4);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-200, groundY + 10);
  ctx.lineTo(cx - 260, groundY);
  ctx.lineTo(cx + 380, groundY);
  ctx.lineTo(w + 200, groundY + 10);
  ctx.stroke();
  ctx.restore();

  // 4. PRE-SHATTER (0.00s - 3.10s): Chained Obsidian Cocoon cracking open with golden plasma
  if (t < shatterT) {
    const tension = smoothstep(0.6, shatterT, t);
    const pulseGlow = 0.5 + 0.5 * Math.sin(t * 9.5) * tension + pulse(t, 1.70, 0.05, 0.35) * 0.8;

    // 4 taut crimson chains binding the cocoon to the dark cliff
    const anchors = [
      [cx - 560, groundY + 10, cx - 72, cocoonY - 30, '束缚'],
      [cx + 560, groundY + 10, cx + 72, cocoonY - 25, '平庸'],
      [cx - 480, 260, cx - 64, cocoonY - 95, ''],
      [cx + 480, 260, cx + 64, cocoonY - 95, ''],
    ];
    anchors.forEach((a, idx) => {
      drawChainWithPlaque(ctx, {
        x0: a[0],
        y0: a[1],
        x1: a[2],
        y1: a[3],
        sag: 16 * (1 - tension),
        label: a[4],
        labelT: 0.42,
        tension,
        broken: 0,
        time: t,
        seed: idx + 11,
      });
    });

    // Core inner furnace radiance leaking from behind cocoon
    const coreR = lerp(80, 260, tension) * (0.92 + 0.14 * pulseGlow);
    const cg = ctx.createRadialGradient(cx, cocoonY, 10, cx, cocoonY, coreR);
    cg.addColorStop(0, rgba('#FFF8DD', 0.55 + tension * 0.45));
    cg.addColorStop(0.4, rgba('#FF9233', 0.25 + tension * 0.45));
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cocoonY, coreR, 0, TAU);
    ctx.fill();

    // Faceted Obsidian Cocoon body
    const jitterX = (Math.sin(t * 78) * 4.5 + Math.cos(t * 113) * 2.5) * tension * tension;
    const jitterY = Math.cos(t * 89) * 3.5 * tension * tension;
    ctx.save();
    ctx.translate(cx + jitterX, cocoonY + jitterY);
    ctx.fillStyle = '#121116';
    ctx.strokeStyle = rgba('#FFAE42', 0.22 + tension * 0.65);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -148);
    ctx.bezierCurveTo(96, -120, 118, 12, 82, 118);
    ctx.bezierCurveTo(44, 158, -44, 158, -82, 118);
    ctx.bezierCurveTo(-118, 12, -96, -120, 0, -148);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing golden spider-web fissures expanding over time
    ctx.save();
    ctx.clip();
    for (const cr of CRACKS) {
      const p = invLerp(cr.revealAt, cr.revealAt + 0.55, t);
      if (p <= 0) continue;
      ctx.strokeStyle = mixColor('#FF8C24', '#FFFBE8', clamp(tension * 1.15));
      ctx.shadowColor = '#FFA834';
      ctx.shadowBlur = 16 + tension * 22;
      ctx.lineWidth = 2.2 + tension * 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cr.pts[0][0], cr.pts[0][1]);
      const maxSeg = p * (cr.pts.length - 1);
      for (let k = 1; k < cr.pts.length; k++) {
        if (k <= maxSeg) {
          ctx.lineTo(cr.pts[k][0], cr.pts[k][1]);
        } else if (k - 1 < maxSeg) {
          const frac = maxSeg - (k - 1);
          ctx.lineTo(
            lerp(cr.pts[k - 1][0], cr.pts[k][0], frac),
            lerp(cr.pts[k - 1][1], cr.pts[k][1], frac)
          );
        }
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  } else {
    // 5. POST-SHATTER (3.10s - 8.80s): Exploding Shards + Broken Chains + Hero Rising & Striding Forward!
    const dt = t - shatterT;
    const blastU = clamp(dt / 1.9);

    // Recoiling broken chains
    if (dt < 1.35) {
      const brk = clamp(dt / 1.1);
      drawChainWithPlaque(ctx, { x0: cx - 560, y0: groundY + 10, x1: cx - 72, y1: cocoonY - 30, broken: brk, time: t, seed: 11 });
      drawChainWithPlaque(ctx, { x0: cx + 560, y0: groundY + 10, x1: cx + 72, y1: cocoonY - 25, broken: brk, time: t, seed: 12 });
    }

    // Shockwaves on shatter (3.10s) and phoenix ignition (4.90s)
    if (!isImpact) {
      drawShockwave(ctx, { x: cx, y: cocoonY + 30, progress: clamp(dt / 1.15), maxR: 1120, color: '#FFD98E', width: 26, alpha: 0.95 });
      if (t >= phoenixT) {
        drawShockwave(ctx, { x: cx, y: groundY - 120, progress: clamp((t - phoenixT) / 1.25), maxR: 980, color: '#FF9A40', width: 22, alpha: 0.9 });
      }
    }

    // Exploding cocoon obsidian shards with glowing molten edges (start outside hero silhouette!)
    if (dt < 2.2) {
      const shardA = 1 - smoothstep(1.2, 2.2, dt);
      for (const sh of SHARDS) {
        const distR = 115 + sh.spd * easeOutCubic(blastU);
        const px = cx + Math.cos(sh.ang) * distR;
        const py = cocoonY + Math.sin(sh.ang) * distR + sh.vyBoost * dt * 0.35 + 480 * dt * dt;
        ctx.save();
        ctx.globalAlpha = shardA;
        ctx.translate(px, py);
        ctx.rotate(sh.rotSpd * dt);
        ctx.fillStyle = isImpact ? '#0A0A0D' : '#18161D';
        ctx.strokeStyle = isImpact ? '#0A0A0D' : (sh.hotEdge ? '#FFA83E' : '#4E4B58');
        ctx.lineWidth = sh.hotEdge ? 2.4 : 1.2;
        ctx.beginPath();
        sh.verts.forEach((v, idx) => (idx === 0 ? ctx.moveTo(v[0], v[1]) : ctx.lineTo(v[0], v[1])));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Jagged impact lightning during the 3-frame Impact Flash
    if (isImpact) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        drawLightning(ctx, {
          x0: cx,
          y0: cocoonY + 30,
          x1: cx + Math.cos(a) * 1050,
          y1: cocoonY + 30 + Math.sin(a) * 650,
          color: '#0A0A0D',
          glow: 'rgba(0,0,0,0)',
          width: 7,
          jitter: 55,
          seed: 310 + i * 19,
        });
      }
    }

    // Hero stickman choreography:
    // 3.10 - 4.85s: Hero rises from dramatic one-knee power crouch to full heroic stance
    // 4.85 - 6.30s: Stands tall in phoenix fire, head lifts, glowing eye wakes
    // 6.30 - 8.80s: Resolves forward into bold first strides rightward
    const riseU = easeInOutCubic(invLerp(shatterT + 0.05, 4.75, t));
    const walkU = invLerp(6.25, 8.8, t);
    const heroX = cx + easeInCubic(walkU) * 340;
    const distWalked = easeInCubic(walkU) * 340;

    let pose;
    if (walkU > 0.01) {
      // Sync stride phase directly to pixels traveled (zero foot skating!)
      const wp = stridePose(distWalked / 26, { stride: 34, lift: 15, lean: 0.14, armSwing: 26, mode: 'walk' });
      const blend = smoothstep(0, 0.22, walkU);
      pose = {
        hipY: lerp(-90, wp.hipY, blend),
        lean: lerp(0.06, wp.lean, blend),
        headTilt: lerp(-0.08, wp.headTilt, blend),
        fFoot: { x: lerp(22, wp.fFoot.x, blend), y: lerp(0, wp.fFoot.y, blend) },
        bFoot: { x: lerp(-22, wp.bFoot.x, blend), y: lerp(0, wp.bFoot.y, blend) },
        fFootAngle: lerp(0, wp.fFootAngle, blend),
        bFootAngle: lerp(0, wp.bFootAngle, blend),
        fHand: { x: lerp(24, wp.fHand.x, blend), y: lerp(-88, wp.fHand.y, blend) },
        bHand: { x: lerp(-20, wp.bHand.x, blend), y: lerp(-88, wp.bHand.y, blend) },
      };
    } else {
      // Crouch -> Rise transition
      pose = {
        hipY: lerp(-50, -90, riseU),
        lean: lerp(0.48, 0.06, riseU),
        headTilt: lerp(0.32, -0.08, riseU),
        fFoot: { x: lerp(36, 22, riseU), y: 0 },
        bFoot: { x: lerp(-34, -22, riseU), y: lerp(-4, 0, riseU) },
        fHand: { x: lerp(42, 34, riseU), y: lerp(-2, -88, riseU) }, // fist planted on ground -> lifted
        bHand: { x: lerp(-38, -30, riseU), y: lerp(-48, -88, riseU) },
      };
    }

    drawStickman(ctx, {
      x: heroX,
      y: groundY,
      scale: 1.24,
      facing: 1,
      time: t,
      ...pose,
      glowColor: '#FFD68A',
      glowStrength: 22,
      heartGlow: 0.45 + smoothstep(phoenixT, phoenixT + 0.6, t) * 0.55,
      hasScarf: true,
      scarfGold: smoothstep(phoenixT, phoenixT + 1.2, t) * 0.35, // crimson with molten embers
      scarfWind: 1.55 + pulse(t, shatterT, 0.05, 0.8) * 1.4 + pulse(t, phoenixT, 0.05, 0.9) * 1.1,
      scarfLift: 0.25 + pulse(t, phoenixT, 0.05, 0.9) * 0.5,
      fireAura: smoothstep(phoenixT - 0.1, phoenixT + 0.5, t) * (1 - smoothstep(7.2, 8.8, t) * 0.5),
      inverted: isImpact,
      eyesGlow: smoothstep(4.4, 5.2, t),
    });
  }

  // 6. Rising golden embers + volumetric ground mist + anamorphic climax lens flares + foreground bokeh!
  if (!isImpact) {
    drawGroundFog(ctx, {
      w,
      groundY,
      time: t,
      color: t < shatterT ? '#704228' : '#FFB057',
      alpha: t < shatterT ? 0.08 : 0.16,
      speed: 26,
      height: 150,
      seed: 111,
    });

    if (t >= shatterT) {
      drawSparkBurst(ctx, {
        x: cx,
        y: cocoonY + 30,
        dt: t - shatterT,
        dur: 1.05,
        count: 42,
        color: '#FFD270',
        spread: 680,
        gravity: 420,
        seed: 310,
      });
    }

    // Cinema anamorphic flares on shatter (3.10s) and phoenix rebirth (4.90s)!
    const flare1 = pulse(t, shatterT + 0.09, 0.02, 0.42) * 1.1;
    const flare2 = pulse(t, phoenixT, 0.05, 0.55) * 0.95;
    if (flare1 > 0.02) {
      drawAnamorphicFlare(ctx, { x: cx, y: cocoonY + 25, intensity: flare1, width: 1780, height: 22, color: '#FFC96B' });
    }
    if (flare2 > 0.02) {
      drawAnamorphicFlare(ctx, { x: cx, y: groundY - 125, intensity: flare2, width: 1650, height: 18, color: '#FF9A40' });
    }

    drawAmbientParticles(ctx, {
      w,
      h,
      count: t < shatterT ? 50 : 145,
      time: t,
      vx: t < shatterT ? 12 : 46,
      vy: t < shatterT ? -38 : -115,
      color: t < phoenixT ? '#FFB347' : '#FFD97D',
      alpha: t < shatterT ? 0.44 : 0.85,
      sizeMin: 1.6,
      sizeMax: 4.8,
      streak: t >= shatterT && t < shatterT + 1.2 ? 0.5 : 0,
      seed: 101,
    });

    drawForegroundBokeh(ctx, {
      w,
      h,
      time: t,
      count: 10,
      color: '#FFB85C',
      alpha: t < shatterT ? 0.07 : 0.16,
      vx: 35,
      vy: -40,
      seed: 118,
    });
  }

  ctx.restore();
}
