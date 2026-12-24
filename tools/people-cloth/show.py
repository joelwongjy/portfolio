from tailor import *
def show(items, path, views=(0, 90, 180), wide=1.3, at=.95, scale=None, res=(1800, 1000)):
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for i, a in enumerate(views):
        r = np.radians(a); R = np.array([[np.cos(r), 0, np.sin(r)], [0, 1, 0], [-np.sin(r), 0, np.cos(r)]])
        for p, f, col in items:
            me = bpy.data.meshes.new("x"); g = p @ R.T; g[:, 0] += i * wide; me.from_pydata(Z(g).tolist(), [], f.tolist()); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); mt = bpy.data.materials.new("m"); mt.diffuse_color = (*col, 1); me.materials.append(mt); sc.collection.objects.link(bpy.data.objects.new("x", me))
    sc.render.engine = "BLENDER_WORKBENCH"; sh = sc.display.shading; sh.color_type = "MATERIAL"; sh.light = "STUDIO"; sh.show_cavity = True; sh.show_shadows = True; sh.shadow_intensity = .4
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.type = "ORTHO"; cam.data.ortho_scale = scale or wide * len(views); cam.location = (wide * (len(views) - 1) / 2, -8, at); cam.rotation_euler = (np.pi / 2, 0, 0); sc.collection.objects.link(cam); sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = path; sc.view_settings.view_transform = "Standard"; bpy.ops.render.render(write_still=True)
