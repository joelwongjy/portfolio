# Main Street

Joel Wong's portfolio, as an open-world day at the park. Walk, drive and ride through a fan-made recreation of Disneyland. The shop windows on Main Street hold the work, projects and skills.

Built with Three.js, TypeScript and Vite.

## Run

```sh
npm install
npm run dev      # http://localhost:4400
npm run build    # writes dist/
```

Use Node.js 22 or later.

## Controls

| | Keyboard | Controller |
|---|---|---|
| Move | WASD or arrows | left stick (triggers when driving) |
| Look | mouse | right stick |
| Get on, get off, use | E | Y |
| Run, then sprint | hold Shift | A |
| Jump, climb | Space | X |
| Brake, when driving | Space | left trigger |
| Crouch | C | left stick click |
| Phone: map, camera, photos, time of day | P | d-pad up |
| Change view | V | back |
| Map | M | start |

On a phone, push with the left thumb to move and drag on the right to look.

Add `?hour=dusk` or `?hour=night` to the address to start later in the day.

## Layout

- `src/core` holds the shared plan, rides and clock. Each folder in `src/parts` builds one piece of the park.
- `src/parts/drive/words.ts` has the portfolio text.
- `public/warm.bin` is a recording of compiled shaders that speeds up the first load. A stale file only costs speed.
- `node tools/credits.mjs` rebuilds `public/credits.txt` from the `CREDITS.tsv` files.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License. Everything else is listed in [public/credits.txt](public/credits.txt).

This is a fan project. It is not affiliated with, endorsed by or sponsored by The Walt Disney Company. Disneyland, its attractions and its characters are trademarks and copyrights of their owners.
