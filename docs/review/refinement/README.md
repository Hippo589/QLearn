# Scone refinement: review evidence

Captured from the integrated production build on 4 December 2026. These are actual application renders. The latest source, regression results, performance measurements and remaining external acceptance gates are recorded in [the refinement register](../../REFINEMENTS.md).

## Cooking and observation

- [Workbench and controls](initial-overview.png)
- [Flour](flour.png), [cream](cream.png) and [lemonade](lemonade.png)
- [Mixing with the corrected spoon grip](mixing.png) and [scraper transfer](transfer.png)
- [Press](press.png), [lift](fold-lift.png), [fold](fold.png), [forward press](fold-080.png), [release](fold-094.png), [shaping](shaping.png) and [cutting](cutting.png)
- [Oven loading with mitts](oven-loading.png) and [baking](baking.png)
- [Knife descending after cooling](knife-descending.png), [deep cut](slicing.png) and [separation](split.png)
- Illustrative crumb: [front](crumb-front.png), [left](crumb-left.png) and [right](crumb-right.png)
- [Three-treatment comparison](comparison-cards.png)
- [Complete three-knead cooking recording](cooking-demo.mp4)

The paused captures use the actual Pause/Resume controls and a deterministic test clock. They show the sharper stationary render, with the entire canvas inside the viewport. The moving scene can use a lower internal resolution according to its renderer. [Capture metadata](capture-summary.json) identifies the requested and captured phases and confirms that no external requests, failed requests or page errors occurred.

The video is the real-time canvas recording from the complete-batch regression. It is normalised to a fixed 960 × 640 frame and encoded at 25 fps for playback, preserving the recorded duration. That encoding rate is not the measured rendering rate. The canvas recording does not include the surrounding HTML controls or captions; the stills show those labels. Baking time is compressed, and the application explicitly labels that inspection follows cooling.

The final kneading recording was additionally checked using 56 sampled frames at 0.125-second intervals across all three cycles. The corrected lift, forward press and release keep the dough closed without the earlier upright wall. Oven-mitt support, spatula transfer and same-size separation were checked from sampled recording sequences. This is sampled visual review, not direct live playback or a performance measurement.

The comparison screenshot contains demonstration prediction reasons. All model-observation fields, actual practical evidence and the concluding explanation remain blank. No student measurement is invented. The baked 3D crumb is the same illustrative model for every treatment; the treatment cards show qualitative expectations and conceptual networks.

## Verification records

- [Production regression summary](test-summary.json)
- [Isolated browser performance measurement](browser-performance.json)
- [Extracted-package verification](package-verification.json)

The package browser check uses a provisional archive so its results can be committed with the source. The delivered archive is then rebuilt from the clean published revision, and its website and launcher bytes are checked against that verified archive. Provenance and archive checksums identify the final download separately.

A local successful workflow does not establish educator acceptance, performance on representative student hardware or permission to run inside the authorised QLearn route. Those checks remain open. Direct drag gestures and expansion to the other eight simulations are outside this refinement release.
