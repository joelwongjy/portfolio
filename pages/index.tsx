import {
  ArrowDownIcon,
  ArrowUpIcon,
  Bars3Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MusicalNoteIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
} from "@heroicons/react/24/solid";
import Head from "next/head";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { RailHud } from "@/components/island/Cockpit";
import type { Game, Status } from "@/components/island/game";
import { Chart, Dial, Journal, Panel, TrainIcon } from "@/components/island/Hud";
import { capturePointer } from "@/components/island/input";
import s from "@/components/island/Island.module.css";
import { Controls, places, spawn } from "@/components/island/map";
import { careerSites } from "@/components/island/trail";
import { projects } from "@/data/portfolio";
import { hero } from "@/data/hero";

const keys: Record<string, keyof Controls> = {
  KeyW: "gas",
  ArrowUp: "gas",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  KeyS: "brake",
  ArrowDown: "brake",
};
const initial: Status = { ...spawn, speed: 0, near: -1 };

export default function Home() {
  const world = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null),
    game = useRef<Game>();
  const [status, setStatus] = useState<Status>(),
    [failed, setFailed] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null),
    [audio, setAudio] = useState(false);
  const [stamps, setStamps] = useState<number[]>([]),
    [alternate, setAlternate] = useState(false);
  const state = status ?? initial,
    train = state.train,
    inSpace = state.park?.ride === "Space Mountain",
    near = state.near;
  const exhibitProject = projects.find((p) => p.title === state.exhibit);
  const latest = useRef(state);
  latest.current = state;
  function show(p: Panel | null) {
    game.current?.pause(document.hidden || p !== null);
    setPanel(p);
  }
  const stamp = useCallback(
    (id: number) => {
      if (stamps.includes(id)) return;
      const ids = [...stamps, id];
      setStamps(ids);
      try {
        localStorage.setItem("coast-stamps", JSON.stringify(ids));
      } catch {}
    },
    [stamps]
  );
  useEffect(() => {
    if (state.tickets === careerSites.length) stamp(0);
  }, [state.tickets, stamp]);
  const visit = useCallback(() => {
    const { near, train } = latest.current;
    if (near < 0 && latest.current.park?.action) {
      game.current?.discover();
      return;
    }
    if (near < 0) return;
    if (!train && !stamps.includes(near)) {
      stamp(near);
      game.current?.sound.stamp();
    }
    if (near === 0 || near === 2) game.current?.inspect(near);
    else show(near);
  }, [stamps, stamp]);
  useEffect(() => {
    const root = world.current!;
    const viewport = window.visualViewport;
    // Some embedded browsers resize only the visual viewport when their bars move.
    function fitViewport() {
      const height = Math.min(window.innerHeight, viewport?.height ?? Infinity);
      if (height > 0) root.style.setProperty("--visible-height", height + "px");
    }
    fitViewport();
    viewport?.addEventListener("resize", fitViewport);
    window.addEventListener("resize", fitViewport);
    window.addEventListener("pageshow", fitViewport);
    return () => {
      viewport?.removeEventListener("resize", fitViewport);
      window.removeEventListener("resize", fitViewport);
      window.removeEventListener("pageshow", fitViewport);
    };
  }, []);
  useEffect(() => {
    let live = true;
    try {
      const ids = JSON.parse(localStorage.getItem("coast-stamps") || "[]");
      if (Array.isArray(ids)) setStamps(places.map((_, i) => i).filter((i) => ids.includes(i)));
    } catch {}
    Promise.all([
      import("@/components/island/game"),
      document.fonts.load("700 24px Outfit").catch(() => []),
      document.fonts.load("400 24px Audiowide").catch(() => []),
    ])
      .then(([m]) => {
        if (live && canvas.current) game.current = m.start(canvas.current, setStatus);
      })
      .catch((error) => {
        console.error(error);
        if (live) setFailed(true);
      });
    return () => {
      live = false;
      game.current?.dispose();
      game.current = undefined;
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const g = game.current;
      if (!g) return;
      const ctrl = keys[e.code],
        rail = latest.current.train;
      if (e.type === "keyup") {
        if (ctrl) g.input.release(e.code);
        return;
      }
      if (document.hidden || panel !== null || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.code === "Space" && !rail && e.target instanceof HTMLButtonElement) return;
      if (ctrl || e.code === "Space") e.preventDefault();
      if (e.repeat) return;
      g.pause(false);
      if (ctrl && (!rail || latest.current.walk)) g.input.press(e.code, ctrl);
      if (e.code === "Escape") {
        if (latest.current.exhibit) g.returnToRoad();
        else show("portfolio");
      }
      if (e.code === "KeyM") show(rail ? "rail" : "map");
      if (latest.current.park?.ride === "Monorail") {
        if (ctrl === "gas") g.pilot(1);
        if (ctrl === "brake") g.pilot(-1);
        if (e.code === "Space") g.pilot(-8);
      }
      if (latest.current.park?.onboard && e.code === "KeyC") g.viewRide();
      if (e.code === "KeyQ" && latest.current.park?.action) g.discover();
      if (e.code === "KeyT") g.switchVehicle();
      if (e.code === "KeyF") g.walk();
      if (e.code === "KeyH") g.horn();
      if (e.code === "KeyR") {
        if (rail) g.station(rail.index);
        else g.jump(-1);
      }
      if (rail && latest.current.walk) {
        if (e.code === "KeyE") {
          if (latest.current.atExit) g.exit();
          else g.walk();
        }
      } else if (rail) {
        if (ctrl === "gas") g.notch(1);
        if (ctrl === "brake") g.notch(-1);
        if (e.code === "Space") g.change(-8);
        if (e.code === "KeyC") g.camera();
        if (e.code === "KeyB") g.change(-7);
        if (e.code === "KeyN") g.change(0);
        if (e.code === "KeyE") g.door();
      } else if (e.code === "KeyE") visit();
    };
    const blur = () => game.current?.pause(true);
    const focus = () => game.current?.pause(document.hidden || panel !== null);
    document.addEventListener("visibilitychange", focus);
    window.addEventListener("pagehide", blur);
    window.addEventListener("pageshow", focus);
    // Embedded browsers can deliver the next touch before (or without) focus.
    // Resume before the canvas or pedal registers that first finger.
    window.addEventListener("pointerdown", focus, true);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    return () => {
      document.removeEventListener("visibilitychange", focus);
      window.removeEventListener("pagehide", blur);
      window.removeEventListener("pageshow", focus);
      window.removeEventListener("pointerdown", focus, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
    };
  }, [panel, visit]);
  function control(id: keyof Controls) {
    return {
      "data-control": id,
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (e.button !== 0) return;
        e.preventDefault();
        capturePointer(e.currentTarget, e.pointerId);
        game.current?.input.press(e.pointerId, id);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-control]");
        const action = target?.dataset.control as keyof Controls | undefined;
        game.current?.input.slide(e.pointerId, action);
      },
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    };
  }
  return (
    <main ref={world} className={s.world}>
      <Head>
        <title>Joel Wong · Coast Drive</title>
        <meta
          name="description"
          content="Joel Wong, frontend engineer in Singapore. Explore my work in a vintage convertible or drive the Shōnan Monorail."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <canvas
        className={s.worldCanvas}
        ref={canvas}
        data-ready={!!status}
        aria-label="Explore the coast or drive the Shōnan Monorail"
      />
      {!status && (
        <div className={s.loader}>
          {failed ? "3D is unavailable on this device." : "Heading to the coast…"}
          <Link href="/classic">Open plain portfolio</Link>
        </div>
      )}
      {!train && !state.park?.onboard && (
        <h1 className={s.wordmark}>
          <svg viewBox="0 0 42 42" aria-hidden="true">
            <circle cx="21" cy="21" r="20" fill="#fff6dd" />
            <path d="M6 21a15 15 0 1 1 30 0" fill="#ffb331" />
            <circle cx="21" cy="21" r="9" fill="#ef592d" />
            <path d="M5 21q4-4 8 0t8 0 8 0 8 0a16 16 0 0 1-32 0" fill="#097f81" />
            <path d="M7 27q3-3 7 0t8 0 8 0 5 0" fill="none" stroke="#fff3d4" strokeWidth="2.5" />
          </svg>
          <span>
            Joel Wong<small>{hero.body}</small>
          </span>
        </h1>
      )}
      <nav className={train ? s.top + " " + s.railMenu : s.top} aria-label="Game menu">
        <button
          aria-label={audio ? "Mute" : "Enable audio"}
          onClick={() => {
            game.current?.sound.toggle();
            setAudio(!!game.current?.sound.on);
          }}
        >
          {audio ? <SpeakerWaveIcon /> : <SpeakerXMarkIcon />}
        </button>
        {!inSpace && (
          <>
            <button className={s.trainButton} onClick={() => game.current?.switchVehicle()} title="Switch vehicle (T)">
              {!train && <TrainIcon />}
              <span>{train ? "Drive car" : "Monorail"}</span>
            </button>
            <button className={s.primary} onClick={() => show("portfolio")}>
              <Bars3Icon />
              <span>Portfolio</span>
            </button>
          </>
        )}
      </nav>
      {state.park?.onboard && (
        <div className={s.ride}>
          <button onClick={() => game.current?.walk()}>Exit</button>
          {!inSpace && !state.park.waiting && (
            <button onClick={() => game.current?.viewRide()}>
              {state.park.ride === "Monorail"
                ? state.park.passenger
                  ? "Outside"
                  : state.park.guest
                  ? "Cabin"
                  : "Pilot"
                : state.park.guest
                ? "Outside"
                : "Ride"}
            </button>
          )}
          {state.park.ride === "Monorail" ? (
            state.park.guest && !state.park.passenger ? (
              <span>
                {state.park.dispatch ? "Pull back to brake" : state.park.locked ? "Push stick forward" : "Tap DOORS"}
              </span>
            ) : null
          ) : (
            <>
              {state.park.ride === "Autopia" && (
                <>
                  <button {...control("left")}>←</button>
                  <button {...control("right")}>→</button>
                </>
              )}
              {state.park.ride === "Space Mountain" && !state.park.dispatch && (
                <button onClick={() => game.current?.discover()}>Dispatch</button>
              )}
              {state.park.ride === "Autopia" && (
                <>
                  <button {...control("brake")}>Brake</button>
                  <button {...control("gas")}>Power</button>
                  <button onClick={() => game.current?.discover()}>{state.park.action}</button>
                </>
              )}
            </>
          )}
        </div>
      )}
      {state.park?.result && <div className={s.result}>{state.park.result}</div>}
      {state.park?.action && !state.park.onboard && (
        <button
          className={s.visit + (state.x > 310 ? " " + s.future : "") + " " + (near >= 0 ? s.extra : "")}
          onClick={() => game.current?.discover()}
        >
          <kbd>{near >= 0 ? "Q" : "E"}</kbd>
          {state.park.action}
        </button>
      )}
      {status &&
        !state.park?.onboard &&
        (!train || state.walk ? (
          <>
            {train ? (
              <div className={s.board}>
                <button onClick={() => show("rail")}>Route</button>
                <button onClick={() => game.current?.exit()}>
                  {train.index === 0 ? "Park transfer" : "Exit station"}
                </button>
              </div>
            ) : (
              <button className={s.map} onClick={() => show("map")} aria-label="Open coast map">
                <Chart status={state} />
                <b>N</b>
                <span>Map</span>
              </button>
            )}
            <div className={s.tips}>
              <div>
                {["W", "A", "S", "D"].map((l) => (
                  <kbd key={l} {...control(keys["Key" + l])}>
                    {l}
                  </kbd>
                ))}{" "}
                {state.walk ? "Walk" : "Drive"}
              </div>
              {train ? (
                <span>Drag to look</span>
              ) : (
                <button onClick={() => game.current?.horn()}>
                  <kbd>H</kbd> Honk
                </button>
              )}
              <button onClick={() => game.current?.walk()}>
                <kbd>{train ? "E" : "F"}</kbd>{" "}
                {state.park?.platform ? "Exit station" : train ? "Take controls" : state.walk ? "Drive" : "Walk"}
              </button>
            </div>
            <div className={s.mobile}>
              <button {...control("left")} aria-label="Left">
                <ChevronLeftIcon />
              </button>
              <button {...control("right")} aria-label="Right">
                <ChevronRightIcon />
              </button>
              <button className={s.swap} onClick={() => game.current?.walk()}>
                {state.park?.platform ? "Exit" : train ? "Cab" : state.walk ? "Drive" : "Walk"}
              </button>
              <button {...control("brake")} aria-label={state.walk ? "Back" : "Brake or reverse"}>
                <ArrowDownIcon />
              </button>
              <button {...control("gas")} aria-label={state.walk ? "Forward" : "Gas"}>
                <ArrowUpIcon />
              </button>
            </div>
            {!train && (
              <button className={s.honk} aria-label="Honk" onClick={() => game.current?.horn()}>
                <MusicalNoteIcon />
              </button>
            )}
            {!state.walk && <Dial speed={state.speed} />}
            {train && (
              <button
                className={s.boardHint}
                onClick={() => (state.atExit ? game.current?.exit() : game.current?.walk())}
              >
                {state.atExit
                  ? train.index === 0
                    ? "E · Park transfer"
                    : "E · Exit to the coast"
                  : state.atCab
                  ? "E · Take the controls"
                  : state.walk === "platform"
                  ? "Walk through the open doors"
                  : "Walk to the front cab"}
              </button>
            )}
          </>
        ) : (
          <RailHud game={game.current!} status={state} open={() => show("rail")} />
        ))}
      {state.caption && (
        <div className={s.caption} aria-live="polite">
          <strong>
            {state.caption.title} <span>{state.caption.sub}</span>
          </strong>
          <small>{state.caption.dates}</small>
          <p>{state.caption.detail}</p>
        </div>
      )}
      {near >= 0 && !train && (
        <div className={s.trail}>
          {state.exhibit && <button onClick={() => game.current?.returnToRoad()}>Back</button>}
          {state.exhibit && near === 0 && (
            <button onClick={() => game.current?.horn()}>
              <kbd>H</kbd>Honk
            </button>
          )}
          <button onClick={visit}>
            <kbd>E</kbd>
            {near === 0
              ? state.exhibit
                ? "Next stall →"
                : state.tickets
                ? (state.vendor ?? "Market") + " · " + state.tickets + "/" + careerSites.length
                : state.vendor
                ? "Visit " + state.vendor
                : "Explore market"
              : near === 2
              ? state.exhibit
                ? "Next build →"
                : "Explore builds"
              : places[near].section + " ↗"}
          </button>
          {exhibitProject && (
            <a href={exhibitProject.primaryLink ?? exhibitProject.secondaryLink} target="_blank" rel="noreferrer">
              {exhibitProject.primaryMessage ?? exhibitProject.secondaryMessage} ↗
            </a>
          )}
        </div>
      )}
      {panel !== null && (
        <Journal
          status={state}
          panel={panel}
          show={show}
          game={game.current}
          stamps={stamps}
          paint={() => {
            setAlternate(!alternate);
            game.current?.reward(!alternate);
            show(null);
          }}
        />
      )}
    </main>
  );
}
