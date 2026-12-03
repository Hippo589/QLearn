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


glass = material("Blue glass", (0.40, 0.78, 0.90), 0.14)
glass_shader = glass.node_tree.nodes.get("Principled BSDF")
glass_shader.inputs["Transmission Weight"].default_value = 0.92
glass_shader.inputs["IOR"].default_value = 1.45
navy = material("Deep blue glass edge", (0.014, 0.070, 0.115), 0.26)
green = material("Mint green cap", (0.059, 0.48, 0.30), 0.28)
milk = material("Warm ivory milk", (0.94, 0.87, 0.66), 0.32)

revolve("Bottle", [
    (0.0001, 0.003, 0), (0.037, 0.003, 0), (0.044, 0.006, 0),
    (0.049, 0.014, 0), (0.051, 0.030, 0), (0.052, 0.072, 0),
    (0.052, 0.102, 0), (0.048, 0.128, 0), (0.040, 0.148, 0),
    (0.032, 0.167, 0), (0.026, 0.182, 0), (0.023, 0.197, 0),
    (0.022, 0.215, 0), (0.023, 0.216, 0),
    (0.020, 0.219, 0), (0.018, 0.221, 0), (0.015, 0.221, 0),
    (0.015, 0.206, 0), (0.015, 0.195, 0),
], glass)

revolve("MilkVolume", [
    (0.0001, 0.011, 0), (0.035, 0.011, 0), (0.043, 0.017, 0),
    (0.047, 0.036, 0), (0.048, 0.071, 0), (0.048, 0.100, 0),
    (0.044, 0.125, 0), (0.038, 0.142, 0), (0.0001, 0.142, 0),
], milk)
revolve("Foot accent", [
    (0.044, 0.005, 0), (0.047, 0.008, 0), (0.049, 0.013, 0), (0.048, 0.014, 0),
], navy)
revolve("Tamper ring", [(0.018, 0.204, 0), (0.021, 0.205, 0),
                        (0.021, 0.210, 0), (0.018, 0.210, 0)], navy)
revolve("Cap", [
    (0.023, 0.212, 0), (0.027, 0.213, 0), (0.030, 0.218, 0),
    (0.029, 0.227, 0), (0.025, 0.233, 0), (0.0001, 0.234, 0),
], green)

mouth = bpy.data.objects.new("PourMouth", None)
bpy.context.collection.objects.link(mouth)
mouth.location.z = 0.221

bpy.ops.export_scene.gltf(
    filepath=str(Path.cwd() / "public" / "assets" / "milk-bottle.glb"),
    export_format="GLB",
)
