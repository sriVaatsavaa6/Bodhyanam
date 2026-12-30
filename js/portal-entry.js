import { playNotificationChime } from "./notifications.js";

const SESSION_KEY = "bodhyanam_portal_entered";

const DAYPART_THEMES = {
  morning: {
    cue: "Morning Forest Sanctuary",
    headline1: "Breathe in the morning air.",
    headline2: "Welcome to Divine Peace.",
    leafColors: ["#86efac", "#bbf7d0", "#fde68a", "#fdba74"],
    moteColor: "255, 236, 179",
    rayColor: "255, 224, 150",
    mistColor: "255, 245, 232",
    isNightFirefly: false,
  },
  afternoon: {
    cue: "Sunlit Alpine Clearing",
    headline1: "Step away from the noise.",
    headline2: "Welcome to Divine Peace.",
    leafColors: ["#4ade80", "#86efac", "#a7f3d0", "#fef08a"],
    moteColor: "235, 252, 255",
    rayColor: "224, 247, 255",
    mistColor: "232, 248, 255",
    isNightFirefly: false,
  },
  evening: {
    cue: "Golden-Hour Valley",
    headline1: "Unwind with the sunset.",
    headline2: "Welcome to Divine Peace.",
    leafColors: ["#fdba74", "#fca5a5", "#fcd34d", "#a7f3d0"],
    moteColor: "255, 214, 120",
    rayColor: "255, 176, 112",
    mistColor: "255, 224, 200",
    isNightFirefly: true,
  },
  night: {
    cue: "Starlit Pine Sanctuary",
    headline1: "Enter deep night stillness.",
    headline2: "Welcome to Divine Peace.",
    leafColors: ["#67e8f9", "#34d399", "#a5b4fc", "#5eead4"],
    moteColor: "103, 232, 249",
    rayColor: "56, 189, 248",
    mistColor: "148, 197, 255",
    isNightFirefly: true,
  },
};

function startNatureCanvas(canvas, theme) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  let w = 0;
  let h = 0;
  let rafId = null;
  let running = true;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  // Drifting botanical leaves & blossom petals
  const leaves = Array.from({ length: 24 }, (_, i) => ({
    x: (i / 24) * 1.15 - 0.08 + Math.random() * 0.06,
    y: Math.random() * 1.1 - 0.1,
    size: 5 + Math.random() * 7.5,
    speedY: 0.032 + Math.random() * 0.045,
    speedX: 0.015 + Math.random() * 0.025,
    swayAmp: 14 + Math.random() * 24,
    swayFreq: 1.2 + Math.random() * 1.4,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 2.1,
    phase: Math.random() * Math.PI * 2,
    color: theme.leafColors[i % theme.leafColors.length],
    alpha: 0.55 + Math.random() * 0.35,
  }));

  // Floating sunlit pollen motes / glowing fireflies
  const motes = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: 0.25 + Math.random() * 0.72,
    r: theme.isNightFirefly ? 2.2 + Math.random() * 2.6 : 1.5 + Math.random() * 2.2,
    speedY: 0.012 + Math.random() * 0.022,
    sway: 0.008 + Math.random() * 0.016,
    phase: Math.random() * Math.PI * 2,
    blinkSpeed: 1.6 + Math.random() * 2.2,
  }));

  const start = performance.now();

  const drawFrame = (now) => {
    if (!running) return;
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, w, h);

    // 1. Volumetric Sunbeams / Moonlight Rays filtering through upper canopy
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const rayCount = 4;
    for (let i = 0; i < rayCount; i++) {
      const originX = w * (0.28 + i * 0.16) + Math.sin(t * 0.5 + i) * 24;
      const spread = w * (0.065 + (i % 2) * 0.03);
      const driftX = w * 0.14;
      const shimmer = 0.72 + 0.28 * Math.sin(t * 0.9 + i * 1.4);

      const g = ctx.createLinearGradient(originX, 0, originX + driftX, h * 0.85);
      g.addColorStop(0, `rgba(${theme.rayColor}, ${(0.22 * shimmer).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${theme.rayColor}, ${(0.08 * shimmer).toFixed(3)})`);
      g.addColorStop(1, `rgba(${theme.rayColor}, 0)`);

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(originX - spread * 0.4, 0);
      ctx.lineTo(originX + spread * 0.4, 0);
      ctx.lineTo(originX + driftX + spread * 1.3, h * 0.92);
      ctx.lineTo(originX + driftX - spread * 0.7, h * 0.92);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Soft Valley Mist Drifting Along the Forest Floor
    for (let i = 0; i < 2; i++) {
      const baseY = h * (0.76 + i * 0.1);
      const drift = t * (22 + i * 12) * (i === 0 ? 1 : -1);
      const mg = ctx.createLinearGradient(0, baseY - 50, 0, h);
      mg.addColorStop(0, `rgba(${theme.mistColor}, 0)`);
      mg.addColorStop(0.5, `rgba(${theme.mistColor}, ${i === 0 ? "0.14" : "0.20"})`);
      mg.addColorStop(1, `rgba(${theme.mistColor}, 0.04)`);

      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let s = 0; s <= 8; s++) {
        const px = (s / 8) * w;
        const py = baseY + Math.sin((px + drift) * 0.005 + i * 2) * 18;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Tumbling Botanical Leaves Drifting on the Breeze
    for (const lf of leaves) {
      const yPos = ((lf.y + t * lf.speedY) % 1.18) * h - h * 0.08;
      const xBase = ((lf.x + t * lf.speedX) % 1.2) * w - w * 0.1;
      const xPos = xBase + Math.sin(t * lf.swayFreq + lf.phase) * lf.swayAmp;
      const angle = lf.rot + t * lf.rotSpeed;
      const flip = 0.55 + 0.45 * Math.cos(t * 2.1 + lf.phase);

      ctx.save();
      ctx.translate(xPos, yPos);
      ctx.rotate(angle);
      ctx.scale(1, flip);
      ctx.globalAlpha = lf.alpha;
      ctx.fillStyle = lf.color;

      // Crisp organic leaf shape
      ctx.beginPath();
      ctx.moveTo(-lf.size, 0);
      ctx.quadraticCurveTo(0, -lf.size * 0.72, lf.size, 0);
      ctx.quadraticCurveTo(0, lf.size * 0.72, -lf.size, 0);
      ctx.fill();

      // Subtle center vein
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-lf.size * 0.7, 0);
      ctx.lineTo(lf.size * 0.7, 0);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Rising Sunlit Motes / Glowing Forest Fireflies
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const m of motes) {
      const my = (1 - ((1 - m.y + t * m.speedY) % 0.85)) * h;
      const mx = (m.x + Math.sin(t * 0.9 + m.phase) * m.sway) * w;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * m.blinkSpeed + m.phase));
      const rad = m.r * (theme.isNightFirefly ? 4.2 : 3);

      const g = ctx.createRadialGradient(mx, my, 0, mx, my, rad);
      g.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * glow).toFixed(3)})`);
      g.addColorStop(0.35, `rgba(${theme.moteColor}, ${(0.55 * glow).toFixed(3)})`);
      g.addColorStop(1, `rgba(${theme.moteColor}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    rafId = requestAnimationFrame(drawFrame);
  };

  rafId = requestAnimationFrame(drawFrame);

  return () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
  };
}

function launchPortal({ force = false } = {}) {
  window.__dpPortalReady = true;

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const prerendered = document.getElementById("bodhyanam-portal-overlay");

  if (reducedMotion && !force) {
    document.documentElement.classList.remove("portal-pending");
    if (prerendered) prerendered.remove();
    return;
  }

  if (!force) {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        document.documentElement.classList.remove("portal-pending");
        if (prerendered) prerendered.remove();
        return;
      }
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore storage restrictions
    }
  }

  const dp = document.documentElement.getAttribute("data-daypart") || "morning";
  const theme = DAYPART_THEMES[dp] || DAYPART_THEMES.morning;

  const mainEl = document.querySelector("main.main-content");
  if (mainEl) mainEl.classList.add("portal-world-waiting");

  let overlay = prerendered;
  if (overlay && !force) {
    // Hydrate the already first-painted overlay in place (zero flash / zero DOM blink)
    overlay.classList.remove("portal-prerender", "is-opening");
    const ey = overlay.querySelector("#portal-eyebrow");
    const hl = overlay.querySelector("#portal-headline");
    if (ey) ey.textContent = theme.cue;
    if (hl) hl.textContent = theme.headline1;
  } else {
    if (overlay) overlay.remove();
    overlay = document.createElement("div");
    overlay.id = "bodhyanam-portal-overlay";
    overlay.className = "portal-entry-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Entering Divine Peace Nature Meditation Sanctuary");

    overlay.innerHTML = `
      <canvas id="portal-nature-canvas" class="portal-nature-canvas" aria-hidden="true"></canvas>

      <!-- Distant Misty Mountain Ridge -->
      <svg class="portal-mountains" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,256 C180,190 320,120 500,170 C680,220 820,90 1040,145 C1220,190 1340,130 1440,165 L1440,320 L0,320 Z" fill="currentColor" opacity="0.24"/>
        <path d="M0,280 C220,210 420,250 660,185 C880,125 1120,235 1440,190 L1440,320 L0,320 Z" fill="currentColor" opacity="0.4"/>
      </svg>

      <!-- Left Parting Pine Forest & Swaying Hanging Willow Branches -->
      <div class="portal-forest-curtain portal-forest-left" aria-hidden="true">
        <svg class="portal-trees-svg" viewBox="0 0 420 640" preserveAspectRatio="xMinYMax slice">
          <g opacity="0.45" fill="currentColor"><polygon points="245,165 170,340 205,340 150,475 190,475 135,640 355,640 300,475 338,475 285,340 320,340"/></g>
          <g opacity="0.72" fill="currentColor"><polygon points="140,85 55,260 95,260 35,415 80,415 15,640 265,640 200,415 245,415 185,260 225,260"/></g>
          <g opacity="0.94" fill="currentColor"><polygon points="45,40 -40,235 5,235 -60,410 -10,410 -80,640 175,640 105,410 150,410 85,235 130,235"/></g>
        </svg>
        <svg class="portal-branch-svg portal-branch-left" viewBox="0 0 360 240" fill="none">
          <path d="M-10,18 C75,45 155,70 250,132" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
          <path d="M68,42 C72,90 64,132 52,175" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
          <path d="M132,66 C142,112 136,158 122,202" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
          <path d="M192,98 C206,136 205,172 195,205" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.48"/>
          <ellipse cx="52" cy="112" rx="14" ry="5" transform="rotate(-32 52 112)" fill="currentColor" opacity="0.72"/>
          <ellipse cx="75" cy="138" rx="15" ry="5" transform="rotate(28 75 138)" fill="currentColor" opacity="0.68"/>
          <ellipse cx="122" cy="128" rx="16" ry="5.5" transform="rotate(-28 122 128)" fill="currentColor" opacity="0.74"/>
          <ellipse cx="146" cy="162" rx="15" ry="5" transform="rotate(25 146 162)" fill="currentColor" opacity="0.66"/>
          <ellipse cx="196" cy="154" rx="14" ry="4.5" transform="rotate(-24 196 154)" fill="currentColor" opacity="0.62"/>
          <ellipse cx="236" cy="128" rx="16" ry="5" transform="rotate(18 236 128)" fill="currentColor" opacity="0.68"/>
        </svg>
      </div>

      <!-- Right Parting Pine Forest & Swaying Hanging Willow Branches -->
      <div class="portal-forest-curtain portal-forest-right" aria-hidden="true">
        <svg class="portal-trees-svg" viewBox="0 0 420 640" preserveAspectRatio="xMaxYMax slice">
          <g opacity="0.45" fill="currentColor"><polygon points="175,170 100,340 135,340 80,475 120,475 65,640 285,640 230,475 268,475 215,340 250,340"/></g>
          <g opacity="0.72" fill="currentColor"><polygon points="280,90 195,260 235,260 175,415 220,415 155,640 405,640 340,415 385,415 325,260 365,260"/></g>
          <g opacity="0.94" fill="currentColor"><polygon points="375,35 290,235 335,235 270,410 315,410 245,640 500,640 430,410 480,410 415,235 460,235"/></g>
        </svg>
        <svg class="portal-branch-svg portal-branch-right" viewBox="0 0 360 240" fill="none">
          <path d="M370,18 C285,45 205,70 110,132" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
          <path d="M292,42 C288,90 296,132 308,175" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
          <path d="M228,66 C218,112 224,158 238,202" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
          <path d="M168,98 C154,136 155,172 165,205" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.48"/>
          <ellipse cx="308" cy="112" rx="14" ry="5" transform="rotate(32 308 112)" fill="currentColor" opacity="0.72"/>
          <ellipse cx="285" cy="138" rx="15" ry="5" transform="rotate(-28 285 138)" fill="currentColor" opacity="0.68"/>
          <ellipse cx="238" cy="128" rx="16" ry="5.5" transform="rotate(28 238 128)" fill="currentColor" opacity="0.74"/>
          <ellipse cx="214" cy="162" rx="15" ry="5" transform="rotate(-25 214 162)" fill="currentColor" opacity="0.66"/>
          <ellipse cx="164" cy="154" rx="14" ry="4.5" transform="rotate(24 164 154)" fill="currentColor" opacity="0.62"/>
          <ellipse cx="124" cy="128" rx="16" ry="5" transform="rotate(-18 124 128)" fill="currentColor" opacity="0.68"/>
        </svg>
      </div>

      <!-- Center Sanctuary Clearing Emblem & Breath Cue -->
      <div class="portal-stage">
        <div class="portal-ripple portal-ripple-1" aria-hidden="true"></div>
        <div class="portal-ripple portal-ripple-2" aria-hidden="true"></div>
        <div class="portal-ripple portal-ripple-3" aria-hidden="true"></div>

        <div class="portal-emblem" aria-hidden="true" style="padding:0;overflow:hidden;">
          <img src="assets/divine-peace-logo.png" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" />
        </div>

        <div id="portal-eyebrow" class="portal-eyebrow">${theme.cue}</div>
        <div id="portal-headline" class="portal-headline">${theme.headline1}</div>
        <div class="portal-sub">Step through the pines into stillness</div>

        <button id="portal-enter-btn" type="button" class="portal-enter-btn">
          Enter Sanctuary &rarr;
        </button>
      </div>
    `;

    document.body.appendChild(overlay);
  }

  const natureCanvas = document.getElementById("portal-nature-canvas");
  const stopNature = natureCanvas ? startNatureCanvas(natureCanvas, theme) : () => {};

  let dismissed = false;
  let swapTimer = null;
  let autoTimer = null;

  const dismissPortal = (withChime = false) => {
    if (dismissed) return;
    dismissed = true;
    if (swapTimer) clearTimeout(swapTimer);
    if (autoTimer) clearTimeout(autoTimer);

    if (withChime) {
      try {
        playNotificationChime(true);
      } catch {
        // ignore audio errors
      }
    }

    document.documentElement.classList.remove("portal-pending");
    overlay.classList.add("is-opening");
    if (mainEl) {
      mainEl.classList.remove("portal-world-waiting");
      mainEl.classList.add("portal-world-enter");
      setTimeout(() => mainEl.classList.remove("portal-world-enter"), 1150);
    }

    setTimeout(() => {
      stopNature();
      overlay.remove();
    }, 920);
  };

  swapTimer = setTimeout(() => {
    const headline = document.getElementById("portal-headline");
    if (!headline || dismissed) return;
    headline.classList.add("is-fading");
    setTimeout(() => {
      if (!headline || dismissed) return;
      headline.textContent = theme.headline2;
      headline.classList.remove("is-fading");
    }, 260);
  }, 1450);

  autoTimer = setTimeout(() => dismissPortal(false), 2900);

  const enterBtn = document.getElementById("portal-enter-btn");
  if (enterBtn) {
    enterBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dismissPortal(true);
    });
  }

  overlay.addEventListener("click", () => dismissPortal(true));
  const onKey = (e) => {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
      window.removeEventListener("keydown", onKey);
      dismissPortal(false);
    }
  };
  window.addEventListener("keydown", onKey);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => launchPortal({ force: false }), { once: true });
} else {
  launchPortal({ force: false });
}

document.addEventListener("click", (e) => {
  const replayBtn = e.target.closest("#replay-portal-btn");
  if (!replayBtn) return;
  window.scrollTo({ top: 0, behavior: "smooth" });
  launchPortal({ force: true });
});
