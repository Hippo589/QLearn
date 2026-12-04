# QLearn educational simulation project

A reusable browser-based culinary science laboratory using **stylised low-poly 3D**. The first complete slice is lemonade scones / gluten development: ingredient pours, mixing, gentle kneading, shaping, cutting, baking and crumb inspection, alongside predictions, fair-test comparisons, practical preparation and a seven-stage mystery.

The agreed visual direction prioritises recognisable food, clear movement and a consistent kitchen style. It uses free tools and locally packaged assets. The original learning activities remain the foundation; there is no teacher preview in this simulation.

The refinement adds pause, slow playback, replay and three inspection angles, alongside a three-treatment comparison notebook. Prediction reasons, observations of the model and actual practical evidence are kept distinct. Notes stay in the current tab and can be printed; the original blank practical sheet remains separate. Shared hands and oven mitts, persistent dough folds and matching cut-scone geometry refine the cooking sequence. See [the refinement register](docs/REFINEMENTS.md) for implementation and verification status.

Start with [the master plan](docs/MASTER_PLAN.md) and [the visual style guide](docs/VISUAL_STYLE_GUIDE.md). The [completion run sheet](docs/SCONE_RUN_SHEET.md) sets the checks for each cooking stage. [Acceptance criteria](docs/ACCEPTANCE_CRITERIA.md) distinguish local verification from educator review, representative-device testing and actual QLearn delivery. [The source inventory](docs/SOURCE_INVENTORY.md) maps all nine originals; the other eight rebuilds follow acceptance of the scone slice.

## Run locally

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run build
npm.cmd test
```

On macOS/Linux use `npm` in place of `npm.cmd`. Tests use Playwright Chromium by default. An alternative installed browser can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`; see [Testing](docs/TESTING.md).

Serve the complete `dist/` directory over HTTP, including its assets and generated licence notice. Relative URLs and bundled dependencies support delivery from a nested path without external asset requests. This does not by itself confirm that a particular QLearn delivery route permits JavaScript and WebGL. The authorised QLearn route must be tested with an educator. See [the progress register](docs/PROGRESS.md) for dated evidence and outstanding work.

## Development and review

- [Assumptions and decisions](docs/ASSUMPTIONS.md): audience, educational boundaries and implementation defaults.
- [Performance budget](docs/PERFORMANCE_BUDGET.md): provisional targets and how to measure them.
- [Task register](docs/TASKS.md): completed foundations and remaining verification.
- [Quality standards](docs/QUALITY_STANDARDS.md): visual, functional and educational review.
- [Autonomy rules](docs/AUTONOMY_RULES.md): continue authorised work without repeated milestone approvals.

## Reusable milk demonstration

Open `milk-preview.html` under the same server to try the reusable milk bottle and pour. A kitchen scene can load `assets/milk-bottle.glb` with `GLTFLoader`, pass its scene to `createMilkPour(scene, bottle, { target, scale })` from `src/milk-pour.js`, and call the returned function with progress from 0 to 1. Use 0 to reset and 1 for reduced motion. The preview uses an authored effect with an opaque stream, droplets and a settled pool. The scone recipe still uses thickened cream.
