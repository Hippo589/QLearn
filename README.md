# QLearn educational simulation project
A reusable browser-based culinary science laboratory. First vertical slice: lemonade scones / gluten development. Goal: realistic interactive cooking, scientifically meaningful experiments, accessible learning activities, free development tools and QLearn-compatible delivery.
Start with AGENTS.md and docs/MASTER_PLAN.md. The browser prototype runs the documented scone investigation with qualitative trial comparisons. The 3D preview currently covers the bowl and flour. The original HTML is required locally to verify the learning activities and recipe. Only redistributable content belongs in this public repository.

## Run locally

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run build
npm.cmd test
```

The Playwright tests use an installed Google Chrome. Serve the complete `dist/` directory over HTTP, including its assets and `.vite/license.md`. The build uses relative URLs and bundles local dependencies. For the QLearn trial, confirm that the approved delivery path can serve the whole directory and permits JavaScript and WebGL. See [the progress register](docs/PROGRESS.md) for the local evidence and outstanding acceptance work.
