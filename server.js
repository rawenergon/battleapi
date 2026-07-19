const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { parse } = require("csv-parse/sync");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

function loadCSV(filename) {
  const filePath = path.join(__dirname, "data", filename);
  const raw = fs.readFileSync(filePath, "utf-8");
  return parse(raw, { columns: true, skip_empty_lines: true, relax_column_count: true });
}

let battles = [];
let battlesPerYear = [];
let battlesByRegion = [];

function loadData() {
  try {
    battles = loadCSV("clean_battles.csv");
    battlesPerYear = loadCSV("battles_per_year.csv");
    battlesByRegion = loadCSV("battles_by_region.csv");
    console.log(`Loaded ${battles.length} battles, ${battlesPerYear.length} year stats, ${battlesByRegion.length} region stats`);
  } catch (err) {
    console.error("Error loading CSV data:", err.message);
  }
}
loadData();

// --- API Endpoints ---

app.get("/api/battles", (req, res) => {
  const { year, region, battle_type, outcome, search, limit, offset } = req.query;
  let result = [...battles];
  if (year) result = result.filter(b => String(b.year) === year);
  if (region) result = result.filter(b => b.region && b.region.toLowerCase() === region.toLowerCase());
  if (battle_type) result = result.filter(b => b.battle_type && b.battle_type.toLowerCase() === battle_type.toLowerCase());
  if (outcome) result = result.filter(b => b.outcome && b.outcome.toLowerCase().includes(outcome.toLowerCase()));
  if (search) result = result.filter(b => (b.battle_name || "").toLowerCase().includes(search.toLowerCase()));
  const off = parseInt(offset) || 0;
  const lim = parseInt(limit) || 50;
  const paginated = result.slice(off, off + lim);
  res.json({ total: result.length, offset: off, limit: lim, count: paginated.length, data: paginated });
});

app.get("/api/battles/:id", (req, res) => {
  const battle = battles.find(b => b.battle_id === req.params.id);
  if (!battle) return res.status(404).json({ error: "Battle not found" });
  res.json({ data: battle });
});

app.get("/api/stats/years", (req, res) => {
  const { start_year, end_year } = req.query;
  let result = [...battlesPerYear];
  if (start_year) result = result.filter(b => Number(b.year) >= Number(start_year));
  if (end_year) result = result.filter(b => Number(b.year) <= Number(end_year));
  res.json({ total: result.length, data: result });
});

app.get("/api/stats/regions", (req, res) => {
  const { year, region } = req.query;
  let result = [...battlesByRegion];
  if (year) result = result.filter(b => String(b.year) === year);
  if (region) result = result.filter(b => b.region && b.region.toLowerCase() === region.toLowerCase());
  res.json({ total: result.length, data: result });
});

app.get("/api/stats/summary", (req, res) => {
  const total = battles.length;
  const years = battlesPerYear.map(b => Number(b.year)).filter(n => !isNaN(n));
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const peak = [...battlesPerYear].sort((a, b) => Number(b.battle_count) - Number(a.battle_count))[0];
  const regionSet = [...new Set(battles.filter(b => b.region).map(b => b.region))];
  const typeSet = [...new Set(battles.filter(b => b.battle_type).map(b => b.battle_type))];
  const totalPerYear = battlesPerYear.reduce((s, r) => s + Number(r.battle_count), 0);
  const avgPerYear = battlesPerYear.length ? (totalPerYear / battlesPerYear.length).toFixed(1) : 0;
  res.json({
    total_battles: total,
    year_range: { min: minYear, max: maxYear },
    peak_year: { year: peak?.year, count: peak?.battle_count },
    avg_battles_per_year: Number(avgPerYear),
    unique_regions: regionSet.length,
    unique_types: typeSet.length,
    regions: regionSet.sort(),
    types: typeSet.sort()
  });
});

app.get("/api/regions", (req, res) => {
  const regions = [...new Set(battles.filter(b => b.region).map(b => b.region))].sort();
  res.json({ total: regions.length, data: regions });
});

app.get("/api/types", (req, res) => {
  const types = [...new Set(battles.filter(b => b.battle_type).map(b => b.battle_type))].sort();
  res.json({ total: types.length, data: types });
});

app.get("/api", (req, res) => {
  res.json({
    name: "Battle History API",
    version: "1.0.0",
    endpoints: {
      "GET /api/battles": "List battles (?year, ?region, ?battle_type, ?outcome, ?search, ?limit, ?offset)",
      "GET /api/battles/:id": "Get a single battle by ID",
      "GET /api/stats/years": "Battles per year (?start_year, ?end_year)",
      "GET /api/stats/regions": "Battles by region (?year, ?region)",
      "GET /api/stats/summary": "Overall summary statistics",
      "GET /api/regions": "List all regions",
      "GET /api/types": "List all battle types"
    },
    total_battles: battles.length
  });
});

app.listen(PORT, () => {
  console.log(`Battle API server running at http://localhost:${PORT}`);
  console.log(`API docs: http://localhost:${PORT}/api`);
});
