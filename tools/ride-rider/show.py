"""Look development: render posed point meshes in Eevee/Workbench from the game's cameras."""
import bpy, sys, os
import numpy as np


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mesh(name, v, f, colour=(.6, .6, .6), rough=.7, smooth=True):
    """Metres, y up in; Blender z up out."""
    m = bpy.data.meshes.new(name); v = np.asarray(v)
    m.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], [list(map(int, q)) for q in f]); m.update()
    if smooth: m.shade_smooth()
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    mat = bpy.data.materials.new(name); mat.use_nodes = True; b = mat.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1); b.inputs["Roughness"].default_value = rough; m.materials.append(mat)
    return o


def stage(size=(900, 900), sun=(-.44, .44, .78), samples=32, ground=True):
    from mathutils import Vector
    s = bpy.context.scene; s.render.engine = "BLENDER_EEVEE"; s.eevee.taa_render_samples = samples
    s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.45, .6, .85, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 4.2; l.color = (1, .9, .75); l.angle = .02; o = bpy.data.objects.new("sun", l); s.collection.objects.link(o)
    o.rotation_euler = Vector((sun[0], -sun[2], sun[1])).to_track_quat("Z", "Y").to_euler()
    if ground: mesh("ground", [[-6, 0, -6], [-6, 0, 6], [6, 0, 6], [6, 0, -6]], [[0, 1, 2, 3]], (.16, .155, .15), .9)


def shoot(path, eye, look, fov=40):
    from mathutils import Vector
    s = bpy.context.scene; c = bpy.data.objects.get("cam")
    if not c: c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(c); s.camera = c
    P = lambda p: Vector((p[0], -p[2], p[1])); c.location = P(eye); c.data.angle = np.radians(fov); c.data.clip_start = .02
    c.rotation_euler = (P(look) - P(eye)).to_track_quat("-Z", "Y").to_euler(); s.render.filepath = path; s.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)


def hide(prefix, on):
    for o in bpy.data.objects:
        if o.name.startswith(prefix): o.hide_render = on
