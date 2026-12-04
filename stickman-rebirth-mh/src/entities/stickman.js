// Articulated 2D Luminous Stickman Rig with Biomechanical Walk/Climb/Sprint Kinematics,
// Natural Elbow/Knee IK, Articulated Ankle Pitch, Reference-Faithful Depth Shading & Flowing Scarf.
import { clamp, lerp, mixColor, mulberry32, rgba, solveIK, TAU } from '../core/math.js';

/**
 * Draws the hero stickman using normalized local proportions scaled by `scale`
 * (where scale=1.0 means total standing height ≈ 180px).
 *
 * `origin` (x, y) is the ground contact point directly under pelvis/feet.
 * Anatomically in screen coordinates (Y down, facing +X):
 * - kneeBend = +1 -> bendDir = -1 -> knee bends FORWARD (+X)
 * - elbowBend = +1 -> bendDir = +1 -> elbow bends BACKWARD (-X) / DOWNWARD (+Y)
 */
export function drawStickman(ctx, opts) {
  const {
    x = 0,
    y = 0,
    scale = 1.0,
    facing = 1, // +1 right, -1 left
    time = 0,
    // Body posture
    hipY = -88, // negative = above ground
    hipX = 0,
    lean = 0.08, // torso angle from vertical in radians (positive leans forward in facing dir)
    headTilt = 0,
    // Feet targets in local coords (facing-relative X, Y from ground)
    fFoot = { x: 18, y: 0 }, // front (bright) foot
    bFoot = { x: -20, y: 0 }, // back (shaded) foot
    fFootAngle = 0, // articulated ankle pitch (radians, + = toe down, - = toe up)
    bFootAngle = 0,
    // Hand targets in local coords (facing-relative X, Y from ground)
    fHand = { x: 26, y: -96 },
    bHand = { x: -18, y: -96 },
    // Anatomical bend biases (facing-relative)
    kneeBend = 1,
    elbowBend = 1,
    // Visual styling (reference video DNA: warm cream-white front, muted gray back)
    bodyColor = '#F5F2E6',
    backColor = '#88857D',
    glowColor = '#FFE6B0',
    glowStrength = 16,
    alpha = 1.0,
    // Heart core ember
    heartGlow = 0.35,
    heartColor = '#FFD166',
    // Scarf options (0 = crimson #C92A2A, 1 = blazing gold #FFD86B)
    hasScarf = true,
    scarfGold = 0.0,
    scarfWind = 1.0,
    scarfLift = 0.0,
    scarfLen = 1.0,
    fireAura = 0.0,
    inverted = false,
    eyesGlow = 0.0,
  } = opts;

  if (alpha <= 0.005) return;

  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  const torsoLen = 58;
  const thighLen = 46;
  const shinLen = 46;
  const upperArmLen = 34;
  const foreArmLen = 33;
  const headR = 17.5;
  const limbW = 7.4;
  const footLen = 12;

  // Breathing micro-motion
  const breath = Math.sin(time * 2.8) * 1.4;
  const hx = hipX;
  const hy = hipY + breath * 0.35;

  const shX = hx + Math.sin(lean) * torsoLen;
  const shY = hy - Math.cos(lean) * torsoLen;

  const neckX = shX + Math.sin(lean * 0.55 + headTilt) * 10;
  const neckY = shY - Math.cos(lean * 0.55 + headTilt) * 10;
  const headX = neckX + Math.sin(lean * 0.35 + headTilt) * (headR * 0.92);
  const headY = neckY - Math.cos(lean * 0.35 + headTilt) * (headR * 0.92);

  // Solve 2-bone IK:
  // Legs: -kneeBend bends knee FORWARD (+X)
  // Arms: +elbowBend bends elbow BACKWARD (-X) / DOWNWARD (+Y)
  const bLeg = solveIK(hx, hy, bFoot.x, bFoot.y, thighLen, shinLen, -kneeBend);
  const fLeg = solveIK(hx, hy, fFoot.x, fFoot.y, thighLen, shinLen, -kneeBend);
  const bArm = solveIK(shX, shY, bHand.x, bHand.y, upperArmLen, foreArmLen, elbowBend);
  const fArm = solveIK(shX, shY, fHand.x, fHand.y, upperArmLen, foreArmLen, elbowBend);

  const bToeX = bLeg.ex + Math.cos(bFootAngle) * footLen;
  const bToeY = bLeg.ey + Math.sin(bFootAngle) * footLen;
  const fToeX = fLeg.ex + Math.cos(fFootAngle) * footLen;
  const fToeY = fLeg.ey + Math.sin(fFootAngle) * footLen;

  const frontStroke = inverted ? '#09090C' : bodyColor;
  const backStroke = inverted ? '#3A3A44' : backColor;
  const activeGlow = inverted ? 'rgba(0,0,0,0)' : glowColor;

  // 0. Blazing Fire Aura behind hero
  if (fireAura > 0.02 && !inverted) {
    ctx.save();
    const auraR = 135 * (0.72 + fireAura * 0.62);
    const grad = ctx.createRadialGradient(shX, shY + 14, 8, shX, shY + 14, auraR);
    grad.addColorStop(0, rgba('#FFF8E2', 0.48 * fireAura));
    grad.addColorStop(0.32, rgba('#FF9E3D', 0.30 * fireAura));
    grad.addColorStop(0.72, rgba('#D9381E', 0.11 * fireAura));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(shX, shY + 14, auraR, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // 1. Back-tail of flowing scarf (rendered behind torso for 3D depth)
  if (hasScarf) {
    drawScarfRibbon(ctx, {
      sx: shX - 2,
      sy: shY + 3,
      time,
      gold: scarfGold,
      wind: scarfWind,
      lift: scarfLift,
      lenScale: scarfLen * 0.86,
      phaseOffset: 1.5,
      widthBase: 8.5,
      inverted,
      alpha: 0.72,
      sparks: false,
    });
  }

  // 2. Back limbs (muted tone for 2.5D depth)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = limbW * 0.92;
  ctx.strokeStyle = backStroke;
  ctx.shadowColor = activeGlow;
  ctx.shadowBlur = glowStrength * 0.35;

  // Back leg + articulated foot
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(bLeg.jx, bLeg.jy);
  ctx.lineTo(bLeg.ex, bLeg.ey);
  ctx.lineTo(bToeX, bToeY);
  ctx.stroke();

  // Back arm
  ctx.beginPath();
  ctx.moveTo(shX, shY);
  ctx.lineTo(bArm.jx, bArm.jy);
  ctx.lineTo(bArm.ex, bArm.ey);
  ctx.stroke();
  ctx.restore();

  // 3. Torso + Front limbs + Head (luminous cream-white + hot specular inner core)
  const midSpineX = lerp(hx, shX, 0.5) + Math.sin(lean) * 2.5;
  const midSpineY = lerp(hy, shY, 0.5);

  const traceMainBody = () => {
    ctx.beginPath();
    // Torso
    ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(midSpineX, midSpineY, shX, shY);
    // Front leg + articulated foot
    ctx.moveTo(hx, hy);
    ctx.lineTo(fLeg.jx, fLeg.jy);
    ctx.lineTo(fLeg.ex, fLeg.ey);
    ctx.lineTo(fToeX, fToeY);
    // Front arm
    ctx.moveTo(shX, shY);
    ctx.lineTo(fArm.jx, fArm.jy);
    ctx.lineTo(fArm.ex, fArm.ey);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = limbW;
  ctx.strokeStyle = frontStroke;
  ctx.shadowColor = activeGlow;
  ctx.shadowBlur = glowStrength;
  traceMainBody();
  ctx.stroke();

  if (!inverted && glowStrength > 4) {
    ctx.shadowBlur = 0;
    ctx.lineWidth = limbW * 0.36;
    ctx.strokeStyle = rgba('#FFFFFF', 0.52);
    traceMainBody();
    ctx.stroke();
  }

  // Head with subtle warm-lit specular gradient
  ctx.shadowColor = activeGlow;
  ctx.shadowBlur = glowStrength;
  if (inverted) {
    ctx.fillStyle = frontStroke;
  } else {
    const hg = ctx.createRadialGradient(headX + 5, headY - 5, 2, headX, headY, headR);
    hg.addColorStop(0, '#FFFFFF');
    hg.addColorStop(0.65, frontStroke);
    hg.addColorStop(1, mixColor(frontStroke, '#C9BFA8', 0.35));
    ctx.fillStyle = hg;
  }
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, TAU);
  ctx.fill();

  if (eyesGlow > 0.05 && !inverted) {
    ctx.save();
    ctx.strokeStyle = rgba('#FFFDF4', eyesGlow);
    ctx.shadowColor = '#FFD166';
    ctx.shadowBlur = 14 * eyesGlow;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(headX + 4.5, headY - 2);
    ctx.lineTo(headX + 14, headY - 3.6);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 4. Chest Heart-Core Ember
  if (heartGlow > 0.02 && !inverted) {
    const cx = lerp(hx, shX, 0.68);
    const cy = lerp(hy, shY, 0.68);
    const beat = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(time * 5.2)), 4);
    const r = (10 + heartGlow * 28) * beat;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', Math.min(1, 0.95 * heartGlow)));
    g.addColorStop(0.28, rgba(heartColor, 0.76 * heartGlow));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();

    if (heartGlow > 0.65) {
      const flareLen = (heartGlow - 0.6) * 32 * beat;
      ctx.strokeStyle = rgba('#FFF9E6', (heartGlow - 0.6) * 0.9);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - flareLen, cy);
      ctx.lineTo(cx + flareLen, cy);
      ctx.moveTo(cx, cy - flareLen * 0.65);
      ctx.lineTo(cx, cy + flareLen * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Front Scarf Collar + Main Flowing Tail
  if (hasScarf) {
    const collarCol = inverted
      ? '#111116'
      : mixColor('#C82828', '#FFD262', scarfGold);
    ctx.save();
    ctx.strokeStyle = collarCol;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.shadowColor = inverted ? 'rgba(0,0,0,0)' : mixColor('#FF4040', '#FFE28A', scarfGold);
    ctx.shadowBlur = 12 + scarfGold * 16;
    ctx.beginPath();
    ctx.moveTo(shX - 7, shY + 1);
    ctx.lineTo(shX + 7, shY + 3);
    ctx.stroke();
    ctx.restore();

    drawScarfRibbon(ctx, {
      sx: shX - 4,
      sy: shY + 2,
      time,
      gold: scarfGold,
      wind: scarfWind,
      lift: scarfLift,
      lenScale: scarfLen,
      phaseOffset: 0,
      widthBase: 10.8,
      inverted,
      alpha: 0.98,
      sparks: true,
    });
  }

  ctx.restore();

  const toWorld = (lx, ly) => ({
    x: x + lx * scale * facing,
    y: y + ly * scale,
  });
  return {
    hip: toWorld(hx, hy),
    shoulder: toWorld(shX, shY),
    head: toWorld(headX, headY),
    fHand: toWorld(fArm.ex, fArm.ey),
    bHand: toWorld(bArm.ex, bArm.ey),
    fFoot: toWorld(fLeg.ex, fLeg.ey),
    bFoot: toWorld(bLeg.ex, bLeg.ey),
    chest: toWorld(lerp(hx, shX, 0.68), lerp(hy, shY, 0.68)),
  };
}

function drawScarfRibbon(ctx, { sx, sy, time, gold, wind, lift, lenScale, phaseOffset, widthBase, inverted, alpha, sparks }) {
  const segs = 16;
  const totalLen = (96 + Math.abs(wind) * 46) * lenScale;
  const pts = [];
  const waveSpeed = 6.5 + Math.abs(wind) * 3.8;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const dx = -u * totalLen * (0.55 + 0.45 * clamp(wind, 0.2, 2.2));
    const wave1 = Math.sin(u * 5.2 - time * waveSpeed + phaseOffset) * (10 + u * 22);
    const wave2 = Math.cos(u * 9.1 - time * (waveSpeed * 1.35) + phaseOffset) * (3 + u * 7);
    const dy = (wave1 + wave2) * Math.pow(u, 0.85) - u * lift * 42 + u * u * (14 - Math.min(14, wind * 7));
    pts.push({ x: sx + dx, y: sy + dy, u });
  }

  const colA = inverted ? '#111116' : mixColor('#B81D24', '#FF9F2E', gold);
  const colB = inverted ? '#22222A' : mixColor('#E63946', '#FFF0A8', gold);

  ctx.save();
  ctx.globalAlpha *= alpha;
  const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[segs].x, pts[segs].y);
  grad.addColorStop(0, colA);
  grad.addColorStop(0.65, colB);
  grad.addColorStop(1, rgba(inverted ? '#111116' : mixColor('#E63946', '#FFF4C2', gold), 0.14));

  ctx.fillStyle = grad;
  ctx.shadowColor = inverted ? 'rgba(0,0,0,0)' : mixColor('#FF3838', '#FFD166', gold);
  ctx.shadowBlur = 12 + gold * 18;

  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const p = pts[i];
    const w = widthBase * (1 - p.u * 0.72) * (0.85 + 0.25 * Math.sin(p.u * 6 - time * 5));
    if (i === 0) ctx.moveTo(p.x, p.y - w * 0.5);
    else ctx.lineTo(p.x, p.y - w * 0.5);
  }
  for (let i = segs; i >= 0; i--) {
    const p = pts[i];
    const w = widthBase * (1 - p.u * 0.72) * (0.85 + 0.25 * Math.sin(p.u * 6 - time * 5));
    ctx.lineTo(p.x, p.y + w * 0.5);
  }
  ctx.closePath();
  ctx.fill();

  if (!inverted) {
    ctx.strokeStyle = rgba(mixColor('#FF9B9B', '#FFF9DB', gold), 0.45);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= segs - 2; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }

  if (sparks && !inverted) {
    const tip = pts[segs - 2];
    const r = mulberry32(808);
    for (let k = 0; k < 8; k++) {
      const life = ((time * (1.2 + r() * 0.9) + r() * 4) % 1);
      const px = tip.x - life * (40 + wind * 55) + (r() - 0.5) * 18;
      const py = tip.y + (r() - 0.5) * 28 - life * (16 + lift * 24);
      const sz = (1.6 + r() * 2.2) * (1 - life);
      ctx.fillStyle = rgba(mixColor('#FF6B5A', '#FFE9A3', gold), (1 - life) * 0.85);
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Helper: evaluate one leg's true biomechanical stance + swing trajectory for cycle u in [0, 1).
 * - u in [0, stanceFrac]: STANCE PHASE — foot firmly planted on ground, pushing BACKWARD (+stride -> -stride)
 * - u in [stanceFrac, 1]: SWING PHASE  — foot lifts off at -stride, drives knee forward in an arc to +stride!
 */
function evalFootCycle(u, { stride, lift, stanceFrac, groundSlope }) {
  const slopeTan = Math.tan(groundSlope);
  let x, y, angle;

  if (u < stanceFrac) {
    // Ground contact phase: steady backward push relative to pelvis (zero moonwalk!)
    const s = u / stanceFrac;
    x = lerp(stride, -stride, s);
    let heelLift = 0;
    if (s < 0.14) {
      // Heel strike rolling flat onto ground
      angle = lerp(-0.34, 0, s / 0.14) + groundSlope;
    } else if (s < 0.78) {
      // Firm mid-stance flat on terrain
      angle = groundSlope;
    } else {
      // Push-off: heel peels up as toes push backward
      const po = (s - 0.78) / 0.22;
      heelLift = po * po * 7;
      angle = lerp(0, 0.46, po) + groundSlope;
    }
    y = x * slopeTan - heelLift;
  } else {
    // Aerial swing phase: knee drives forward, foot clears ground in crisp asymmetric arc
    const w = (u - stanceFrac) / (1 - stanceFrac);
    // Smooth acceleration out of push-off and gentle deceleration into heel-strike
    const easeX = w < 0.5 ? 2 * w * w : 1 - Math.pow(-2 * w + 2, 2) * 0.5;
    x = lerp(-stride, stride, easeX);
    // Asymmetric height curve: peak height around w = 0.42 (passing position)
    const arcY = Math.sin(Math.pow(w, 0.82) * Math.PI) * lift;
    y = x * slopeTan - arcY;
    // Toe points slightly down early in swing, then dorsiflexes up before heel strike
    angle = (w < 0.65 ? lerp(0.42, 0.14, w / 0.65) : lerp(0.14, -0.32, (w - 0.65) / 0.35)) + groundSlope;
  }
  return { x, y, angle };
}

/**
 * Biomechanical Richard-Williams Walk / Climb / Sprint Cycle Generator.
 * `phase`: radians (1 full left+right cycle = 2π).
 * Fixes:
 * 1) True forward stance-push / aerial-swing foot loop (eliminates backwards moonwalk!)
 * 2) Correct weight-transfer hip bob (LOWEST at down/absorption right after contact, HIGHEST at passing!)
 * 3) Articulated ankle roll (heel strike -> flat -> toe push-off -> swing clear)
 * 4) Natural contralateral arm swing with phase lag and realistic elbow curl
 * 5) Optional `groundSlope` (radians, negative = uphill right) so feet stay flush on inclined slopes!
 */
export function stridePose(phase, {
  stride = 34,
  lift = 16,
  lean = 0.14,
  armSwing = 26,
  crouch = 0,
  groundSlope = 0,
  mode = 'walk', // 'walk' | 'climb' | 'sprint'
} = {}) {
  const uFront = (((phase / TAU) % 1) + 1) % 1;
  const uBack = (uFront + 0.5) % 1;

  const isSprint = mode === 'sprint';
  const isClimb = mode === 'climb';
  const stanceFrac = isSprint ? 0.36 : isClimb ? 0.58 : 0.54;

  const fRes = evalFootCycle(uFront, { stride, lift, stanceFrac, groundSlope });
  const bRes = evalFootCycle(uBack, { stride, lift, stanceFrac, groundSlope });

  // Double-frequency hip vertical bob (Richard Williams walk wave):
  // stepU = 0.00 (Contact) -> 0.16 (Down/Absorption = LOWEST) -> 0.56 (Passing = HIGHEST)
  const stepU = (uFront * 2) % 1;
  const bobAmp = isSprint ? 9.5 : isClimb ? 6.5 : 5.2;
  // Positive bob moves hip UP (more negative Y)
  const hipRise = -Math.cos(stepU * TAU - 0.95) * bobAmp;
  const baseHipY = (isSprint ? -81 : isClimb ? -79 : -87) + crouch;
  const hipY = baseHipY - hipRise;

  // Dynamic subtle torso pitch micro-oscillation (leans slightly more into each push-off)
  const dynLean = lean + Math.sin(stepU * TAU) * (isSprint ? 0.05 : 0.025);
  const shX = Math.sin(dynLean) * 58;
  const shY = hipY - Math.cos(dynLean) * 58;

  // Contralateral arm swing with natural 0.05-cycle inertial lag:
  // When front leg is FORWARD (uFront ≈ 0, cos > 0), front arm swings BACKWARD (-1) and back arm swings FORWARD (+1)!
  const armAngleFront = (uFront - 0.05) * TAU;
  const fSwing = -Math.cos(armAngleFront); // -1 back .. +1 forward
  const bSwing = Math.cos(armAngleFront);

  const armTarget = (swing) => {
    if (isSprint) {
      // Athletic runner's 90° bent arms pumping vigorously up near chest/chin!
      const hx = shX + swing * (armSwing * 0.95) + 12;
      const hy = shY + 34 - Math.max(0, swing) * 26 - Math.max(0, -swing) * 10;
      return { x: hx, y: hy };
    }
    if (isClimb) {
      // Gritty uphill drive: elbows bent firmly, fists pumping forward against heavy load
      const hx = shX + swing * (armSwing * 0.85) + 14;
      const hy = shY + 38 - Math.max(0, swing) * 18;
      return { x: hx, y: hy };
    }
    // Natural relaxed human walk: pendulum arc beneath shoulder, slight forward elbow curl
    const hx = shX + swing * armSwing + 4;
    const pendulumLift = swing * swing * 9 + Math.max(0, swing) * 8;
    const hy = shY + 57 - pendulumLift;
    return { x: hx, y: hy };
  };

  return {
    hipY,
    lean: dynLean,
    headTilt: -dynLean * 0.35 + Math.sin(stepU * TAU - 0.5) * 0.02,
    elbowBend: 1,
    fFoot: { x: fRes.x, y: fRes.y },
    bFoot: { x: bRes.x, y: bRes.y },
    fFootAngle: fRes.angle,
    bFootAngle: bRes.angle,
    fHand: armTarget(fSwing),
    bHand: armTarget(bSwing),
  };
}
