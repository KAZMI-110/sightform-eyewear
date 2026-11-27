# Sightform — Full-Stack 3D WebGL Eyewear Storefront

**Created by [Syed Ali Shehbaz Kazmi](https://github.com/KAZMI-110)**

An interactive full-stack eyewear e-commerce website combining a **Three.js (r128)** WebGL frontend with a **Node.js + Express** REST API backend and persistent JSON storage.

## Key Features

### Frontend
- **Procedural 3D Eyewear Model (Three.js):** Constructed mathematically in code using `CatmullRomCurve3`, `TubeGeometry`, `TorusGeometry`, and `SphereGeometry` with physically based materials and a custom `PMREMGenerator` studio environment.
- **Blueprint-to-β-Titanium Scan:** Dual opposing WebGL clipping planes animate a live wireframe-to-solid material transition synced to scroll progress and SVG dimension callouts.
- **Exploded Anatomy Spotlight:** Smoothly separates hinges, silicone nose pads, 1.67 high-index lenses, and bio-acetate temple tips while pinning each part to a dynamic screen-space spotlight.
- **Real-Time Lens Optics Simulator:** Dual-layer DOM scenes (naked eye vs. through-lens) clipped via dynamic CSS `radial-gradient` masks projected directly from 3D lens world coordinates across Clear, Blue-Cut, and Sun Tint modes.
- **Interactive Storefront & Checkout:**
  - Live 3D colourway switcher, 4-frame collection grid, and 3-step Fit Quiz recommender.
  - Persistent shopping bag (`localStorage`) + Express Checkout modal connected to `POST /api/orders`.
  - Footer newsletter form connected to `POST /api/newsletter`.
  - Cursor-tracked focus-ring wordmark and built-in **Case Study** modal.

### Backend (`server.js`)
- `GET /api/health` — Service health check endpoint.
- `GET /api/products` — Authoritative eyewear catalog and colourways.
- `POST /api/orders` — Server-validated order creation (recomputes totals server-side, generates `SF-XXXXXX` order IDs, persists to `data/db.json` or `/tmp` on serverless).
- `GET /api/orders/:id` — Order confirmation lookup by ID.
- `POST /api/newsletter` — Email validation, deduplication, and persistence.

## Running Locally

Requires **Node.js 18+**:

```bash
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

For development with auto-reload:

```bash
npm run dev
```

## Deploying as a Complete Website

The repository includes ready-to-use deployment configurations:

- **Render (`render.yaml`):** Push to GitHub, create a new **Blueprint** or **Web Service** on Render, and it will automatically run `npm install`, `npm start`, and monitor `/api/health`.
- **Railway:** Connect your GitHub repo — Railway auto-detects `package.json` and runs `npm start` on `process.env.PORT`.
- **Vercel (`vercel.json`):** Run `vercel --prod` or import the GitHub repo in Vercel. `vercel.json` routes `/` and `/api/*` through `server.js`.
