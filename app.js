// Resolve which backend URL the frontend should call in local and hosted modes.
function resolveMlApiBaseUrl() {
  const stored = localStorage.getItem("mlApiBaseUrl");
  if (stored) return stored;

  if (window.location.protocol === "file:") {
    return "http://127.0.0.1:8000";
  }

  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return "http://localhost:8000";
  }

  return window.location.origin;
}

const ML_API_BASE_URL = resolveMlApiBaseUrl();
window.NUTRISCAN_ML_API_BASE_URL = ML_API_BASE_URL;

/* ---------- THEME HELPERS ---------- */
/* Store, apply, and toggle the site theme between light and dark modes. */
function getStoredTheme() {
  return localStorage.getItem("themeMode") || "light";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

function toggleTheme() {
  const next = getStoredTheme() === "dark" ? "light" : "dark";
  localStorage.setItem("themeMode", next);
  applyTheme(next);
}

applyTheme(getStoredTheme());

/* ---------- PAGE INTERACTIONS ---------- */
/* Wire up homepage interactions like the theme toggle, facts carousel, and info bubbles. */
document.addEventListener("DOMContentLoaded", () => {
  const themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", toggleTheme);
  }

  const startCta = document.querySelector('.cta-btn[href="scan.html"]');
  if (startCta) {
    startCta.addEventListener("click", (event) => {
      event.preventDefault();
      document.body.classList.add("is-launching-scan");
      window.setTimeout(() => {
        window.location.href = "scan.html";
      }, 240);
    });
  }

  const factEl = document.getElementById("fact");
  if (factEl) {
    const facts = [
      "🥦 Broccoli has more Vitamin C than an orange",
      "🧂 Too much salt can sneak up on you",
      "🍭 Less sugar today = more energy tomorrow",
      "🥗 Fiber keeps you fuller for longer",
      "📦 Labels don’t lie — read them"
    ];

    let factIndex = 0;
    factEl.innerText = "• " + facts[0];
    factEl.style.transform = "translateY(0)";

    setInterval(() => {
      factEl.style.transform = "translateY(-120%)";

      setTimeout(() => {
        factIndex = (factIndex + 1) % facts.length;
        factEl.innerText = "• " + facts[factIndex];
        factEl.style.transform = "translateY(120%)";

        setTimeout(() => {
          factEl.style.transform = "translateY(0)";
        }, 60);
      }, 350);
    }, 4500);
  }

  const bubbleInfo = document.getElementById("bubbleInfo");
  const bubbleTitle = document.getElementById("bubbleTitle");
  const bubbleBody = document.getElementById("bubbleBody");
  const bubbles = document.querySelectorAll(".orb[data-title]");

  if (bubbleInfo && bubbleTitle && bubbleBody && bubbles.length) {
    bubbles.forEach((bubble) => {
      bubble.addEventListener("click", () => {
        const title = bubble.getAttribute("data-title") || "Why labels matter";
        const body = bubble.getAttribute("data-body") || "";
        bubbleTitle.textContent = title;
        bubbleBody.textContent = body;
        bubbleInfo.classList.remove("is-active");
        void bubbleInfo.offsetWidth;
        bubbleInfo.classList.add("is-active");
      });
    });
  }
});

/* ---------- IMAGE PICKER ---------- */
/* Open the hidden file input when the user taps the upload button. */
function uploadImage() {
  const input = document.getElementById("imageInput");
  if (!input) return;
  input.click();
}

const imageInput = document.getElementById("imageInput");

/* ---------- IMAGE SELECTION EVENT ---------- */
/* Start scanning as soon as the user selects an image file. */
if (imageInput) {
  imageInput.addEventListener("change", handleScan);
}

/* ---------- SCAN REQUEST PREP ---------- */
/* Validate the chosen file and pass it to the backend request flow. */
async function handleScan(event) {
  const file = event?.target?.files?.[0];

  if (!file) {
    alert("Please select an image.");
    return;
  }

  await submitScan(file);
}

/* ---------- BACKEND SCAN REQUEST ---------- */
/* Send the label image to the backend, store the response, and move to the result page. */
async function submitScan(file) {
  try {
    document.body.style.cursor = "wait";

    const form = new FormData();
    form.append("image", file);

    const res = await fetch(`${ML_API_BASE_URL}/predict`, {
      method: "POST",
      body: form
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Scan failed.");
    }

    if (!data || !data.values) {
      throw new Error("Could not extract nutrition data. Try a clearer image.");
    }

    localStorage.setItem("scanResult", JSON.stringify(data));

    document.body.style.cursor = "default";
    window.location.href = "result.html";

  } catch (err) {
    document.body.style.cursor = "default";
    alert(err.message || "Something went wrong.");
  }
}
