# Performance budget

These are initial engineering targets, not measured results or guarantees. Record measurements in the progress/test register with the build, device, browser, viewport, pixel ratio and delivery conditions.

| Metric | Initial target | Measurement |
| --- | --- | --- |
| Animation rendering | At least 30 frames per second on representative student hardware; prefer 60. | Measure active pours, kneading, cutting and baking separately. Record frame-time distribution and stalls, not just an overall average. |
| Initial usable load | Under 5 seconds in a stated, repeatable delivery environment. | Measure navigation to controls ready and to first usable 3D frame separately. Record cold/warm cache and network conditions. |
| Complete delivery package | Under 25 MB. | Record total uncompressed build size and archive size; include all assets and licences. |
| Visible geometry | Aim below 150,000 triangles per scene view. | Inspect renderer geometry/draw statistics at the busiest stage. |
| Typical utensil | Approximately 200–2,000 triangles. | Check exported/runtime geometry. |
| Typical appliance | Approximately 1,000–5,000 triangles. | Check geometry visible in the active view. |
| Typical food object | Approximately 200–3,000 triangles before repeated instances. | Measure the complete scene as well as the object. |
| Textures where needed | Usually 512–1,024 pixels per dimension. | Review total texture memory and whether detail is visible at the learner's camera. |
| Runtime external requests | Zero required requests outside the served package. | Block external requests and complete the workflow from a nested URL. |

Object budgets are guides. A justified exception can remain if the complete scene meets the actual-device targets and the detail supports learning. Avoid adding high-resolution maps, expensive transmission, dense geometry or extra engines without a demonstrated benefit.

## Measurement procedure

1. Build the production package and serve the entire directory from a nested HTTP path.
2. Record environment, resolution and pixel ratio. Clearly label software rendering or virtualised test hardware.
3. Measure load and each active cooking sequence. Keep idle time separate from animation frame rates.
4. Record package, triangle and draw-call costs. Compare before/after results when optimising a concrete bottleneck.
5. Repeat the relevant checks after changes that affect rendering or payload.
6. Repeat on the representative school device and authorised QLearn route before claiming delivery performance.

A headless development-browser result can reveal regressions. It does not certify school-device frame rate or QLearn compatibility. No test may silently convert a missing device measurement into a pass.
