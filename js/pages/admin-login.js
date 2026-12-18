import {
  loginWithEmailRoleGate,
  loginWithGoogleRoleGate,
  renderNavbar,
  watchAuth,
} from "../auth.js";

renderNavbar("navbar-root", null, "admin");
watchAuth(({ profile }) => {
  renderNavbar("navbar-root", profile, "admin");
  if (profile?.role === "admin") window.location.href = "admin.html";
});

const errBox = document.getElementById("admin-login-error");
const googleBtn = document.getElementById("admin-google-btn");
const emailForm = document.getElementById("admin-email-form");
const submitBtn = document.getElementById("admin-submit-btn");

googleBtn.addEventListener("click", async () => {
  errBox.classList.add("hidden");
  googleBtn.disabled = true;
  try {
    await loginWithGoogleRoleGate("admin");
    window.location.href = "admin.html";
  } catch (err) {
    errBox.textContent = err?.message || "Admin Google Sign-In failed.";
    errBox.classList.remove("hidden");
    googleBtn.disabled = false;
  }
});

emailForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  errBox.classList.add("hidden");
  submitBtn.disabled = true;
  submitBtn.textContent = "Verifying Database Role...";
  try {
    await loginWithEmailRoleGate(
      document.getElementById("admin-email").value,
      document.getElementById("admin-password").value,
      "admin"
    );
    window.location.href = "admin.html";
  } catch (err) {
    errBox.textContent = err?.message || "Admin authentication failed.";
    errBox.classList.remove("hidden");
    submitBtn.disabled = false;
    submitBtn.textContent = "Sign In with Email";
  }
});
