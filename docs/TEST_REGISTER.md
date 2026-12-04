# Initial candidate verification · 4 December 2026

For the later observation, notebook and cooking-contact refinement, see [REFINEMENTS.md](REFINEMENTS.md) and [its review evidence](review/refinement/README.md). The results below are retained as the initial candidate’s historical record.

Candidate source: development snapshot `2f41186`, subsequently published with its review evidence as `29dbf5106f0d9531239fbc8104259d9950068a4f` on `feat/low-poly-scone-lab`. This register distinguishes successful local verification from classroom acceptance. The permanent roadmap and later review-only commits do not change the measured app bundle.

## Environment and method

Linux x64; Node 24.22.3; npm 11.19.1; Blender 4.3.2; Chromium 158.0.8127.0 with ANGLE SwiftShader software rendering. Dependencies installed from the pinned lockfile. The available system Chromium wrapper had no binary; the ordinary Playwright browser download returned HTTP 403. A task-local `@sparticuz/chromium@158.0.0` package supplied the test browser through the permitted npm tooling. This is a test dependency outside the project, not a runtime requirement or a change to the user's computer.

The performance run used a fresh browser context, 1280 × 900 viewport, device scale factor 1, local HTTP, cache disabled through routing, normal motion and sound off. The app detected software rendering and used a 0.65 internal render scale with 512-pixel shadows. UI text retains normal CSS resolution. Frame timing was collected with no screenshot/video capture or other team browser run in progress. These timings do not represent school hardware.

## Checks

| ID | Check | Result and evidence |
| --- | --- | --- |
| BUILD | `npm ci` and `npm run build` | Passed. Relative asset paths and third-party licence output present. Vite's existing large Three.js chunk notice remains; it is not a build failure. |
| REG-01 | Complete production browser suite | **12 passed, 9 skipped, 0 failed, 0 flaky**, 77.15 seconds. `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium node node_modules/@playwright/test/cli.js test --reporter=json`. [Summary](review/test-summary.json). |
| SOURCE-02 | Authorised original scone baseline | **1 passed**, 6.38 seconds, run separately with `QLEARN_ORIGINALS` pointing outside the public checkout and `--grep 'original simulation 02 behaviour'`. No original HTML, screenshots or private paths are published. |
| EDU | Original activity review | Read original 02 and checked prediction gates, 3/10/20 treatments, unique sorted logs, quick check, variable/control checks, blank observations, print and all seven mystery decisions. Restored gliadin/glutenin, gelatinisation, recipe-versus-experiment kneads, hypothesis scaffolding, practical reminders and numerical reasoning. New case measurements are explicitly fictional. This is workflow coverage, not a claim of identical wording or educator sign-off. |
| INPUT | State, keyboard and touch | Exact knead counts, repeated runs/reset, Enter activation and a full narrow touch batch passed. Twelve rapid synthetic clicks cannot count more than one knead during its active clip. |
| RESILIENCE | Loading, resize and WebGL loss | Delayed graphics preserve prediction; cooking waits for readiness while the model route stays usable. Resize preserves the active pose. Lost WebGL retains the investigation and enables the text route. |
| ACCESS | Motion, sound, focus, print | OS preference and explicit reduced motion, optional sound on/off, visible focus, narrow layout with no horizontal overflow, and blank printed cells passed. Essential controls remain independent of 3D. No teacher-preview control exists. This is not a formal accessibility certification. |
| OFFLINE | Nested package route | Full workflow ran at `/qlearn-proof/` with external requests blocked; zero page errors, failed requests or external requests in the separate measured batch. |
| MOTION | Actual browser motion and stills | Full-motion batch recorded; reviewed flour, cream, lemonade, mixing, transfer, press/fold, shaping, cutting, oven and crumb. [Demonstration](review/cooking-demo.mp4), [fold](review/folding.png), [oven](review/baking.png), [crumb](review/crumb.png). |
| ASSETS | Blender generation and rights | New faceted GLBs exported successfully; current hands, food, set and optional sound are project-authored. Existing third-party sources retain their attribution in [ASSET_REGISTER](ASSET_REGISTER.md). |
| PACKAGE | Extracted local review package | Node server returned the packaged HTML, JS, CSS, GLB and licence files with matching sizes. An extracted-package browser run completed all 12 actions, recorded one three-knead trial and reset, with zero page errors, failed requests or external requests. All 27 payload hashes verified; all 19 website files matched the measured build. Python and POSIX launcher syntax checked separately. [Package evidence](review/package-verification.json) and the progress register record the scope. |

## Performance results

[Before optimisation](review/browser-performance-report.json) and [final report](review/browser-performance-final-report.json) include per-action intervals and exact build-file hashes. The discarded overlapping run was not used.

| Metric | Before | Final |
| --- | ---: | ---: |
| Browser scene ready | 437.8 ms | 1,045.6 ms |
| Maximum renderer-reported draw calls | 168 | 75 |
| Maximum renderer-reported triangles | 40,208 | 40,932 |
| Mean active frame interval | 69.02 ms | 40.12 ms |
| Interval-derived aggregate frame rate | 14.49 fps | 24.93 fps |
| Median frame interval | 66.6 ms | 33.3 ms |
| 95th percentile frame interval | 166.6 ms | 83.3 ms |
| Largest sampled interval | 1,566.7 ms | 550 ms |
| Complete website build | — | 2,769,097 bytes |
| Response bodies requested | — | 478,312 bytes |

The longer initial ready time pays for preparing materials and buffers before input. Geometry batching, instancing and skinned hands reduced draw calls; a CPU comparison checked 93,600 hand vertices across poses, with maximum position difference 2.94 × 10⁻⁸ scene units. The final report includes the software render scale. Interval-derived FPS excludes the click-to-first-callback gap; click-to-completion and renderer timing are also recorded.

**The 30 fps target is not met as a sustained average on this software-rendered host.** It remains an open performance gate until tested on representative student hardware. The measured load, package size and triangle count are within their provisional local targets; that does not establish actual QLearn performance.

## Defects found and resolved

- Learning omissions inherited from the earlier rebuild: restored through original-source review.
- Action accessible name changed by a decorative arrow: added an explicit action label.
- Asset loading and context-loss races: separated graphics readiness from the educational state and added disposal/cancellation.
- Resize skipping to the final pose: preserve current action progress on redraw.
- Floating support hand, obscured fold, small kneading/oven views and duplicated inspection scone: corrected contact, deformation, camera framing and batch continuity.
- Excessive rendering calls and first-action preparation cost: merged static parts, instanced clumps, skinned hands, primed rendering and added adaptive resolution.
- Back-forward cached pages losing their renderer: do not dispose a persisted page.
- Capture tests depended on wall-clock screenshot latency: lock assertions now sample synchronously; milk poses use a deterministic clock jump and page clipping. The real-time full-batch recording remains a separate check.

## Remaining acceptance work

Educator review of visual quality and scientific wording, actual QLearn delivery, and performance/input checks on a representative student device remain pending. Simulators 03–10 are still gated on accepting the scone slice. The 3D crumb is illustrative and shared between treatments; qualitative results and conceptual network differences carry the model comparison, while measured heights and real crumb observations belong to the practical.
