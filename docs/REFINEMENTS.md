# Scone refinement release

This work extends the first low-poly candidate with more useful observation controls and a clearer investigation record. It preserves the recipe, the 3/10/20 treatment design, the original preparation sheet and mystery. Direct drag/gesture interaction is outside this refinement's scope.

The initial candidate's results remain in [TEST_REGISTER.md](TEST_REGISTER.md). They are historical evidence for that version. The final integrated refinement has passed its functional suite, completed technical visual review and isolated software-rendering measurement, and passed an extracted-package check. Local refinement work is complete; educator acceptance, actual QLearn delivery and representative student-device performance remain separate open gates.

## Behaviour and implementation

| Refinement | Learner behaviour | Current implementation / verification |
| --- | --- | --- |
| Pause and resume | Stop a moving action, examine its pose and continue. A paused action keeps the cooking controls locked. | Passed the integrated functional run, including native-print pause handling. |
| Slow playback | Use normal speed or half speed to follow contact, pouring and folding. Recipe quantities, oven conditions and knead counts remain fixed. | Passed the deterministic normal/half-speed comparison. |
| Replay last action | Revisit the most recent cooking action without adding a knead, advancing the trial, recording another result or changing the settled batch. | Passed settled-food/state preservation and interrupted-replay checks. |
| Inspection views | Choose front, left or right views of the baked illustrative scone. | Passed view changes, trial invariance and narrow touch layout. |
| Treatment comparison | Keep three cards, one each for 3, 10 and 20 kneads. A repeated treatment replaces its recorded prediction and reason. | Passed unique-card, prediction-gate and repeated-treatment checks. |
| Prediction reason | Optionally explain the texture prediction before starting or revealing the model. | Passed reason display and retained-record checks. |
| Investigation notebook | Enter observations of the model, then separately enter evidence from the actual kitchen practical. Write a concluding explanation. | Passed separated model/practical notes and both print modes. |
| Continuous use | Starting another trial or re-recording a treatment retains notes. Full investigation reset clears records, notes, explanation and any print snapshot. | Passed next-trial retention, reset and stale-print clearing. |
| Clear settled views | Preserve a sharp stationary or paused view while adapting moving-scene resolution to the renderer. | Stationary views reviewed; isolated measurement records motion scale 0.65 and still scale 1.0 on the software renderer. |
| Cooking contact | Refine shared stylised hands, tool contact and the continuity of food handling. | Spoon grip and upper-edge fold corrected; final phase captures, recording and regression suite reviewed. |

## Scientific boundaries

The 3D baked crumb remains an **illustrative shared example** across treatments. It is not a treatment-specific prediction of pore size, height, density or tenderness. Treatment cards compare qualitative expectations and conceptual network development. Different network drawings are visual teaching conventions, not molecular counts or measured strength.

Pause, replay, inspection and playback speed change how a learner observes the animation. They do not change the experiment or create additional evidence. Simulated baking remains time-compressed and labelled; slow playback does not change the recipe's 15-minute bake.

Model observations describe the illustration. Actual practical evidence must be entered by the learner after the kitchen lesson and remains blank until then. The application must never copy a model expectation into a practical measurement field or present a fictional case measurement as a result from this batch.

The existing blank preparation sheet remains available independently of the new notebook. Notebook entries stay in the current page/session; the learner should print before closing or resetting. There is no account, server-side notebook storage or collection of student personal data.

## Verification checklist

The new behaviours are covered by [tests/refinements.spec.js](../tests/refinements.spec.js). Test discovery or syntax checking does not mean the browser tests passed.

The complete integrated suite passed **18 tests**, with **0 failed**, **0 flaky** and **9 optional original-source tests skipped**, in **110.020 seconds**. This includes all six refinement tests, native-print pause handling and replay interrupted by WebGL loss. The skipped source tests are not counted as passes. See [the test summary](review/refinement/test-summary.json).

The checked items below describe the final integrated local checks, including the corrected grip and fold geometry. They establish a reviewable candidate, not classroom or QLearn acceptance.

- [x] Pause during a knead, advance the controlled test clock and confirm the food pose and progress remain unchanged.
- [x] Resume and confirm exactly one completed knead.
- [x] Native printing automatically pauses moving playback and resumes it afterwards, while preserving an existing learner-chosen pause.
- [x] Replay at normal and half speed; confirm the relative progress, unchanged trial/records and identical restored food state.
- [x] Losing WebGL during replay reports a stopped replay, preserves notes/results and permits the educational workflow to continue.
- [x] Confirm three unique sorted cards, prediction reasons and one record per treatment.
- [x] Re-record a treatment and start another trial without losing model notes, practical notes or the explanation.
- [x] Full reset clears notebook values, records and stale print content.
- [x] Print the notebook with model/practical evidence clearly separated.
- [x] Print the original preparation guide with all actual observation cells still blank.
- [x] Change front/left/right inspection views without advancing or re-recording the trial.
- [x] Use the comparison, notes and inspection controls at a narrow touch viewport without horizontal page overflow.
- [x] Rerun relevant existing education, keyboard/touch, reduced-motion, loading, WebGL-loss, offline and complete-batch checks.
- [x] Correct the spoon grip and fold deformation, then review motion, paused/inspection views and print captures.
- [x] Repeat regression and rendered-state checks after the visual corrections; record the tested final bundle.
- [x] Record performance for the integrated build separately from capture/test activity.
- [x] Rebuild, package and verify the extracted candidate after the final application source is fixed.

## Visual findings and corrections

Reviewed 29 browser captures at stationary quality and the final recording. The recording review sampled 56 frames at 0.125-second intervals across all three kneads. These checks found no remaining concrete visual blocker in the reviewed sequence; educator judgement of presentation and teaching suitability remains pending.

- Corrected the inverted spoon grip.
- Constrained the folding deformation to the upper edge of the dough, removing the deep faceted wall during the full turn and the later deformation peaks.
- Added an after-cooling label to clarify the inspection sequence.
- Corrected the screenshot helper's confirmed negative viewport clip. It now brings the complete canvas into view, asserts its bounds, completes queued WebGL drawing and saves the returned Front view. The exact Front-return comparison passes without relaxing pixel equality. The earlier returned image was not retained, so the precise cause of that original buffer mismatch was not established.

Browser captures and the [final demonstration](review/refinement/cooking-demo.mp4) show the actual application. Screenshot comparison verifies repeatable state; it does not replace visual review or educator acceptance.

## Measured software-rendering run

The [isolated performance report](review/refinement/browser-performance.json) covers the final corrected application build. It completed 12 actions and one recorded trial with no page errors, external requests or failed requests. The build-file manifest stayed unchanged during measurement.

| Metric | Recorded result |
| --- | ---: |
| Browser scene ready | 1,266.3 ms |
| Complete website build | 2,793,550 bytes / 19 files |
| Maximum renderer-reported triangles | 48,516 |
| Maximum renderer-reported draw calls | 74 |
| Mean active frame interval | 39.67 ms |
| Median active frame interval | 33.3 ms |
| 95th percentile interval | 83.3 ms |
| Largest sampled interval | 833.3 ms |
| Interval-derived aggregate frame rate | 25.21 fps |
| Canvas layout | 791 × 671 CSS pixels |
| Motion / stationary render scale | 0.65 / 1.0 |

The browser was Chromium 158 with ANGLE SwiftShader on the development host, at a 1280 × 900 viewport and device scale factor 1. A fresh context loaded the local HTTP build without network throttling, with HTTP cache disabled through routing. Measurement ran separately from capture and functional-test activity. Interval-derived FPS excludes the click-to-first-callback gap; the report also retains click-to-completion and renderer timing.

Measured build manifest SHA-256: `ba74bd9946868211807b304e2795dd00bad9127c37b75b5b830258954cdab265`.

**The sustained 30 fps target was not met on this software-rendered host.** The local load, website-size and triangle figures are within their provisional targets. Measurement is complete for this final application bundle; representative student-device performance and QLearn delivery are still unverified.

## Extracted-package verification

The [package verification report](review/refinement/package-verification.json) passed all 27 manifest payload-file checks and 28 checksum entries. Its 19 website files, totalling 2,793,550 bytes, exactly match the final measured application build. The bundled Node launcher served the expected HTML, JavaScript, CSS, GLB and licence files with matching sizes, MIME types and hashes.

The extracted package completed all 12 cooking actions, replay, the three inspection views, one recorded trial and reset. It reported no page errors, failed requests or external requests. Actual practical-evidence fields and all 15 observation cells in the original preparation sheet remained blank.

This report explicitly covers a provisional archive whose source provenance includes uncommitted changes. It verifies the recorded website and launcher bytes, not a claim that its revision is the final published commit. The regenerated delivery archive must retain those verified website and launcher bytes while recording its own source provenance and archive checksum.

## External gates

Educator scientific/visual review, actual QLearn delivery and representative student-device performance remain unverified. The final refinement run remains below the sustained 30 fps target on the software-rendered host. Local technical completion does not close the performance or classroom-acceptance gate. Selecting the default browser graphics path in the measurement tool does not guarantee hardware acceleration.

Use [TESTING.md](TESTING.md) for the optional representative-device measurement command, [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md) for target definitions and [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md) for release and expansion gates. Simulators 03–10 remain gated on acceptance of the scone slice.
