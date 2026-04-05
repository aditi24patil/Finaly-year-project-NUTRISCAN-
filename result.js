document.addEventListener("DOMContentLoaded", function () {
  // Keep frontend color/status logic aligned with the backend nutrient thresholds.
  const BACKEND_LIMITS = {
    sugar: 22,
    fat: 17.5,
    sodium: 600,
    energy: 300
  };

  // Cache the main result-page elements so rendering logic stays concise.
  const el = {
    shell: document.getElementById("resultShell"),
    hero: document.getElementById("tlHero"),
    needle: document.getElementById("tlNeedle"),
    label: document.getElementById("tlLabel"),
    humanLine: document.getElementById("tlHumanLine"),
    summaryChip: document.getElementById("tlSummaryChip"),
    decisionLine: document.getElementById("tlDecisionLine"),
    recommendationText: document.getElementById("tlRecommendationText"),
    nutrients: document.getElementById("tlNutrients"),
    resultReveal: document.getElementById("resultRevealOverlay"),
    resultRevealText: document.getElementById("resultRevealText")
  };

  /* ---------- RESULT DATA ---------- */
  /* Read the last scan result saved in localStorage by the scan page. */
  function getScanData() {
    const raw = localStorage.getItem("scanResult");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /* ---------- METER NEEDLE ---------- */
  /* Rotate the gauge needle to match the current verdict score. */
  function setNeedle(score) {
    const angle = -90 + (score / 100) * 180;
    el.needle.style.transform = `rotate(${angle}deg)`;
  }

  /* ---------- NUTRIENT STATUS COLORS ---------- */
  /* Convert each nutrient value into a traffic-light color using backend limits. */
  function getColor(field, value) {
    if (value === null || value === undefined) return "gray";

    if (!Object.prototype.hasOwnProperty.call(BACKEND_LIMITS, field)) {
      return "gray";
    }

    return value > BACKEND_LIMITS[field] ? "red" : "green";
  }

  /* ---------- STATUS TEXT ---------- */
  /* Build the small status labels and reasoning line shown on the result page. */
  function getStatusLabel(color) {
    if (color === "red") return "High";
    if (color === "green") return "Within limit";
    return "N/A";
  }

  function buildWhyLine(data) {
    if (Array.isArray(data.explanations) && data.explanations.length) {
      return `Why this result: ${data.explanations.join(", ")}.`;
    }

    return "No readable nutrient values detected.";
  }

  function buildRecommendation(prediction) {
    if (prediction === "healthy") {
      return "A strong everyday option, as long as the rest of the meal stays balanced.";
    }

    if (prediction === "moderate") {
      return "Fine once in a while, but best not treated like a daily staple.";
    }

    return "Best kept rare, especially when you have a lighter alternative available.";
  }

  function buildHumanLine(prediction) {
    if (prediction === "healthy") {
      return "A solid pick with a cleaner nutrition profile.";
    }

    if (prediction === "moderate") {
      return "Not a bad pick, but it comes with a few trade-offs.";
    }

    return "This one needs a second look before becoming a regular choice.";
  }

  function buildSummaryChip(values) {
    let highCount = 0;

    Object.keys(values).forEach((field) => {
      if (getColor(field, values[field]) === "red") {
        highCount += 1;
      }
    });

    if (highCount === 0) {
      return "All checked nutrients within limit";
    }

    if (highCount === 1) {
      return "1 nutrient above limit";
    }

    return `${highCount} nutrients above limit`;
  }

  /* ---------- DISPLAY LABELS ---------- */
  /* Convert backend field names into user-friendly nutrient titles. */
  function formatName(field) {
    const map = {
      sugar: "Sugar",
      fat: "Total Fat",
      sodium: "Sodium",
      energy: "Energy"
    };
    return map[field] || field;
  }

  /* ---------- DISPLAY UNITS ---------- */
  /* Show the correct measurement unit beside each nutrient value. */
  function getUnit(field) {
    if (field === "sodium") return "mg";
    if (field === "energy") return "kcal";
    return "g";
  }

  /* ---------- RESULT CARD RENDERING ---------- */
  /* Render the extracted nutrient cards into the result panel. */
  function renderNutrients(values) {
    el.nutrients.innerHTML = "";

    Object.keys(values).forEach((field, index) => {
      const value = values[field];
      const color = getColor(field, value);
      const status = getStatusLabel(color);

      const div = document.createElement("div");
      div.className = `nutrient ${color}`;
      div.style.setProperty("--nutrient-delay", `${index * 90}ms`);

      div.innerHTML = `
        <div class="nutrient-top">
          <span class="nutrient-name">${formatName(field)}</span>
          <span class="nutrient-value">
            ${value !== null ? `${value} ${getUnit(field)}` : "N/A"}
          </span>
        </div>

        <div class="nutrient-bar ${color}"></div>
        <div class="nutrient-status ${color}">${status}</div>
      `;

      el.nutrients.appendChild(div);

      window.requestAnimationFrame(() => {
        div.classList.add("is-visible");
      });
    });
  }

  function startVerdictAnimations() {
    if (el.hero) {
      el.hero.classList.add("is-glowing");
    }

    if (el.recommendationText) {
      const recommendationBox = el.recommendationText.closest(".tl-recommendation-box");
      if (recommendationBox) {
        recommendationBox.classList.add("is-entering");
      }
    }
  }

  function startRevealSequence() {
    if (!el.resultReveal || !el.resultRevealText) {
      startVerdictAnimations();
      return;
    }

    const stages = [
      "Scanning...",
      "Reading nutrients...",
      "Health verdict ready"
    ];

    stages.forEach((text, index) => {
      window.setTimeout(() => {
        el.resultRevealText.textContent = text;
      }, index * 1100);
    });

    window.setTimeout(() => {
      el.resultReveal.classList.add("is-complete");
      startVerdictAnimations();
    }, 3400);
  }

  /* ---------- PAGE LOAD FLOW ---------- */
  /* Read the scan result, set the verdict styling, and render all nutrient cards. */
  const data = getScanData();

  if (!data || !data.values) {
    window.location.href = "scan.html";
    return;
  }

  el.label.textContent = data.prediction || "UNKNOWN";

  const prediction = (data.prediction || "").trim().toLowerCase();

  el.hero.classList.remove("tl-healthy", "tl-moderate", "tl-high");
  el.humanLine.textContent = buildHumanLine(prediction);
  el.summaryChip.textContent = buildSummaryChip(data.values);
  el.decisionLine.textContent = buildWhyLine(data);
  el.recommendationText.textContent = buildRecommendation(prediction);

  if (prediction === "healthy") {
    el.hero.classList.add("tl-healthy");
    setNeedle(20);
  }
  else if (prediction === "moderate") {
    el.hero.classList.add("tl-moderate");
    setNeedle(55);
  }
  else {
    el.hero.classList.add("tl-high");
    setNeedle(85);
  }

  renderNutrients(data.values);
  startRevealSequence();

});
