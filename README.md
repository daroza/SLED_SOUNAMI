# Sled Surfer (SLED_SOUNAMI)

A browser sled game: guide Pip the penguin from the summit to the finish, land tricks cleanly to earn turbo, and outrun the avalanche. Plain HTML, CSS and JavaScript modules with Three.js; no build step.

## Play locally

ES modules need a web server:

```bash
cd game && python3 -m http.server 8000
```

Then open http://localhost:8000/ or http://localhost:8000/?graphics=high

## Tests

```bash
node --test game/tests/*.test.mjs audio/tests/*.test.mjs
```

## Deployment

Every push to `main` runs the tests and publishes `game/` to Azure Static Web Apps (`.github/workflows/azure-static-web-apps.yml`). It needs one repository secret, `AZURE_STATIC_WEB_APPS_API_TOKEN`: the deployment token from the Static Web App in the Azure portal. The public URL is on the Static Web App's Overview page.

## Folders

- `game/`: the playable game, served as-is
- `audio/`: the standalone synthesized audio module and its demo
- `research/`: design research behind the current features
- `PROTOTYPE_HANDOFF.md`: how the game works, controls, course layout and history
