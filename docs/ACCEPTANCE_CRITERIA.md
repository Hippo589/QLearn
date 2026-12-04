# Acceptance criteria

The first acceptance candidate is Simulator 02, lemonade scones. Use three distinct statuses: **implemented**, **locally verified** and **externally accepted**. Close each requirement only against evidence for the version under review. Historical implementation is recorded in [PROGRESS.md](PROGRESS.md); it does not automatically verify a later visual revision.

## Local release-candidate checks

| Area | Required evidence |
| --- | --- |
| Complete cooking | Flour, cream, lemonade, mix, transfer, exactly 3/10/20 gentle kneads, shape, cut, bake, inspect and reset all work. Repeated input cannot skip or double-count an action. |
| Visual and motion review | Inspect captures and motion at every action, including contact/impact. Food states carry forward; hands/tools have readable contact; important objects stay in frame. |
| Style | The running kitchen follows the agreed low-poly guide with coherent silhouettes, scale, palette and materials. |
| Education | Original activities are mapped and corresponding checks pass: learning, predictions, fair tests, treatment records, preparation, printable blank observations and seven-stage mystery. Any untested source coverage is explicit. |
| Scientific presentation | Conceptual views and qualitative results are labelled. No fabricated measured rise or tenderness. Recipe time and animated time remain distinct. No teacher preview. |
| Accessibility | Keyboard and touch routes, usable narrow layout, visible focus/feedback, reduced motion, print and WebGL fallback. Sound, if included, is optional and mute works. |
| Packaging | Production build succeeds, licences and assets are included, and the full workflow runs from a nested HTTP path with external requests blocked. |
| Performance evidence | Package/render/load measurements are recorded with their environment. School-device targets remain pending until measured on that device. |

Passing these checks produces a reviewable candidate; it is not a substitute for the following external checks.

## External acceptance

| Check | Owner / evidence needed | Current standing |
| --- | --- | --- |
| Visual and teaching suitability | Educator reviews the running low-poly candidate, the action visibility and lesson workflow. | Pending until a decision for this revision is recorded. |
| Scientific accuracy | Educator reviews scientific explanations, treatment interpretation and conceptual Science Vision. | Pending until reviewed. |
| Representative student hardware | Named device/browser class, load and active-animation frame-time results, input and layout checks. No student identifiers. | Pending until measured. |
| Authorised QLearn delivery | Run the complete packaged slice through the approved delivery route; verify JavaScript/WebGL, assets, print and reset. | Pending until tested there. |
| Expansion to Simulators 03–10 | First-slice acceptance and a recorded decision to reuse the proven components. | Gated on first-slice acceptance. |

## Hard failures

Do not release or override these with a rubric score: an incomplete core workflow; incorrect treatment counting; a material scientific error; lost required educational activity; inaccessible essential controls; private data or unlicensed assets in the package; a critical runtime error; or a required delivery path that has not been verified.

The quality rubric in [QUALITY_STANDARDS.md](QUALITY_STANDARDS.md) supports review. A score of 85/100 is an eligibility threshold, not automatic acceptance.

## Known external limitations

A local HTTP test with external requests blocked establishes package independence from CDNs. It does not establish that the file can be opened directly without a server, that every learning platform permits it, or that a school device reaches the frame-rate target. Record concrete local defects and their resolution in the progress/test register; do not replace them with a blanket “all complete” claim.
