"""Build the scone ingredient props as independent nodes in one GLB."""
import math
import sys
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
low_poly = "low-poly" in sys.argv


def material(name, colour, roughness=0.37, transmission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Transmission Weight"].default_value = transmission
    return mat


navy = material("Deep blue details", (0.014, 0.070, 0.115))
mint = material("Mint closures", (0.059, 0.48, 0.30))
aqua = material("Aqua glass", (0.40, 0.78, 0.90), 0.15, 0.88)
paper = material("Warm ivory paper", (0.94, 0.87, 0.66), 0.69)
blue = material("Blue printed panels", (0.16, 0.52, 0.62))
gold = material("Lemonade yellow", (0.94, 0.71, 0.15))
liquid = material("Pale lemonade", (0.88, 0.68, 0.24), 0.22, 0.45)


def empty(name, parent=None, at=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = at
    return obj


def finish(obj, name, parent, mat):
    obj.name = name
    obj.parent = parent
    obj.data.materials.append(mat)
    return obj


def box(parent, name, at, size, mat, radius):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = finish(bpy.context.object, name, parent, mat)
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = obj.modifiers.new("Rounded edges", "BEVEL")
    bevel.width, bevel.segments = radius, 1 if low_poly else 3
    obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj


def lathe(parent, name, profile, mat, at=(0, 0, 0)):
    count = 20 if low_poly else 72
    vertices = [(r * math.cos(i * math.tau / count), r * math.sin(i * math.tau / count), h)
                for r, h in profile for i in range(count)]
    faces = []
    for row in range(len(profile) - 1):
        for i in range(count):
            a, b = row * count + i, row * count + (i + 1) % count
            faces.append((a, b, b + count, a + count))
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    finish(obj, name, parent, mat).location = at
    for polygon in data.polygons:
        polygon.use_smooth = not low_poly
    return obj


def label(parent, name, wording, at, size, mat):
    data = bpy.data.curves.new(name, "FONT")
    data.body, data.size, data.align_x, data.align_y = wording, size, "CENTER", "CENTER"
    data.space_line = 0.90
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    finish(obj, name, parent, mat).location = at
    obj.rotation_euler.x = math.pi / 2


flour = empty("FlourPacket")
box(flour, "Folded paper pouch", (0, 0, 0.075), (0.097, 0.052, 0.145), paper, 0.011)
box(flour, "Closed paper seam", (0, 0, 0.146), (0.091, 0.015, 0.010), navy, 0.004)
box(flour, "Blue flour panel", (0, -0.0255, 0.077), (0.075, 0.003, 0.061), blue, 0.002)
label(flour, "Flour label", "SELF-RAISING\nFLOUR", (0, -0.0273, 0.078), 0.010, navy)
empty("FlourOpening", flour, (0.036, 0, 0.148))

cup = empty("DryCup")
cup_profile = [(0.001, 0.002), (0.029, 0.002), (0.033, 0.005), (0.039, 0.052),
               (0.040, 0.057), (0.040, 0.060), (0.036, 0.060), (0.034, 0.050),
               (0.029, 0.008), (0.001, 0.008)]
lathe(cup, "Aqua cup body", cup_profile, aqua)
lathe(cup, "Navy cup rim", [(0.040, 0.056), (0.0405, 0.058), (0.040, 0.060), (0.036, 0.060)], navy)
box(cup, "Mint dry cup handle", (-0.053, 0, 0.041), (0.049, 0.018, 0.008), mint, 0.0035)
label(cup, "Dry measure", "FLOUR" if low_poly else "1 CUP", (0, -0.039, 0.043), 0.009, navy)
lathe(cup, "FlourVolume", [(0.001, 0.008), (0.029, 0.008), (0.035, 0.052), (0.001, 0.052)], paper)
empty("CupLip", cup, (0.035, 0, 0.058))

cream = empty("CreamCarton")
box(cream, "Rounded carton", (0, 0, 0.061), (0.063, 0.055, 0.117), paper, 0.006)
box(cream, "Carton shoulder", (0, 0, 0.117), (0.060, 0.051, 0.019), blue, 0.006)
box(cream, "Cream label panel", (0, -0.027, 0.057), (0.055, 0.003, 0.059), blue, 0.002)
label(cream, "Cream label", "THICKENED\nCREAM", (0, -0.0288, 0.057), 0.0087, navy)
lathe(cream, "Cream neck", [(0.012, 0), (0.012, 0.012), (0.008, 0.012), (0.008, 0)], navy, (0.015, 0, 0.125))
lathe(cream, "CreamCap", [(0.013, 0), (0.014, 0.003), (0.013, 0.012), (0.001, 0.014)], mint, (0.015, 0, 0.131))
empty("CreamMouth", cream, (0.015, 0, 0.137))

lemonade = empty("LemonadeBottle")
lathe(lemonade, "Rounded aqua bottle", [
    (0.001, 0.004), (0.036, 0.004), (0.041, 0.009), (0.044, 0.022), (0.044, 0.113),
    (0.042, 0.135), (0.032, 0.157), (0.021, 0.177), (0.017, 0.197), (0.018, 0.212),
    (0.014, 0.212), (0.013, 0.193),
], aqua)
lathe(lemonade, "Bottle foot", [(0.036, 0.005), (0.041, 0.009), (0.042, 0.013)], navy)
lathe(lemonade, "LemonadeVolume", [(0.001, 0.010), (0.036, 0.010), (0.040, 0.023),
                                    (0.040, 0.107), (0.036, 0.125), (0.001, 0.125)], liquid)
lathe(lemonade, "Lemon label band", [(0.0445, 0.057), (0.0445, 0.092)], gold)
label(lemonade, "Lemonade label", "LEMONADE", (0, -0.045, 0.074), 0.0084, navy)
lathe(lemonade, "LemonadeCap", [(0.017, 0.205), (0.021, 0.207), (0.021, 0.217),
                                (0.019, 0.220), (0.001, 0.220)], mint)
empty("LemonadeMouth", lemonade, (0, 0, 0.212))

jug = empty("MeasuringJug")
lathe(jug, "Aqua measuring jug", [(0.001, 0.002), (0.032, 0.002), (0.038, 0.007), (0.048, 0.076),
                                 (0.045, 0.076), (0.034, 0.009), (0.001, 0.009)], aqua)
box(jug, "Jug grip", (-0.052, 0, 0.036), (0.028, 0.015, 0.049), mint, 0.007)
for index, height in enumerate([0.023, 0.035, 0.047, 0.059]):
    width = 0.013 if index % 2 == 0 else 0.019
    box(jug, "Jug measure mark", (0, -0.037 - index * 0.002, height), (width, 0.002, 0.0015), navy, 0.0005)
empty("JugLip", jug, (0.043, 0, 0.075))

scraper = empty("BowlScraper")
box(scraper, "Rounded mint silicone blade", (0, 0, 0.023), (0.068, 0.011, 0.046), mint, 0.005)
box(scraper, "Navy grip", (0, 0, 0.078), (0.016, 0.011, 0.075), navy, 0.005)

guide = empty("ThicknessGuide")
box(guide, "Aqua 25 mm reference block", (0, 0, 0.0125), (0.029, 0.023, 0.025), blue, 0.003)
label(guide, "Guide marking", "2.5 cm", (0, -0.0117, 0.013), 0.006, navy)

output = Path.cwd() / "public" / "assets" / ("low-poly-ingredient-kit.glb" if low_poly else "scone-ingredient-kit.glb")
bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB")
