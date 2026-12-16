# Coast Drive

Joel Wong’s portfolio, built in Next.js and Three.js. The coastal town, the Shonan Monorail, the pier and Tomorrowland share one 3D world. A causeway connects the island to the pier, and the pedestrian ramp leads to Ōfuna station. The text portfolio is available at `/classic` without WebGL.

## Run

Use Node.js 18.18 or later and install dependencies with Yarn Classic.

```sh
yarn install --frozen-lockfile
yarn dev
```

Use `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build` to verify changes.

### Control layout audit

With Chrome installed and the development server running, use this optional check from a second terminal. Set `PORT` if the server uses another port.

```sh
npm install --prefix .cache/hud --no-save playwright-core
NODE_PATH=.cache/hud/node_modules node scripts/hud-audit.cjs
```

The audit supplies repeatable game states to the real interface in Chrome. It checks that the map and speedometer stay available at stops and tests visible controls for labels, a 44 × 44 CSS pixel hit area, overlap, horizontal overflow and viewport bounds. Menu content can scroll vertically. The size target adapts [Apple’s game controls guidance](https://developer.apple.com/design/human-interface-guidelines/game-controls) for this web game. Check held inputs, simultaneous steering and acceleration, camera movement and in-world signs during a live drive. Test on physical devices for reach and accessibility.

## Explore the coast

- Use WASD, arrow keys or touch buttons. Release the accelerator to coast. Hold S or the down arrow to stop, then release and press again to reverse. Drag to look around and scroll or pinch to zoom. H honks and R resets the car. Use the eye button or V for a scenic drive. Touch steering and nearby stops stay available.
- Press F or tap Walk for a third-person stroll. Press F again to return to the parked car. When the dog comes along, face an open stretch of ground and press H or tap the tennis ball to play fetch. Press E to open a nearby portfolio stop. The minimap or M opens the travel map. On longer walks the blue P on the minimap points back to the car. Visiting all five stops unlocks a second car color. The paint choice is saved in this browser.
- The Farmers’ Market starts with TikTok by the entrance and runs from the most recent role to the earliest by end date. Press E to see the nearest one and E again to move along the row. Opening a stall counts as visiting the market.
- Press E at the lighthouse to look out over the market from the gallery. The photo on the rail is from Disneyland. Press Escape or Back to leave. The full bio is in Portfolio under About me.
- At the outdoor cinema, press E to replay your recent drive or see a short film of the island. The replay uses positions held in memory during this visit. Choose NUS vlog at the entrance or during the screening to load [Joel’s film](https://www.youtube.com/watch?v=-n52B9jeIyI) from YouTube. Press Escape or drive away to leave.
- In Joel’s room, press E to set Wadio’s ORD date, then E again to type in the two PeerPrep editors.
- At the OpenJio izakaya near the Farmers’ Market, press E to take the empty seat at the supper table. Send a fish order from the market via the Shopee truck and the kitchen serves it alongside the ramen. This stop and the desk share the projects stamp.
- At After Hours, start rehearsal and play the kick, snare and hi-hat with J, K and L or tap the pads. Choose Record loop to build two bars of drums. Stop keeps the take playing, Overdub adds hits and Clear erases the take. Press Escape or Done to leave. The cassette button in the convertible plays your loop. The drummer and dancers follow your take. Only the pattern is saved in local storage.
- On foot, press C or tap the camera to frame a photo. Drag to aim, scroll or pinch to zoom, or press Z to change lenses. Press Space or tap the shutter. C or Escape puts the camera away. The film van displays the last three photos on a drying line for this visit. The newest print also slips under a strap on the convertible’s suitcase. Reloading clears the photos.
- Walk between the benches at Bay walk for the waterfront stamp. Follow the shore path west to the rope rail. Look out to sea and try H.
- Escape opens the portfolio. The Portfolio menu includes a plain version, projects, employers, résumé and external profiles.

## Explore the pier and Tomorrowland

- From the Farmers’ Market, turn right at the red monorail print. Cross the tracks, pass the tents and follow the waterfront road under the footbridge to the interchange. Use F to walk, then E to enter the platform. Head toward the nose and use E to take the controls, or walk down the platform to board a passenger car. The station offers both lines. Press T for the Shonan Monorail or E for the Disneyland Monorail.
- In the Mark VII cab, tap the yellow DOORS switch. Wait for green, then push the right joystick away from you for power and pull it back to brake. W and S step through notches. Space applies full braking. The game assists with curves and station stops. C cycles through the cab, cabin and exterior. F exits.
- M opens a map with five island stops. Visiting the studio, supper stall or a park attraction adds its shortcut to the map. The classroom and film van appear as landmarks. These discoveries persist in local storage when available. Drive through the arch under the two PeopleMover tracks. The boarding ramp is straight ahead. Take the right fork for Space Mountain.
- The NUS classroom and the photo trailer along the pier are open to view without a prompt. With audio on, music from the rehearsal carries to the road. The Shonan Monorail platform clocks show Japan time.
- The express runs while you explore the pier. If it is already moving, you can enter the platform to wait for its arrival.
- The town cycles through daylight and dusk every six minutes of play. Watch the sky over the lagoon during the fourth and fifth minutes. The show respects reduced motion.
- Press E by the PeopleMover tower to catch the next four-car train for one loop. A lap takes 16 minutes after boarding. You can leave at any time with F or Exit. Move the mouse or drag to look around from the rear bench, press C to switch views and V to hide or restore controls.
- Press E to board Space Mountain and E again to dispatch. The train runs automatically for about 99 seconds. Tap the speaker for the original score. Use F or Exit to leave a ride.
- At Autopia press E to get in the roadster. Hold W to drive and steer with A and D. Near a portfolio stop, Q operates the secondary attraction. Touch controls provide the same actions.

## Ride the Shonan Monorail

- Choose Shonan Monorail in the portfolio, then Drive the Shonan Monorail to start in the cab. Press T from the road to visit the platform. Walk forward through the open doorway, then down the aisle. The initial walk aligns with the doorway until you turn. Drag to look around and walk through the gangways. E or Take controls puts you in the driving seat.
- Select Close doors and wait for the lock. Select Depart to apply power. E performs the displayed action. Pull the right-hand controller toward you for power and push it away for braking. W and S step through the same notches. N coasts, B applies full service braking, and Space applies the emergency brake.
- The timetable card shows the destination, distance, speed, curve advisory and predicted full service stopping distance. Slow down early and stop within 2.5 m of the marker. Keep a brake notch engaged and operate the doors. A missed stop can be retried with E.
- C changes view. Move the mouse to look around or use L to face forward. Drag to turn and pinch or scroll to read instruments. Stand up with the doors open, walk around the train and platform, or use Exit station to continue on foot at the associated coastal stop. M opens the route and station selector.

## Data and references

- `data/portfolio.ts`, `data/projects.ts` and `data/experience.ts` supply both views. The coastal layout and stops are in `components/island/map.ts`.
- `components/island/route.json` is an adaptation of the [Japanese Ministry of Land, Infrastructure, Transport and Tourism N02-23 railway dataset](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-v3_1.html). The Shōnan sections were joined from Ōfuna to Shōnan-Enoshima, projected to local metres and rounded to decimetres. The eight targets correspond to station segment midpoints. The route follows a spline fitted to evenly spaced samples with a triangular smoothing window. Grades, passing loops, platform sides, tunnel positions, buildings and speed advisories are artistic estimates.
- The [operator’s 5000-series specifications](https://www.shonan-monorail.co.jp/fun/monorail5000.html) inform car dimensions, mass, power, acceleration, service and emergency braking, and maximum speed. The simulation uses a simplified longitudinal model with resistance, grade, acceleration ramping and damped sway. Auxiliary gauges are illustrative.
- The [red train](https://2nd-train.net/formations/company/257/) runs with 5601 at the Ōfuna end, 5201 in the middle and 5602 at the Shōnan-Enoshima end. The [operator’s cab photographs](https://www.shonan-monorail.co.jp/sora_de_bra-n/2018/10/mission-2--.html) informed the split stripe, windscreen, route plate and headlamps. The nominal 12.75 m bodies are spaced 13.75 m apart. The model includes protruding trim and lamp housings. The connection to the park is fictional.
- Visual references include the [front-window journey](https://www.youtube.com/watch?v=30Cga7lOEGg), [cab close-up](https://www.youtube.com/watch?v=EoWYH3evTUY), [driver’s position](https://ameblo.jp/king-azu777/entry-12639075791.html) and [interior photos](https://ja.wikipedia.org/wiki/湘南モノレール5000系電車). All models are generated locally. The animated timetable and labeled control functions are game adaptations.

### Tomorrowland references

- `components/island/peopleMover.json` joins the mapped Anaheim guideway, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The way IDs follow travel order from the exit of the turntable. The 278 longitude and latitude pairs join 24 ways. The local WGS84 projection uses one metre per world unit. The polyline measures 1,427 m. The running line interpolates every mapped point and measures about 1,429 m including grades. The map records surviving track and does not establish the precise 1980s alignment.
- [The 1987 guide](https://disneylandguidemaps.com/wp-content/uploads/2024/06/1987.pdf#page=11) and [Doug Marsh’s photo tour](https://dapsmagic.com/2025/09/no-longer-moving-people-30-years-ago-at-disneyland/) informed the show sequence. The guideway runs clockwise around the station. The show buildings, hills and scenes are reconstructions. The original elevation survey, tire spacing and drive settings are unknown.
- The Star Tours passage follows the [1990 on-ride video](https://www.youtube.com/watch?v=b-rHL7SoX2E&t=87s) and [Tim Kent’s edited ride-through](https://www.youtube.com/watch?v=SGIHVfLi0gI&t=132s). The camera looks left through two openings at the same shuttle, passes the red floor lamps and looks into the arcade. Compare timings from the building entrance since the recordings start at different points. The game uses original artwork and 3D geometry. The footage gives sightlines and relative timing, with no measured set dimensions.
- The rest of the loop uses the [1990 on-ride footage from the arcade onward](https://www.youtube.com/watch?v=b-rHL7SoX2E&t=155s), [Tim Kent’s second angle](https://www.youtube.com/watch?v=SGIHVfLi0gI&t=215s) and [Yesterland’s photos](https://www.yesterland.com/peoplemover.html). The filmed cues include darkness after the arcade, the glazed bridge, the projected tunnel, the Skyway crossing, Autopia, Motor Boat Cruise, the submarine lagoon and the Circle-Vision preshow. The film cuts between locations. The timing tests cover local intervals and the complete simulated lap separately. The illustrations and tunnel animation are original. The cable alignment, mountain profile, boat paths and gallery interiors are estimates. The Skyway and motorboats are scenery viewed from the train.
- The [Walt Disney Family Museum](https://www.waltdisney.org/blog/walt-disneys-peoplemover) describes 62 trains, roughly 16 minutes per trip and a 7 mph top speed. The simulation uses those figures and distributes 517 drive tires evenly. The cars use the open-car dimensions in the [1977 US DOT profile](https://libraryarchives.metro.net/dpgtl/usdot/1977-people-mover-profile.pdf#page=25) as a sizing reference. The model couples them at 3.06 m intervals for canopy clearance. The station speed follows from the fleet size and car spacing. The outdoor cruise speed is solved around the timed show sections to give a lap of exactly 960 simulated seconds.

- `components/island/beam.json` contains the adapted Anaheim passenger loop, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/), sourced via [OpenFreeMap](https://openfreemap.org/). The coordinates use a local frame over Anaheim. The park section shares the PeopleMover’s metric coordinate frame. A fictional connector to the island interchange replaces the off-site legs of [Disneyland’s loop](https://disneyland.disney.go.com/en-ca/attractions/disneyland-monorail/). The game omits the service spur and adjusts elevations for clearance.
- The Monorail Society’s Mark VII photo essay by James Horecka and Kim Pedersen informed the [pilot station](https://www.monorails.org/tMspages/MarkVII2.html), [seating and windows](https://www.monorails.org/tMspages/MarkVII4.html), [Downtown canopy](https://www.monorails.org/tMspages/MarkVII5.html) and [Tomorrowland approach](https://www.monorails.org/tMspages/MarkVII1.html). The game uses its own geometry, switch assignments, display artwork and operating logic. The stations mix details from different years.
- The park combines the [historical PeopleMover and Rocket Jets](https://www.yesterland.com/peoplemover.html) with the [lagoon monorail station](https://disneyland.disney.go.com/en-ca/attractions/disneyland-monorail/). The Space Mountain exterior draws on Anaheim’s white ribs and clustered spires.
- The interface uses [Outfit](https://fonts.google.com/specimen/Outfit) and station signs use [Barlow](https://fonts.google.com/specimen/Barlow). [Audiowide](https://fonts.google.com/specimen/Audiowide) appears on the Tomorrowland signs and controls. The web fonts and their SIL Open Font Licenses are in `public/fonts`.

- The [Space Mountain](https://disneyland.disney.go.com/attractions/disneyland/space-mountain/) interior follows the [Anaheim sequence](https://en.wikipedia.org/wiki/Space_Mountain_(Disneyland)#Ride_experience) at a separate scale. The track, timing, artwork and score are original approximations.
