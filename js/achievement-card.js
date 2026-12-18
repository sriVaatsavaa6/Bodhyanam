import { escapeHtml } from "./auth.js";
import { icons } from "./icons.js";

export function openAchievementCardModal(data) {
  const existing = document.getElementById("pp-achievement-modal");
  if (existing) existing.remove();

  const shareText = `I secured Rank #${data.rank} on BODHYANAM during the ${data.eventDaysHeld}-day "${data.eventTitle}" meditation challenge with a ${data.streakDays}-day streak and ${data.xp} XP! #Mindfulness #BODHYANAM #MeditationStreak`;

  const backdrop = document.createElement("div");
  backdrop.id = "pp-achievement-modal";
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal-box modal-lg">
      <div class="flex items-center justify-between mb-3">
        <div>
          <h3 style="margin:0;font-size:1.15rem;">Share Your Achievement Card</h3>
          <p class="text-xs text-muted" style="margin:0.2rem 0 0;">Download the high-resolution image and showcase your meditation rank on social media.</p>
        </div>
        <button id="pp-card-close" class="btn btn-outline btn-sm">${icons.close(15)}</button>
      </div>

      <div style="border-radius:0.75rem;overflow:hidden;border:1px solid #e2e8f0;background:#090f1d;">
        <canvas id="pp-card-canvas" style="width:100%;height:auto;display:block;"></canvas>
      </div>

      <div class="grid grid-2 mt-3">
        <button id="pp-card-download" class="btn btn-primary btn-full">${icons.download(15)} Download Achievement Image (PNG)</button>
        <button id="pp-card-share" class="btn btn-outline btn-full">${icons.share(15)} Share Image Directly</button>
      </div>

      <div class="flex items-center justify-between flex-wrap gap-2 mt-3" style="padding-top:0.85rem;border-top:1px solid #f1f5f9;">
        <div class="flex flex-wrap gap-2">
          <a href="https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener" class="btn btn-sm" style="background:#0A66C2;color:#fff;">LinkedIn</a>
          <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener" class="btn btn-sm" style="background:#0f172a;color:#fff;">Share on X</a>
          <a href="https://wa.me/?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener" class="btn btn-sm" style="background:#25D366;color:#090f1d;font-weight:700;">WhatsApp</a>
        </div>
        <button id="pp-card-copy" class="btn btn-outline btn-sm">Copy Caption</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const canvas = document.getElementById("pp-card-canvas");
  const ctx = canvas.getContext("2d");
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#192d23");
  bg.addColorStop(0.55, "#264937");
  bg.addColorStop(1, "#2d5a43");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(1040, 120, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(160, 560, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.fillStyle = "#34d399";
  ctx.font = "700 22px Inter, system-ui, sans-serif";
  ctx.fillText("BODHYANAM  •  MEDITATION ACHIEVEMENT", 76, 100);

  const badgeColor =
    data.rank === 1 ? "#f59e0b" : data.rank === 2 ? "#cbd5e1" : data.rank === 3 ? "#fb923c" : "#10b981";
  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(W - 290, 62, 214, 72, 16);
  ctx.fill();

  ctx.fillStyle = "#090f1d";
  ctx.font = "800 32px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`RANK #${data.rank}`, W - 183, 109);
  ctx.textAlign = "left";

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 56px Inter, system-ui, sans-serif";
  ctx.fillText(String(data.studentName || "Student"), 76, 220);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 24px Inter, system-ui, sans-serif";
  ctx.fillText(`USN: ${data.studentUsn || "-"}   •   ${data.eventTitle}`, 76, 266);

  const stats = [
    { label: "LEADERBOARD POSITION", value: `#${data.rank}`, accent: badgeColor },
    { label: "EVENT DURATION", value: `${data.eventDaysHeld} Days`, accent: "#34d399" },
    { label: "STREAK / TOTAL XP", value: `${data.streakDays}d • ${data.xp} XP`, accent: "#fbbf24" },
  ];

  stats.forEach((st, idx) => {
    const cardX = 76 + idx * 356;
    const cardY = 330;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, 332, 160, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 15px Inter, system-ui, sans-serif";
    ctx.fillText(st.label, cardX + 26, cardY + 46);

    ctx.fillStyle = st.accent;
    ctx.font = "800 38px Inter, system-ui, sans-serif";
    ctx.fillText(st.value, cardX + 26, cardY + 114);
  });

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 18px Inter, system-ui, sans-serif";
  ctx.fillText(
    `Awarded on ${new Date().toLocaleDateString()} for consistent daily mindfulness practice on BODHYANAM`,
    76,
    556
  );

  const dataUrl = canvas.toDataURL("image/png");

  const downloadPng = () => {
    const a = document.createElement("a");
    a.download = `BODHYANAM-rank-${data.rank}-${String(data.studentName || "student")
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
          const file = new File([blob], "BODHYANAM-achievement.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "BODHYANAM Achievement", text: shareText, files: [file] });
            return;
          }
        }
        await navigator.share({ title: "BODHYANAM Achievement", text: shareText });
      } else {
        downloadPng();
      }
    } catch {
      // dismissed
    }
  });
}

