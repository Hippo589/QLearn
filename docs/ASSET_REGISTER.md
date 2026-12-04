# Asset register

| Asset | Author and licence | Local path | Modifications and approval |
| --- | --- | --- | --- |
| [Wooden Bowl 01](https://polyhaven.com/a/wooden_bowl_01) | Oliver Harries, CC0 1.0 | `art/reference/wooden_bowl_01/` | Original 1K glTF, mesh and material textures from the [download manifest](https://api.polyhaven.com/files/wooden_bowl_01). File checksums matched the manifest. Kept as an import reference outside the browser package. |
| Stainless steel mixing bowl | QLearn project original | `public/assets/stainless-mixing-bowl.glb` | Blender-authored metric profile with a rolled rim, foot and PBR metal. Generated with `tools/build_mixing_bowl.py`. Educator art approval is pending. |
| Blue glass mixing bowl | QLearn project original | `public/assets/glass-mixing-bowl.glb` | Transparent blue glass and a dark rolled edge. Uses the same metric profile as the steel bowl so existing pour and mix positions line up. Generated with `tools/build_mixing_bowl.py -- glass`. |
| [Posable anatomical right hand](https://www.innerscene.com/tools/library/3d-parts/posable-anatomical-right-hand-f6098b4f) | Innerscene, derived from MakeHuman and MPFB CC0 assets, CC0 1.0 | `public/assets/posable-hand.glb` | Original download. Blender 5.3 imported all 16 bones. Used in the earlier prototype; retained for provenance and not loaded by the current low-poly scene. |
| [Wood Table 001](https://polyhaven.com/a/wood_table_001) | Dimitrios Savva and Rico Cilliers, CC0 1.0 | `public/assets/table-*.jpg` | 1K diffuse, OpenGL normal and roughness maps verified against the [download manifest](https://api.polyhaven.com/files/wood_table_001). Used in the earlier prototype; not loaded by the current low-poly scene. |
| Full-cream milk bottle | QLearn project original | `public/assets/milk-bottle.glb` | Rounded blue glass bottle with warm ivory `MilkVolume`, a mint `Cap` and a `PourMouth` attachment point. Regenerate with `tools/build_milk_bottle.py`. The matching authored animation is in `src/milk-pour.js`. |
| Scone ingredient and preparation kit | QLearn project original | `public/assets/scone-ingredient-kit.glb` | Blender-authored flour pouch, dry cup, cream carton, lemonade bottle, measuring jug, scraper and 2.5 cm guide. Key openings and removable parts are named nodes. Regenerate with `tools/build_scone_ingredient_kit.py`. |

The blue glass bowl is used in the separate milk preview. The scone lab now uses the faceted aqua bowl listed below. The steel and wood bowls are earlier alternatives. See the [art direction and animation asset list](ANIMATION_ASSETS.md).

The measuring jug, spoon, cutter, oven, tray, ingredient meshes and cut crumb are project-authored browser geometry. The liquid and dough motion use authored approximations.

- [Three.js AnimationMixer and glTF clips](https://threejs.org/manual/pages/animation-system.html) support skinned hand motion and morph targets for synchronised dough contact. Use authored Blender actions for the gentle press and fold.
- [Blender liquid simulation](https://docs.blender.org/manual/en/3.6/physics/fluid/introduction.html) can produce offline liquid meshes. Validate the intended viscosity, bowl collision and pool shape in Blender, then measure the size and playback cost of a compressed cache or authored mesh sequence in the browser. A changing-topology liquid bake needs a different representation from fixed-topology morph clips.
- [Rapier JS](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/) can provide rigid-body contact for tools, trays and cut pieces. Keep it out of the browser bundle until those interactions require it. Liquid and dough need their own authored or simulated deformation.
- [Godot web export](https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_web.html) is an alternative requiring WebAssembly and WebGL 2. Single-thread export avoids the cross-origin isolation constraint of threaded exports. The master plan gates that evaluation on an actual QLearn browser delivery proof.

## Low-poly revision · 4 December 2026

| Asset | Authorship and runtime use | Generation / detail |
| --- | --- | --- |
| Faceted aqua bowl | QLearn project original; used by the scone lab | `public/assets/low-poly-bowl.glb`; `blender -b --python tools/build_mixing_bowl.py -- glass low-poly`. 24 radial segments, separate dark rim, translucent material adapted in the browser. |
| Low-poly ingredient kit | QLearn project original; used by the scone lab | `public/assets/low-poly-ingredient-kit.glb`; `blender -b --python tools/build_scone_ingredient_kit.py -- low-poly`. 20-sided profiles, simple bevels, generic ingredient labels and named pour openings. |
| Kitchen, board, dough, hands, cutter, tray, oven and split scone | QLearn project-authored runtime geometry | `src/bench.js`, `src/preparation.js` and the shared `src/kitchen-hands.js` module. Articulated geometric fingers replace the anatomical hand in the current scone scene. No downloaded hand or photographic worktop is loaded by that scene. |
| Flour, cream and lemonade effects | QLearn project-authored procedural geometry and motion | `src/bench.js` and `src/ingredients.js`. Instanced grains/dust, separate stream widths, coating patches, splash and carbonation. Authored approximations; no fluid solver claim. |
| Optional cooking cues | QLearn project original; synthesised in browser | `src/audio.js`. No sampled recordings, tracking or external audio requests. Sound is off initially. |

The earlier assets remain in the repository for provenance and the separate milk demonstration. They are not evidence that the current scone scene uses realistic imagery. Blender 4.3.2 generated the new GLBs; explicit material-node setup also supports the earlier authoring scripts. Exports succeeded without Draco compression, which is not required by the runtime.

## Observation and notebook refinement

The playback controls, inspection camera presets and comparison/network illustrations are project-authored code. Comparison cards introduce no downloaded food imagery. The shared hand geometry/rig is factored into `src/kitchen-hands.js` and remains project-authored. The illustrated 3D crumb is shared across treatments; qualitative network/outcome comparisons do not claim separate measured crumb geometry. No new third-party asset dependency is required for these controls or notebook printing.
