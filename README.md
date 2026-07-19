# Battle History API & Dashboard

A complete REST API + interactive dashboard for exploring **6,300+ historical battles** across 2,500+ years. Anyone can self-host and use the API.

## Quick start

```bash
npm install
npm start
```

Open **http://localhost:3000** — dashboard + API playground in one.

## API endpoints

All endpoints return JSON. The server runs on `http://localhost:3000`.

| Endpoint | Description | Example |
|---|---|---|
| `GET /api` | API index with all endpoints | [`/api`](http://localhost:3000/api) |
| `GET /api/battles` | List battles (filterable) | [`/api/battles?region=Europe&limit=3`](http://localhost:3000/api/battles?region=Europe&limit=3) |
| `GET /api/battles/:id` | Single battle by ID | [`/api/battles/B00001`](http://localhost:3000/api/battles/B00001) |
| `GET /api/stats/years` | Battles per year | [`/api/stats/years?start_year=1939&end_year=1945`](http://localhost:3000/api/stats/years?start_year=1939&end_year=1945) |
| `GET /api/stats/regions` | Battles by region per year | [`/api/stats/regions`](http://localhost:3000/api/stats/regions) |
| `GET /api/stats/summary` | Global summary stats | [`/api/stats/summary`](http://localhost:3000/api/stats/summary) |
| `GET /api/regions` | List all regions | [`/api/regions`](http://localhost:3000/api/regions) |
| `GET /api/types` | List all battle types | [`/api/types`](http://localhost:3000/api/types) |

### Query parameters for `/api/battles`

| Param | Type | Example |
|---|---|---|
| `year` | number | `?year=1944` |
| `region` | string | `?region=Europe` |
| `battle_type` | string | `?battle_type=naval` |
| `outcome` | string | `?outcome=American` |
| `search` | string | `?search=Waterloo` |
| `limit` | number | `?limit=10` (default 50) |
| `offset` | number | `?offset=50` |

## Dashboard features

- **Dual mode** — switch between local CSV files or live API
- **Filters** — year range, region dropdown, battle name search
- **Charts** — battles per year timeline + regional trends
- **API Playground** — built-in request builder to test any endpoint with live JSON response
- **API docs** — full reference with live "Try it" demo at `/docs/api.html`

## Project structure

```
battleapi/
├── server.js          # Express API server
├── index.html         # Dashboard + Playground UI
├── app.js             # Frontend logic
├── style.css          # Styles
├── package.json
├── data/
│   ├── clean_battles.csv
│   ├── battles_per_year.csv
│   └── battles_by_region.csv
└── docs/
    └── api.html       # Full API reference
```

## Deploy to the cloud

### Render

1. Push this repo to GitHub
2. Create a new **Web Service** on [render.com](https://render.com)
3. Set start command: `npm start`
4. Deploy — your API is live

### Railway / Fly.io

Same steps — Node.js app, start command `npm start`.

### Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port |

## Use the API from anywhere

Once deployed, anyone can call your API:

```bash
curl https://your-app.onrender.com/api/battles?region=Asia&limit=5
curl https://your-app.onrender.com/api/stats/summary
```

The dashboard works fully in API mode — just switch the toggle and it's powered entirely by the API.

## Dataset

6,313 battles spanning 2279 BC to 2025 AD from Wikipedia, covering 7 regions (Africa, Americas, Asia, Europe, Middle East, Oceania) and 4 battle types (land, naval, air, siege).

## License

MIT
