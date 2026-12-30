/**
 * Bodhyanam — Serene Real-World Living Atmosphere Engine
 * 4 Purpose-Built Meditation Atmospheres with Native Light & Dark Palettes:
 *   - Morning:   Golden sunrise beams, drifting valley mist & warm pollen motes
 *   - Afternoon: Airy sunlit sky, soft solar radiance & drifting cumulus clouds
 *   - Evening:   Blue-hour twilight sky, drifting silk clouds & glowing warm sky lanterns
 *   - Night:     Deep velvet starlight, crescent moon & slow undulating Northern Lights (Aurora)
 */
(function initAtmosphereCanvas() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const CANVAS_ID = "bodhyanam-atmosphere";
  const DAYPARTS = ["morning", "afternoon", "evening", "night"];

  function readState() {
    const root = document.documentElement;
    const rawDp = root.getAttribute("data-daypart") || "morning";
    const daypart = DAYPARTS.includes(rawDp) ? rawDp : "morning";
    const theme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    return { daypart, theme };
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function createSceneData() {
    const rand = makeRng(20261230);

    // Morning: delicate rising light motes & soft sunbeams
    const morningMotes = Array.from({ length: 24 }, () => ({
      x: rand(),
      y: rand(),
      r: 1.3 + rand() * 2.1,
      speedY: 0.008 + rand() * 0.015,
      swayAmp: 0.006 + rand() * 0.012,
      swayFreq: 0.35 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
      alpha: 0.25 + rand() * 0.4,
    }));

    const sunbeams = Array.from({ length: 4 }, (_, i) => ({
      angle: -2.55 + i * 0.22 + (rand() - 0.5) * 0.04,
      width: 0.1 + rand() * 0.07,
      speed: 0.12 + rand() * 0.1,
      sway: 0.03 + rand() * 0.025,
      phase: rand() * Math.PI * 2,
      alpha: 0.09 + rand() * 0.06,
    }));

    // Afternoon: soft drifting cumulus clouds, fluttering sunlit butterflies & dandelion seeds
    const afternoonClouds = Array.from({ length: 6 }, (_, i) => ({
      x: i / 6 + rand() * 0.12,
      y: 0.08 + rand() * 0.34,
      scaleX: 115 + rand() * 145,
      scaleY: 36 + rand() * 30,
      speed: 0.004 + rand() * 0.006,
      alpha: 0.38 + rand() * 0.24,
      puffs: [
        { ox: -0.75, oy: 0.16, rx: 0.72, ry: 0.65 },
        { ox: -0.22, oy: -0.18, rx: 0.9, ry: 0.85 },
        { ox: 0.38, oy: -0.06, rx: 0.78, ry: 0.72 },
        { ox: 0.82, oy: 0.2, rx: 0.6, ry: 0.55 },
      ],
    }));

    const butterflies = Array.from({ length: 5 }, (_, i) => ({
      x: 0.1 + i * 0.19 + rand() * 0.08,
      y: 0.24 + (i % 3) * 0.18 + rand() * 0.08,
      speedX: (i % 2 === 0 ? 1 : -1) * (0.011 + rand() * 0.009),
      bobAmp: 16 + rand() * 14,
      bobFreq: 1.1 + rand() * 0.7,
      flapSpeed: 8.5 + rand() * 3.5,
      size: 6.5 + rand() * 3.5,
      phase: rand() * Math.PI * 2,
      wingColor:
        i % 3 === 0
          ? ["rgba(245, 158, 11, 0.72)", "rgba(253, 224, 71, 0.58)"]
          : i % 3 === 1
          ? ["rgba(14, 165, 233, 0.68)", "rgba(125, 211, 252, 0.58)"]
          : ["rgba(16, 185, 129, 0.64)", "rgba(167, 243, 208, 0.55)"],
    }));

    const dandelionSeeds = Array.from({ length: 22 }, () => ({
      x: rand(),
      y: 0.18 + rand() * 0.74,
      speedX: 0.008 + rand() * 0.014,
      speedY: -0.003 + (rand() - 0.5) * 0.006,
      swayAmp: 10 + rand() * 14,
      swayFreq: 0.8 + rand() * 0.9,
      size: 3.5 + rand() * 3.2,
      phase: rand() * Math.PI * 2,
      alpha: 0.32 + rand() * 0.36,
    }));

    // Evening: calm floating warm sky lanterns (rising slowly in blue-hour dusk)
    const lanterns = Array.from({ length: 16 }, (_, i) => ({
      x: 0.06 + (i / 16) * 0.88 + (rand() - 0.5) * 0.05,
      y: rand(),
      size: 4.5 + rand() * 6.5,
      speedY: 0.009 + rand() * 0.014,
      swayAmp: 0.008 + rand() * 0.014,
      swayFreq: 0.32 + rand() * 0.4,
      phase: rand() * Math.PI * 2,
      flickerSpeed: 1.4 + rand() * 1.6,
    }));

    const eveningClouds = Array.from({ length: 5 }, (_, i) => ({
      x: i / 5 + rand() * 0.1,
      y: 0.14 + rand() * 0.42,
      width: 240 + rand() * 240,
      height: 36 + rand() * 30,
      speed: 0.003 + rand() * 0.004,
      alpha: 0.18 + rand() * 0.14,
      phase: rand() * Math.PI * 2,
    }));

    // Night: serene starfield + gentle bottom fireflies
    const stars = Array.from({ length: 88 }, () => {
      const tier = rand();
      return {
        x: rand(),
        y: rand() * 0.86,
        r: tier > 0.9 ? 1.85 + rand() * 0.65 : tier > 0.5 ? 1.05 + rand() * 0.5 : 0.6 + rand() * 0.4,
        baseAlpha: 0.22 + rand() * 0.58,
        twinkleSpeed: 0.55 + rand() * 1.4,
        phase: rand() * Math.PI * 2,
        tint: tier > 0.8 ? [186, 230, 253] : tier > 0.6 ? [254, 243, 199] : [241, 245, 249],
      };
    });

    const nightFireflies = Array.from({ length: 18 }, () => ({
      x: rand(),
      y: 0.62 + rand() * 0.34,
      r: 1.6 + rand() * 1.8,
      speedX: (rand() - 0.5) * 0.006,
      phase: rand() * Math.PI * 2,
      blinkSpeed: 0.9 + rand() * 1.3,
    }));

    return {
      morningMotes,
      sunbeams,
      afternoonClouds,
      butterflies,
      dandelionSeeds,
      lanterns,
      eveningClouds,
      stars,
      nightFireflies,
    };
  }

  // ---------------------------------------------------------------------------
  // 1. MORNING — Vivid Golden Sunrise Over Misty Foothills & Soaring Birds
  // ---------------------------------------------------------------------------
  function drawMorning(ctx, w, h, t, data, isDark) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isDark) {
      sky.addColorStop(0, "#0b1020");
      sky.addColorStop(0.5, "#1a172b");
      sky.addColorStop(0.82, "#2f1e29");
      sky.addColorStop(1, "#452627");
    } else {
      sky.addColorStop(0, "#c8e4fc");
      sky.addColorStop(0.36, "#e5f0fb");
      sky.addColorStop(0.7, "#fde7cc");
      sky.addColorStop(1, "#f9c48b");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Rising golden sun disc + warm sunrise aura perched near lower-right horizon
    const sunX = w * 0.84;
    const sunY = h * 0.78;
    const sunR = Math.max(w, h) * 0.56;
    const pulse = 1 + 0.03 * Math.sin(t * 0.45);
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * pulse);
    if (isDark) {
      sunGlow.addColorStop(0, "rgba(255, 210, 140, 0.45)");
      sunGlow.addColorStop(0.22, "rgba(249, 115, 22, 0.22)");
      sunGlow.addColorStop(0.55, "rgba(244, 63, 94, 0.09)");
      sunGlow.addColorStop(1, "rgba(244, 63, 94, 0)");
    } else {
      sunGlow.addColorStop(0, "rgba(255, 250, 225, 0.96)");
      sunGlow.addColorStop(0.15, "rgba(255, 220, 148, 0.68)");
      sunGlow.addColorStop(0.45, "rgba(251, 146, 60, 0.22)");
      sunGlow.addColorStop(1, "rgba(251, 146, 60, 0)");
    }
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    // Crisp glowing sunrise orb
    ctx.save();
    ctx.fillStyle = isDark ? "rgba(255, 226, 170, 0.52)" : "rgba(255, 249, 226, 0.92)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(w, h) * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Diagonal golden volumetric sunbeams sweeping gently from sunrise
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const beamLen = Math.hypot(w, h) * 1.15;
    for (const b of data.sunbeams) {
      const angle = b.angle + Math.sin(t * b.speed + b.phase) * b.sway;
      const halfSpread = b.width * 0.55;
      const x1 = sunX + Math.cos(angle - halfSpread) * beamLen;
      const y1 = sunY + Math.sin(angle - halfSpread) * beamLen;
      const x2 = sunX + Math.cos(angle + halfSpread) * beamLen;
      const y2 = sunY + Math.sin(angle + halfSpread) * beamLen;
      const endX = sunX + Math.cos(angle) * beamLen;
      const endY = sunY + Math.sin(angle) * beamLen;

      const grad = ctx.createLinearGradient(sunX, sunY, endX, endY);
      const a = b.alpha * (isDark ? 0.65 : 1.05) * (0.85 + 0.15 * Math.sin(t * 0.65 + b.phase));
      grad.addColorStop(0, `rgba(255, 234, 175, ${a.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(255, 198, 130, ${(a * 0.4).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 198, 130, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft distant soaring birds gliding calmly across the dawn sky
    ctx.save();
    ctx.strokeStyle = isDark ? "rgba(254, 215, 170, 0.35)" : "rgba(120, 74, 52, 0.32)";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const bx = (((0.18 + i * 0.11 + t * (0.012 + i * 0.002)) % 1.25) - 0.1) * w;
      const by = h * (0.2 + i * 0.045) + Math.sin(t * 0.9 + i * 1.8) * 10;
      const wing = Math.sin(t * 3.4 + i * 2.1) * 4.5;
      const sz = 7 + i * 1.5;
      ctx.beginPath();
      ctx.moveTo(bx - sz, by - wing);
      ctx.quadraticCurveTo(bx - sz * 0.4, by - sz * 0.55 - wing * 0.5, bx, by);
      ctx.quadraticCurveTo(bx + sz * 0.4, by - sz * 0.55 - wing * 0.5, bx + sz, by - wing);
      ctx.stroke();
    }
    ctx.restore();

    // Soft layered misty morning foothills along bottom edge (real-world depth)
    const hillColors = isDark
      ? ["rgba(38, 28, 44, 0.48)", "rgba(26, 20, 34, 0.72)"]
      : ["rgba(225, 168, 128, 0.30)", "rgba(196, 146, 118, 0.24)"];
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = hillColors[layer];
      ctx.beginPath();
      ctx.moveTo(0, h);
      const baseY = h * (0.86 + layer * 0.055);
      for (let s = 0; s <= 12; s++) {
        const px = (s / 12) * w;
        const py =
          baseY -
          Math.sin(s * 0.65 + layer * 2.1) * (22 - layer * 6) -
          Math.cos(s * 1.15 + layer) * 10;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    // Soft rising warm golden light motes
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const m of data.morningMotes) {
      const yNorm = 1 - ((m.y + t * m.speedY) % 1.06);
      const xNorm = m.x + Math.sin(t * m.swayFreq + m.phase) * m.swayAmp;
      const mx = xNorm * w;
      const my = yNorm * h;
      const alpha = m.alpha * (isDark ? 0.62 : 0.85) * (0.65 + 0.35 * Math.sin(t * 1.2 + m.phase));

      const g = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 3.2);
      g.addColorStop(0, `rgba(255, 245, 205, ${alpha.toFixed(3)})`);
      g.addColorStop(1, "rgba(255, 210, 130, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, m.r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 2. AFTERNOON — Living Sunlit Sky, Butterflies, Dandelion Breeze & Meadow
  // ---------------------------------------------------------------------------
  function drawAfternoon(ctx, w, h, t, data, isDark) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isDark) {
      sky.addColorStop(0, "#06111f");
      sky.addColorStop(0.52, "#0b2036");
      sky.addColorStop(1, "#0f2e42");
    } else {
      sky.addColorStop(0, "#96cff9");
      sky.addColorStop(0.36, "#c6e6fd");
      sky.addColorStop(0.75, "#e2f3ff");
      sky.addColorStop(1, "#effaff");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Radiant afternoon sun with gentle atmospheric halo in upper-right
    const sunX = w * 0.85;
    const sunY = h * 0.13;
    const sunR = Math.max(w, h) * 0.46;
    const solar = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
    if (isDark) {
      solar.addColorStop(0, "rgba(125, 211, 252, 0.24)");
      solar.addColorStop(0.35, "rgba(14, 165, 233, 0.10)");
      solar.addColorStop(1, "rgba(14, 165, 233, 0)");
    } else {
      solar.addColorStop(0, "rgba(255, 255, 242, 0.98)");
      solar.addColorStop(0.14, "rgba(255, 252, 224, 0.72)");
      solar.addColorStop(0.42, "rgba(186, 230, 253, 0.28)");
      solar.addColorStop(1, "rgba(186, 230, 253, 0)");
    }
    ctx.fillStyle = solar;
    ctx.fillRect(0, 0, w, h);

    // Gentle sunlit daylight shafts streaming down from upper-right sun
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const rayLen = Math.hypot(w, h) * 0.95;
    for (let i = 0; i < 3; i++) {
      const ang = 2.08 + i * 0.24 + Math.sin(t * 0.22 + i * 1.3) * 0.035;
      const spread = 0.08 + i * 0.015;
      const endX = sunX + Math.cos(ang) * rayLen;
      const endY = sunY + Math.sin(ang) * rayLen;
      const rg = ctx.createLinearGradient(sunX, sunY, endX, endY);
      const a = isDark ? 0.045 : 0.11;
      rg.addColorStop(0, `rgba(255, 254, 235, ${a})`);
      rg.addColorStop(0.55, `rgba(224, 245, 255, ${(a * 0.4).toFixed(3)})`);
      rg.addColorStop(1, "rgba(224, 245, 255, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX + Math.cos(ang - spread) * rayLen, sunY + Math.sin(ang - spread) * rayLen);
      ctx.lineTo(sunX + Math.cos(ang + spread) * rayLen, sunY + Math.sin(ang + spread) * rayLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sculpted, multi-shaded cumulus clouds (sunlit top + soft cool underside)
    for (const c of data.afternoonClouds) {
      const span = w + c.scaleX * 4;
      const cx = ((c.x * span + t * c.speed * span) % span) - c.scaleX * 2;
      const cy = c.y * h + Math.sin(t * 0.22 + c.x * 10) * 6;
      const mult = isDark ? 0.18 : 1.05;

      if (!isDark) {
        for (const puff of c.puffs) {
          const px = cx + puff.ox * c.scaleX;
          const py = cy + puff.oy * c.scaleY + c.scaleY * 0.24;
          const r = Math.max(puff.rx * c.scaleX, puff.ry * c.scaleY);
          ctx.save();
          ctx.translate(px, py);
          ctx.scale((puff.rx * c.scaleX) / r, (puff.ry * c.scaleY * 0.75) / r);
          const sg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
          sg.addColorStop(0, `rgba(147, 197, 238, ${(c.alpha * 0.42).toFixed(3)})`);
          sg.addColorStop(1, "rgba(147, 197, 238, 0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      for (const puff of c.puffs) {
        const px = cx + puff.ox * c.scaleX;
        const py = cy + puff.oy * c.scaleY;
        const prx = puff.rx * c.scaleX;
        const pry = puff.ry * c.scaleY;
        const r = Math.max(prx, pry);

        ctx.save();
        ctx.translate(px, py);
        ctx.scale(prx / r, pry / r);
        const cg = ctx.createRadialGradient(0, -r * 0.22, r * 0.06, 0, 0, r);
        cg.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.95, c.alpha * 1.25 * mult).toFixed(3)})`);
        cg.addColorStop(0.58, `rgba(241, 249, 255, ${(c.alpha * 0.68 * mult).toFixed(3)})`);
        cg.addColorStop(1, "rgba(220, 240, 255, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Soft floating dandelion seeds drifting diagonally on the warm afternoon breeze
    ctx.save();
    for (const d of data.dandelionSeeds) {
      const dx = (((d.x + t * d.speedX) % 1.12) - 0.06) * w;
      const dy = (((d.y + t * d.speedY) % 0.9) + 0.05) * h + Math.sin(t * d.swayFreq + d.phase) * d.swayAmp;
      const a = d.alpha * (isDark ? 0.5 : 0.85);
      ctx.strokeStyle = isDark ? `rgba(224, 242, 254, ${a.toFixed(3)})` : `rgba(255, 255, 255, ${a.toFixed(3)})`;
      ctx.lineWidth = 1;
      // Tiny stem + delicate radial pappus tuft
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx - d.size * 0.6, dy + d.size * 1.4);
      ctx.stroke();
      for (let k = -2; k <= 2; k++) {
        const ang = -Math.PI / 2 + k * 0.34;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx + Math.cos(ang) * d.size, dy + Math.sin(ang) * d.size);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Graceful fluttering sunlit butterflies gliding across the afternoon sky
    for (const bf of data.butterflies) {
      const rawX = (bf.x + t * bf.speedX) % 1.24;
      const bx = ((rawX < 0 ? rawX + 1.24 : rawX) - 0.12) * w;
      const by = bf.y * h + Math.sin(t * bf.bobFreq + bf.phase) * bf.bobAmp;
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * bf.flapSpeed + bf.phase));
      const tilt = bf.speedX > 0 ? 0.22 : -0.22;
      const sz = bf.size;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt + Math.sin(t * bf.bobFreq + bf.phase) * 0.14);
      ctx.globalAlpha = isDark ? 0.55 : 0.85;

      // Left & right upper/lower animated wings
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir * flap, 1);
        ctx.fillStyle = bf.wingColor[0];
        ctx.beginPath();
        ctx.ellipse(sz * 0.62, -sz * 0.28, sz * 0.72, sz * 0.48, -0.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bf.wingColor[1];
        ctx.beginPath();
        ctx.ellipse(sz * 0.46, sz * 0.34, sz * 0.48, sz * 0.36, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Tiny dark slender body
      ctx.fillStyle = isDark ? "rgba(241, 245, 249, 0.7)" : "rgba(30, 41, 59, 0.65)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.3, sz * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Layered sunlit emerald meadow hills along bottom edge + gently swaying grass blades
    const valleyColors = isDark
      ? ["rgba(15, 58, 62, 0.46)", "rgba(10, 42, 46, 0.72)"]
      : ["rgba(86, 184, 158, 0.26)", "rgba(45, 156, 128, 0.24)"];
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = valleyColors[layer];
      ctx.beginPath();
      ctx.moveTo(0, h);
      const baseY = h * (0.87 + layer * 0.05);
      for (let s = 0; s <= 12; s++) {
        const px = (s / 12) * w;
        const py =
          baseY -
          Math.sin(s * 0.55 + layer * 1.8 + 0.7) * (22 - layer * 6) -
          Math.cos(s * 0.95) * 8;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    // Gently swaying botanical meadow grass silhouettes along the bottom margin
    ctx.save();
    ctx.strokeStyle = isDark ? "rgba(52, 211, 153, 0.24)" : "rgba(15, 118, 110, 0.22)";
    ctx.lineCap = "round";
    const bladeCount = Math.max(18, Math.floor(w / 52));
    for (let i = 0; i < bladeCount; i++) {
      const gx = (i / bladeCount) * w + (i % 3) * 11;
      const gh = 18 + (i % 5) * 9;
      const sway = Math.sin(t * 1.35 + i * 0.7) * (5 + (i % 3) * 2.5);
      ctx.lineWidth = 1.4 + (i % 2) * 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, h + 2);
      ctx.quadraticCurveTo(gx + sway * 0.45, h - gh * 0.55, gx + sway, h - gh);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 3. EVENING — Serene Blue-Hour Twilight & Floating Warm Sky Lanterns
  // ---------------------------------------------------------------------------
  function drawEvening(ctx, w, h, t, data, isDark) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isDark) {
      // Calm velvety twilight slate-indigo -> dusky plum -> subtle warm horizon
      // Uniformly deep enough so white text reads effortlessly top-to-bottom!
      sky.addColorStop(0, "#0b0e1e");
      sky.addColorStop(0.45, "#17142b");
      sky.addColorStop(0.78, "#281a33");
      sky.addColorStop(1, "#3a2130");
    } else {
      // Native Rose-Linen Twilight (airy & warm so dark ink reads effortlessly!)
      sky.addColorStop(0, "#f1edf9");
      sky.addColorStop(0.48, "#faf2f4");
      sky.addColorStop(0.84, "#fdf1ea");
      sky.addColorStop(1, "#fce5d8");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft distant sunset horizon breath tucked calmly at bottom edge
    const horiz = ctx.createRadialGradient(w * 0.25, h * 1.04, 10, w * 0.25, h * 1.04, Math.max(w, h) * 0.55);
    if (isDark) {
      horiz.addColorStop(0, "rgba(245, 158, 11, 0.24)");
      horiz.addColorStop(0.35, "rgba(225, 29, 72, 0.14)");
      horiz.addColorStop(1, "rgba(225, 29, 72, 0)");
    } else {
      horiz.addColorStop(0, "rgba(251, 146, 60, 0.26)");
      horiz.addColorStop(0.45, "rgba(244, 114, 182, 0.12)");
      horiz.addColorStop(1, "rgba(244, 114, 182, 0)");
    }
    ctx.fillStyle = horiz;
    ctx.fillRect(0, 0, w, h);

    // Subtle silk dusk cloud ribbons
    for (const c of data.eveningClouds) {
      const span = w + c.width * 2;
      const cx = ((c.x * span + t * c.speed * span) % span) - c.width;
      const cy = c.y * h + Math.sin(t * 0.2 + c.phase) * 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, c.height / c.width);
      const rg = ctx.createRadialGradient(0, 0, c.width * 0.04, 0, 0, c.width * 0.5);
      if (isDark) {
        rg.addColorStop(0, `rgba(192, 132, 252, ${(c.alpha * 0.45).toFixed(3)})`);
        rg.addColorStop(1, "rgba(88, 28, 135, 0)");
      } else {
        rg.addColorStop(0, `rgba(255, 255, 255, ${(c.alpha * 1.4).toFixed(3)})`);
        rg.addColorStop(1, "rgba(255, 240, 245, 0)");
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, c.width * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Warm Sky Lanterns rising calmly through twilight
    for (const ln of data.lanterns) {
      const yNorm = 1 - ((ln.y + t * ln.speedY) % 1.12);
      const xNorm = ln.x + Math.sin(t * ln.swayFreq + ln.phase) * ln.swayAmp;
      const lx = xNorm * w;
      const ly = yNorm * h;
      const flicker = 0.8 + 0.2 * Math.sin(t * ln.flickerSpeed + ln.phase);
      const sz = ln.size;

      // Soft warm lantern aura
      ctx.save();
      const auraR = sz * (isDark ? 4.8 : 3.2);
      const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, auraR);
      if (isDark) {
        lg.addColorStop(0, `rgba(255, 224, 150, ${(0.55 * flicker).toFixed(3)})`);
        lg.addColorStop(0.35, `rgba(249, 115, 22, ${(0.22 * flicker).toFixed(3)})`);
        lg.addColorStop(1, "rgba(249, 115, 22, 0)");
      } else {
        lg.addColorStop(0, `rgba(245, 158, 11, ${(0.28 * flicker).toFixed(3)})`);
        lg.addColorStop(1, "rgba(245, 158, 11, 0)");
      }
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Tiny lantern silhouette body (rounded warm rectangle)
      ctx.fillStyle = isDark
        ? `rgba(255, 236, 179, ${(0.88 * flicker).toFixed(3)})`
        : `rgba(217, 119, 6, ${(0.45 * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(lx - sz * 0.42, ly - sz * 0.58, sz * 0.84, sz * 1.12, sz * 0.25);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // 4. NIGHT — Tranquil Northern Lights (Aurora Borealis), Crescent Moon & Stars
  // ---------------------------------------------------------------------------
  function drawNight(ctx, w, h, t, data, isDark) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isDark) {
      // Deep serene midnight velvet — crisp contrast everywhere!
      sky.addColorStop(0, "#040712");
      sky.addColorStop(0.5, "#081022");
      sky.addColorStop(1, "#0c182c");
    } else {
      // Native Moonlit Silver-Blue Light Palette (clean & peaceful!)
      sky.addColorStop(0, "#e8effb");
      sky.addColorStop(0.5, "#f2f6fd");
      sky.addColorStop(1, "#f7f9fe");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 1. Slow Silk Northern Lights (Aurora Borealis) Ribbons in Upper Sky
    ctx.save();
    if (isDark) ctx.globalCompositeOperation = "lighter";
    const ribbons = [
      { baseY: 0.22, amp: 36, freq: 0.0026, speed: 0.28, thick: 135, rgb: isDark ? "20, 184, 166" : "14, 165, 233", alpha: isDark ? 0.16 : 0.11 },
      { baseY: 0.28, amp: 44, freq: 0.0021, speed: -0.22, thick: 165, rgb: isDark ? "56, 189, 248" : "99, 102, 241", alpha: isDark ? 0.13 : 0.09 },
      { baseY: 0.18, amp: 28, freq: 0.0031, speed: 0.18, thick: 110, rgb: isDark ? "129, 140, 248" : "20, 184, 166", alpha: isDark ? 0.11 : 0.08 },
    ];

    for (let rIdx = 0; rIdx < ribbons.length; rIdx++) {
      const rb = ribbons[rIdx];
      const topY = h * rb.baseY;
      const g = ctx.createLinearGradient(0, topY - rb.thick * 0.6, 0, topY + rb.thick);
      g.addColorStop(0, `rgba(${rb.rgb}, 0)`);
      g.addColorStop(0.45, `rgba(${rb.rgb}, ${rb.alpha})`);
      g.addColorStop(0.75, `rgba(${rb.rgb}, ${(rb.alpha * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rb.rgb}, 0)`);

      ctx.fillStyle = g;
      ctx.beginPath();
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        const px = (s / steps) * w;
        const wave =
          Math.sin(px * rb.freq + t * rb.speed + rIdx * 1.9) * rb.amp +
          Math.cos(px * rb.freq * 0.55 - t * rb.speed * 0.7) * (rb.amp * 0.45);
        const py = topY + wave;
        if (s === 0) ctx.moveTo(px, py - rb.thick * 0.45);
        else ctx.lineTo(px, py - rb.thick * 0.45);
      }
      for (let s = steps; s >= 0; s--) {
        const px = (s / steps) * w;
        const wave =
          Math.sin(px * rb.freq + t * rb.speed + rIdx * 1.9) * rb.amp +
          Math.cos(px * rb.freq * 0.55 - t * rb.speed * 0.7) * (rb.amp * 0.45);
        const py = topY + wave;
        ctx.lineTo(px, py + rb.thick * 0.85);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Quiet Crescent Moon Halo (upper-right sky)
    const moonX = w * 0.86;
    const moonY = h * 0.16;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 150);
    if (isDark) {
      moonHalo.addColorStop(0, "rgba(224, 242, 254, 0.24)");
      moonHalo.addColorStop(0.35, "rgba(148, 197, 255, 0.08)");
      moonHalo.addColorStop(1, "rgba(148, 197, 255, 0)");
    } else {
      moonHalo.addColorStop(0, "rgba(99, 102, 241, 0.14)");
      moonHalo.addColorStop(1, "rgba(99, 102, 241, 0)");
    }
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
    ctx.fill();

    // Crisp minimalist crescent moon disc in Dark mode
    if (isDark) {
      ctx.save();
      ctx.fillStyle = "rgba(241, 248, 255, 0.82)";
      ctx.beginPath();
      ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#060c1b";
      ctx.beginPath();
      ctx.arc(moonX + 7, moonY - 4, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Peaceful Twinkling Starfield (Dark mode)
    if (isDark) {
      for (const s of data.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(t * s.twinkleSpeed + s.phase);
        const alpha = s.baseAlpha * twinkle;
        const [r, g, b] = s.tint;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional gentle shooting star every ~9.5s
      const cycle = 9.5;
      const localT = t % cycle;
      if (localT < 0.8) {
        const idx = Math.floor(t / cycle);
        const p = localT / 0.8;
        const sx = w * (0.2 + ((idx * 0.29) % 0.5));
        const sy = h * (0.08 + ((idx * 0.11) % 0.18));
        const hx = sx + w * 0.2 * p;
        const hy = sy + h * 0.11 * p;
        const tp = Math.max(0, p - 0.3);
        const tx = sx + w * 0.2 * tp;
        const ty = sy + h * 0.11 * tp;
        const fade = Math.sin(p * Math.PI);

        const sg = ctx.createLinearGradient(tx, ty, hx, hy);
        sg.addColorStop(0, "rgba(186, 230, 253, 0)");
        sg.addColorStop(1, `rgba(240, 249, 255, ${(0.82 * fade).toFixed(3)})`);
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      }
    }

    // 4. Calm Bioluminescent Firefly Wisps along the lower edge
    ctx.save();
    if (isDark) ctx.globalCompositeOperation = "lighter";
    for (const f of data.nightFireflies) {
      const fx = (((f.x + t * f.speedX) % 1) + 1) % 1 * w;
      const fy = f.y * h + Math.sin(t * 0.7 + f.phase) * 14;
      const glow = 0.25 + 0.75 * Math.abs(Math.sin(t * f.blinkSpeed + f.phase));
      const rad = f.r * (isDark ? 4.5 : 3);
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, rad);
      if (isDark) {
        fg.addColorStop(0, `rgba(103, 232, 249, ${(0.65 * glow).toFixed(3)})`);
        fg.addColorStop(1, "rgba(20, 184, 166, 0)");
      } else {
        fg.addColorStop(0, `rgba(99, 102, 241, ${(0.22 * glow).toFixed(3)})`);
        fg.addColorStop(1, "rgba(99, 102, 241, 0)");
      }
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function mountAtmosphereCanvas() {
    if (!document.body || document.getElementById(CANVAS_ID)) return;

    const canvas = document.createElement("canvas");
    canvas.id = CANVAS_ID;
    canvas.className = "atmosphere-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const data = createSceneData();
    const reducedQuery = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    let width = 0;
    let height = 0;
    let rafId = null;
    let startTime = performance.now();
    let state = readState();

    function resize(force = false) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = Math.max(1, document.documentElement.clientWidth || window.innerWidth);
      const nextH = Math.max(1, document.documentElement.clientHeight || window.innerHeight);
      // Avoid clearing the canvas on mobile scroll when only the browser address bar shifts height
      if (!force && width === nextW && Math.abs(nextH - height) < 120) return;
      width = nextW;
      height = nextH;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function render(now) {
      const t = (now - startTime) / 1000;
      const isDark = state.theme === "dark";
      if (state.daypart === "morning") drawMorning(ctx, width, height, t, data, isDark);
      else if (state.daypart === "afternoon") drawAfternoon(ctx, width, height, t, data, isDark);
      else if (state.daypart === "evening") drawEvening(ctx, width, height, t, data, isDark);
      else drawNight(ctx, width, height, t, data, isDark);
    }

    function loop(now) {
      if (document.hidden || (reducedQuery && reducedQuery.matches)) {
        rafId = null;
        return;
      }
      render(now);
      rafId = requestAnimationFrame(loop);
    }

    function startOrDraw() {
      if (document.hidden) return;
      if (reducedQuery && reducedQuery.matches) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        render(performance.now());
        return;
      }
      if (!rafId) rafId = requestAnimationFrame(loop);
    }

    function syncState() {
      state = readState();
      render(performance.now());
      startOrDraw();
    }

    resize(true);
    render(performance.now());
    startOrDraw();

    let resizeRaf = null;
    window.addEventListener("resize", () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        const prevW = canvas.width;
        const prevH = canvas.height;
        resize(false);
        if (canvas.width !== prevW || canvas.height !== prevH) {
          render(performance.now());
        }
      });
    }, { passive: true });
    document.addEventListener("bodhyanam:themechange", syncState);
    window.addEventListener("bodhyanam:themechange", syncState);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else {
        startOrDraw();
      }
    });

    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(syncState).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-daypart", "data-theme"],
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAtmosphereCanvas, { once: true });
  } else {
    mountAtmosphereCanvas();
  }
})();
