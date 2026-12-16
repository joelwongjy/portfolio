"""Run in background Blender 4.5 or its bpy module. Never save over the editable scene."""
from pathlib import Path
from math import sin, cos, sqrt
import os
import shutil
import subprocess
import tempfile

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parent.parent
PACK = shutil.which("gltfpack")
if not PACK:
    raise RuntimeError("Add gltfpack 1.3 to PATH")
source = os.environ.get("ISLAND_SCENE", "Bay")
if source not in {"Bay", "Coast", "Streets", "Pier", "Transit", "Grove", "RollingStock", "Exhibits", "Tomorrowland"}:
    raise ValueError(source)
bpy.ops.wm.open_mainfile(filepath=str(ROOT / "art" / f"{source}.blend"))

# Bake nearby occlusion into the palette. The game supplies sunlight and shadows.
rays = []
for i in range(20):
    z = (i + 0.5) / 10 - 1
    r = sqrt(1 - z*z)
    rays.append(Vector((r*cos(i*2.4), r*sin(i*2.4), z)))


textured = source in {"Streets", "Bay", "Tomorrowland", "Pier", "RollingStock"}


windows = source in {"Bay", "Streets", "Pier", "Coast"}


def pane(paint, center, seed):
    # Select glass, never a whole facade. Keep the upper and lower panes
    # of a sash together and vary the light from one room to the next.
    if paint == "f15226":
        return .72
    if paint in {"ffb759", "ffdc89", "ffe6af"}:
        return .63
    if paint == "f8b653":
        return .94  # shop transom
    if paint == "5f7379":
        return .29  # behind the display
    if paint not in {"203949", "527781", "396475", "203c41", "526c77", "244858", "418093", "76b6ae"}:
        return 0
    x, _, z = center
    level = int(z / 3.32)
    room = (seed + round(x * 2) * 17 + level * 11) % 13
    if room < 4:
        return 0
    return (.38 + room * .039) * (.7 if paint in {"527781", "418093", "76b6ae"} else 1)


def finish(part, paint):
    # UV1 addresses the shared material table (roughness, metalness).
    # UV0 repeats in metres. Keep the grain fine on the coachwork.
    if source in {"Bay", "Streets"}:
        if paint in {"274657", "284057", "203949", "527781", "396475", "203c41", "526c77",
                     "244858", "418093", "76b6ae", "4f7780", "5f7379"}:
            return .16, .24, .42
        if paint in {"d7a346", "f5b650", "91abb9"} or "bicycle" in part:
            return .32, .54, .55
        if "stone" in part or "plaster" in part or "planters" in part:
            return .86, 0, 3.1
        if "porch" in part or "timber" in part or "clapboard" in part or "cedar" in part:
            return .67, 0, 1.75
        if "lettering" in part or "enamel" in part:
            return .35, .08, .68
        return .74, 0, 1.38
    if paint in {"274657", "2b6884", "284057"}:
        return .17, .18, .48
    if paint in {"91abb9", "d7a346", "f5b650"} or "stanchion" in part or "rails and mast" in part:
        return .31, .54, .56
    if "lettering" in part or "lightbox" in part:
        return .38, .04, .4
    if any(name in part for name in ("footing", "plaster", "concrete", "galleries", "concourse", "flutes")):
        return .81, 0, 3.6
    if source == "Pier" and not any(name in part for name in ("enamel", "aluminium", "finial")):
        return .73, 0, 1.6
    if "decking" in part or "footwell" in part or "benches" in part:
        return .65, .03, 1.2
    return .36, .09, .72


def bake(root):
    graph = bpy.context.evaluated_depsgraph_get()
    verts, faces, colors, finishes = [], [], [], []
    panes = []
    seed = sum(ord(c) for c in root.name)
    for child in root.children:
        if child.type != "MESH":
            continue
        obj = child.evaluated_get(graph)
        mesh = obj.to_mesh()
        transform = root.matrix_world.inverted() @ obj.matrix_world
        base = len(verts)
        verts.extend(transform @ v.co for v in mesh.vertices)
        for p in mesh.polygons:
            faces.append([base + n for n in p.vertices])
            material = mesh.materials[p.material_index]
            colors.append(material.diffuse_color[:3])
            if windows:
                panes.append(pane(material.name.split(".")[0], transform @ p.center, seed))
            if textured:
                finishes.append(finish(child.name.lower(), material.name.split(".")[0]))
        obj.to_mesh_clear()
    result = bpy.data.meshes.new(root.name)
    result.from_pydata(verts, [], faces)
    tree = BVHTree.FromPolygons(verts, faces)
    result.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="CORNER")
    if textured:
        result.uv_layers.new(name="Surface")
        result.uv_layers.new(name="Finish")
    if windows:
        result.uv_layers.new(name="Window light")
    layer = result.color_attributes["Paint"]
    if windows:
        lights = result.uv_layers["Window light"]
    if textured:
        surface, table = result.uv_layers["Surface"], result.uv_layers["Finish"]
    for poly, color in zip(result.polygons, colors):
        normal = poly.normal
        if textured:
            rough, metal, repeat = finishes[poly.index]
            # Box project in anchor space so adjacent faces share grain.
            axis = max(range(3), key=lambda a: abs(normal[a]))
            u, v_axis = ((1, 2), (0, 2), (0, 1))[axis]
        visible = [d for d in rays if d.dot(normal) > 0.18]
        for i in poly.loop_indices:
            v = verts[result.loops[i].vertex_index]
            if textured:
                surface.data[i].uv = (v[u]/repeat, v[v_axis]/repeat)
                table.data[i].uv = (rough, 1-metal)
            if windows:
                lights.data[i].uv = (panes[poly.index], .5)
            origin = v.lerp(poly.center, 0.036) + normal * 0.009
            hits = [tree.ray_cast(origin, d, 0.76)[3] for d in visible]
            shade = sum(1 - t/0.76 for t in hits if t is not None) / max(len(hits), 1)
            layer.data[i].color = (*[c*(1 - shade*k) for c,k in zip(color,(.65,.61,.48))],1)
    obj = bpy.data.objects.new(root.name + "_baked", result)
    bpy.context.scene.collection.objects.link(obj)
    return obj


# Keep the retired storefronts in the editable scene, off the download.
pier_sites = {"SpireGate", "Tutorial", "FilmVan", "OrbitDiner", "Palm"}
blocks = [bake(root) for root in list(bpy.context.scene.objects)
          if root.type == "EMPTY" and root.name not in {"Pine125", "Garden97"} and (source != "Pier" or root.name in pier_sites)]
for obj in list(bpy.context.scene.objects):
    if obj not in blocks:
        bpy.data.objects.remove(obj, do_unlink=True)
for obj in blocks:
    obj.name = obj.name.removesuffix("_baked")
with tempfile.TemporaryDirectory() as temp:
    raw = Path(temp) / "scene.glb"
    bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_materials="NONE",
                              export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True,
                              export_animations=False, export_texcoords=textured or windows)
    target = ROOT / "public/models" / f"{source.lower()}.glb"
    subprocess.run([PACK, "-i", raw, "-o", target, "-kn", "-c", "-ce", "ext", "-vp", "16", *(["-kv", "-vtf"] if textured or windows else [])], check=True)
    print(f"{len(blocks)} models, {target.stat().st_size:,} bytes")
