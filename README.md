# QLearn educational simulation project
A reusable browser-based culinary science laboratory. First vertical slice: lemonade scones / gluten development. Goal: realistic interactive cooking, scientifically meaningful experiments, accessible learning activities, free development tools and QLearn-compatible delivery.
Start with AGENTS.md and docs/MASTER_PLAN.md. The browser prototype runs the scone investigation with qualitative trial comparisons, preparation and a mystery case. The 3D sequence runs from ingredient pours through baked crumb inspection. The [completion run sheet](docs/SCONE_RUN_SHEET.md) tracks the remaining acceptance work. The [source inventory](docs/SOURCE_INVENTORY.md) maps all nine originals to the roadmap.

## Run locally

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run build
npm.cmd test
```

The Playwright tests use an installed Google Chrome. Serve the complete `dist/` directory over HTTP, including its assets and `.vite/license.md`. The build uses relative URLs and bundles local dependencies. For the QLearn trial, confirm that the approved delivery path can serve the whole directory and permits JavaScript and WebGL. See [the progress register](docs/PROGRESS.md) for the local evidence and outstanding acceptance work.

Open `milk-preview.html` under the same server to try the reusable milk bottle and pour. A kitchen scene can load `assets/milk-bottle.glb` with `GLTFLoader`, pass its scene to `createMilkPour(scene, bottle, { target, scale })` from `src/milk-pour.js`, and call the returned function with progress from 0 to 1. Use 0 to reset and 1 for reduced motion. The preview uses an authored effect with an opaque stream, droplets and a settled pool.
