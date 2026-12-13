# Atlas Console

A live logistics operations dashboard for a fictional fleet, built with plain HTML, CSS and JavaScript.

## Screenshots

### Homepage
![Homepage](./assets/screenshots/homepage.png)

### Mobile view
![Mobile view](./assets/screenshots/mobile.png)

## Features

- Four fleet metrics that update on a three second telemetry cycle
- Canvas line chart of deliveries per minute with a target band, hover tooltip, live point and 30 minute, 60 minute and 2 hour windows
- Canvas hub utilisation chart with average and peak summaries
- Nine vehicle fleet board with status filters, search and keyboard selection
- Selected vehicle panel with driver, cargo, load, speed and last ping
- Driver ping action with a confirmation toast
- Incident feed that gains new events as the fleet changes state
- Pause and resume control for the live feed, plus a running clock
- Responsive layout down to 390px, reduced motion support and a dark interface throughout

## Running it

Open `index.html` in a browser. There is no build step and no dependencies to install.

## Files

```
index.html
styles.css
script.js
```

## Tech

Plain HTML, CSS and JavaScript with Canvas 2D.
