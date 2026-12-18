import {
  renderNavbar,
  signInWithGoogleStudent,
  completeGoogleStudentOnboarding,
  watchAuth,
} from "../auth.js";

renderNavbar("navbar-root", null, "register");

const stepGoogle = document.getElementById("step-google");
const stepProfile = document.getElementById("step-profile");
const heading = document.getElementById("reg-heading");
const sub = document.getElementById("reg-sub");
const errBox = document.getElementById("reg-error");
const signedEmail = document.getElementById("signed-in-email");
const nameInput = document.getElementById("input-name");
const usnInput = document.getElementById("input-usn");
const mobileInput = document.getElementById("input-mobile");
const googleBtn = document.getElementById("google-signup-btn");
const completeBtn = document.getElementById("complete-reg-btn");

function showProfileStep(user) {
  stepGoogle.classList.add("hidden");
  stepProfile.classList.remove("hidden");
  heading.textContent = "Complete Your Student Profile";
  sub.textContent =
    "Your Google account is connected. Enter your USN and mobile number to claim +100 Welcome XP.";
  signedEmail.textContent = `Signed in as ${user.email}`;
  if (user.displayName && !nameInput.value) {
    nameInput.value = user.displayName;
  }
}

watchAuth(({ user, profile, loading }) => {
  if (loading) return;
  renderNavbar("navbar-root", profile, "register");
  if (profile) {
    window.location.href = "dashboard.html";
    return;
  }
  if (user) {
    showProfileStep(user);
  }
});

googleBtn.addEventListener("click", async () => {
  errBox.classList.add("hidden");
  googleBtn.disabled = true;
  googleBtn.querySelector("span").textContent = "Connecting to Google...";
  try {
    const res = await signInWithGoogleStudent();
    if (res.redirected) return;
    if (!res.needsOnboarding) {
      window.location.href = "dashboard.html";
    } else if (res.user) {
      showProfileStep(res.user);
    }
  } catch (err) {
    errBox.textContent = err?.message || "Google Sign-In failed.";
    errBox.classList.remove("hidden");
    googleBtn.disabled = false;
    googleBtn.querySelector("span").textContent = "Continue with Google";
  }
});

stepProfile.addEventListener("submit", async (e) => {
  e.preventDefault();
  errBox.classList.add("hidden");
  completeBtn.disabled = true;
  completeBtn.textContent = "Saving Profile...";
  try {
    await completeGoogleStudentOnboarding({
      name: nameInput.value,
      usn: usnInput.value,
      mobile: mobileInput.value,
    });
    window.location.href = "dashboard.html";
  } catch (err) {
    errBox.textContent = err?.message || "Could not complete registration.";
    errBox.classList.remove("hidden");
    completeBtn.disabled = false;
    completeBtn.textContent = "Complete Profile & Claim +100 XP";
  }
});
