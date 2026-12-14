# Bay waterfront

Open Bay.blend in Blender 4.5 LTS. Each collection holds one building. The named empty is its placement anchor. The scene shows the buildings together for editing. In the game, the road and lot heights set each anchor independently.

Edit the mesh children of PostOffice, Kissa, Ryokan and Boatworks. Keep their parent names and use the materials' viewport colors. Lettering is already geometry. The exporter applies modifiers, bakes short-range ambient occlusion into vertex colors, then packs one mesh per building. Lighting and shadows come from the island scene. Pavement, lamps, the lookout and collisions live in the game.

## Rebuild

With gltfpack 1.3 on PATH, run these from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 --python art/export_bay.py
npm test
```

Python 3.11 with bpy 4.5.17 can also run the exporter directly. It opens the saved scene and writes public/models/bay.glb. Run it in a separate process because it replaces the active scene in memory. Keep the source and export together when committing changes.

Use M and choose Bay Post Office to inspect the result. Follow the promenade past the café and inn to the boat workshop and lookout.
