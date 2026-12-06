# Arda

A static map of historical figures, the years they were alive, and the places that shaped their work. Everything runs in the browser: the library lives in `localStorage`, and new people are fetched from Wikipedia, Wikidata, and OpenStreetMap.

## Scripts

```bash
npm install
npm run dev
npm test
npm run build
```

Open the dev server and use **Explore** to move the year slider. **Manage** adds figures, edits them, and imports or exports the library as JSON.

## GitHub Pages

`vite.config.ts` uses `base: './'`, so the built site works as a project page. The workflow in `.github/workflows/deploy.yml` publishes `dist` on every push to `main`.

One-time setup: in the repository, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
