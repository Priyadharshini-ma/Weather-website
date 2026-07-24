// No API key needed — Open-Meteo + Nominatim

const iconMap = { Clear:"01d", Clouds:"03d", Rain:"10d", Snow:"13d", Thunderstorm:"11d", Mist:"50d" };
const descMap = {
  0:"Clear sky",1:"Mainly clear",2:"Partly cloudy",3:"Overcast",
  45:"Foggy",48:"Icy fog",51:"Light drizzle",53:"Drizzle",55:"Heavy drizzle",
  61:"Light rain",63:"Rain",65:"Heavy rain",71:"Light snow",73:"Snow",
  75:"Heavy snow",77:"Snow grains",80:"Light showers",81:"Showers",82:"Heavy showers",
  85:"Snow showers",86:"Heavy snow showers",95:"Thunderstorm",96:"Thunderstorm w/ hail",99:"Heavy thunderstorm"
};

const MAJOR_CITIES = [
  { name:"New York",      country:"US", lat:40.71,  lon:-74.01 },
  { name:"London",        country:"UK", lat:51.51,  lon:-0.13  },
  { name:"Paris",         country:"FR", lat:48.85,  lon:2.35   },
  { name:"Tokyo",         country:"JP", lat:35.68,  lon:139.69 },
  { name:"Dubai",         country:"AE", lat:25.20,  lon:55.27  },
  { name:"Sydney",        country:"AU", lat:-33.87, lon:151.21 },
  { name:"Mumbai",        country:"IN", lat:19.08,  lon:72.88  },
  { name:"Beijing",       country:"CN", lat:39.91,  lon:116.39 },
  { name:"Moscow",        country:"RU", lat:55.75,  lon:37.62  },
  { name:"Cairo",         country:"EG", lat:30.04,  lon:31.24  },
  { name:"Los Angeles",   country:"US", lat:34.05,  lon:-118.24},
  { name:"Berlin",        country:"DE", lat:52.52,  lon:13.40  },
  { name:"Singapore",     country:"SG", lat:1.35,   lon:103.82 },
  { name:"Toronto",       country:"CA", lat:43.65,  lon:-79.38 },
  { name:"Sao Paulo",     country:"BR", lat:-23.55, lon:-46.63 },
  { name:"Mexico City",   country:"MX", lat:19.43,  lon:-99.13 },
  { name:"Johannesburg",  country:"ZA", lat:-26.20, lon:28.04  },
  { name:"Istanbul",      country:"TR", lat:41.01,  lon:28.95  },
  { name:"Seoul",         country:"KR", lat:37.57,  lon:126.98 },
  { name:"Bangkok",       country:"TH", lat:13.75,  lon:100.52 },
];

function getCondition(code) {
  if (code === 0) return "Clear";
  if ([1,2,3].includes(code)) return "Clouds";
  if ([45,48].includes(code)) return "Mist";
  if ([51,53,55,61,63,65,80,81,82].includes(code)) return "Rain";
  if ([71,73,75,77,85,86].includes(code)) return "Snow";
  if ([95,96,99].includes(code)) return "Thunderstorm";
  return "Clouds";
}

// State
let currentLat = null, currentLon = null, currentCity = "", currentCountry = "";
let map = null, tileLayer = null, cityMarkersLayer = null;
let tempChart = null, humidityChart = null, windChart = null;

// Particles
function clearParticles() {
  document.getElementById("particles").innerHTML = "";
  document.querySelectorAll(".lightning").forEach(e => e.remove());
}
function spawnRain() {
  const c = document.getElementById("particles");
  for (let i = 0; i < 80; i++) {
    const d = document.createElement("div"); d.className = "drop";
    d.style.cssText = `left:${Math.random()*100}vw;height:${Math.random()*20+10}px;opacity:${Math.random()*0.5+0.4};animation-duration:${Math.random()*0.5+0.5}s;animation-delay:${Math.random()*2}s`;
    c.appendChild(d);
  }
}
function spawnSnow() {
  const c = document.getElementById("particles"), fl = ["*","+","x","o"];
  for (let i = 0; i < 50; i++) {
    const f = document.createElement("div"); f.className = "flake"; f.textContent = fl[Math.floor(Math.random()*4)];
    f.style.cssText = `left:${Math.random()*100}vw;font-size:${Math.random()*14+8}px;animation-duration:${Math.random()*4+4}s;animation-delay:${Math.random()*5}s`;
    c.appendChild(f);
  }
}
function spawnStars() {
  const c = document.getElementById("particles");
  for (let i = 0; i < 80; i++) {
    const s = document.createElement("div"); s.className = "star";
    const sz = Math.random()*3+1;
    s.style.cssText = `left:${Math.random()*100}vw;top:${Math.random()*100}vh;width:${sz}px;height:${sz}px;animation-duration:${Math.random()*2+1.5}s;animation-delay:${Math.random()*3}s`;
    c.appendChild(s);
  }
}
function spawnSunRays() {
  const c = document.getElementById("particles");
  for (let i = 0; i < 12; i++) {
    const r = document.createElement("div"); r.className = "ray";
    r.style.cssText = `transform:rotate(${i*30}deg) translateY(-80px);animation-delay:${(i/12)*8}s;opacity:${Math.random()*0.4+0.3}`;
    c.appendChild(r);
  }
}
function spawnClouds() {
  const c = document.getElementById("particles");
  for (let i = 0; i < 6; i++) {
    const cl = document.createElement("div"); cl.className = "cloud";
    const w = Math.random()*120+80;
    cl.style.cssText = `width:${w}px;height:${w*0.4}px;top:${Math.random()*60}vh;animation-duration:${Math.random()*20+20}s;animation-delay:-${Math.random()*20}s;opacity:${Math.random()*0.3+0.1}`;
    c.appendChild(cl);
  }
}
function spawnLightning() {
  const el = document.createElement("div"); el.className = "lightning";
  document.body.appendChild(el);
}
function triggerParticles(condition) {
  clearParticles();
  if (condition === "Rain") { spawnRain(); spawnClouds(); }
  else if (condition === "Snow") spawnSnow();
  else if (condition === "Clear") { spawnSunRays(); spawnStars(); }
  else if (condition === "Clouds") spawnClouds();
  else if (condition === "Thunderstorm") { spawnRain(); spawnLightning(); }
  else if (condition === "Mist") spawnClouds();
  else spawnStars();
}

// Navigation
function showSection(name) {
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("section-" + name).classList.add("active");
  document.querySelector(`[data-section="${name}"]`).classList.add("active");
  if (name === "map") setTimeout(initMap, 100);
  if (document.getElementById("sidebar").classList.contains("open")) toggleSidebar();
}
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => showSection(btn.dataset.section));
});

function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
}

// Dark mode
function toggleDark() {
  const isDark = document.body.classList.toggle("dark");
  document.body.classList.toggle("light", !isDark);
  document.getElementById("darkBtn").textContent = isDark ? "Light Mode" : "Dark Mode";
  localStorage.setItem("theme", isDark ? "dark" : "light");
}
(function initTheme() {
  const t = localStorage.getItem("theme") || "dark";
  document.body.className = t;
  if (t === "light") document.getElementById("darkBtn").textContent = "Dark Mode";
})();

// Fetch helpers
async function fetchWeatherByCoords(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,visibility,surface_pressure` +
    `&hourly=temperature_2m,weather_code,precipitation_probability,relative_humidity_2m,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,wind_speed_10m_max` +
    `&timezone=auto&forecast_days=7`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather fetch failed");
  return res.json();
}

async function fetchCurrentOnly(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

async function fetchAQI(lat, lon) {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,european_aqi`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("AQI fetch failed");
  return res.json();
}

async function reverseGeocode(lat, lon) {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, {
    headers: { "Accept-Language": "en", "User-Agent": "WeatherProApp/1.0" }
  });
  if (!res.ok) throw new Error("Geocode failed");
  const d = await res.json();
  return {
    city: d.address.city || d.address.town || d.address.village || d.address.county || "Unknown",
    country: d.address.country_code?.toUpperCase() || d.address.country || ""
  };
}

// Render current
function renderCurrent(data, city, country) {
  const c = data.current, code = c.weather_code, cond = getCondition(code);
  document.getElementById("cityName").textContent = `${city}, ${country}`;
  document.getElementById("description").textContent = descMap[code] || "Unknown";
  document.getElementById("temperature").textContent = `${Math.round(c.temperature_2m)}°C`;
  document.getElementById("feelsLike").textContent = `${Math.round(c.apparent_temperature)}°C`;
  document.getElementById("humidity").textContent = `${c.relative_humidity_2m}%`;
  document.getElementById("wind").textContent = `${(c.wind_speed_10m / 3.6).toFixed(1)} m/s`;
  document.getElementById("visibility").textContent = `${(c.visibility / 1000).toFixed(1)} km`;
  document.getElementById("pressure").textContent = `${Math.round(c.surface_pressure)} hPa`;
  document.getElementById("animIcon").innerHTML = `<img src="https://openweathermap.org/img/wn/${iconMap[cond] || "03d"}@2x.png" alt="${cond}" style="width:80px;height:80px"/>`;
  if (data.daily) {
    document.getElementById("sunrise").textContent = new Date(data.daily.sunrise[0]).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
    document.getElementById("sunset").textContent = new Date(data.daily.sunset[0]).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
  }
  document.getElementById("localTime").textContent = new Date().toLocaleString([], {weekday:"long",hour:"2-digit",minute:"2-digit"});
  triggerParticles(cond);
  const wi = document.getElementById("weatherInfo");
  wi.classList.add("hidden"); void wi.offsetWidth; wi.classList.remove("hidden");
}

// Render hourly
function renderHourly(data) {
  const list = document.getElementById("hourlyList"); list.innerHTML = "";
  const now = new Date();
  const times = data.hourly.time, temps = data.hourly.temperature_2m;
  const codes = data.hourly.weather_code, rain = data.hourly.precipitation_probability;
  let count = 0;
  for (let i = 0; i < times.length && count < 24; i++) {
    const t = new Date(times[i]);
    if (t < now && t.getHours() !== now.getHours()) continue;
    const cond = getCondition(codes[i]);
    const div = document.createElement("div"); div.className = "hourly-item";
    div.innerHTML = `
      <div class="h-time">${t.getHours().toString().padStart(2,"0")}:00</div>
      <img src="https://openweathermap.org/img/wn/${iconMap[cond]||"03d"}.png" alt=""/>
      <div class="h-temp">${Math.round(temps[i])}°C</div>
      <div class="h-rain">${rain[i]}% rain</div>`;
    list.appendChild(div); count++;
  }
}

// Render 7-day
function renderForecast(data) {
  const list = document.getElementById("forecastList"); list.innerHTML = "";
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  data.daily.time.forEach((t, i) => {
    const cond = getCondition(data.daily.weather_code[i]);
    const day = i === 0 ? "Today" : days[new Date(t).getDay()];
    const div = document.createElement("div"); div.className = "forecast-item";
    div.innerHTML = `
      <span class="f-day">${day}</span>
      <img src="https://openweathermap.org/img/wn/${iconMap[cond]||"03d"}.png" alt=""/>
      <span class="f-desc">${descMap[data.daily.weather_code[i]]||""}</span>
      <span class="f-rain">${data.daily.precipitation_probability_max[i]}% rain</span>
      <span class="f-temps">${Math.round(data.daily.temperature_2m_max[i])}° <span>${Math.round(data.daily.temperature_2m_min[i])}°</span></span>`;
    list.appendChild(div);
  });
}

// Render AQI
async function renderAQI(lat, lon) {
  try {
    const data = await fetchAQI(lat, lon);
    const aqi = data.current.european_aqi;
    const circle = document.getElementById("aqiCircle");
    document.getElementById("aqiValue").textContent = aqi;
    let label = "Good", cls = "aqi-good";
    if (aqi > 20) { label = "Fair"; cls = "aqi-fair"; }
    if (aqi > 40) { label = "Moderate"; cls = "aqi-moderate"; }
    if (aqi > 60) { label = "Poor"; cls = "aqi-poor"; }
    if (aqi > 80) { label = "Very Poor"; cls = "aqi-very-poor"; }
    document.getElementById("aqiLabel").textContent = label;
    circle.className = `aqi-circle ${cls}`;
    const details = document.getElementById("aqiDetails"); details.innerHTML = "";
    const pollutants = { "PM2.5": data.current.pm2_5, "PM10": data.current.pm10, "CO": data.current.carbon_monoxide, "NO2": data.current.nitrogen_dioxide, "O3": data.current.ozone };
    Object.entries(pollutants).forEach(([name, val]) => {
      const d = document.createElement("div"); d.className = "aqi-item";
      d.innerHTML = `<div class="aqi-name">${name}</div><div class="aqi-val">${val ? val.toFixed(1) : "N/A"}</div>`;
      details.appendChild(d);
    });
    document.getElementById("aqiCard").classList.remove("hidden");
  } catch {
    document.getElementById("aqiCard").innerHTML = `<p style="color:var(--text2);text-align:center;padding:2rem">AQI data unavailable</p>`;
    document.getElementById("aqiCard").classList.remove("hidden");
  }
}

// Render alerts
function renderAlerts(data) {
  const list = document.getElementById("alertsList"); list.innerHTML = "";
  const alerts = [];
  if (data.daily) {
    const maxWind = Math.max(...data.daily.wind_speed_10m_max);
    if (maxWind > 50) alerts.push({ title: "High Wind Warning", desc: `Wind speeds up to ${maxWind.toFixed(0)} km/h expected.` });
    const maxRain = Math.max(...data.daily.precipitation_probability_max);
    if (maxRain > 80) alerts.push({ title: "Heavy Rain Alert", desc: `${maxRain}% chance of heavy precipitation.` });
    const maxTemp = Math.max(...data.daily.temperature_2m_max);
    if (maxTemp > 40) alerts.push({ title: "Extreme Heat Warning", desc: `Temperatures may reach ${maxTemp.toFixed(0)}°C.` });
    const minTemp = Math.min(...data.daily.temperature_2m_min);
    if (minTemp < -10) alerts.push({ title: "Extreme Cold Warning", desc: `Temperatures may drop to ${minTemp.toFixed(0)}°C.` });
  }
  if (alerts.length === 0) {
    list.innerHTML = `<div class="no-alerts">No active weather alerts for this area.</div>`;
  } else {
    alerts.forEach(a => {
      const div = document.createElement("div"); div.className = "alert-item";
      div.innerHTML = `<h4>${a.title}</h4><p>${a.desc}</p>`;
      list.appendChild(div);
    });
  }
}

// Map
let currentMapLayer = "temp_new";

async function addCityMarkers() {
  if (!map) return;
  if (cityMarkersLayer) { cityMarkersLayer.clearLayers(); } else { cityMarkersLayer = L.layerGroup().addTo(map); }

  const fetches = MAJOR_CITIES.map(city =>
    fetchCurrentOnly(city.lat, city.lon)
      .then(data => ({ city, data }))
      .catch(() => null)
  );
  const results = await Promise.all(fetches);

  results.forEach(r => {
    if (!r) return;
    const { city, data } = r;
    const c = data.current;
    const code = c.weather_code;
    const cond = getCondition(code);
    const temp = Math.round(c.temperature_2m);
    const desc = descMap[code] || "Unknown";
    const humidity = c.relative_humidity_2m;
    const wind = (c.wind_speed_10m / 3.6).toFixed(1);

    const icon = L.divIcon({
      className: "",
      html: `<div style="background:rgba(15,15,26,0.88);color:#f0f0f0;border:2px solid #4f8ef7;border-radius:8px;padding:4px 8px;font-family:Poppins,sans-serif;font-size:12px;font-weight:600;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.4)">${city.name} ${temp}°C</div>`,
      iconAnchor: [40, 16]
    });

    const marker = L.marker([city.lat, city.lon], { icon });
    marker.bindPopup(`
      <div class="city-popup">
        <strong>${city.name}, ${city.country}</strong>
        <img src="https://openweathermap.org/img/wn/${iconMap[cond]||"03d"}.png" style="width:40px;vertical-align:middle"/>
        <br/>Condition: ${desc}
        <br/>Temperature: ${temp}°C
        <br/>Humidity: ${humidity}%
        <br/>Wind: ${wind} m/s
        <br/><br/><a href="#" onclick="loadCityFromMap(${city.lat},${city.lon},'${city.name}','${city.country}');return false;" style="color:#4f8ef7;font-weight:600;">View full forecast</a>
      </div>
    `, { maxWidth: 200 });
    cityMarkersLayer.addLayer(marker);
  });
}

function loadCityFromMap(lat, lon, city, country) {
  map.closePopup();
  loadWeather(lat, lon, city, country);
  showSection("current");
}

function initMap() {
  if (map) { map.invalidateSize(); return; }
  const lat = currentLat || 20, lon = currentLon || 0;
  map = L.map("weatherMap").setView([lat, lon], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors"
  }).addTo(map);
  setMapLayer("temp_new", document.querySelector(".map-btn.active"));
  if (currentLat) {
    L.marker([currentLat, currentLon])
      .addTo(map)
      .bindPopup(`<strong>${currentCity}</strong>`)
      .openPopup();
  }
  addCityMarkers();
}

function setMapLayer(layer, btn) {
  currentMapLayer = layer;
  document.querySelectorAll(".map-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  if (!map) return;
  if (tileLayer) map.removeLayer(tileLayer);
  tileLayer = L.tileLayer(
    `https://tile.openweathermap.org/map/${layer}/{z}/{x}/{y}.png?appid=9de243494c0b295cca9337e1e96b00e2`,
    { opacity: 0.6, attribution: "© OpenWeatherMap" }
  ).addTo(map);
}

// Charts
function renderCharts(data) {
  const labels = data.daily.time.map((t, i) => i === 0 ? "Today" : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(t).getDay()]);
  const isDark = document.body.classList.contains("dark");
  const tickColor = isDark ? "#aaa" : "#555";
  const gridColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
  const base = { responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: tickColor }, grid: { color: gridColor } }, y: { ticks: { color: tickColor }, grid: { color: gridColor } } } };

  if (tempChart) tempChart.destroy();
  tempChart = new Chart(document.getElementById("tempChart"), {
    type: "line",
    data: { labels, datasets: [
      { label: "Max", data: data.daily.temperature_2m_max, borderColor: "#f97316", backgroundColor: "rgba(249,115,22,0.1)", tension: 0.4, fill: true },
      { label: "Min", data: data.daily.temperature_2m_min, borderColor: "#4f8ef7", backgroundColor: "rgba(79,142,247,0.1)", tension: 0.4, fill: true }
    ]},
    options: { ...base, plugins: { legend: { display: true, labels: { color: tickColor } } } }
  });

  if (humidityChart) humidityChart.destroy();
  humidityChart = new Chart(document.getElementById("humidityChart"), {
    type: "bar",
    data: { labels, datasets: [{ label: "Rain %", data: data.daily.precipitation_probability_max, backgroundColor: "rgba(79,142,247,0.6)", borderRadius: 8 }] },
    options: base
  });

  if (windChart) windChart.destroy();
  windChart = new Chart(document.getElementById("windChart"), {
    type: "line",
    data: { labels, datasets: [{ label: "Wind km/h", data: data.daily.wind_speed_10m_max, borderColor: "#22c55e", backgroundColor: "rgba(34,197,94,0.1)", tension: 0.4, fill: true }] },
    options: base
  });
}

// Favorites
function getFavorites() { return JSON.parse(localStorage.getItem("favorites") || "[]"); }
function saveFavorites(favs) { localStorage.setItem("favorites", JSON.stringify(favs)); }

function addFavorite() {
  if (!currentCity) return;
  const favs = getFavorites();
  if (favs.find(f => f.city === currentCity)) return;
  favs.push({ city: currentCity, country: currentCountry, lat: currentLat, lon: currentLon });
  saveFavorites(favs);
  renderFavorites();
}

function renderFavorites() {
  const list = document.getElementById("favoritesList"); list.innerHTML = "";
  const favs = getFavorites();
  if (favs.length === 0) {
    list.innerHTML = `<div class="no-favs">No favorites yet. Search a city and click the star button.</div>`;
    return;
  }
  favs.forEach((f, i) => {
    const div = document.createElement("div"); div.className = "fav-item";
    div.innerHTML = `<span class="fav-name" onclick="loadFavorite(${i})">${f.city}, ${f.country}</span><button class="fav-remove" onclick="removeFavorite(${i})">x</button>`;
    list.appendChild(div);
  });
}

function loadFavorite(i) {
  const f = getFavorites()[i];
  document.getElementById("cityInput").value = f.city;
  loadWeather(f.lat, f.lon, f.city, f.country);
  showSection("current");
}

function removeFavorite(i) {
  const favs = getFavorites(); favs.splice(i, 1); saveFavorites(favs); renderFavorites();
}

// Main load
async function loadWeather(lat, lon, city, country) {
  currentLat = lat; currentLon = lon; currentCity = city; currentCountry = country;
  const loader = document.getElementById("loader");
  loader.classList.remove("hidden");
  document.getElementById("weatherInfo").classList.add("hidden");
  document.getElementById("errorMsg").classList.add("hidden");

  try {
    const data = await fetchWeatherByCoords(lat, lon);
    loader.classList.add("hidden");
    renderCurrent(data, city, country);
    renderHourly(data);
    renderForecast(data);
    renderAlerts(data);
    renderCharts(data);
    renderAQI(lat, lon);
    renderFavorites();
    if (map) map.setView([lat, lon], 6);
  } catch (e) {
    loader.classList.add("hidden");
    const errorMsg = document.getElementById("errorMsg");
    errorMsg.textContent = "Failed to load weather data. Please try again.";
    errorMsg.classList.remove("hidden");
  }
}

// City search
async function getWeather() {
  const city = document.getElementById("cityInput").value.trim();
  const errorMsg = document.getElementById("errorMsg");
  errorMsg.classList.add("hidden");
  document.getElementById("geoError").classList.add("hidden");
  if (!city) return;
  const loader = document.getElementById("loader");
  loader.classList.remove("hidden");
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    if (!res.ok) throw new Error("network");
    const d = await res.json();
    if (!d.results?.length) {
      loader.classList.add("hidden");
      errorMsg.textContent = `No results found for "${city}". Try a different spelling.`;
      errorMsg.classList.remove("hidden");
      return;
    }
    const { latitude, longitude, name, country } = d.results[0];
    await loadWeather(latitude, longitude, name, country);
  } catch (e) {
    loader.classList.add("hidden");
    errorMsg.textContent = e.message === "network" ? "Network error. Check your connection." : `City not found. Please try again.`;
    errorMsg.classList.remove("hidden");
  }
}

// Geolocation
function detectLocation() {
  const loader = document.getElementById("loader");
  const geoError = document.getElementById("geoError");
  document.getElementById("errorMsg").classList.add("hidden");
  geoError.classList.add("hidden");
  if (!navigator.geolocation) {
    geoError.textContent = "Geolocation not supported by your browser.";
    geoError.classList.remove("hidden"); return;
  }
  loader.classList.remove("hidden");
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      try {
        const { city, country } = await reverseGeocode(coords.latitude, coords.longitude);
        await loadWeather(coords.latitude, coords.longitude, city, country);
      } catch {
        loader.classList.add("hidden");
        geoError.textContent = "Could not fetch weather for your location.";
        geoError.classList.remove("hidden");
      }
    },
    (err) => {
      loader.classList.add("hidden");
      geoError.textContent = err.code === 1
        ? "Location access denied. Search manually."
        : "Unable to determine your location. Search manually.";
      geoError.classList.remove("hidden");
    },
    { timeout: 10000, maximumAge: 60000 }
  );
}

// Init
document.getElementById("cityInput").addEventListener("keydown", e => { if (e.key === "Enter") getWeather(); });
renderFavorites();
detectLocation();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
