# TradeLab

A front-end prototype for a trading bot dashboard. Lets users create simple
trading strategies from natural-language intents, simulate them against mock
market data, and monitor a running "fleet" of bots.

## Running it

This is a static site with no build step. Just open `index.html` in a browser,
or serve the directory with any static file server, e.g.:

```bash
python3 -m http.server
```

## Structure

- `index.html` – entry point, loads styles and scripts
- `styles.css` – global styles
- `js/data.js` – mock data and the intent-to-strategy interpreter
- `js/ui.js` – shared UI helpers
- `js/charts.js` – chart rendering
- `js/app.js` – app shell / router
- `js/screens/` – individual screens:
  - `dashboard.js` – overview of running bots
  - `create.js` – create a new strategy from an intent
  - `simulate.js` – simulate a strategy against historical data
  - `monitor.js` – monitor a live bot
