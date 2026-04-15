const STORAGE_KEYS = {
  preferences: "weatherwear.preferences",
  lastRecommendation: "weatherwear.lastRecommendation",
  lastCity: "weatherwear.lastCity"
};

const ICON_MAP = {
  sun: "\u2600",
  cloud: "\u2601",
  umbrella: "\u2602",
  storm: "\u26c8",
  snow: "\u2744",
  fog: "\u3030",
  wind: "\ud83c\udf00",
  jacket: "\ud83e\udde5",
  shirt: "\ud83d\udc55",
  pants: "\ud83d\udc56",
  boots: "\ud83e\udd7e",
  shoe: "\ud83d\udc5f",
  spark: "\u2726"
};

const elements = {
  form: document.getElementById("recommendationForm"),
  cityInput: document.getElementById("cityInput"),
  styleSelect: document.getElementById("styleSelect"),
  paletteInput: document.getElementById("paletteInput"),
  carryInput: document.getElementById("carryInput"),
  autoSaveToggle: document.getElementById("autoSaveToggle"),
  submitButton: document.getElementById("submitButton"),
  messageBanner: document.getElementById("messageBanner"),
  resultTitle: document.getElementById("resultTitle"),
  weatherBadge: document.getElementById("weatherBadge"),
  summaryCard: document.getElementById("summaryCard"),
  summaryLocation: document.getElementById("summaryLocation"),
  summaryHeadline: document.getElementById("summaryHeadline"),
  summaryMeta: document.getElementById("summaryMeta"),
  highlightList: document.getElementById("highlightList"),
  cardsGrid: document.getElementById("cardsGrid"),
  weatherGlyph: document.getElementById("weatherGlyph"),
  networkStatus: document.getElementById("networkStatus"),
  storageStatus: document.getElementById("storageStatus"),
  miniPreview: document.getElementById("miniPreview")
};

function getIcon(iconKey) {
  return ICON_MAP[iconKey] || "\u2726";
}

function updateNetworkStatus() {
  elements.networkStatus.textContent = navigator.onLine ? "Online" : "Offline";
}

function readLocalJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function writeLocalJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function savePreferencesIfEnabled(preferences, city) {
  sessionStorage.setItem(STORAGE_KEYS.lastCity, city);

  if (!elements.autoSaveToggle.checked) {
    localStorage.removeItem(STORAGE_KEYS.preferences);
    elements.storageStatus.textContent = "Session only";
    return;
  }

  writeLocalJson(STORAGE_KEYS.preferences, preferences);
  elements.storageStatus.textContent = "Stored locally";
}

function loadSavedPreferences() {
  const savedPreferences = readLocalJson(STORAGE_KEYS.preferences);
  const savedCity = sessionStorage.getItem(STORAGE_KEYS.lastCity);

  if (savedPreferences) {
    elements.styleSelect.value = savedPreferences.style || "casual";
    elements.paletteInput.value = savedPreferences.colorPalette || "";
    elements.carryInput.value = savedPreferences.alwaysCarry || "";
    elements.storageStatus.textContent = "Stored locally";
  }

  if (savedCity) {
    elements.cityInput.value = savedCity;
  }
}

function setMessage(message, tone = "neutral") {
  elements.messageBanner.textContent = message;
  elements.messageBanner.dataset.tone = tone;
}

function updateMiniPreview(recommendation) {
  if (!recommendation) {
    elements.miniPreview.innerHTML = `
      <div class="mini-preview-icon">\u2600</div>
      <div>
        <p class="status-label">Last recommendation</p>
        <strong>No cached look yet</strong>
      </div>
    `;
    return;
  }

  elements.miniPreview.innerHTML = `
    <div class="mini-preview-icon">${getIcon(recommendation.weather.icon)}</div>
    <div>
      <p class="status-label">Last recommendation</p>
      <strong>${recommendation.location}</strong>
      <p class="status-label">${recommendation.summary}</p>
    </div>
  `;
}

function renderRecommendation(recommendation, source = "live") {
  elements.resultTitle.textContent = source === "cache" ? "Offline recommendation" : "Fresh weather recommendation";
  elements.summaryCard.hidden = false;
  elements.summaryLocation.textContent = recommendation.location;
  elements.summaryHeadline.textContent = recommendation.summary;
  elements.summaryMeta.textContent = `${Math.round(recommendation.weather.temperatureC)} C | Feels like ${Math.round(
    recommendation.weather.feelsLikeC
  )} C | ${recommendation.weather.description}`;
  elements.weatherGlyph.textContent = getIcon(recommendation.weather.icon);
  elements.weatherBadge.innerHTML = `<span class="weather-icon">${getIcon(recommendation.weather.icon)}</span><span>${
    source === "cache" ? "Cached fallback" : "Live weather"
  }</span>`;

  elements.highlightList.innerHTML = recommendation.highlights
    .map((highlight) => `<span class="highlight-chip">${highlight}</span>`)
    .join("");

  elements.cardsGrid.innerHTML = recommendation.cards
    .map(
      (card) => `
        <article class="outfit-card">
          <div class="card-title-row">
            <div class="card-icon">${getIcon(card.icon)}</div>
            <h3>${card.title}</h3>
          </div>
          <p class="card-description">${card.item}</p>
        </article>
      `
    )
    .join("");

  updateMiniPreview(recommendation);
}

function cacheRecommendation(recommendation) {
  writeLocalJson(STORAGE_KEYS.lastRecommendation, recommendation);
}

function loadCachedRecommendation() {
  return readLocalJson(STORAGE_KEYS.lastRecommendation);
}

async function requestRecommendation(payload) {
  const response = await fetch("/api/recommendation", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  console.log(data)

  if (!response.ok) {
    throw new Error(data.error || "Unable to get recommendation.");
  }

  return data;
}

async function handleSubmit(event) {
  event.preventDefault();

  const city = elements.cityInput.value.trim();
  const preferences = {
    style: elements.styleSelect.value,
    colorPalette: elements.paletteInput.value.trim(),
    alwaysCarry: elements.carryInput.value.trim()
  };

  savePreferencesIfEnabled(preferences, city);
  elements.submitButton.disabled = true;
  setMessage("Generating an outfit recommendation from the live forecast...");

  try {
    const recommendation = await requestRecommendation({ city, preferences });
    renderRecommendation(recommendation, "live");
    cacheRecommendation(recommendation);
    setMessage("Live weather loaded and recommendation cached for offline use.", "success");
  } catch (error) {
    const cachedRecommendation = loadCachedRecommendation();

    if (cachedRecommendation) {
      renderRecommendation(cachedRecommendation, "cache");
      setMessage(`${error.message} Showing your last saved recommendation instead.`, "warning");
    } else {
      setMessage(error.message, "error");
    }
  } finally {
    elements.submitButton.disabled = false;
  }
}

function bootFromStorage() {
  loadSavedPreferences();
  updateNetworkStatus();

  const cachedRecommendation = loadCachedRecommendation();
  if (cachedRecommendation) {
    renderRecommendation(cachedRecommendation, "cache");
    setMessage("Loaded your last cached recommendation. Refresh with a city search any time.");
  } else {
    updateMiniPreview(null);
  }
}

window.addEventListener("online", () => {
  updateNetworkStatus();
  setMessage("Connection restored. You can fetch a fresh recommendation again.");
});

window.addEventListener("offline", () => {
  updateNetworkStatus();
  setMessage("You're offline. The app will fall back to your cached recommendation if available.", "warning");
});

elements.form.addEventListener("submit", handleSubmit);

bootFromStorage();
