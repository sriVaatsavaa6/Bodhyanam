import { renderNavbar, signInWithGoogleStudent, watchAuth } from "../auth.js";

renderNavbar("navbar-root", null, "login");
watchAuth(({ profile }) => {
  renderNavbar("navbar-root", profile, "login");
  if (profile?.role === "student") window.location.href = "dashboard.html";
});

const btn = document.getElementById("google-login-btn");
const errBox = document.getElementById("login-error");

btn.addEventListener("click", async () => {
  errBox.classList.add("hidden");
  btn.disabled = true;
  btn.querySelector("span").textContent = "Connecting to Google...";
  try {
    const { needsOnboarding } = await signInWithGoogleStudent();
    window.location.href = needsOnboarding ? "register.html" : "dashboard.html";
  } catch (err) {
    errBox.textContent = err?.message || "Google Sign-In failed.";
    errBox.classList.remove("hidden");
    btn.disabled = false;
    btn.querySelector("span").textContent = "Continue with Google";
  }
});
