import {
  loginWithEmailRoleGate,
  loginWithGoogleRoleGate,
  renderNavbar,
  watchAuth,
} from "../auth.js";

renderNavbar("navbar-root", null, "coach");
watchAuth(({ profile }) => {
  renderNavbar("navbar-root", profile, "coach");
  if (profile?.role === "coach" || profile?.role === "admin") {
    window.location.href = "coach.html";
  }
});

const errBox = document.getElementById("coach-login-error");
const googleBtn = document.getElementById("coach-google-btn");
const toggleBtn = document.getElementById("toggle-email-btn");
const emailForm = document.getElementById("coach-email-form");

toggleBtn.addEventListener("click", () => {
  emailForm.classList.toggle("hidden");
});

googleBtn.addEventListener("click", async () => {
  errBox.classList.add("hidden");
  googleBtn.disabled = true;
  try {
    await loginWithGoogleRoleGate("coach");
    window.location.href = "coach.html";
  } catch (err) {
    errBox.textContent = err?.message || "Coach Google Sign-In failed.";
    errBox.classList.remove("hidden");
    googleBtn.disabled = false;
  }
});

emailForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  errBox.classList.add("hidden");
  try {
    await loginWithEmailRoleGate(
      document.getElementById("coach-email").value,
      document.getElementById("coach-password").value,
      "coach"
    );
    window.location.href = "coach.html";
  } catch (err) {
    errBox.textContent = err?.message || "Coach authentication failed.";
    errBox.classList.remove("hidden");
  }
});
