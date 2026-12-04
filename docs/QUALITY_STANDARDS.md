# Quality standards

Build a purposeful, polished low-poly kitchen suitable for secondary students. Use the [visual style guide](VISUAL_STYLE_GUIDE.md) and [animation asset list](ANIMATION_ASSETS.md). Visual quality is judged from the running simulation at the intended camera and screen size.

## Required behaviour

- Food and tools have recognisable silhouettes, consistent scale and a common material palette. Deliberate facets, bevels and restrained detail support the action. Geometry may be simple; an unfinished placeholder appearance does not pass.
- Flour falls as grains and accumulates. Cream is opaque and flows more slowly than lemonade. Lemonade has a distinct lighter stream and carbonation cues. Ingredients visibly carry into mixing and gathering.
- Hands and utensils contact their targets. Gentle scone kneading shows approach, contact, press, fold and release with corresponding dough deformation. Keep completed knead counts exact.
- Shaping and cutting retain the controlled thickness and cutter. Baking shows loading, time compression, rise, colour change and removal. The illustrative crumb has readable irregular pores.
- Cooking controls produce a meaningful visual response. Non-cooking controls have clear state and feedback. Prevent overlapping actions; support reset, reduced motion and keyboard alternatives. If sound is included, it is optional and has a working mute control.
- Preserve scientific meaning and original activities. Never present animation timing as recipe time, conceptual networks as microscopy, or illustrative crumb/height as measured results.
- The package loads its dependencies locally. There is no student account requirement and no collection of student personal data.

Authored effects are an accepted implementation. Do not call them genuine fluid, dough or molecular physics. Compare screenshots and recordings to these observable requirements; a successful build or changed screenshot alone does not establish visual quality.

## Review rubric

The following weights structure review after testing. An 85/100 review score makes a candidate eligible for acceptance; it cannot override any hard failure in [the acceptance criteria](ACCEPTANCE_CRITERIA.md). Record the reviewer, version, evidence and specific observations. Do not invent or self-award a score to close a milestone.

| Area | Weight | Review focus |
| --- | --- | --- |
| Visual design | 20 | Recognisable food and tools, purposeful low-poly form, framing and contact shadows. |
| Animation | 20 | Readable action, contact, continuous food states, ingredient differences and timing. |
| Function | 20 | Complete sequence, exact treatment counts, records, repeat/reset and error handling. |
| Education | 15 | Original activity coverage, scientific accuracy and prediction/evidence distinction. |
| Performance | 10 | Recorded loading and rendering on the intended device and delivery route. |
| Consistency | 10 | Shared scale, materials, controls and interaction language. |
| Accessibility | 5 | Keyboard and touch access, feedback, focus, reduced motion and fallback. |

Educator acceptance covers teaching suitability, science and visual legibility. Local technical verification and educator acceptance are separate results.
