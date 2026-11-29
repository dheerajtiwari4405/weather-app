const API_KEY = "226cfb4362f1523cce4ac4a87120a9df"; // Type your OpenWeatherMap API key here

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const errorBox = document.getElementById("errorBox");
const loadingBox = document.getElementById("loadingBox");
const loadingText = document.getElementById("loadingText");
const weatherContent = document.getElementById("weatherContent");
const forecastGrid = document.getElementById("forecastGrid");
const forecastNote = document.getElementById("forecastNote");

const rocketClock = document.getElementById("rocketClock");
const clockLocationLabel = document.getElementById("clockLocationLabel");
const liveDateLabel = document.getElementById("liveDateLabel");

let clockInterval = null;
let activeTimezoneOffset = null; // null = user's device local timezone
let previousDigitPattern = [];

// Event Listeners
searchBtn.addEventListener("click", handleCitySearch);
locationBtn.addEventListener("click", handleGpsSearch);
cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    handleCitySearch();
  }
});

function getDateForTimezone(timezoneOffsetSeconds) {
  if (typeof timezoneOffsetSeconds === "number") {
    const nowUtcMs = Date.now() + new Date().getTimezoneOffset() * 60000;
    return new Date(nowUtcMs + timezoneOffsetSeconds * 1000);
  }
  return new Date();
}

function buildRocketClockStructure() {
  rocketClock.innerHTML = "";
  const indices = [0, 1, null, 2, 3, null, 4, 5]; // HH : MM : SS

  indices.forEach((slotIdx) => {
    if (slotIdx === null) {
      const sep = document.createElement("span");
      sep.className = "clock-sep";
      sep.textContent = ":";
      rocketClock.appendChild(sep);
      return;
    }

    const tile = document.createElement("div");
    tile.className = "digit-tile";
    tile.dataset.slot = String(slotIdx);

    const glyph = document.createElement("span");
    glyph.className = "digit-glyph";
    glyph.textContent = "0";

    tile.appendChild(glyph);
    rocketClock.appendChild(tile);
  });

  const ampmEl = document.createElement("span");
  ampmEl.id = "rocketAmPm";
  ampmEl.className = "clock-ampm";
  ampmEl.textContent = "AM";
  rocketClock.appendChild(ampmEl);
}

function updateRocketClock() {
  const d = getDateForTimezone(activeTimezoneOffset);

  let hours24 = d.getHours();
  const minutes = d.getMinutes();
  const seconds = d.getSeconds();
  const ampm = hours24 >= 12 ? "PM" : "AM";

  let hours12 = hours24 % 12;
  if (hours12 === 0) hours12 = 12;

  const hh = String(hours12).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  const nextDigits = [hh[0], hh[1], mm[0], mm[1], ss[0], ss[1]];

  const tiles = rocketClock.querySelectorAll(".digit-tile");
  tiles.forEach((tile) => {
    const idx = Number(tile.dataset.slot);
    const glyph = tile.querySelector(".digit-glyph");
    const newChar = nextDigits[idx];

    if (glyph.textContent !== newChar) {
      glyph.textContent = newChar;
      if (previousDigitPattern.length > 0) {
        tile.classList.remove("rocket-launch");
        void tile.offsetWidth; // Reflow to restart rocket animation cleanly
        tile.classList.add("rocket-launch");
      }
    }
  });

  previousDigitPattern = nextDigits;

  const ampmEl = document.getElementById("rocketAmPm");
  if (ampmEl) {
    ampmEl.textContent = ampm;
  }

  const formattedDate = d.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  liveDateLabel.textContent = formattedDate;

  const currentCardDt = document.getElementById("dateTimeDisplay");
  if (currentCardDt && !weatherContent.classList.contains("hidden")) {
    const timeStr = d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    currentCardDt.textContent = `${formattedDate} • ${timeStr}`;
  }
}

function startLiveClock(
  timezoneOffset = null,
  locationTitle = "Local Time (Device)",
) {
  activeTimezoneOffset = timezoneOffset;
  clockLocationLabel.textContent = locationTitle;

  if (!rocketClock.querySelector(".digit-tile")) {
    buildRocketClockStructure();
  }

  updateRocketClock();
  if (clockInterval) clearInterval(clockInterval);
  clockInterval = setInterval(updateRocketClock, 1000);
}

// Start clock immediately when page loads
startLiveClock(null, "Live Current Time (Your Device)");

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

function setLoading(isLoading, text = "Fetching latest weather data...") {
  loadingText.textContent = text;
  loadingBox.classList.toggle("hidden", !isLoading);
  searchBtn.disabled = isLoading;
  locationBtn.disabled = isLoading;
}

function validateApiKey() {
  if (!API_KEY || API_KEY.trim() === "" || API_KEY === "YOUR_API_KEY") {
    showError(
      'API Key missing! Please add your OpenWeatherMap API key inside script.js (const API_KEY = "...").',
    );
    return false;
  }
  return true;
}

function handleCitySearch() {
  clearError();
  const city = cityInput.value.trim();

  if (!city) {
    showError("Please enter a city name before searching.");
    cityInput.focus();
    return;
  }

  if (!validateApiKey()) return;

  fetchWeatherByQuery(`q=${encodeURIComponent(city)}`);
}

function handleGpsSearch() {
  clearError();
  if (!validateApiKey()) return;

  if (!navigator.geolocation) {
    showError(
      "Geolocation is not supported by your browser. Please search by city name.",
    );
    return;
  }

  setLoading(true, "Detecting your current GPS location...");

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      fetchWeatherByQuery(`lat=${latitude}&lon=${longitude}`);
    },
    (geoError) => {
      setLoading(false);
      switch (geoError.code) {
        case geoError.PERMISSION_DENIED:
          showError(
            "Location permission denied! Allow GPS access in your browser settings or type a city name.",
          );
          break;
        case geoError.POSITION_UNAVAILABLE:
          showError(
            "GPS position is currently unavailable. Try again or search by city name.",
          );
          break;
        case geoError.TIMEOUT:
          showError(
            "GPS request timed out. Check your connection or search by city name.",
          );
          break;
        default:
          showError("Unable to retrieve your GPS location.");
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
  );
}

async function parseApiError(response, contextLabel) {
  let apiMessage = "";
  try {
    const errData = await response.json();
    if (errData && errData.message) {
      apiMessage = errData.message;
    }
  } catch (_) {
    // Ignore JSON parse error
  }

  if (response.status === 401) {
    return "Invalid API Key (401). Check that your OpenWeatherMap API key is active and entered correctly.";
  }
  if (response.status === 404) {
    return `City not found (404). Please check the spelling and try again.${
      apiMessage ? ` (${apiMessage})` : ""
    }`;
  }
  if (response.status === 429) {
    return "API rate limit exceeded (429). Wait a moment and try again.";
  }
  return `Failed to load ${contextLabel} (HTTP ${response.status})${
    apiMessage ? `: ${apiMessage}` : "."
  }`;
}

async function fetchWeatherByQuery(queryParam) {
  setLoading(true, "Loading current weather and forecast...");

  try {
    const currentUrl = `https://api.openweathermap.org/data/2.5/weather?${queryParam}&appid=${API_KEY}&units=metric`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?${queryParam}&appid=${API_KEY}&units=metric`;

    const [currentRes, forecastRes] = await Promise.all([
      fetch(currentUrl),
      fetch(forecastUrl),
    ]);

    if (!currentRes.ok) {
      throw new Error(await parseApiError(currentRes, "current weather"));
    }

    const currentData = await currentRes.json();
    renderCurrentWeather(currentData);

    if (forecastRes.ok) {
      const forecastData = await forecastRes.json();
      renderWeeklyForecast(forecastData);
    } else {
      forecastGrid.innerHTML = `<p class="forecast-note">${await parseApiError(
        forecastRes,
        "forecast",
      )}</p>`;
    }

    weatherContent.classList.remove("hidden");
    updateRocketClock();
  } catch (err) {
    weatherContent.classList.add("hidden");
    if (err.name === "TypeError" && navigator.onLine === false) {
      showError(
        "No internet connection. Please check your network and try again.",
      );
    } else if (err.name === "TypeError") {
      showError(
        "Network error while connecting to the weather service. Please try again.",
      );
    } else {
      showError(
        err.message || "Something went wrong while fetching weather data.",
      );
    }
  } finally {
    setLoading(false);
  }
}

function renderCurrentWeather(data) {
  const country = data.sys && data.sys.country ? `, ${data.sys.country}` : "";
  const fullCityTitle = `${data.name}${country}`;
  document.getElementById("cityName").textContent = fullCityTitle;
  document.getElementById("weatherBadge").textContent = data.weather[0].main;

  const iconCode = data.weather[0].icon;
  const iconEl = document.getElementById("currentIcon");
  iconEl.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  iconEl.alt = data.weather[0].description;

  document.getElementById("currentTemp").textContent =
    `${Math.round(data.main.temp)}°C`;
  document.getElementById("currentDesc").textContent =
    data.weather[0].description;
  document.getElementById("feelsLike").textContent =
    `${Math.round(data.main.feels_like)}°C`;
  document.getElementById("humidity").textContent = `${data.main.humidity}%`;

  const windKmh = ((data.wind.speed || 0) * 3.6).toFixed(1);
  document.getElementById("windSpeed").textContent = `${windKmh} km/h`;
  document.getElementById("pressure").textContent = `${data.main.pressure} hPa`;

  if (typeof data.timezone === "number") {
    startLiveClock(data.timezone, `Local Time • ${fullCityTitle}`);
  }
}

function renderWeeklyForecast(forecastData) {
  const list = Array.isArray(forecastData.list) ? forecastData.list : [];
  const tzOffset =
    forecastData.city && typeof forecastData.city.timezone === "number"
      ? forecastData.city.timezone
      : 0;

  const groupedByDay = new Map();

  for (const item of list) {
    const shiftedMs = item.dt * 1000 + tzOffset * 1000;
    const d = new Date(shiftedMs);
    const dateKey = `${d.getUTCFullYear()}-${String(
      d.getUTCMonth() + 1,
    ).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;

    if (!groupedByDay.has(dateKey)) {
      groupedByDay.set(dateKey, {
        dateObj: d,
        items: [],
      });
    }
    groupedByDay.get(dateKey).items.push(item);
  }

  let dailyEntries = Array.from(groupedByDay.values()).slice(0, 7);

  if (dailyEntries.length > 0 && dailyEntries.length < 7) {
    const lastEntry = dailyEntries[dailyEntries.length - 1];
    while (dailyEntries.length < 7) {
      const prev = dailyEntries[dailyEntries.length - 1];
      const nextDate = new Date(prev.dateObj.getTime() + 86400000);
      dailyEntries.push({
        dateObj: nextDate,
        items: lastEntry.items,
        projected: true,
      });
    }
    forecastNote.textContent =
      "7-day view (days 6–7 projected from 5-day feed)";
  } else {
    forecastNote.textContent = "Daily outlook";
  }

  forecastGrid.innerHTML = dailyEntries
    .map((entry, idx) => {
      let minTemp = Infinity;
      let maxTemp = -Infinity;

      for (const slot of entry.items) {
        if (slot.main.temp_min < minTemp) minTemp = slot.main.temp_min;
        if (slot.main.temp_max > maxTemp) maxTemp = slot.main.temp_max;
      }

      const middaySlot =
        entry.items.find((s) => s.dt_txt && s.dt_txt.includes("12:00:00")) ||
        entry.items[Math.floor(entry.items.length / 2)];

      const dayLabel =
        idx === 0
          ? "Today"
          : entry.dateObj.toLocaleDateString(undefined, {
              weekday: "short",
              timeZone: "UTC",
            });

      const dateLabel = entry.dateObj.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });

      const icon = middaySlot.weather[0].icon;
      const desc = middaySlot.weather[0].description;

      return `
        <article class="forecast-card">
          <div class="forecast-day">${dayLabel}</div>
          <div class="forecast-date">${dateLabel}</div>
          <img
            src="https://openweathermap.org/img/wn/${icon}@2x.png"
            alt="${desc}"
            class="forecast-icon"
          />
          <div class="forecast-cond">${desc}</div>
          <div class="forecast-temps">
            <span class="temp-high">${Math.round(maxTemp)}°</span> /
            <span class="temp-low">${Math.round(minTemp)}°</span>
          </div>
        </article>
      `;
    })
    .join("");
}
