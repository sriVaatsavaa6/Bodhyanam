import {
  loginWithEmailRoleGate,
  loginWithGoogleRoleGate,
  renderNavbar,
  watchAuth,
} from "../auth.js";

const params = new URLSearchParams(window.location.search);
let selectedRole = params.get("role") === "admin" ? "admin" : "coach";

const errBox = document.getElementById("staff-login-error");
const googleBtn = document.getElementById("staff-google-btn");
const googleLabel = document.getElementById("staff-google-label");
const emailLabel = document.getElementById("staff-email-label");
const emailInput = document.getElementById("staff-email");
const submitBtn = document.getElementById("staff-submit-btn");
const subText = document.getElementById("staff-sub");
const coachTab = document.getElementById("role-btn-coach");
const adminTab = document.getElementById("role-btn-admin");
const coachImg = document.getElementById("staff-img-coach");
const adminImg = document.getElementById("staff-img-admin");
const visualBadge = document.getElementById("staff-visual-badge");
const visualTitle = document.getElementById("staff-visual-title");
const visualDesc = document.getElementById("staff-visual-desc");

function applyRoleUi(role) {
  selectedRole = role;
  const isAdmin = role === "admin";
  coachTab.classList.toggle("active", !isAdmin);
  coachTab.setAttribute("aria-selected", String(!isAdmin));
  adminTab.classList.toggle("active", isAdmin);
  adminTab.setAttribute("aria-selected", String(isAdmin));

  if (coachImg) coachImg.classList.toggle("is-active", !isAdmin);
  if (adminImg) adminImg.classList.toggle("is-active", isAdmin);
  if (visualBadge) visualBadge.textContent = isAdmin ? "Admin Console" : "Coach Studio";
  if (visualTitle) {
    visualTitle.textContent = isAdmin
      ? "Platform oversight with effortless clarity."
      : "Guide live sessions with calm precision.";
  }
  if (visualDesc) {
    visualDesc.textContent = isAdmin
      ? "Manage authorized staff, oversee coach schedules, configure XP rules, and monitor campus leaderboards."
      : "Schedule one-time or recurring Google Meet classes, verify attendance, and inspire student streaks.";
  }

  subText.textContent = isAdmin
    ? "Sign in with an authorized Administrator email to access full platform controls."
    : "Sign in with an authorized Coach email to schedule meditation classes and manage attendance.";
  googleLabel.textContent = isAdmin
    ? "Continue with Google as Admin"
    : "Continue with Google as Coach";
  emailLabel.textContent = isAdmin ? "Admin Email" : "Coach Email";
  emailInput.placeholder = isAdmin ? "admin@divinepeace.app" : "coach@divinepeace.app";
  submitBtn.textContent = isAdmin ? "Sign In to Admin Console" : "Sign In to Coach Studio";
  errBox.classList.add("hidden");
}

coachTab.addEventListener("click", () => applyRoleUi("coach"));
adminTab.addEventListener("click", () => applyRoleUi("admin"));
applyRoleUi(selectedRole);

renderNavbar("navbar-root", null, selectedRole);
watchAuth(({ profile }) => {
  renderNavbar("navbar-root", profile, selectedRole);
  if (profile?.role === "admin" && selectedRole === "admin") {
    window.location.href = "admin.html";
  } else if ((profile?.role === "coach" || profile?.role === "admin") && selectedRole === "coach") {
    window.location.href = "coach.html";
  }
});

googleBtn.addEventListener("click", async () => {
  errBox.classList.add("hidden");
  googleBtn.disabled = true;
  googleLabel.textContent = "Verifying role in database...";
  try {
    await loginWithGoogleRoleGate(selectedRole);
    window.location.href = selectedRole === "admin" ? "admin.html" : "coach.html";
  } catch (err) {
    errBox.textContent = err?.message || "Google Sign-In failed.";
    errBox.classList.remove("hidden");
    googleBtn.disabled = false;
    applyRoleUi(selectedRole);
  }
});

document.getElementById("staff-email-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  errBox.classList.add("hidden");
  submitBtn.disabled = true;
  submitBtn.textContent = "Verifying role in database...";
  try {
    await loginWithEmailRoleGate(
      emailInput.value,
      document.getElementById("staff-password").value,
      selectedRole
    );
    window.location.href = selectedRole === "admin" ? "admin.html" : "coach.html";
  } catch (err) {
    errBox.textContent = err?.message || "Authentication failed.";
    errBox.classList.remove("hidden");
    submitBtn.disabled = false;
    applyRoleUi(selectedRole);
  }
});
