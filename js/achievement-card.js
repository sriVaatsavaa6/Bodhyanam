import { icons } from "./icons.js";

function drawCollectorCard(canvas, data) {
  const ctx = canvas.getContext("2d");
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;

  // Rank-specific collector theme (Gold #1, Sapphire #2, Sunset Bronze #3, Emerald #4+)
  const rank = Number(data.rank) || 1;
  const theme =
    rank === 1
      ? {
          bgStart: "#090f1e",
          bgMid: "#1e1b3a",
          bgEnd: "#3b1d06",
          primary: "#fbbf24",
          secondary: "#f97316",
          glow: "rgba(251, 191, 36, 0.36)",
          badgeText: "#291400",
          tierLabel: "CHAMPION PODIUM",
        }
      : rank === 2
      ? {
          bgStart: "#071120",
          bgMid: "#0c2748",
          bgEnd: "#0b4f6c",
          primary: "#38bdf8",
          secondary: "#2dd4bf",
          glow: "rgba(56, 189, 248, 0.35)",
          badgeText: "#052033",
          tierLabel: "SILVER RUNNER-UP",
        }
      : rank === 3
      ? {
          bgStart: "#120c18",
          bgMid: "#3b132a",
          bgEnd: "#5c2018",
          primary: "#fb7185",
          secondary: "#fb923c",
          glow: "rgba(251, 113, 133, 0.34)",
          badgeText: "#2c0913",
          tierLabel: "BRONZE PODIUM",
        }
      : {
          bgStart: "#071419",
          bgMid: "#0d353b",
          bgEnd: "#0c4a6e",
          primary: "#34d399",
          secondary: "#38bdf8",
          glow: "rgba(52, 211, 153, 0.32)",
          badgeText: "#04261c",
          tierLabel: "MINDFUL FINISHER",
        };

  // 1. Deep Luminous Canvas Backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.55, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Spotlight Aurora Orbs (Kahoot/Wrapped Arena Atmosphere)
  const orb1 = ctx.createRadialGradient(945, 295, 20, 945, 295, 340);
  orb1.addColorStop(0, theme.glow);
  orb1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = orb1;
  ctx.fillRect(550, 0, 650, H);

  const orb2 = ctx.createRadialGradient(140, 560, 10, 140, 560, 280);
  orb2.addColorStop(0, "rgba(14, 165, 233, 0.22)");
  orb2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 240, 480, 390);

  // 3. Subtle Geometric Spotlight Beams & Celebratory Sparkles
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(640, 0);
  ctx.lineTo(840, 0);
  ctx.lineTo(540, H);
  ctx.lineTo(390, H);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(920, 0);
  ctx.lineTo(1060, 0);
  ctx.lineTo(830, H);
  ctx.lineTo(720, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Confetti accent dots (deterministic, crisp)
  const sparkles = [
    [740, 95, 6, theme.primary],
    [1110, 118, 8, theme.secondary],
    [1088, 492, 6, theme.primary],
    [756, 472, 5, "#ffffff"],
    [835, 82, 4, "#ffffff"],
    [1132, 310, 5, theme.primary],
    [665, 195, 4, theme.secondary],
  ];
  sparkles.forEach(([sx, sy, sr, col]) => {
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 4. Outer Glass Collector Frame
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 28, W - 56, H - 56, 28);
  ctx.stroke();
  ctx.restore();

  // 5. Top Brand Pill + Tier Tag
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.roundRect(68, 64, 248, 44, 22);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = theme.primary;
  ctx.beginPath();
  ctx.arc(92, 86, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Outfit, 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("DIVINE PEACE", 110, 92);

  // Tier Pill
  ctx.fillStyle = theme.primary;
  ctx.beginPath();
  ctx.roundRect(330, 64, 232, 44, 22);
  ctx.fill();
  ctx.fillStyle = theme.badgeText;
  ctx.font = "800 15px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(theme.tierLabel, 446, 91);
  ctx.textAlign = "left";
  ctx.restore();

  // 6. Student Name & Event Info (Auto-sized so long names never clip)
  const rawName = String(data.studentName || "Meditation Practitioner").trim();
  let nameSize = 58;
  ctx.font = `800 ${nameSize}px Outfit, system-ui, sans-serif`;
  while (ctx.measureText(rawName).width > 640 && nameSize > 34) {
    nameSize -= 3;
    ctx.font = `800 ${nameSize}px Outfit, system-ui, sans-serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText(rawName, 68, 206);

  // USN + Event Title subtitle
  const usnText = data.studentUsn ? `USN ${data.studentUsn}` : "Verified Student";
  const eventLabel = String(data.eventTitle || "Guided Meditation Series");
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  const subtitle = `${usnText}  •  ${eventLabel}`;
  ctx.fillText(subtitle.length > 52 ? `${subtitle.slice(0, 49)}...` : subtitle, 68, 252);

  // 7. Three Glass Collector Stat Tiles (Event Days, Streak, Total XP)
  const daysHeld = Number(data.eventDaysHeld) || 1;
  const stats = [
    { label: "EVENT DURATION", value: `${daysHeld} ${daysHeld === 1 ? "Day" : "Days"}`, accent: "#ffffff" },
    { label: "STREAK ACHIEVED", value: `${data.streakDays || 0} Days`, accent: theme.primary },
    { label: "TOTAL EARNED", value: `${data.xp || 0} XP`, accent: theme.secondary },
  ];

  stats.forEach((st, i) => {
    const x = 68 + i * 214;
    const y = 312;
    const w = 198;
    const h = 152;

    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 20);
    ctx.fill();

    // Top specular accent bar on each stat tile
    ctx.fillStyle = i === 0 ? "rgba(255,255,255,0.35)" : i === 1 ? theme.primary : theme.secondary;
    ctx.beginPath();
    ctx.roundRect(x + 20, y, w - 40, 4, 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 20);
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "700 13px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(st.label, x + 20, y + 46);

    ctx.fillStyle = st.accent;
    ctx.font = "800 32px Outfit, system-ui, sans-serif";
    ctx.fillText(st.value, x + 20, y + 108);
    ctx.restore();
  });

  // 8. Right Side — Dramatic Collector Rank Medallion Crest
  const cx = 946;
  const cy = 296;

  // Outer dashed halo ring
  ctx.save();
  ctx.strokeStyle = theme.primary;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, 174, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Medallion gradient body
  ctx.save();
  const crestGrad = ctx.createLinearGradient(cx - 145, cy - 145, cx + 145, cy + 145);
  crestGrad.addColorStop(0, theme.primary);
  crestGrad.addColorStop(1, theme.secondary);
  ctx.fillStyle = crestGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 148, 0, Math.PI * 2);
  ctx.fill();

  // Inner obsidian face for dramatic contrast
  ctx.fillStyle = "rgba(9, 14, 26, 0.86)";
  ctx.beginPath();
  ctx.arc(cx, cy, 132, 0, Math.PI * 2);
  ctx.fill();

  // Subtle top highlight arc
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, -Math.PI * 0.8, -Math.PI * 0.2);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = theme.primary;
  ctx.font = "800 18px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("FINAL RANK", cx, cy - 38);

  ctx.fillStyle = "#ffffff";
  ctx.font = rank >= 100 ? "800 74px Outfit, system-ui, sans-serif" : "800 94px Outfit, system-ui, sans-serif";
  ctx.fillText(`#${rank}`, cx, cy + 44);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "700 15px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("LEADERBOARD", cx, cy + 84);
  ctx.textAlign = "left";
  ctx.restore();

  // 9. Clean Verification Footer
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, 522);
  ctx.lineTo(W - 68, 522);
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "600 17px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(
    `Awarded ${new Date().toLocaleDateString()}  •  Consistent Daily Meditation Practice`,
    68,
    562
  );

  ctx.textAlign = "right";
  ctx.fillStyle = theme.primary;
  ctx.font = "800 17px Outfit, system-ui, sans-serif";
  ctx.fillText("Divine Peace Sanctuary", W - 68, 562);
  ctx.textAlign = "left";
  ctx.restore();
}

export function openAchievementCardModal(data) {
  const existing = document.getElementById("pp-achievement-modal");
  if (existing) existing.remove();

  const shareText = `I secured Rank #${data.rank} on Divine Peace during the ${data.eventDaysHeld}-day "${data.eventTitle}" meditation series with a ${data.streakDays}-day streak and ${data.xp} XP! #Mindfulness #DivinePeace`;

  const backdrop = document.createElement("div");
  backdrop.id = "pp-achievement-modal";
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal-box modal-lg">
      <div class="flex items-center justify-between mb-3">
        <div>
          <span class="badge badge-amber" style="margin-bottom:0.35rem;">Collector Achievement Card</span>
          <h3 style="margin:0;font-size:1.3rem;">Share Your Final-Day Rank</h3>
          <p class="text-xs text-muted" style="margin:0.2rem 0 0;">High-resolution 1200×630 PNG ready for LinkedIn, Instagram Stories, WhatsApp, and X.</p>
        </div>
        <button id="pp-card-close" class="btn btn-outline btn-sm" aria-label="Close">${icons.close(15)}</button>
      </div>

      <div style="border-radius:1rem;overflow:hidden;border:1px solid var(--border-strong);background:#090f1e;box-shadow:0 18px 42px -14px rgba(0,0,0,0.45);">
        <canvas id="pp-card-canvas" style="width:100%;height:auto;display:block;"></canvas>
      </div>

      <div class="grid grid-2 mt-3">
        <button id="pp-card-download" class="btn btn-primary btn-full">${icons.download(15)} Download Collector Card (PNG)</button>
        <button id="pp-card-share" class="btn btn-amber btn-full">${icons.share(15)} Share Image Directly</button>
      </div>

      <div class="flex items-center justify-between flex-wrap gap-2 mt-3" style="padding-top:0.9rem;border-top:1px solid var(--border);">
        <div class="flex flex-wrap gap-2">
          <a href="https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener" class="btn btn-sm" style="background:#0A66C2;color:#fff;">LinkedIn</a>
          <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener" class="btn btn-sm" style="background:#0f172a;color:#fff;">Share on X</a>
          <a href="https://wa.me/?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener" class="btn btn-sm" style="background:#25D366;color:#052e16;font-weight:700;">WhatsApp</a>
        </div>
        <button id="pp-card-copy" class="btn btn-outline btn-sm">Copy Caption</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const canvas = document.getElementById("pp-card-canvas");
  drawCollectorCard(canvas, data);

  const dataUrl = canvas.toDataURL("image/png");

  const downloadPng = () => {
    const a = document.createElement("a");
    a.download = `Divine-Peace-Rank-${data.rank}-${String(data.studentName || "student")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.png`;
    a.href = dataUrl;
    a.click();
  };

  document.getElementById("pp-card-close").addEventListener("click", () => backdrop.remove());
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
  document.getElementById("pp-card-download").addEventListener("click", downloadPng);
  document.getElementById("pp-card-copy").addEventListener("click", (e) => {
    navigator.clipboard.writeText(shareText);
    e.currentTarget.textContent = "✓ Caption Copied";
    setTimeout(() => (e.currentTarget.textContent = "Copy Caption"), 2500);
  });
  document.getElementById("pp-card-share").addEventListener("click", async () => {
    try {
      if (navigator.share) {
        const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
        if (blob) {
          const file = new File([blob], "Divine-Peace-Achievement.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "Divine Peace Achievement", text: shareText, files: [file] });
            return;
          }
        }
        await navigator.share({ title: "Divine Peace Achievement", text: shareText });
      } else {
        downloadPng();
      }
    } catch {
      // dismissed
    }
  });
}
