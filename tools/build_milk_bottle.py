"""Generate the QLearn unbranded milk bottle and its named attachment points."""
import math
from pathlib import Path

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, colour, roughness):
    result = bpy.data.materials.new(name)
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["Roughness"].default_value = roughness
    return result


def revolve(name, profile, finish, segments=96):
    vertices = []
    for radius, height, squareness in profile:
        exponent = 1 - 0.34 * squareness
        for index in range(segments):
            angle = math.tau * index / segments
            cosine, sine = math.cos(angle), math.sin(angle)
            x = math.copysign(abs(cosine) ** exponent, cosine)
            y = math.copysign(abs(sine) ** exponent, sine)
            rib = 1 + (0.017 * math.cos(angle * 48) if name == "Cap" else 0)
            vertices.append((radius * rib * x, radius * rib * y, height))
    faces = []
    for ring in range(len(profile) - 1):
        base = ring * segments
        for index in range(segments):
            following = (index + 1) % segments
            faces.append((base + index, base + following,
                          base + segments + following, base + segments + index))
    geometry = bpy.data.meshes.new(name)
    geometry.from_pydata(vertices, [], faces)
    geometry.update()
    result = bpy.data.objects.new(name, geometry)
    bpy.context.collection.objects.link(result)
    result.data.materials.append(finish)
    for face in geometry.polygons:
        face.use_smooth = True
    return result


plastic = material("Natural HDPE", (0.82, 0.84, 0.81), 0.33)
navy = material("Blue recycled plastic", (0.019, 0.085, 0.27), 0.37)
label = material("Blue printed label", (0.023, 0.17, 0.42), 0.46)
white = material("White ink", (0.95, 0.96, 0.93), 0.55)
interior = material("Milk inside neck", (0.72, 0.74, 0.69), 0.27)

revolve("Bottle", [
    (0.0001, 0.003, 0), (0.040, 0.003, 0.8), (0.046, 0.004, 0.9),
    (0.049, 0.009, 1), (0.050, 0.018, 1), (0.050, 0.031, 1),
    (0.048, 0.043, 1), (0.048, 0.152, 1), (0.049, 0.162, 1),
    (0.045, 0.177, 0.8), (0.034, 0.189, 0.4), (0.022, 0.198, 0),
    (0.018, 0.205, 0), (0.018, 0.215, 0), (0.020, 0.216, 0),
    (0.020, 0.219, 0), (0.018, 0.221, 0), (0.015, 0.221, 0),
    (0.015, 0.206, 0), (0.015, 0.195, 0),
], plastic)

revolve("Milk surface", [(0.0148, 0.195, 0), (0.0001, 0.195, 0)], interior)
revolve("Tamper ring", [(0.018, 0.204, 0), (0.021, 0.205, 0),
                        (0.021, 0.210, 0), (0.018, 0.210, 0)], navy)
revolve("Cap", [
    (0.019, 0.212, 0), (0.021, 0.212, 0), (0.022, 0.214, 0),
    (0.022, 0.227, 0), (0.020, 0.230, 0), (0.0001, 0.230, 0),
], navy)
revolve("Printed wrap", [(0.0484, 0.060, 1), (0.0484, 0.131, 1)], label)

for wording, height, size in [("MILK", 0.102, 0.018), ("FULL CREAM", 0.087, 0.0065),
                              ("1 L", 0.072, 0.008)]:
    text = bpy.data.curves.new(wording, "FONT")
    text.body = wording
    text.size = size
    text.align_x = "CENTER"
    text.align_y = "CENTER"
    text.materials.append(white)
    object = bpy.data.objects.new(wording, text)
    bpy.context.collection.objects.link(object)
    object.location = (0, -0.049, height)
    object.rotation_euler.x = math.pi / 2
    bpy.context.view_layer.objects.active = object
    object.select_set(True)
    bpy.ops.object.convert(target="MESH")
    object.select_set(False)

mouth = bpy.data.objects.new("PourMouth", None)
bpy.context.collection.objects.link(mouth)
mouth.location.z = 0.221

bpy.ops.export_scene.gltf(
    filepath=str(Path.cwd() / "public" / "assets" / "milk-bottle.glb"),
    export_format="GLB",
)
