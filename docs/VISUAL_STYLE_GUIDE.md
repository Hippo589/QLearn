# Visual style guide

## Direction

A clean, stylised low-poly teaching kitchen with clear silhouettes, deliberate facets, modest bevels and warm, readable food. Aim for a mature secondary-school presentation. Detail should explain an ingredient, action or scientific change.

Use the existing navy, mint, aqua and warm ivory family as the starting point. The actual browser scene is the style demonstrator. Review it at the learner's camera and at both desktop and narrow widths before declaring the style accepted.

| Element | Design rule |
| --- | --- |
| Worktop and background | Quiet, low-detail surfaces that support the food. Keep the active work area brighter and clearer than background dressing. |
| Tools and equipment | Consistent proportions, readable handles and rims, modest bevels and broad highlights. Use navy accents sparingly. |
| Glass | Pale aqua with visible rim and restrained transparency. Contents must remain readable; glass effects must earn their rendering cost. |
| Ingredient packaging | Generic, clearly labelled, consistent scale. Use names as well as colour to distinguish flour, cream and lemonade. |
| Flour | Warm off-white, granular stream, a growing irregular mound and small controlled dust cues. |
| Cream | Warm ivory, opaque, broad slower stream and a pool/coating that visibly wets flour. |
| Lemonade | Lighter translucent liquid with a finer stream, small splash and bubbles. The recipe is lemonade, not lemon juice. |
| Dough | Warm neutral colour, uneven gathered mass, readable compression and fold. Preserve volume plausibly during deformation. |
| Hands | Cohesive stylised forms; skin and cuff materials fit the scene. Contact and a recognisable gesture matter more than anatomical detail. |
| Scones and crumb | Distinct raw/baked states, gradual golden colour, restrained cracking and irregular pores. No fabricated quantitative crumb comparison. |
| Science Vision | A clearly labelled conceptual view. Distinguish water, proteins and gas through labels or shapes as well as colour. |
| Interface | Plain language, clear hierarchy, visible action state, strong text contrast and a stable next-action location. |

## Animation language

Each cooking action should have a short readable approach, contact or impact, a visible consequence and a settled result. Give flour, cream and lemonade distinct motion. Let the utensil gather the mixture, let the hand press and fold the dough, and let the cutter leave a corresponding hole before the round reaches the tray.

Move the camera only to reveal useful information. Keep contact in frame. Use eased movement without ornamental spinning, excessive bouncing or repeated camera motion. Reduced motion presents the correct final state and equivalent instructional feedback.

Baking time is compressed and labelled. The rising and browning sequence illustrates change; it is not a thermal or quantitative rise model. If sound is included, keep it brief, optional and supplementary.

## Asset workflow

Author only the first-slice assets needed now. Reuse working geometry, GLBs and named attachment points. Use Blender where it improves form or motion; generated runtime geometry is acceptable for shared shapes and effects. Register provenance in [ASSET_REGISTER.md](ASSET_REGISTER.md) and check the [performance budget](PERFORMANCE_BUDGET.md).

Low polygon count alone does not establish this style. Review silhouettes, material consistency, scale, lighting and the sequence together. Do not retain noisy surface detail merely to increase apparent realism.
