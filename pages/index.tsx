import {
  ArrowDownIcon,
  ArrowUpIcon,
  Bars3Icon,
  CameraIcon,
  EyeIcon,
  EyeSlashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HandRaisedIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
} from "@heroicons/react/24/solid";
import Head from "next/head";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { RailHud } from "@/components/island/Cockpit";
import type { Game, Status } from "@/components/island/game";
import { Chart, Dial, Journal, Panel } from "@/components/island/Hud";
import { capturePointer } from "@/components/island/input";
import s from "@/components/island/Island.module.css";
import { atlasKey, explore, knownDistricts } from "@/components/island/discovery";
import { atSupper, Controls, places, spawn } from "@/components/island/map";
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
const vlogId = "-n52B9jeIyI";
const channel = projects.find((p) => p.title === "YouTube Channel")?.primaryLink;
const paintKey = "coast-car-paint";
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
    movie = state.park?.movie,
    near = state.near;
  const [seen, setSeen] = useState(0);
  const districts = explore(seen, state);
  useEffect(() => {
    if (districts === seen) return;
    setSeen(districts);
    try {
      localStorage.setItem(atlasKey, String(districts));
    } catch {}
  }, [seen, districts]);
  const passing = !state.walk && !train && Math.abs(state.speed) > 27;
  const editor = useRef<HTMLInputElement>(null);
  const audioChosen = useRef(false);
  const [cleanView, setCleanView] = useState(false);
  const touring = state.park?.ride === "PeopleMover" && !state.park.waiting;
  const driving =
    !!status && !train && !state.walk && !state.exhibit && !state.park?.onboard && !movie && !state.park?.rehearsing;
  const clean = (!!state.exhibit || touring || driving) && cleanView;
  const [held, setHeld] = useState<Partial<Controls>>({});
  useEffect(() => {
    setCleanView(false);
  }, [state.exhibit, touring, driving]);
  const rehearsing = state.park?.rehearsing;
  const tape = state.tape;
  const playTape = () => {
    const g = game.current;
    if (!g) return;
    if (!g.sound.on) {
      g.sound.toggle();
      setAudio(g.sound.on);
      if (tape?.radio) return;
    }
    g.tape("radio");
  };
  const directions = {
    W: state.walk ? "Forward" : "Gas",
    A: "Left",
    S: state.walk ? "Back" : "Brake or reverse",
    D: "Right",
  };
  const hornLabel = state.fetch ? "Fetch" : state.walk ? "Wave" : "Honk";
  const [vlog, setVlog] = useState(false);
  useEffect(() => {
    if (!movie || panel !== null) setVlog(false);
  }, [movie, panel]);
  const supper = near === 2 && atSupper(state);
  const walkLabel = state.park?.platform
    ? "Exit station"
    : train
    ? "Take controls"
    : state.walk
    ? state.far
      ? "Return to car"
      : "Drive"
    : "Walk";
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
  // The waterfront is a walk, with no modal or pickup sound.
  useEffect(() => {
    if (state.walk === "coast" && !state.park?.onboard && Math.hypot(state.x - places[4].x, state.z - places[4].z) < 6)
      stamp(4);
  }, [state.x, state.z, state.walk, state.park?.onboard, stamp]);
  const visit = useCallback(() => {
    const { near, train } = latest.current;
    if (latest.current.interchange) {
      game.current?.boardLine("park");
      return;
    }
    if (near < 0 && latest.current.park?.action) {
      if (
        latest.current.park.atStudio &&
        !latest.current.park.rehearsing &&
        game.current &&
        !game.current.sound.on &&
        !audioChosen.current
      ) {
        game.current.sound.toggle();
        setAudio(game.current.sound.on);
      }
      game.current?.discover();
      return;
    }
    if (near < 0 || near === 4) return;
    if (!train && !stamps.includes(near)) {
      stamp(near);
      if (near !== 3) game.current?.sound.stamp();
    }
    if (near === 3) game.current?.discover();
    else game.current?.inspect(near);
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
      setSeen(Number(localStorage.getItem(atlasKey)) & knownDistricts);
      const ids = JSON.parse(localStorage.getItem("coast-stamps") || "[]");
      if (Array.isArray(ids)) setStamps(places.map((_, i) => i).filter((i) => ids.includes(i)));
    } catch {}
    Promise.all([
      import("@/components/island/game"),
      document.fonts.load("700 24px Outfit").catch(() => []),
      document.fonts.load("700 24px Barlow").catch(() => []),
      document.fonts.load("400 24px Audiowide").catch(() => []),
    ])
      .then(([m]) => {
        if (live && canvas.current) {
          const g = (game.current = m.start(canvas.current, setStatus));
          g.input.onChange = setHeld;
          try {
            if (localStorage.getItem(paintKey) === "red") {
              setAlternate(true);
              g.reward(true);
            }
          } catch {}
        }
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
        if (ctrl || e.code === "Space" || e.code === "Enter") g.input.release(e.code);
        return;
      }
      if (e.target instanceof HTMLInputElement) {
        if (e.code === "Escape" || e.code === "Enter") e.target.blur();
        return;
      }
      if (document.hidden || panel !== null || e.altKey || e.metaKey || e.ctrlKey) return;
      // Space activates the focused button. It must never also brake or take a photo.
      if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
      if (latest.current.lens) {
        if (e.repeat) return;
        if (e.code === "KeyC" || e.code === "Escape") g.framePhoto("toggle");
        if (e.code === "KeyH") g.horn();
        if (e.code === "KeyZ") g.framePhoto("zoom");
        if (e.code === "Space") {
          e.preventDefault();
          g.framePhoto("snap");
        }
        return;
      }
      if (latest.current.canFrame && e.code === "KeyC" && !e.repeat) {
        g.framePhoto("toggle");
        return;
      }
      if (latest.current.park?.rehearsing && ["KeyJ", "KeyK", "KeyL", "Escape"].includes(e.code)) {
        if (e.repeat) return;
        if (e.code === "Escape") g.discover();
        else g.drum(e.code === "KeyJ" ? "kick" : e.code === "KeyK" ? "snare" : "hat");
        return;
      }
      if (latest.current.park?.movie && ["Escape", "KeyQ", "KeyE"].includes(e.code)) {
        if (!e.repeat) visit();
        return;
      }
      if (e.code === "KeyV" && !e.repeat && (driving || touring || latest.current.exhibit)) {
        setCleanView((v) => !v);
        return;
      }
      if (ctrl || e.code === "Space") e.preventDefault();
      if (e.repeat) {
        if (rail && !latest.current.walk && (ctrl === "gas" || ctrl === "brake")) g.notch(ctrl === "gas" ? 1 : -1);
        return;
      }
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
      if (e.code === "KeyQ" && latest.current.interchange) {
        g.boardLine("shonan");
        return;
      }
      if (e.code === "KeyQ" && !latest.current.park?.onboard && latest.current.park?.action) {
        if (latest.current.near === 3 || latest.current.park.atStudio) visit();
        else g.discover();
      }
      if (e.code === "KeyT") {
        if (latest.current.interchange) g.boardLine("shonan");
        else g.switchVehicle();
      }
      if (e.code === "KeyF") g.walk();
      if (e.code === "KeyH") g.horn();
      if (e.code === "KeyR") {
        if (rail) g.station(rail.index);
        else g.jump(-1);
      }
      if (rail && latest.current.walk) {
        if (e.code === "KeyE") {
          g.walk();
        }
      } else if (rail) {
        if (ctrl === "gas") g.notch(1);
        if (ctrl === "brake") g.notch(-1);
        if (e.code === "Space") g.change(-8);
        if (e.code === "KeyC") g.camera();
        if (e.code === "KeyL") g.center();
        if (e.code === "KeyB") g.change(-7);
        if (e.code === "KeyN") g.change(0);
        if (e.code === "KeyE") g.operate();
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
  }, [panel, visit, driving, touring]);
  function control(id: keyof Controls) {
    return {
      "data-control": id,
      "data-held": !!held[id],
      onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (e.code !== "Space" && e.code !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) game.current?.input.press(e.code, id);
      },
      onBlur: () => {
        game.current?.input.release("Space");
        game.current?.input.release("Enter");
      },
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
  const autopia = state.park?.ride === "Autopia" && state.park.onboard;
  const pedals = (
    <div
      className={autopia ? s.mobile + " " + s.autopia : s.mobile}
      role="group"
      aria-label={state.walk ? "Walking" : "Driving"}
    >
      <button {...control("left")} aria-label="Left">
        <ChevronLeftIcon />
      </button>
      <button {...control("right")} aria-label="Right">
        <ChevronRightIcon />
      </button>
      {train || autopia ? (
        <span style={{ margin: "auto" }} />
      ) : (
        <button className={s.swap} aria-label={walkLabel} onClick={() => game.current?.walk()}>
          {state.park?.platform ? "Exit" : state.far && state.walk ? "Return" : walkLabel}
        </button>
      )}
      <button {...control("brake")} aria-label={autopia ? "Brake" : directions.S}>
        <ArrowDownIcon />
      </button>
      <button {...control("gas")} aria-label={directions.W}>
        <ArrowUpIcon />
      </button>
    </div>
  );
  return (
    <main ref={world} className={s.world} data-scenic={driving && clean}>
      <Head>
        <title>Joel Wong · Coast Drive</title>
        <meta
          name="description"
          content="Joel Wong, frontend engineer at TikTok in Singapore. Work, side projects and videos from NUS."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <canvas
        className={s.worldCanvas}
        tabIndex={0}
        ref={canvas}
        data-ready={!!status}
        aria-label="Explore Joel’s coastal town by car or on foot"
      />
      {!status && (
        <div className={s.loader}>
          {failed ? "3D is unavailable on this device." : "Loading town…"}
          <Link href="/classic">View portfolio without 3D</Link>
        </div>
      )}
      {!status ? null : state.lens ? (
        <div className={s.finder}>
          {state.proof && (
            <div className={s.proof} role="status">
              <span style={{ backgroundImage: "url(" + state.proof + ")" }} />
              Printed at the film van
            </div>
          )}
          <div className={s.cameraTools} role="group" aria-label="Camera controls">
            <button onClick={() => game.current?.framePhoto("toggle")} title="Close camera (C)">
              Back
            </button>
            <button
              aria-label={`Zoom, currently ${state.lens} times`}
              title="Zoom (Z)"
              onClick={() => game.current?.framePhoto("zoom")}
            >
              {Number(state.lens.toFixed(1))}×
            </button>
            <button
              aria-label="Take photo"
              title="Take photo (Space)"
              onClick={() => game.current?.framePhoto("snap")}
            />
            <button title="H" onClick={() => game.current?.horn()}>
              {state.fetch ? "Fetch" : "Whistle"}
            </button>
          </div>
        </div>
      ) : (
        <>
          {!movie && !state.exhibit && !train && !rehearsing && !state.park?.onboard && (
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
          {!movie && !state.exhibit && (
            <nav className={train ? s.top + " " + s.railMenu : s.top} aria-label="Game menu" data-clean={clean}>
              <button
                aria-label={audio ? "Mute" : "Enable audio"}
                title={audio ? "Mute" : "Enable audio"}
                onClick={() => {
                  audioChosen.current = true;
                  game.current?.sound.toggle();
                  setAudio(!!game.current?.sound.on);
                }}
              >
                {audio ? <SpeakerWaveIcon /> : <SpeakerXMarkIcon />}
              </button>
              {state.canFrame && (
                <button
                  className={s.toolButton}
                  aria-label="Open camera"
                  title="Camera (C)"
                  onClick={() => game.current?.framePhoto("toggle")}
                >
                  <CameraIcon />
                </button>
              )}
              {!rehearsing && tape?.saved && (
                <button
                  className={s.toolButton}
                  aria-pressed={audio && tape.radio}
                  aria-label={audio && tape.radio ? "Stop car stereo" : "Play my drum loop"}
                  title="After Hours"
                  onClick={playTape}
                >
                  <svg viewBox="0 0 28 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <rect x="1" y="1" width="26" height="18" rx="3" />
                    <rect x="5" y="5" width="18" height="7" rx="3.5" />
                    <circle cx="9" cy="8.5" r="1" />
                    <circle cx="19" cy="8.5" r="1" />
                    <path d="m7 19 2-4h10l2 4" />
                  </svg>
                </button>
              )}
              {(touring || driving) && (
                <button
                  className={s.rideView}
                  aria-label={clean ? "Show controls" : driving ? "Scenic view" : "Hide controls"}
                  title={clean ? "Show controls (V)" : driving ? "Scenic view (V)" : "Hide controls (V)"}
                  onClick={() => setCleanView((v) => !v)}
                >
                  {clean ? <EyeIcon /> : <EyeSlashIcon />}
                </button>
              )}
              {!state.park?.onboard && (
                <>
                  {train && (
                    <button
                      className={s.trainButton}
                      onClick={() => game.current?.switchVehicle()}
                      title="Return to car (T)"
                    >
                      Drive car
                    </button>
                  )}
                  <button className={s.primary} aria-label="Portfolio" onClick={() => show("portfolio")}>
                    <Bars3Icon />
                    <span>Portfolio</span>
                  </button>
                </>
              )}
            </nav>
          )}
          {state.exhibit && (
            <button className={s.clean} title="Toggle controls (V)" onClick={() => setCleanView(!clean)}>
              {clean ? "Show controls" : "Hide controls"}
            </button>
          )}
          {state.park?.onboard && !clean && (
            <div className={s.ride} role="group" aria-label={state.park.ride + " controls"}>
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
                <>
                  {!state.park.dispatch && !state.park.locked && (
                    <button disabled={state.park.closing} onClick={() => game.current?.discover()}>
                      {state.park.closing ? "Closing…" : "Close doors"}
                    </button>
                  )}
                  {state.park.locked && (
                    <button onClick={() => game.current?.pilot(state.park?.power ? -8 : 8)}>
                      {state.park.power ? "Brake" : "Depart"}
                    </button>
                  )}
                </>
              ) : (
                <>
                  {state.park.ride === "Space Mountain" && state.park.closing && <span>Gates closing</span>}
                  {state.park.ride === "Space Mountain" && !state.park.dispatch && (
                    <button onClick={() => game.current?.discover()}>Start ride</button>
                  )}
                  {autopia && !state.park.dispatch && (
                    <button onClick={() => game.current?.discover()}>Drive again</button>
                  )}
                </>
              )}
            </div>
          )}
          {autopia && pedals}
          {state.park?.destination && !state.park.dispatch && !state.park.result && (
            <div className={s.result}>To {state.park.destination}</div>
          )}
          {rehearsing && (
            <div className={s.trail + " " + s.session}>
              {tape && (
                <div className={s.looper}>
                  <button aria-pressed={tape.recording} onClick={() => game.current?.tape("record")}>
                    {tape.recording ? "Stop" : tape.saved ? "Overdub" : "Record loop"}
                  </button>
                  <div aria-hidden className={s.steps}>
                    {tape.notes.split("").map((n, i) => (
                      <span key={i} className={i === tape.step ? s.beat : undefined}>
                        {[4, 2, 1].map((bit) => (
                          <i data-hit={!!(Number(n) & bit)} key={bit} />
                        ))}
                      </span>
                    ))}
                  </div>
                  {tape.saved && (
                    <button aria-label="Clear loop" onClick={() => game.current?.tape("clear")}>
                      Clear
                    </button>
                  )}
                </div>
              )}
              {(["kick", "snare", "hat"] as const).map((part, i) => (
                <button key={part} onClick={() => game.current?.drum(part)}>
                  <kbd>{"JKL"[i]}</kbd>
                  {["Kick", "Snare", "Hi-hat"][i]}
                </button>
              ))}
              <button onClick={() => game.current?.discover()}>Done</button>
            </div>
          )}
          {state.park?.result && <div className={s.result}>{state.park.result}</div>}
          {state.interchange && !passing && (
            <div className={s.lines} role="group" aria-label="Choose monorail">
              <button onClick={() => game.current?.boardLine("shonan")}>
                <kbd>T</kbd>
                <span>Shonan Monorail</span>
              </button>
              <button onClick={() => game.current?.boardLine("park")}>
                <kbd>E</kbd>
                <span>Disneyland Monorail</span>
              </button>
            </div>
          )}
          {!state.interchange && !passing && !rehearsing && near !== 3 && state.park?.action && !state.park.onboard && (
            <button
              className={s.visit + (state.x > 310 ? " " + s.future : "") + " " + (near >= 0 ? s.extra : "")}
              onClick={() => (near < 0 ? visit() : game.current?.discover())}
            >
              <kbd>{near >= 0 ? "Q" : "E"}</kbd>
              {state.park.action}
            </button>
          )}
          {status &&
            !movie &&
            !rehearsing &&
            !state.exhibit &&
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
                    <Chart status={state} seen={districts} />
                    <b>N</b>
                    <span>Map</span>
                  </button>
                )}
                <div className={s.tips}>
                  <div>
                    {Object.entries(directions).map(([l, label]) => (
                      <button key={l} aria-label={label} aria-keyshortcuts={l} {...control(keys["Key" + l])}>
                        <kbd>{l}</kbd>
                      </button>
                    ))}{" "}
                    {state.walk ? "Walk" : "Drive"}
                  </div>
                  {train ? (
                    <span>Mouse to look</span>
                  ) : (
                    <button onClick={() => game.current?.horn()}>
                      <kbd>H</kbd> {hornLabel}
                    </button>
                  )}
                  {!train && (
                    <button onClick={() => game.current?.walk()}>
                      <kbd>F</kbd> {walkLabel}
                    </button>
                  )}
                </div>
                {pedals}
                {!train && (
                  <button
                    className={s.honk}
                    title={hornLabel}
                    aria-label={hornLabel}
                    onClick={() => game.current?.horn()}
                  >
                    {state.fetch ? (
                      <svg aria-hidden viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" fill="#cae642" stroke="currentColor" strokeWidth="1.6" />
                        <path d="M3 8Q15 8 16 21M8 3Q9 16 21 16" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                    ) : state.walk ? (
                      <HandRaisedIcon />
                    ) : (
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 10h4l6-5v14l-6-5H6zM6 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 8l2-2m-2 6h3m-3 4 2 2" />
                      </svg>
                    )}
                  </button>
                )}
                {!state.walk && <Dial speed={state.speed} />}
                {train && (
                  <button className={s.boardHint} onClick={() => game.current?.walk()}>
                    <kbd>E</kbd> Take controls
                  </button>
                )}
              </>
            ) : (
              <RailHud game={game.current!} status={state} open={() => show("rail")} />
            ))}
          {state.caption && !clean && (
            <div className={s.caption} aria-live="polite">
              <strong>
                {state.caption.title} <span>{state.caption.sub}</span>
              </strong>
              {state.caption.dates && <small>{state.caption.dates}</small>}
              <p>{state.caption.detail}</p>
              {state.demo && (
                <div className={s.demo}>
                  {state.demo.message && <span>{state.demo.message}</span>}
                  {state.demo.input === "text" && (
                    <input
                      key={state.exhibit}
                      ref={editor}
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Type on both screens"
                      aria-label="Shared editor"
                      maxLength={48}
                      defaultValue={state.demo.value}
                      onChange={(e) => game.current?.perform(e.currentTarget.value)}
                    />
                  )}
                  {state.demo.input === "date" && (
                    <label>
                      ORD date{" "}
                      <input
                        type="date"
                        min={state.demo.today}
                        max="9999-12-31"
                        defaultValue={state.demo.value}
                        onChange={(e) => {
                          if (e.currentTarget.validity.valid) game.current?.perform(e.currentTarget.value);
                        }}
                        onBlur={(e) => {
                          if (!e.currentTarget.value || !e.currentTarget.validity.valid)
                            e.currentTarget.value = state.demo?.value ?? "";
                        }}
                      />
                    </label>
                  )}
                  {state.demo.buttons.map((label, i) => (
                    <button
                      key={label}
                      onClick={() => {
                        if (editor.current) editor.current.value = "";
                        game.current?.perform(i);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {movie && vlog && (
            <div className={s.projection}>
              <iframe
                title="Joel Wong — Day in the Life of the Laziest Students in NUS"
                src={`https://www.youtube-nocookie.com/embed/${vlogId}?autoplay=1&playsinline=1&rel=0`}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              />
            </div>
          )}
          {near === 3 && !train && !passing && (
            <div className={s.trail + (movie ? " " + s.screening : "")}>
              <button onClick={visit}>
                <kbd>{movie ? "Esc" : "E"}</kbd>
                {movie ? "Back" : state.replay ? "Replay your drive" : "Island film"}
              </button>
              <button
                onClick={() => {
                  if (!movie) visit();
                  setVlog(!vlog);
                }}
              >
                {movie && vlog ? "Back to film" : "NUS vlog"}
              </button>
              {movie && vlog ? (
                <a href={"https://www.youtube.com/watch?v=" + vlogId} target="_blank" rel="noreferrer">
                  YouTube ↗
                </a>
              ) : (
                movie &&
                channel && (
                  <a href={channel} target="_blank" rel="noreferrer">
                    Joel’s YouTube ↗
                  </a>
                )
              )}
            </div>
          )}
          {near >= 0 && near !== 3 && near !== 4 && !train && !(clean && state.exhibit) && !passing && (
            <div className={s.trail}>
              {state.exhibit && <button onClick={() => game.current?.returnToRoad()}>Back</button>}

              {!((supper || near === 1) && state.exhibit) && (
                <button onClick={visit}>
                  <kbd>E</kbd>
                  {near === 0
                    ? state.exhibit
                      ? "Next stall →"
                      : state.vendor
                      ? "Visit " + state.vendor
                      : "Browse stalls"
                    : near === 2
                    ? supper
                      ? "Join for supper"
                      : state.exhibit === "Wadio"
                      ? "Try PeerPrep →"
                      : state.exhibit
                      ? "Try Wadio →"
                      : "Look at my desk"
                    : "Climb lighthouse"}
                </button>
              )}
              {exhibitProject && (
                <a href={exhibitProject.primaryLink ?? exhibitProject.secondaryLink} target="_blank" rel="noreferrer">
                  {exhibitProject.primaryMessage ?? exhibitProject.secondaryMessage} ↗
                </a>
              )}
            </div>
          )}
        </>
      )}
      {panel !== null && (
        <Journal
          status={state}
          panel={panel}
          show={show}
          game={game.current}
          seen={districts}
          stamps={stamps}
          paint={() => {
            setAlternate(!alternate);
            game.current?.reward(!alternate);
            try {
              localStorage.setItem(paintKey, alternate ? "teal" : "red");
            } catch {}
            show(null);
          }}
        />
      )}
    </main>
  );
}
