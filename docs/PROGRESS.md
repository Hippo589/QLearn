# Progress

## 4 December 2026 · observation and cooking refinement

### Implemented

Extended the low-poly scone slice with pause/resume, normal and half-speed playback, replay of the last cooking action, and front/left/right inspection. Playback holds the investigation lock and replay restores the prior settled scene without adding kneads or records. Native printing pauses only a currently moving action and resumes only the clip it paused; an existing learner pause remains in place. WebGL loss during replay retains the notebook and educational route.

Added three permanent treatment cards, optional prediction reasons, model-observation notes, separate actual-practical-evidence notes and an overall explanation. The notebook prints independently of the original blank preparation sheet. Notes survive another trial and repeated treatment records; full reset clears notes and the hidden print snapshot. Entries remain in the current tab, with a reminder to print before closing or resetting.

Refined the dough's retained fold seam and cohesion, shared skinned hand grips, removed-cap placement, padded oven mitts, raw-to-baked round shape and same-size cut halves. The plate moves into place at its final size, and a spatula supports the inspection scone. The bake/inspection animation allows more time for removal and slicing; its caption explicitly distinguishes inspection after cooling. Paused and settled scenes render more sharply than the adaptive moving scene. Static kitchen surfaces use simpler lighting while food and utensils keep their existing materials.

### Visual defects found during verification

The final still review caught the stirring hand facing upwards along the spoon, with its sleeve entering the bowl. Reversing and repositioning the grip put the fingers down the shaft and the sleeve above the bowl. A clearer knife sample established that the blade was hidden in a previously selected deep-cut frame, rather than missing. The complete-batch recording was then sampled through knead, oven and split phases. It exposed an upright, jagged wall where a rotating closed dough mesh folded into itself. Replacing that rotation with a bounded lift-and-forward deformation kept the underside anchored and the dough closed. All three corrected knead cycles were checked in the final recording at 0.125-second intervals. The inspection return test also exposed an invalid negative screenshot clip. The helper now captures the entire visible canvas, completes queued WebGL drawing and preserves the exact front-view comparison; the corrected full suite passed. The original unsaved mismatch does not establish a precise compositor cause. Final evidence and results are recorded in [the refinement register](REFINEMENTS.md) and [review gallery](review/refinement/README.md).

### Verification and delivery

The final production build passed **18 browser checks**, with **0 failures, 0 flaky results and 9 optional original-source tests skipped**, in **110.020 seconds**. The corrected capture helper keeps the full canvas in view and the front-view return still passes exact PNG equality. The final visual record includes 29 sharp phase captures and the complete real-time three-knead recording.

The isolated software-rendered measurement completed all 12 actions with no browser errors, failed requests or external requests. Scene readiness was **1,266.3 ms**. The active interval mean was **39.67 ms / 25.21 fps**, with a 33.3 ms median, 83.3 ms 95th percentile and 833.3 ms maximum sampled interval. Maximum scene cost was **48,516 triangles and 74 draw calls**. The 19-file website totals **2,793,550 bytes**, with measured manifest SHA-256 `ba74bd9946868211807b304e2795dd00bad9127c37b75b5b830258954cdab265`. A 791 × 671 displayed canvas used a 0.65 moving render scale and 1.0 settled scale on this SwiftShader host. **The sustained 30 fps target remains open.** These results do not establish school-device performance.

The provisional archive's 27 manifest payload entries and all 28 checksum entries verified. All 19 website files matched the measured build. Its extracted Node launcher served the expected resource types and completed a 12-action batch, replay and three-view inspection, one record and reset, with zero browser errors or external requests. Actual practical evidence and the original worksheet cells remained blank. The delivered archive is generated from the clean published revision and checked for identical website and launcher hashes; its revision and checksum are recorded in its provenance and sidecar. See [package verification](review/refinement/package-verification.json).

Historical results below remain specific to the preceding candidate. Direct drag gestures and the other eight simulators are outside this refinement pass. Educator acceptance, representative-device performance and actual QLearn delivery remain external gates.

## 4 December 2026

### Low-poly candidate and environment

Continued from remote `main` at `1808737` on the isolated `feat/low-poly-scone-lab` branch. The roadmap and acceptance rules are committed as `d06f1d1`; the application and tests as `2f41186`. Later evidence and packaging-documentation commits leave the measured website files unchanged. No changes were made to the user's local VS Code folder or to a deployed QLearn course.

- Current environment: Linux x64, Node 24.22.3, npm 11.19.1, Blender 4.3.2 and Chromium 158.0.8127.0 with ANGLE SwiftShader. Installed the pinned project dependencies with `npm ci` and exported the new GLBs in Blender.
- The system Chromium wrapper lacked a binary and the normal Playwright download returned HTTP 403. A task-local `@sparticuz/chromium@158.0.0` package supplied the test browser through the available npm tooling. It is not a project runtime dependency.
- Read the authorised original Simulator 02 outside the checkout and restored missing educational context. No private originals, local paths or source screenshots are included in the public candidate.

### Implemented and visually reviewed

Rebuilt the workbench in the agreed intentional low-poly style: faceted aqua bowl, matching ingredient containers, tiled kitchen, board, tools, two articulated hands, tray and oven. Flour has grains, dust and accumulation; cream and lemonade have distinct flow, impact, coating and bubble effects. Mixing gathers clumps into dough; transfer uses a scraper; kneading shows contact, press, stretch and fold. Shaping, matching cutter holes, supported rounds, oven loading, progressive rise/browning and a continuous split-scone inspection complete the sequence.

Added camera framing for kneading, baking and crumb, optional synthesised sound (off initially), reduced-motion control and stage-aware Science Vision. Preserved 3/10/20 exact kneads, predictions, sorted comparison records, preparation checks, printable blank observations and all seven mystery decisions. Numerical case measurements are explicitly fictional. No teacher preview is present. The crumb geometry remains illustrative and shared across treatments; practical measurements are still collected by students.

Reviewed actual browser stills and the approximately 31-second full-motion recording in [review evidence](review/README.md). Corrected floating hand contact, an obscured fold, small close-ups, duplicated inspection food, action-label regression, loading/context-loss races and resize pose jumps. Static geometry batching, instanced clumps and skinned hands reduced rendering overhead without changing the intended poses.

### Final verification and local delivery

| Check | Result |
| --- | --- |
| Production build and regression suite | **12 passed, 9 opt-in source tests skipped, 0 failed, 0 flaky**, 77.15 seconds. |
| Original Simulator 02 baseline | **1 passed**, separately in 6.38 seconds. Originals 03–10 were not reverified in this environment. |
| Nested offline route | Complete workflow at `/qlearn-proof/`, with external requests blocked. |
| Input and resilience | All treatments, reset, rapid input, keyboard, narrow touch workflow, delayed graphics, resize, WebGL loss, reduced motion, sound controls, print and learning checks passed. |
| Rendering measurement | Draw calls reduced from 168 to 75; interval-derived average improved from 14.49 to **24.93 fps** on the software renderer. Maximum 40,932 triangles; scene ready in 1,045.6 ms. |
| Website size and identity | **2,769,097 bytes**, 19 website files. Every packaged website file matched the final performance report's SHA-256. Website manifest fingerprint: `3f0109f935f2ffb39e35b0663f2efaa69b0079c9c99edddfc4fdd15f15233e1a`. |
| Extracted archive | Verified all 27 payload entries and checksum list. The bundled Node server served HTML, JS, CSS, GLB and licence resources with matching sizes. Browser completed 12 actions, recorded a three-knead trial and reset, with no page errors, failed requests or external requests. Python and POSIX launcher syntax checked separately. |

The release tool rebuilds production output and packages the whole website, asset provenance, integrity manifest and local launchers. The Windows launcher uses the existing Node installation; no npm installation, paid service or Cloudflare account is required to run the extracted review copy. The final archive is generated from a clean committed revision and its integrity is checked before handover. See [verification details](TEST_REGISTER.md), [package evidence](review/package-verification.json) and [delivery instructions](DELIVERY.md).

### Acceptance still open

The software-rendered average does **not** meet the sustained 30 fps target. Educator visual/scientific review, representative student-device performance and the actual authorised QLearn delivery route remain unverified. These gates are explicit in [the task register](TASKS.md). Simulators 03–10 remain behind acceptance of the scone slice. Local implementation and verification are complete for this candidate; classroom acceptance is not being inferred from local tests.

## 3 December 2026

### Environment audit

Local `main` had no commits or checked-out files. Fetched and fast-forwarded from `https://github.com/Hippo589/QLearn.git` at `caebdae`. The managed environment required escalation for updates to the protected Git metadata, registry access, asset downloads and local Chrome testing.

- Windows PowerShell. Git 2.56.1.windows.2, Node 26.14.0, npm 11.21.3 and VS Code 1.149.0.
- Blender 5.3.0 ran headlessly and imported the downloaded glTF and its material maps. Embedded Python 3.13.13 ran. The standalone Python alias did not launch and `py` was absent.
- Chrome 158.0.8127.91 ran browser tests with SwiftShader. Edge 158.0.4370.45 was detected. Godot was not found on PATH, in the inspected program folders or among the download filenames checked. The package manager could not be run in this environment.
- GitHub, the npm registry and Poly Haven were reachable. Original simulator HTML was absent from the checkout and the searched Documents tree and Downloads filenames. The local source location is still required.

### Browser delivery proof

Initial browser proof committed as `2613578` and pushed to GitHub `main`.

The Three.js/Vite project separates trial state, controls and rendering. The provisional workflow supports 3, 10 and 20 kneads, prediction capture, fixed fair-test conditions, qualitative comparison and reset. Predictions stay in the current page. Controls remain usable when WebGL is unavailable. A licensed PBR bowl and an animated flour accumulation test the local GLTF and rendering pipeline. Later stages currently have text and controls. The flour particles are authored approximations.

| Check | Result |
| --- | --- |
| `npm.cmd run build` | Production build passed. Vite reported a 625 kB uncompressed rendering chunk. The build emits a third-party licence file. |
| `npm.cmd test` | Four Chrome tests passed, including all treatment counts, reset, keyboard and touch, WebGL fallback, reduced motion and action locking during the flour animation. |
| Nested offline delivery | Hosted the production build at `/qlearn-proof/` with Playwright blocking requests outside localhost. The assets and 3D rendered without page errors. |
| Visual inspection | Reviewed the generated bowl, settled flour and in-motion PNGs in `test-results/`. The textured bowl retains its carved form. The flour is readable in the bowl but the pile remains too smooth and the initial stream too sparse for production. No footage or student-device frame rate was collected. |

### Blender mixing bowl

Authored a stainless steel bowl in metric units and exported a 162 kB GLB with a satin metal material. The original CC0 bowl is retained as an import reference and excluded from the package. Visual inspection of the first stainless render caught flour clipping below the foot. Adjusted the lower flour surface and pile height to fit the bowl, added more particles to the stream and reran the browser suite. The bench still lacks commercial kitchen set dressing, and the flour still needs production material and motion review.

### Outstanding work

- Supply the original HTML locally before confirming the recipe and producing the activity inventory and parity tests. Educator review remains required for the controls, outcomes and microscopic model.
- The task register still tracks production assets, liquids, hand contact and dough deformation, mixing, transfer, cutting, baking, crumb inspection, audio and visual review of every stage.
- An educator must test the packaged build via an authorised QLearn delivery route, using a representative student device. Local HTTP hosting verifies the package structure. QLearn acceptance and production performance are unverified.
- Later simulations are gated on acceptance of the scone vertical slice.

### Original activity audit and first-slice integration

- Located all nine original HTML simulations and read them in place, including their client-side interaction logic. On recheck the designated source folder contained all nine files. SHA-256 comparison confirmed that each was byte-identical to the copy used in the earlier audit. All nine source baselines passed directly against the designated folder. No originals or private source paths were copied to the checkout.
- Verified the scone ingredient quantities, three kneading treatments, shaping thickness, cutter, oven setting and baking duration. The source distinguishes conceptual gluten model outcomes from evidence collected in the practical.
- Added a nine-simulation inventory and local Playwright baselines. Rebuilt the scone quick check, categorical prediction gate, direct model reveal, relative network, one sorted record per treatment, variable and control checks, printable blank observation sheet and seven evidence decisions. The public build uses project-authored text and illustrations. Exact wording, source datasets and educator acceptance remain separate from workflow coverage.
- Chrome production-build verification passed all 15 Playwright tests with authorised originals enabled. Coverage includes the original scone mystery and all 20 questions in the cumulative challenge. Inspected rebuilt conceptual-network and print-layout captures. Source baselines are representative and do not certify complete parity.
- Production 3D still covers bowl and flour. Liquids, mixing, kneading, shaping, baking and crumb inspection need visual implementation. Later simulations remain gated on first-slice acceptance.

### Full cooking sequence prototype

- Implemented opaque cream pooling and translucent lemonade with bubbles, animated measuring jugs, utensil mixing, dough transfer, hand pressing, shaping, cutting, time-compressed baking and a porous crumb cutaway. The rigged hand is CC0 and its 16-bone skeleton was verified in Blender. The source treatment counts and educational workflow remain in place.
- The rendering uses authored motion and mesh deformation. Production review remains open for realistic ingredient interaction, hand and dough continuity, cutting and tray movement, and food art against approved references. All three treatments share the illustrated baked crumb and retain their separate qualitative explanations.
- The production build passed all 15 Chrome Playwright tests with the original baselines enabled. The offline nested-URL test captured a frame at each cooking stage and completed without external requests. The unrestricted-motion test recorded a full WebM batch and saved frames for checking pours, hand contact and oven loading. Inspected the browser captures and corrected a hidden crumb face, clipped jug framing and the hand orientation. The release archive includes both GLBs and the generated third-party licence file.
- Serve the local build from `dist/`. Actual QLearn delivery, educator acceptance and performance on representative student hardware remain unverified.

### Cutting, oven and inspection refinement

- Each of three cutter passes now leaves a matching hole in the dough sheet, and each round moves to its tray position. The oven door opens for loading and removal and closes during the time-compressed bake. A close-up shows the illustrative crumb for comparison alongside the recorded qualitative outcome.
- Added locally packaged CC0 worktop maps and finer pastry surface detail. Inspected browser captures of the dough cut, oven loading and crumb close-up. The screens still use authored motion and simplified food geometry.
- The final production build and all 15 Chrome tests passed. Captured a new full-batch WebM and verified the browser archive contains the complete nested-URL build, five local art files and the generated licence notice. Representative student-device performance and educator QLearn acceptance remain open. The run sheet now includes the trial procedure.

### Reusable milk bottle and pour

- Authored and exported a 1 L full-cream milk bottle in Blender 5.3. The model has a generic label and named cap and mouth nodes. Its generation script and 132 kB GLB are included in the repository.
- Added a reusable Three.js pour with bottle tilt, a moving stream anchored at the mouth, droplets and a settled pool. The preview serves as a separate browser entry point. It keeps the cream ingredient in the scone recipe and can demonstrate milk independently.
- Reviewed initial, mid-pour and settled screenshots and adjusted framing and impact timing. The effect uses authored motion for browser playback.
- The production build and all 16 Chrome tests passed. The milk preview test verified playback, reset, reduced motion and zero external asset requests under the nested URL. The local browser archive includes the new preview and bottle.

### Shared animation art direction

- Established rounded silhouettes, aqua glass, dark blue edges, mint closures and broad highlights as the reference for future props. The [animation asset list](ANIMATION_ASSETS.md) pairs each prop with its required motion and identifies where the existing animation needs a revised asset.
- Rebuilt the milk bottle and exported a matching glass mixing bowl in Blender. The bowl is in both the scone simulation and the milk preview. Reviewed browser stills of the empty bowl, capped bottle and active pour. The bottle's internal milk level is an authored approximation, and the other props are tracked for restyling in the asset list.

### Scone ingredient and preparation assets

- Created a Blender kit with a labelled flour pouch, marked dry cup, cream carton, lemonade bottle, measuring jug, bowl scraper and 2.5 cm guide. The cup and both liquid containers drive the existing pours through named attachment points. The scraper and guide appear during transfer and shaping. The oven, tray, cutter and cuff use the shared navy and mint accents.
- All 16 Chrome tests passed after integration. The offline stage test and full-motion recording test passed again after adjusting prop framing and flour timing. Reviewed the cup, ingredient pours and labelled containers in browser captures. The browser archive includes the new kit.
- The asset checklist still tracks finish work on grip and tool contact, ingredient coating, food surfaces and visual review. The simulation retains its existing recipe and treatment controls.
