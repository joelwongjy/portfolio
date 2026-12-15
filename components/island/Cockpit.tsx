import { CameraIcon, MapIcon, ArrowPathIcon } from "@heroicons/react/24/solid";

import s from "./Cockpit.module.css";
import type { Game, Status } from "./game";
import { stations, notchName } from "./rail";

export function RailHud({ status, game, open }: { status: Status; game: Game; open: () => void }) {
  const t = status.train!;
  const away = t.locked && t.remaining > 2.5;
  const limit = status.speed > t.limit;
  const brake = t.brake && t.notch > -7;
  return (
    <>
      <div className={s.views} role="group" aria-label="Shonan Monorail route and views">
        <button onClick={open} title="Shonan Monorail route (M)">
          <MapIcon />
          Route
        </button>
        <button onClick={() => game.camera()} title="Change camera (C)">
          <CameraIcon />
          {t.cab ? "Outside" : "Cab"}
        </button>
        <button onClick={() => game.center()} title="Look ahead (L)" aria-label="Look ahead">
          <ArrowPathIcon />
          <span>Look ahead</span>
        </button>
      </div>
      <div className={s.desk} role="group" aria-label="Shonan Monorail driving controls">
        <div className={s.readout}>
          <div className={s.station}>
            <small>
              {away ? "Next stop" : t.action === "Retry stop" ? "Missed stop" : "Station"}{" "}
              {away && " · " + (t.remaining < 20 ? t.remaining.toFixed(1) : Math.round(t.remaining)) + " m"}
            </small>
            <strong>{stations[t.index].name}</strong>
          </div>
          <div className={s.gauge} data-alert={limit}>
            <small>Limit {t.limit}</small>
            <strong>
              {Math.round(status.speed)} <span>km/h</span>
            </strong>
          </div>
          <b className={s.notch} data-alert={brake}>
            {brake ? "Brake" : notchName(t.notch)}
          </b>
        </div>
        <div className={s.controls}>
          {t.canStand && <button onClick={() => game.walk()}>Stand up</button>}
          {t.action ? (
            <button className={s.go} disabled={!t.locked && !t.canStand} onClick={() => game.operate()}>
              <kbd>E</kbd>
              {t.action}
            </button>
          ) : (
            <>
              <button className={s.brake} onClick={() => game.change(-7)}>
                <kbd>B</kbd>Brake
              </button>
              <button onClick={() => game.change(0)}>
                <kbd>N</kbd>Coast
              </button>
              <button aria-label="Decrease notch" onClick={() => game.notch(-1)} disabled={t.notch <= -8}>
                −
              </button>
              <button className={s.go} onClick={() => game.change(Math.max(1, t.notch + 1))} disabled={t.notch >= 4}>
                <kbd>W</kbd>Power +
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
