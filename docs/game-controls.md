# Coast Drive control audit

The interface uses [Apple’s game controls guidance](https://developer.apple.com/design/human-interface-guidelines/game-controls) and [button guidance](https://developer.apple.com/design/human-interface-guidelines/buttons) as design references. Apple gives a 44-point minimum for frequent game controls and allows smaller secondary controls. This game uses a 44 × 44 CSS pixel minimum for all its own buttons, links and inputs. CSS pixels are a web approximation.

## What changed

| Area | Controls and placement | Finding and resolution |
| --- | --- | --- |
| Loading | Text portfolio link | The link has a full tap target. Game controls wait for the first frame. |
| Upper toolbar | Audio, camera, cassette, scenic view, car, portfolio | Compact buttons were 40 px tall. They now clear the safe area and retain a visible Portfolio label when space permits. |
| Driving and walking | WASD, steering, brake, gas, walk, return, horn, wave, fetch | The clickable keys were small and the return label overflowed. The controls now show which inputs are held, including when sliding or using two fingers. |
| Navigation | Map, location actions, alternate action, line selector | Prompts clear the steering row. Both routes appear at the footbridge and road. The parked car appears on longer walks. |
| Shonan Monorail | Route, camera, look ahead, exit, take controls, stand, doors, retry, depart, brake, coast, notch and power | Station actions stay above the bottom inset. The top groups separate on narrow phones. Space activates the focused button without also braking. |
| Disneyland | Platform, cabin, pilot, doors, depart, brake, exit, ride view, start and replay | Camera actions stay together. Autopia uses the town car’s steering and pedal positions. PeopleMover has a single restore button in the minimal view. |
| Market and projects | Visit, back, next, project links, demo actions, text and date inputs | Short landscape layouts used 34–35 px targets. The fields and actions have a 44 px minimum. |
| Studio | Record, stop, overdub, clear, drum pads and done | Loop actions have a separate row above the pads. The clear and recording controls retain full touch targets. |
| Camera and cinema | Back, zoom, shutter, whistle, fetch, replay, vlog and external link | The camera group has a label. Space respects button focus. The short film toolbar keeps full-height controls. |
| Portfolio, map and route dialogs | Close, back, links, destination and station rows, paint and driving help | Headers have named focus targets. Secondary text stacks under long destinations. Driving help exposes its expanded state. |

## Verification

The [repeatable layout check](../scripts/hud-audit.cjs) uses 58 interface states at 21 viewport sizes in Chrome. Its 8,928 visible control instances include repeated buttons. The final run found no missing labels, undersized targets, horizontal overflow, button collisions or out-of-bounds controls under those checks. Scrollable dialog content can extend below the viewport. See the [run instructions](../README.md#control-layout-audit).

The live game needs a separate interaction pass because the layout check supplies game states. The touch pass covered simultaneous steering and acceleration, sliding between directions, cancellation, restoring the interface, menu focus, departure from Ōfuna and the interchange transfer.

The key solid colour pairs have contrast ratios of 11.04:1 for dark text on cream, 5.58:1 for cream on red, 6.91:1 for the Shonan Monorail button and 6.18:1 for the Disneyland Monorail button. A moving 3D background can change effective contrast on translucent surfaces.

Physical iPhone and iPad reach, Safari with larger text, VoiceOver, Switch Control and the embedded YouTube player remain outside this test. The results cover the game interface in Chrome and do not establish full accessibility conformance.
