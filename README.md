# Battle Dashboard Offline

A formal dashboard that reads your own offline CSV files from the `data/` folder.

## Expected structure

Keep the dashboard folder and the data folder together:

```text
project-root/
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── docs/
│       └── api.html
└── data/
    ├── clean_battles.csv
    ├── battles_per_year.csv
    └── battles_by_region.csv
```

## How to run

Start the local server from the folder **above** both folders:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/index.html/
```

## What it uses

- `data/clean_battles.csv`
- `data/battles_per_year.csv`
- `data/battles_by_region.csv`

## Why this version

This version does not depend on the API. It uses your own fetched offline data directly.
Later you can replace local CSV loading with API requests.
# battleapi
