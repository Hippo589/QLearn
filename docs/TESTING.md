# Testing and regression checks

Record the version, command, date, environment, result and evidence. Distinguish tests run in this revision from historical results and source checks that were skipped. Syntax and build checks alone do not verify the simulation.

## Commands

Build before testing the production preview:

```sh
npm ci
npm run build
npm test
```

Use `npm.cmd` in Windows PowerShell when required. Playwright uses its installed Chromium by default; a normal connected development environment can install it with `npx playwright install chromium`. If an appropriate browser is already installed, select its actual executable explicitly:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium npm test
```

Do not assume a command wrapper is a working browser. Check the executable and report missing browser binaries or blocked downloads as a test-environment blocker. Never report browser tests as passed if they did not run.

## Regression matrix

| Area | Required checks |
| --- | --- |
| Trial state | Prediction gate; invalid/overlapping input; each cooking transition; exact 3/10/20 kneads; each treatment's qualitative outcome. |
| Repeated use | New trial retains comparison as intended; one sorted record per treatment; rerun replaces that treatment; full reset clears the investigation and restores the visual state. |
| Ingredients | Flour, cream and lemonade initial/impact/settled states; distinct motion; contents carry into mixing; reset restores each prop. |
| Handling | Mixing, transfer, hand contact, press/fold, shaping, matching cut holes and tray placement. |
| Bake/inspect | Loading, door movement, compressed time, progressive rise/colour, removal and readable crumb. |
| Learning | Quick check, predictions, direct model reveal, Science Vision label/explanation and no teacher preview. |
| Practical | Five variable classifications, suitable controls with distractor rejection, hypothesis/preparation and blank observations. |
| Mystery | All seven decisions, incorrect-answer feedback, progression, completion and restart. |
| Access | Keyboard controls/focus, touch, narrow layout without page overflow, reduced motion, optional sound/mute, WebGL fallback and usable feedback. |
| Print | Preparation prints with blank observation cells and excludes unrelated controls/scenes. |
| Delivery | Production package from nested HTTP path, all required assets local, no external requests or critical page errors. |

Test the real state transitions and learning behaviour. Avoid tests that merely restate implementation constants. Extend or rerun checks to resolve concrete risk from a change, rather than repeatedly running unrelated suites.

## Visual verification

Capture actual browser stills and animation recordings. Inspect approach, contact/impact and settled states. Look for clipping, floating tools, missing ingredients, discontinuous swaps, confusing camera motion, unreadable labels and inconsistent style. Record what was inspected and any corrections. A screenshot difference assertion detects a change; it does not assess animation quality.

For the low-poly revision use [VISUAL_STYLE_GUIDE.md](VISUAL_STYLE_GUIDE.md), [QUALITY_STANDARDS.md](QUALITY_STANDARDS.md) and [SCONE_RUN_SHEET.md](SCONE_RUN_SHEET.md). Review each cooking stage and the printed preparation sheet. Test the result after fixing a visible defect.

## Local source baselines

Set `QLEARN_ORIGINALS` for the current terminal session to the folder directly containing the authorised original HTML files, then build and test. Without the setting, the original-source tests are skipped while rebuild tests can still run. Report that distinction in the results.

The harness fulfils original pages locally and blocks additional requests. It checks representative controls, transitions and resets. Keep originals, private source paths, embedded media, answer banks, screenshots/traces of private material and school lesson data out of the public repository. The inventory and representative baselines support parity work; they do not certify complete wording or activity parity by themselves.

## Performance and external acceptance

Measure active-animation frame times, load and package cost using [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md). Identify virtualised or software-rendered environments. Do not equate a headless browser result with performance on student hardware.

Test the complete build with external requests blocked while the local HTTP server remains available. This verifies local packaging, not direct `file://` delivery or actual QLearn permissions. Actual QLearn testing, representative-device measurements and educator scientific/visual acceptance are separate checks in [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md).
