const DATA_PATHS = {
  battles: "data/clean_battles.csv",
  perYear: "data/battles_per_year.csv",
  byRegion: "data/battles_by_region.csv"
};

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
    alert("Could not load local CSV files. Run the server from the folder that contains both the dashboard folder and the data folder.");
  }
}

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
      plugins: {
        legend: { display: false }
      },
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
      plugins: {
        legend: { position: "bottom" }
      },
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

document.getElementById("reloadBtn").addEventListener("click", loadLocalData);
document.getElementById("applyBtn").addEventListener("click", applyFilters);
document.getElementById("resetBtn").addEventListener("click", resetFilters);
document.getElementById("searchBox").addEventListener("input", applyFilters);
document.getElementById("regionFilter").addEventListener("change", applyFilters);

loadLocalData();
