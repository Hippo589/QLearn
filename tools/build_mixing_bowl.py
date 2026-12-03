"""Build the stainless mixing bowl used by the browser bench.

Run from the repository root with Blender in background mode.
"""
import math
from pathlib import Path

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)

# Closed cross-section in metres, from the underside to the rolled rim
# and back down the inner wall. The flat foot keeps the bowl on the bench.
profile = [
    (0.0, 0.002), (0.039, 0.002), (0.044, 0.001), (0.050, 0.001),
    (0.053, 0.003), (0.056, 0.009), (0.067, 0.015), (0.081, 0.024),
    (0.094, 0.035), (0.106, 0.048), (0.116, 0.062), (0.124, 0.077),
    (0.130, 0.091), (0.132, 0.099), (0.134, 0.101), (0.135, 0.103),
    (0.134, 0.105), (0.132, 0.106), (0.130, 0.105),
    (0.128, 0.101), (0.126, 0.091), (0.120, 0.078), (0.112, 0.063),
    (0.102, 0.050), (0.090, 0.038), (0.077, 0.027), (0.063, 0.019),
    (0.052, 0.014), (0.047, 0.013), (0.0, 0.013),
]
segments = 160
vertices = []
faces = []
rings = []

for radius, height in profile:
    ring = []
    for side in range(segments if radius else 1):
        angle = math.tau * side / segments
        ring.append(len(vertices))
        vertices.append((radius * math.cos(angle), radius * math.sin(angle), height))
    rings.append(ring)

for lower, upper in zip(rings, rings[1:]):
    for side in range(segments):
        following = (side + 1) % segments
        if len(lower) == 1:
            faces.append((lower[0], upper[following], upper[side]))
        elif len(upper) == 1:
            faces.append((lower[side], lower[following], upper[0]))
        else:
            faces.append((lower[side], lower[following], upper[following], upper[side]))

mesh = bpy.data.meshes.new("Spun steel profile")
mesh.from_pydata(vertices, [], faces)
mesh.update()
bowl = bpy.data.objects.new("Stainless steel mixing bowl", mesh)
bpy.context.collection.objects.link(bowl)
bpy.context.view_layer.objects.active = bowl
bowl.select_set(True)

steel = bpy.data.materials.new("Satin stainless steel")
steel.use_nodes = True
surface = steel.node_tree.nodes.get("Principled BSDF")
surface.inputs["Base Color"].default_value = (0.58, 0.61, 0.65, 1.0)
surface.inputs["Metallic"].default_value = 1.0
surface.inputs["Roughness"].default_value = 0.25
bowl.data.materials.append(steel)

for face in mesh.polygons:
    face.use_smooth = True

output = Path.cwd() / "public" / "assets" / "stainless-mixing-bowl.glb"
bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB")
