# Yarrabil Garden Art Kit · Set 01

Original, reusable artwork for a top-down garden planner and a low-poly 3D ground view. This is an asset library, not a new game build. It does not contain or reconstruct a real farm map.

## Look inside

![Tile and model preview](preview.png)

| Folder | Contents | Use it for |
| --- | --- | --- |
| `tiles/` | 8 repeating ground surfaces; 3 transparent shoreline and swale overlays | Plan-view ground colour, visible water edges and wet/dry earthworks |
| `plants/` | 6 models and matching top-down sprites; pumpkin uses 3 static stages | Crop growth, productive trees and habitat |
| `animals/` | Hen, duck and bee models and matching top-down sprites | Visual placeholders for future habitat and animal systems |

## Using the files

- **Tiles:** 128 × 128 pixels, SVG source and PNG export. Repeat only the 8 base surfaces. Edges and swale art are transparent overlays. Rotate the east–west swales by 90° for a north–south strip; for an irregular swale, draw a continuous projected route rather than scattering disconnected strips. `tiles/registry.json` lists the keys and repeat rules.
- **Sprites:** plants at 256 × 256 and animals at 128 × 128, transparent PNG and editable SVG. Centre them on the placement point. Artwork is independently framed for legibility; do not treat equal sprite dimensions as equal world sizes. Use model bounds or choose a gameplay hitbox independently. Animal art faces up in plan view.
- **Models:** GLB 2.0, static low-poly geometry with vertex colours, Y up, origin at the ground. Hen and duck face +Z; place the bee at a readable height and scale for gameplay. The per-folder manifests record model bounds and geometry counts. Use the three pumpkin models as stage swaps. No skeletons, animations, physics bodies or behaviour are bundled.
- **Integration:** PNG or SVG can be used in a canvas plan renderer. GLB needs a browser 3D renderer or game-engine importer; dropping a GLB into the existing courtyard’s canvas code will not load it. Blender can refine or rig the same models later. No Unity or Unreal project is required.
- **One world:** use the same asset ID and state in both views. Keep elevation, drainage, planting, collision and animation timing in the game’s world data, not encoded into decorative texture tiles.

Suggested first visual integration: test the 2D tiles and the pumpkin stages on one corner of the map, using the same world coordinates for the ground-view models. Compare swale visibility at phone scale before adding lots of decorations.

## Reproducibility

Python generators are included in each category. The plant and animal generators build GLB and SVG from original geometry; the terrain generator also exports PNG with Inkscape. To refresh a sprite PNG after editing its SVG: `inkscape file.svg --export-type=png --export-filename=file.png`. There are no third-party models or user-supplied maps in this pack. No separate asset licence is granted by this note; follow the repository’s terms.

The contact sheet is a visual inventory, not a scene, an official farm plan or evidence of physical device performance. Plants and animals are illustrative.
