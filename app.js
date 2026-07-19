const DATA_PATHS = {
  battles: "data/clean_battles.csv",
  perYear: "data/battles_per_year.csv",
  byRegion: "data/battles_by_region.csv"
};

const API_BASE = window.location.origin;

let mode = "local";
let battlesPerYear = [];
let battleRows = [];
let battlesByRegion = [];
let battlesChart = null;
let regionsChart = null;

function setStatus(text) {
  document.getElementById("statusPill").textContent = text;
}

function parseNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// ---------- Local CSV loading ----------
function loadCSV(path) {
  return new Promise((resolve, reject) => {
    Papa.parse(path, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (results) => resolve(results.data || []),
      error: (err) => reject(err)
    });
  });
}

async function loadLocalData() {
  try {
    setStatus("Loading local CSV files…");
    const [perYear, battles, byRegion] = await Promise.all([
      loadCSV(DATA_PATHS.perYear),
      loadCSV(DATA_PATHS.battles),
      loadCSV(DATA_PATHS.byRegion)
    ]);
    battlesPerYear = perYear;
    battleRows = battles;
    battlesByRegion = byRegion;
    populateRegionFilter();
    resetFilters();
    setStatus("Loaded local data");
  } catch (error) {
    console.error(error);
    setStatus("Failed to load local files");
    alert("Could not load local CSV files. Make sure the server is running from the correct folder.");
  }
}

// ---------- API data loading ----------
async function loadApiData() {
  try {
    setStatus("Fetching from API…");
    const [perYear, summary] = await Promise.all([
      fetch(`${API_BASE}/api/stats/years`).then(r => r.json()),
      fetch(`${API_BASE}/api/stats/summary`).then(r => r.json())
    ]);
    const battlesRes = await fetch(`${API_BASE}/api/battles?limit=10000`).then(r => r.json());
    const regionsRes = await fetch(`${API_BASE}/api/stats/regions`).then(r => r.json());

    battlesPerYear = perYear.data || [];
    battleRows = battlesRes.data || [];
    battlesByRegion = regionsRes.data || [];

    populateRegionFilter();
    resetFilters();
    setStatus("Loaded from API");
  } catch (error) {
    console.error(error);
    setStatus("API connection failed");
    alert("Could not reach the API server. Make sure the server is running.");
  }
}

// ---------- Mode switching ----------
function setMode(newMode) {
  mode = newMode;
  document.getElementById("localModeBtn").classList.toggle("active", mode === "local");
  document.getElementById("apiModeBtn").classList.toggle("active", mode === "api");
  document.getElementById("modeDesc").innerHTML = mode === "local"
    ? 'Reading CSV files from <code>/data</code> folder.'
    : 'Fetching from <code>/api</code> endpoints.';

  if (mode === "local") loadLocalData();
  else loadApiData();
}

// ---------- Tab switching ----------
function switchTab(tab) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
  if (tab === "dashboard") {
    document.getElementById("tabDashboard").classList.add("active");
    document.getElementById("tabDashboardContent").classList.add("active");
  } else {
    document.getElementById("tabPlayground").classList.add("active");
    document.getElementById("tabPlaygroundContent").classList.add("active");
  }
}

// ---------- Dashboard rendering ----------
function populateRegionFilter() {
  const select = document.getElementById("regionFilter");
  const current = select.value;
  select.innerHTML = '<option value="All">All regions</option>';
  const regions = [...new Set(battleRows.map(r => (r.region || "").trim()).filter(Boolean))].sort();
  for (const region of regions) {
    const option = document.createElement("option");
    option.value = region;
    option.textContent = region;
    select.appendChild(option);
  }
  if ([...select.options].some(o => o.value === current)) select.value = current;
}

function renderStats(filteredYears, filteredBattles) {
  document.getElementById("totalBattles").textContent = filteredBattles.length.toLocaleString();
  const years = filteredYears.map(r => parseNum(r.year)).filter(v => v !== null);
  const counts = filteredYears.map(r => parseNum(r.battle_count)).filter(v => v !== null);
  document.getElementById("yearRange").textContent = years.length ? `${Math.min(...years)} → ${Math.max(...years)}` : "—";
  if (filteredYears.length) {
    const peak = [...filteredYears].sort((a, b) => Number(b.battle_count) - Number(a.battle_count))[0];
    document.getElementById("peakYear").textContent = `${peak.year} (${peak.battle_count})`;
  } else {
    document.getElementById("peakYear").textContent = "—";
  }
  const avg = counts.length ? (counts.reduce((a, b) => a + b, 0) / counts.length).toFixed(1) : "—";
  document.getElementById("avgBattles").textContent = avg;
}

function renderBattlesChart(rows) {
  const ctx = document.getElementById("battlesChart");
  if (battlesChart) battlesChart.destroy();
  const sorted = [...rows].sort((a, b) => Number(a.year) - Number(b.year));
  battlesChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: sorted.map(r => r.year),
      datasets: [{
        label: "Battles",
        data: sorted.map(r => Number(r.battle_count)),
        borderColor: "#0f172a",
        backgroundColor: "rgba(15, 23, 42, 0.08)",
        fill: true,
        borderWidth: 2,
        tension: 0.18,
        pointRadius: 1.5,
        pointHoverRadius: 4
      }]
    },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          grid: { color: "#eef2f7" },
          ticks: { color: "#475569", maxTicksLimit: 10 },
          title: { display: true, text: "Year", color: "#475569" }
        },
        y: {
          beginAtZero: true,
          grid: { color: "#eef2f7" },
          ticks: { color: "#475569" },
          title: { display: true, text: "Number of battles", color: "#475569" }
        }
      }
    }
  });
}

function renderRegionsChart(rows, selectedRegion) {
  const ctx = document.getElementById("regionsChart");
  if (regionsChart) regionsChart.destroy();
  const palette = ["#0f172a", "#334155", "#64748b", "#0f766e", "#1d4ed8", "#9333ea"];
  const regions = selectedRegion === "All"
    ? [...new Set(rows.map(r => r.region).filter(Boolean))].sort().slice(0, 6)
    : [selectedRegion];
  const datasets = regions.map((region, index) => {
    const regionRows = rows
      .filter(r => r.region === region)
      .sort((a, b) => Number(a.year) - Number(b.year));
    return {
      label: region,
      data: regionRows.map(r => ({ x: Number(r.year), y: Number(r.battle_count) })),
      borderColor: palette[index % palette.length],
      backgroundColor: palette[index % palette.length],
      parsing: false,
      fill: false,
      tension: 0.18,
      pointRadius: 1.2,
      borderWidth: 2
    };
  });
  regionsChart = new Chart(ctx, {
    type: "line",
    data: { datasets },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom" } },
      scales: {
        x: {
          type: "linear",
          grid: { color: "#eef2f7" },
          ticks: { color: "#475569" },
          title: { display: true, text: "Year", color: "#475569" }
        },
        y: {
          beginAtZero: true,
          grid: { color: "#eef2f7" },
          ticks: { color: "#475569" },
          title: { display: true, text: "Regional battle count", color: "#475569" }
        }
      }
    }
  });
}

function renderTopYears(rows) {
  const body = document.getElementById("topYearsBody");
  body.innerHTML = "";
  const top = [...rows].sort((a, b) => Number(b.battle_count) - Number(a.battle_count)).slice(0, 10);
  for (const [index, row] of top.entries()) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${index + 1}</td><td>${row.year}</td><td>${row.battle_count}</td>`;
    body.appendChild(tr);
  }
}

function renderBattleRows(rows) {
  const body = document.getElementById("battleRows");
  body.innerHTML = "";
  if (!rows.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = '<td colspan="4">No rows match the current filters.</td>';
    body.appendChild(tr);
    return;
  }
  for (const row of rows.slice(0, 25)) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${row.battle_name || "—"}</td><td>${row.year || "—"}</td><td>${row.region || "—"}</td><td>${row.battle_type || "—"}</td>`;
    body.appendChild(tr);
  }
}

function applyFilters() {
  const startYear = parseNum(document.getElementById("startYear").value);
  const endYear = parseNum(document.getElementById("endYear").value);
  const selectedRegion = document.getElementById("regionFilter").value;
  const search = document.getElementById("searchBox").value.trim().toLowerCase();

  const filteredYears = battlesPerYear.filter(row => {
    const year = parseNum(row.year);
    if (year === null) return false;
    if (startYear !== null && year < startYear) return false;
    if (endYear !== null && year > endYear) return false;
    return true;
  });

  const filteredBattles = battleRows.filter(row => {
    const year = parseNum(row.year);
    if (year === null) return false;
    if (startYear !== null && year < startYear) return false;
    if (endYear !== null && year > endYear) return false;
    if (selectedRegion !== "All" && row.region !== selectedRegion) return false;
    if (search && !String(row.battle_name || "").toLowerCase().includes(search)) return false;
    return true;
  });

  const filteredRegionRows = battlesByRegion.filter(row => {
    const year = parseNum(row.year);
    if (year === null) return false;
    if (startYear !== null && year < startYear) return false;
    if (endYear !== null && year > endYear) return false;
    if (selectedRegion !== "All" && row.region !== selectedRegion) return false;
    return true;
  });

  renderStats(filteredYears, filteredBattles);
  renderBattlesChart(filteredYears);
  renderRegionsChart(filteredRegionRows, selectedRegion);
  renderTopYears(filteredYears);
  renderBattleRows(filteredBattles);
}

function resetFilters() {
  const years = battlesPerYear.map(r => parseNum(r.year)).filter(v => v !== null);
  document.getElementById("startYear").value = years.length ? Math.min(...years) : "";
  document.getElementById("endYear").value = years.length ? Math.max(...years) : "";
  document.getElementById("regionFilter").value = "All";
  document.getElementById("searchBox").value = "";
  applyFilters();
}

// ---------- API Playground ----------
function buildPlaygroundUrl() {
  const base = document.getElementById("playEndpoint").value;
  const params = document.getElementById("playParams").value.trim();
  return params ? `${base}${base.includes("?") ? "&" : "?"}${params}` : base;
}

function updatePlaygroundUrl() {
  document.getElementById("playUrl").textContent = `${API_BASE}${buildPlaygroundUrl()}`;
}

async function sendPlaygroundRequest() {
  const url = `${API_BASE}${buildPlaygroundUrl()}`;
  const statusEl = document.getElementById("playStatus");
  const responseEl = document.getElementById("playResponse");

  statusEl.textContent = "Loading…";
  statusEl.className = "status-tag";
  responseEl.textContent = "Sending request…";

  try {
    const res = await fetch(url);
    const data = await res.json();
    statusEl.textContent = `${res.status} OK`;
    statusEl.className = "status-tag success";
    responseEl.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    statusEl.textContent = "Error";
    statusEl.className = "status-tag error";
    responseEl.textContent = `Request failed: ${err.message}`;
  }
}

function copyPlaygroundResponse() {
  const text = document.getElementById("playResponse").textContent;
  navigator.clipboard.writeText(text).catch(() => {});
}

// ---------- Event wiring ----------
document.addEventListener("DOMContentLoaded", () => {
  // Mode
  document.getElementById("localModeBtn").addEventListener("click", () => setMode("local"));
  document.getElementById("apiModeBtn").addEventListener("click", () => setMode("api"));

  // Tabs
  document.getElementById("tabDashboard").addEventListener("click", () => switchTab("dashboard"));
  document.getElementById("tabPlayground").addEventListener("click", () => switchTab("playground"));

  // Dashboard
  document.getElementById("reloadBtn").addEventListener("click", () => {
    if (mode === "local") loadLocalData();
    else loadApiData();
  });
  document.getElementById("applyBtn").addEventListener("click", applyFilters);
  document.getElementById("resetBtn").addEventListener("click", resetFilters);
  document.getElementById("searchBox").addEventListener("input", applyFilters);
  document.getElementById("regionFilter").addEventListener("change", applyFilters);

  // Playground
  document.getElementById("playEndpoint").addEventListener("change", updatePlaygroundUrl);
  document.getElementById("playParams").addEventListener("input", updatePlaygroundUrl);
  document.getElementById("playSendBtn").addEventListener("click", sendPlaygroundRequest);
  document.getElementById("playCopyBtn").addEventListener("click", copyPlaygroundResponse);

  // Quick examples
  document.querySelectorAll(".example-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const url = btn.getAttribute("data-url");
      const [endpoint, params] = url.includes("?") ? url.split("?") : [url, ""];
      document.getElementById("playEndpoint").value = endpoint;
      document.getElementById("playParams").value = params || "";
      updatePlaygroundUrl();
      switchTab("playground");
      setTimeout(sendPlaygroundRequest, 100);
    });
  });

  updatePlaygroundUrl();
  setMode("local");
});
