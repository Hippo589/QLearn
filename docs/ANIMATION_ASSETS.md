# Scone assets and shared actions

The current direction is [polished low-poly 3D](VISUAL_STYLE_GUIDE.md). Reuse suitable existing GLBs, runtime geometry and motion points. Simplify or restyle them when necessary to achieve a common look. Historical asset creation does not establish visual acceptance of the revised scene.

The initial kit serves the complete scone workflow. A larger reusable library can grow from accepted simulations; a speculative asset total is not a prerequisite.

## Initial kit and review needs

| Asset / action | Existing starting point | Required review in the current style |
| --- | --- | --- |
| Bowl and bench | Project-authored bowl GLBs and local worktop materials. | Readable bowl contents, restrained background, contact shadows and no costly material detail without visible benefit. |
| Flour packet and cup | Labelled project-authored packet, marked dry cup and named lip. | Recognisable container; stream follows the tilted lip; grains accumulate and remain in the bowl. |
| Thickened cream | Labelled carton and named mouth; authored stream and pool. | Opaque, slower broad flow, clear impact and visible wetting/coating. |
| Lemonade | Labelled bottle, cap, liquid volume and named mouth. | Distinct lighter flow, small splash and carbonation; cap/volume reset correctly. |
| Mixing tool and scraper | Runtime spoon and kit scraper. | Tool contacts and gathers the mixture; dry flour, wet patches, clumps and dough progress continuously. |
| Dough and hands | Deformed runtime dough and an existing licensed hand rig. | Cohesive stylised shapes; approach, gentle press, fold and release; no hovering at contact. |
| Thickness guide and cutter | Project-authored guide and cutter. | Readable controlled thickness and cutter size; each cut leaves a matching hole and moves a round to the tray. |
| Tray and oven | Runtime geometry and loading/baking sequence. | Common style, clear loading/door/rack movement, progressive rise and colour. Use a mitt if a hand touches the hot tray. |
| Baked scone and crumb | Runtime crust and porous cut face. | Recognisable scone, readable irregular pores, useful close-up and qualitative treatment explanation. |
| Science Vision | Conceptual network and educational explanation. | Clear conceptual label; retain the distinction between hydration, working, gas generation, retention and setting. |
| Feedback and sound | Interface state and optional procedural or licensed sound. | Meaningful feedback for actions; sound starts muted and never carries essential information alone. |

## Shared motion contract

An action should define its initial state, approach, contact/impact, consequence and settled state. The same final food state must result with full or reduced motion. Reset restores container fills, caps, tools, food, camera and action locks.

Keep named attachment points for spouts, lips and tool contact when useful. Streams track their source; particles stay within the relevant work area; camera changes follow the food. Synchronise hand movement and dough deformation. Use authored motion rather than adding a costly physical solver without a demonstrated need.

Use distinct motion profiles for dairy and lemonade. The separate milk example remains a reusable demonstration, while the scone recipe uses thickened cream. Glass and liquid appearances must remain readable together.

## Asset authoring and provenance

- Prefer project-authored simple geometry or Blender models with intentional facets and bevels.
- Keep consistent units, scale and origins. Verify objects together from the actual browser camera.
- Add surface detail only when visible and useful. Avoid mixing highly realistic maps with otherwise flat stylised forms.
- Record source, author, licence, modifications and runtime path in [ASSET_REGISTER.md](ASSET_REGISTER.md).
- Measure exported geometry and the complete scene against [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md).

Review stills and motion of each action using [SCONE_RUN_SHEET.md](SCONE_RUN_SHEET.md). Asset existence, generation-script success and test screenshots that merely differ are not sufficient visual evidence.
