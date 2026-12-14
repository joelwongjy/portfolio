import { CameraIcon, MapIcon } from "@heroicons/react/24/solid";

import s from "./Cockpit.module.css";
import type { Game, Status } from "./game";

export function RailHud({ status, game, open }: { status: Status; game: Game; open: () => void }) {
  const t = status.train!;
  return (
    <div className={s.views}>
      <button onClick={open}>
        <MapIcon />
        Route
      </button>
      {t.canStand && <button onClick={() => game.walk()}>Stand up</button>}
      <button onClick={() => game.camera()}>
        <CameraIcon />
        {t.cab ? "Outside" : "Cab"}
      </button>
      {t.cab && <button onClick={() => game.center()}>Look ahead</button>}
    </div>
  );
}
