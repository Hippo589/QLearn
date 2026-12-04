# Assumptions and decisions

These defaults allow implementation to continue without repeated questions. They are assumptions or agreed choices, not claims of external validation.

| Area | Working decision | What can change it |
| --- | --- | --- |
| Audience | Year 10 culinary science, Australian English, suitable for a secondary classroom. | Educator direction about year level or teaching sequence. |
| Curriculum | Preserve the original activities and practical context. Do not claim a formal Australian Curriculum v9 mapping without completing one. | Reviewed curriculum mapping. |
| Art | Polished stylised low-poly 3D with recognisable food and purposeful animation. | Educator feedback on the running demonstrator. |
| First scope | Simulator 02, lemonade scones. The other eight follow its acceptance. | Explicit scope decision. |
| Platform | Three.js, JavaScript and Vite; Blender for assets where useful; browser-based delivery. | A measured capability or delivery blocker. |
| Cost | Free software and project-authored or appropriately licensed free assets. No paid dependency or service. | Explicit approval of a concrete paid option. |
| Rendering | Authored motion, particles and deformation are acceptable. Avoid unnecessary fluid/soft-body simulation cost. | A visual requirement that the simpler method cannot satisfy. |
| Packaging | Local dependencies, relative paths, no runtime CDN. HTTP delivery of the complete build. | Requirements of the authorised QLearn route. |
| Access | Mouse, touch and keyboard; reduced motion, clear feedback and a usable WebGL fallback. | Accessibility testing may require additional support. |
| Sound | Optional, muted initially, never the only source of instructional information. | Educator preference or device restrictions. |
| Data | No accounts, student personal information or analytics. Trial records remain in the current page unless another design is explicitly agreed. | A separately authorised storage requirement. |
| Science | Outcomes are qualitative; conceptual diagrams do not predict actual millimetres of rise, strength or tenderness. | A validated, reviewed model and an explicit educational need. |
| Performance | Use the provisional [performance budget](PERFORMANCE_BUDGET.md); measure before claiming a pass. | Evidence from representative student hardware. |

## Decision register

| Date | Decision | Reason and consequence |
| --- | --- | --- |
| 4 December 2026 | Replace the realism target with an intentional low-poly style. | Consistent design and convincing action are the priority. Prior assets may be simplified or restyled; old realism checklists do not govern current acceptance. |
| 4 December 2026 | Preserve the existing browser architecture and educational workflow. | Build on the working investigation, tests and local asset pipeline. |
| 4 December 2026 | Scope the asset kit to the first complete scone slice. | A speculative full-library asset count is not a prerequisite for a reviewable result. |
| 4 December 2026 | Continue implementation and verification through routine milestones. | Avoid repeated stop/start handoffs. External QLearn, school-device and educator acceptance remain explicitly separate. |

The fixed recipe and fair-test controls are in [Educational requirements](EDUCATIONAL_REQUIREMENTS.md). Record any material assumption change, its evidence and its consequences here.
