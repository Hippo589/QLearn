# Asset register

| Asset | Author and licence | Local path | Modifications and approval |
| --- | --- | --- | --- |
| [Wooden Bowl 01](https://polyhaven.com/a/wooden_bowl_01) | Oliver Harries, CC0 1.0 | `art/reference/wooden_bowl_01/` | Original 1K glTF, mesh and material textures from the [download manifest](https://api.polyhaven.com/files/wooden_bowl_01). File checksums matched the manifest. Kept as an import reference outside the browser package. |
| Stainless steel mixing bowl | QLearn project original | `public/assets/stainless-mixing-bowl.glb` | Blender-authored metric profile with a rolled rim, foot and PBR metal. Generated with `tools/build_mixing_bowl.py`. Educator art approval is pending. |
| Blue glass mixing bowl | QLearn project original | `public/assets/glass-mixing-bowl.glb` | Transparent blue glass and a dark rolled edge. Uses the same metric profile as the steel bowl so existing pour and mix positions line up. Generated with `tools/build_mixing_bowl.py -- glass`. |
| [Posable anatomical right hand](https://www.innerscene.com/tools/library/3d-parts/posable-anatomical-right-hand-f6098b4f) | Innerscene, derived from MakeHuman and MPFB CC0 assets, CC0 1.0 | `public/assets/posable-hand.glb` | Original download. Blender 5.3 imported all 16 bones. The browser reorients and poses the hand for the dough press. Educator art approval is pending. |
| [Wood Table 001](https://polyhaven.com/a/wood_table_001) | Dimitrios Savva and Rico Cilliers, CC0 1.0 | `public/assets/table-*.jpg` | 1K diffuse, OpenGL normal and roughness maps verified against the [download manifest](https://api.polyhaven.com/files/wood_table_001). Renamed for the local build and tiled across the worktop. Educator art approval is pending. |
| Full-cream milk bottle | QLearn project original | `public/assets/milk-bottle.glb` | Rounded blue glass bottle with warm ivory `MilkVolume`, a mint `Cap` and a `PourMouth` attachment point. Regenerate with `tools/build_milk_bottle.py`. The matching authored animation is in `src/milk-pour.js`. |
| Scone ingredient and preparation kit | QLearn project original | `public/assets/scone-ingredient-kit.glb` | Blender-authored flour pouch, dry cup, cream carton, lemonade bottle, measuring jug, scraper and 2.5 cm guide. Key openings and removable parts are named nodes. Regenerate with `tools/build_scone_ingredient_kit.py`. |

The glass bowl is used in the milk preview and the scone bench. The steel and wood bowls are earlier alternatives. See the [art direction and animation asset list](ANIMATION_ASSETS.md).

The measuring jug, spoon, cutter, oven, tray, ingredient meshes and cut crumb are project-authored browser geometry. The liquid and dough motion use authored approximations.

- [Three.js AnimationMixer and glTF clips](https://threejs.org/manual/pages/animation-system.html) support skinned hand motion and morph targets for synchronised dough contact. Use authored Blender actions for the gentle press and fold.
- [Blender liquid simulation](https://docs.blender.org/manual/en/3.6/physics/fluid/introduction.html) can produce offline liquid meshes. Validate the intended viscosity, bowl collision and pool shape in Blender, then measure the size and playback cost of a compressed cache or authored mesh sequence in the browser. A changing-topology liquid bake needs a different representation from fixed-topology morph clips.
- [Rapier JS](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/) can provide rigid-body contact for tools, trays and cut pieces. Keep it out of the browser bundle until those interactions require it. Liquid and dough need their own authored or simulated deformation.
- [Godot web export](https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_web.html) is an alternative requiring WebAssembly and WebGL 2. Single-thread export avoids the cross-origin isolation constraint of threaded exports. The master plan gates that evaluation on an actual QLearn browser delivery proof.
