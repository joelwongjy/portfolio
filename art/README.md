# Coast Drive scenery

Open a scene in Blender 4.5 LTS to edit its models.

| Scene | Contents |
| --- | --- |
| Bay | Waterfront benches and bicycle, bay house, hotel and boat rental |
| Coast | Station, beacon, cutaway bedroom, outdoor cinema, tents and sailboat |
| Streets | Island homes and storefronts, including the OpenJio izakaya at Station22 |
| Pier | NUS tutorial room, photo trailer, After Hours rehearsal studio, palm and Tomorrowland gateway. Retired storefronts remain in the editable scene only |
| Transit | Six building styles for the monorail route |
| Grove | Four trees and three shoreline rocks |
| RollingStock | Shōnan suspension and cab, park express cab and coach |
| Exhibits | Eight market stalls, vendors, moving props, produce, gate, desk props and noodle bowls |
| Tomorrowland | Spaceport with a PeopleMover gallery, StarTerminal, CircleVision, coaster car, suspended research vessel, yellow submarine, lagoon station canopy and pylon, JetTower, rotating jets and PeopleMover cars |

Each collection holds one model. Keep the named empty as its placement anchor and edit the mesh children. One unit is one metre. The front faces negative Y and Z is up. You can move the anchors around the Blender scene for editing. The game positions each model independently.

Use materials' viewport colors. Lettering is already geometry. The exporter applies modifiers, bakes short-range ambient occlusion into vertex colors and packs one mesh per anchor. The game supplies lighting, shadows, paths, collisions and animation. Renaming an anchor requires updating the game and its tests.

The Streets, Bay, Pier, RollingStock and Tomorrowland exports share two UV sets. The first projects grain at a fixed scale in model space. The second selects roughness and metalness per face. The exporter assigns finishes using the Blender part and paint names in `finish()`. Check this mapping when renaming parts. Keep both sets in gltfpack. The renderer shares the surface maps and horizon reflection across these packs.

The window light mask uses the third UV set on Pier, Bay and Streets and the first on Coast. The horizontal coordinate stores the brightness of a pane at night. Pine125 and Garden97 stay in the editable scene only. Their plots now hold a lookout and vegetable beds. Keep trim at zero and update `pane()` when changing glass or shutter paint names.

## Rebuild a scene

With gltfpack 1.3 on PATH, run these commands from the repository root. Set ISLAND_SCENE to a scene name from the table. It defaults to Bay.

```sh
ISLAND_SCENE=Streets blender --background --factory-startup --python-exit-code 1 --python art/export_scene.py
npm test
```

With Python 3.11 and bpy 4.5.17 installed you can also run `ISLAND_SCENE=Streets python art/export_scene.py`. Use a separate process because the exporter replaces the active scene in memory. It reads `art/Streets.blend` and writes `public/models/streets.glb`. Commit the editable scene and its export together.

Use M in the game to jump to a landmark. Follow the roads for the street frontages, cross the causeway for the pier, or press T for the monorail. The pier and railway packs load as you approach or enter rail mode. The original geometry remains available if a download fails.

## Moving models

Keep the suspended car centred on its floor. The driving end faces positive Z and is turned around for the opposite cab. Park express cars face negative Z. The game supplies glazing, the working doors, seats and controls. Keep both cabs hollow and check sightlines in pilot and passenger views after exporting.

Use the Monorail interchange entry on either map to walk between the platforms. The farmers’ market runs along the station road. The coffee stall uses Tutor, the flower stand uses FloristBird and the orchard uses Grower. Their feet sit at the anchor origin. Keep the delivery load separate for the shipping label, and the fan, barrier and gulls separate for animation. Market logos use the original files in `public` and are applied in `market.ts`.

The lagoon canopy follows the curved platform one bay at a time. OrbitJets rotates around the central mast. Keep its origin on the axis. The Lemon, Sky, Poppy and Mint PeopleMover bodies share an origin on the guideway and face negative Z in the game. Keep both facing benches and the four canopy posts in the asset. The game adds the moving doors and passengers separately.

SurveySub faces negative X in the game. Keep the waterline at the blue band. The three hulls share one model and follow a circular path clear of the station supports. ResearchVessel hangs above the departure track. The game builds the station, guideways and light projections along the splines. Check both mobile and landscape boarding views after editing any vehicle or sign.
