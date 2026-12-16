// Run against next dev with Playwright Core and Chrome. Stub the simulation
// at its status callback so even brief or remote game states are deterministic.
// The page, layouts, fonts, menus and input components are the real ones.
const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    let all = 0,
      count = 0,
      fails = 0,
      errors = new Map();
    for (const touch of [true, false]) {
      const p = await b.newPage({ isMobile: touch, hasTouch: touch });
      p.on("pageerror", (e) => {
        console.error(e.message);
        process.exitCode = 1;
      });
      await p.addInitScript(() => {
        localStorage.setItem("coast-districts-v1", "4095");
        localStorage.setItem("coast-stamps", "[0,1,2,3,4]");
      });
      await p.route("**/components_island_game_ts.js*", async (r) => {
        const response = await r.fetch();
        let body = await response.text();
        body = body.replace(
          "function start(canvas, notify) {",
          "$& window.emit=notify;return {input:{release(){}},pause(){},dispose(){}};"
        );
        await r.fulfill({ response, body });
      });
      await p.route("https://www.youtube-nocookie.com/**", (r) => r.fulfill({ body: "" }));
      await p.goto(`http://127.0.0.1:${process.env.PORT || 3000}/`);
      await p.waitForFunction(() => window.emit, {}, { timeout: 7000 });
      for (const [width, height] of touch
        ? [
            [320, 568],
            [360, 740],
            [370, 740],
            [386, 800],
            [441, 840],
            [501, 810],
            [701, 375],
            [740, 360],
            [375, 667],
            [390, 844],
            [430, 932],
            [568, 320],
            [667, 375],
            [844, 390],
            [768, 1024],
            [1024, 768],
          ]
        : [
            [821, 570],
            [930, 480],
            [1440, 900],
            [1024, 670],
            [1280, 800],
          ]) {
        await p.setViewportSize({ width, height });
        const result = await p.evaluate(async () => {
          let failures = [],
            total = 0,
            tests = 0;
          const tick = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const tape = { saved: true, notes: "0000000000000000", step: 0 },
            train = { index: 3, cab: true, remaining: 55, limit: 45, notch: 0, locked: true },
            caption = {
              title: "TikTok",
              sub: "Frontend Engineer",
              dates: "Jul 2024 – Present",
              detail: "I build TikTok Shop’s web pages in Singapore.",
            },
            market = { near: 0, exhibit: "TikTok", caption },
            walk = { walk: "coast", canFrame: true, far: true },
            ride = { onboard: true, guest: true, dispatch: true };
          const states = {
            drive: {},
            returning: { ...walk, parkedCar: { x: 50, z: 45 } },
            platformTransfer: { train: { ...train, index: 0 }, walk: "train" },
            arrival: { park: { ...ride, ride: "Monorail", result: "Arrived at Tomorrowland" } },
            gateClosing: { park: { ...ride, ride: "Space Mountain", closing: true } },
            cabin: { park: { ...ride, ride: "Monorail", passenger: true } },
            visitPark: { park: { action: "Enter platform" }, walk: "coast" },
            checklist: { near: 4 },
            ticket: { park: { action: "Start rehearsal" } },
            supperSeat: { ...market, exhibit: "OpenJio", near: 2 },
            autopiaMoving: { park: { ...ride, ride: "Autopia" } },
            waitingTrain: { park: { platform: true, action: "Board cabin" }, walk: "coast" },
            arrive: { train: { ...train, index: 6, action: "Open doors" } },
            cabWide: { train: { ...train, index: 6, cab: false } },
            marketDispatch: { near: 0, vendor: "GDSC NUS" },
            longPrompt: { park: { action: "Board Space Mountain" } },
            video: { near: 3, park: { movie: true } },
            rideComplete: { park: { ...ride, ride: "Monorail", locked: true, power: 0 } },
            close: { park: { ...ride, ride: "Monorail", closing: true, dispatch: false } },
            moving: { speed: 42, tape },
            walking: walk,
            fetch: { ...walk, fetch: true },
            station: { interchange: true },
            transfer: { ...walk, interchange: true },
            stalls: { near: 0, vendor: "TikTok" },
            supper: { near: 2 },
            room: { near: 2 },
            tower: { near: 1 },
            lookout: {
              near: 1,
              exhibit: "Joel Wong",
              caption: {
                title: "Joel Wong",
                sub: "Singapore",
                detail: "I work on TikTok Shop. I also play drums and dance hip-hop.",
              },
            },
            cinema: { near: 3 },
            cinemaWalk: { ...walk, near: 3, replay: true },
            film: { near: 3, replay: true },
            movie: { near: 3, park: { movie: true } },
            mover: { park: { ...ride, ride: "PeopleMover" } },
            queue: { park: { ...ride, ride: "PeopleMover", waiting: true } },
            monorail: { park: { ...ride, ride: "Monorail", dispatch: false, destination: "Tomorrowland" } },
            pilot: { park: { ...ride, ride: "Monorail", locked: true, power: 2 } },
            space: { park: { ...ride, ride: "Space Mountain", dispatch: false } },
            autopia: { park: { ...ride, ride: "Autopia", dispatch: false } },
            studio: { tape, park: { rehearsing: true } },
            record: { tape: { ...tape, recording: true, saved: false }, park: { rehearsing: true } },
            market: { ...market, demo: { message: "Taking orders", buttons: ["Order tuna", "Order salmon"] } },
            editor: { ...market, near: 2, exhibit: "PeerPrep", demo: { input: "text", buttons: ["Reset"] } },
            date: { ...market, near: 2, exhibit: "Wadio", demo: { input: "date", buttons: [] } },
            photo: { lens: 1 },
            park: { park: { action: "Board PeopleMover" } },
            dual: { park: { action: "Board Monorail" }, near: 0 },
            cab: { train },
            platform: { train, walk: "train" },
            stop: { train: { ...train, action: "Close doors", locked: false, canStand: true } },
            depart: { train: { ...train, cab: false, action: "Depart" } },
            map: {},
            portfolio: {},
            rail: {},
          };
          function check(name) {
            tests++;
            const dialog = document.querySelector("dialog[open]");
            const nodes = [
              ...(dialog || document).querySelectorAll(
                'button,a,input,[data-control],[class*="wordmark"],[class*="_dial_"]'
              ),
            ].filter((x) => x.offsetWidth > 0 && getComputedStyle(x).visibility !== "hidden");
            // Hidden controls bypass the size and overlap checks below.
            if (
              [
                "drive",
                "cinema",
                "cinemaWalk",
                "film",
                "tower",
                "transfer",
                "stalls",
                "supper",
                "room",
                "walking",
                "station",
              ].includes(name) &&
              !nodes.some((n) => n.ariaLabel === "Open coast map")
            )
              failures.push([name, "Open coast map", "missing"]);
            if (
              ["cinema", "film", "drive", "tower", "station"].includes(name) &&
              !nodes.some((n) => n.matches('[class*="_dial_"]'))
            )
              failures.push([name, "Speedometer", "missing"]);
            if (!nodes.length) failures.push([name, "No visible controls", "missing"]);
            const boxes = nodes.map((n) => n.getBoundingClientRect());
            const label = (n) => (n.ariaLabel || n.innerText || n.tagName).replace(/\s+/g, " ").slice(0, 35);
            nodes.forEach((n, i) => {
              let v = boxes[i],
                miss = (msg) => failures.push([name, label(n), msg]);
              if (n.matches("button,a,input,[data-control]")) {
                if (!n.ariaLabel && !n.innerText.trim() && !n.closest("label")) miss("missing label");
                total++;
                if (v.width < 43.99 || v.height < 43.99)
                  miss("undersize " + Math.round(v.width) + "x" + Math.round(v.height));
                if (n.scrollWidth > n.clientWidth + 2 && n.clientWidth && n.tagName !== "INPUT") miss("overflow");
              }
              if (v.x < -0.1 || v.right > innerWidth + 0.1 || (!dialog && (v.y < -0.1 || v.bottom > innerHeight + 0.1)))
                miss("outside");
              for (let j = 0; j < i; j++) {
                let u = boxes[j];
                if (
                  Math.min(v.right, u.right) - Math.max(v.x, u.x) > 0.1 &&
                  Math.min(v.bottom, u.bottom) - Math.max(v.y, u.y) > 0.1
                )
                  miss("overlaps " + label(nodes[j]));
              }
            });
          }

          for (const [name, state] of Object.entries(states)) {
            window.emit({ x: 0, z: 0, yaw: 0, speed: 0, near: -1, ...state });
            await tick();
            if (name === "video") {
              document.querySelectorAll('[class*="_screening_"] button')[1].click();
              await tick();
            }
            if (["map", "portfolio", "rail"].includes(name)) {
              document
                .querySelector(name === "map" ? '[aria-label="Open coast map"]' : '[aria-label="Portfolio"]')
                .click();
              await tick();
              if (name === "rail") {
                [...document.querySelectorAll("dialog button")].find((n) => n.innerText.includes("Monorail")).click();
                await tick();
              }
              check(name);
              if (name === "portfolio") {
                document.querySelector("dialog [aria-expanded]").click();
                await tick();
                check("driving help");
              }
              if (name === "portfolio")
                for (let i = 0; i < 4; i++) {
                  document.querySelectorAll("dialog button")[1 + i].click();
                  await tick();
                  check(name + i);
                  document.querySelector("dialog button").click();
                  await tick();
                }
              document.querySelector('dialog [aria-label="Close"]').click();
              await tick();
            } else {
              check(name);
              if (["drive", "mover", "market"].includes(name)) {
                const toggle = document.querySelector('[title$="(V)"]');
                toggle.click();
                await tick();
                check(name + " minimal");
                toggle.click();
                await tick();
              }
            }
          }
          return { total, tests, failures };
        });
        count += result.tests;
        all += result.total;
        for (const [scene, label, msg] of result.failures) {
          fails++;
          let k = scene + " | " + label + " | " + msg;
          if (!errors.has(k)) errors.set(k, []);
          errors.get(k).push(width);
        }
      }
      await p.close();
    }
    if (fails) process.exitCode = 1;
    console.log({ count, all, fails });
    for (const [k, v] of errors) console.log(k, v.join(","));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
