import {
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MapIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";

import { organisationToLogo } from "@/constants/logos";
import { aboutMe } from "@/data/aboutMe";
import { hero } from "@/data/hero";
import { GITHUB, jobs, orgName, projects } from "@/data/portfolio";
import portrait from "@/public/hero.jpg";

import { district, stopBits } from "./discovery";
import type { Game, Status } from "./game";
import s from "./Island.module.css";
import { rampForks, arcadeWalk, motorWalk, coast, quayOutline, pierRoad, places, promenade, rail, roads } from "./map";
import { homes } from "./neighborhoods";
import { lagoonDock, lagoonView } from "./lagoon";
import { parkStops } from "./park";
import { mover, monorail } from "./anaheim";
import { careerSites } from "./trail";
import { stations } from "./rail";

const points = (p: { x: number; z: number }[]) => p.map((a) => a.x.toFixed(1) + "," + a.z.toFixed(1)).join(" ");
const beamLine = points(monorail.getSpacedPoints(510));
const moverLine = points(mover.getSpacedPoints(360));
const outline = points(coast),
  routes = roads.map((c) => points(c.getSpacedPoints(170))),
  tracks = points(rail.getSpacedPoints(128)),
  parkRoads = [pierRoad, promenade, arcadeWalk, motorWalk, ...rampForks].map((c) => points(c.getSpacedPoints(180)));

const MapBase = memo(function MapBase({
  seen,
  big,
  left,
  expanded,
}: {
  seen: number;
  big: boolean;
  left: number;
  expanded: boolean;
}) {
  const park = !!(seen & district.park);
  const station = !!(seen & district.station);
  const labels: [number, number, string][] = [
    [-46, -39, "Lighthouse"],
    [63, -107, "Joel’s room"],
    [135, -7, "Cinema"],
    [53, 116, "Bay walk"],
    [-39, 43, "Market"],
    [154, 8, "Pier"],
  ];
  if (seen & district.tutorial) labels.push([187, 45, "NUS"]);
  if (seen & district.van) labels.push([227, 71, "Film van"]);
  if (seen & district.studio) labels.push([239, 4, "After Hours"]);
  if (seen & district.openJio) labels.push([23, -34, "OpenJio"]);
  if (station) labels.push([317, -20, "Shonan Monorail"]);
  if (park) labels.push([461, -198, "Tomorrowland"]);
  if (seen & district.mountain) labels.push([447, 162, "Space Mtn"]);
  if (seen & district.lagoon) labels.push([499, -67, "Lagoon"]);
  return (
    <>
      <rect x="-200" y="-310" width="1150" height="670" fill="#63bec9" />
      <polygon points={outline} stroke="#9dded7" strokeWidth="14" fill="#b8cb78" />
      <path
        d={"M" + points(quayOutline) + "V-230H650V300H312V85H306V52H242V85H197V52H157Z"}
        fill="#deb88a"
        stroke="#fff4cf"
        strokeWidth="4"
      />
      <rect x="312" y="-230" width="338" height="530" fill="#97c17b" />
      <path
        d={`M${lagoonView.x} ${lagoonView.z} L${lagoonDock.x} ${lagoonDock.z} L514 -15`}
        fill="none"
        stroke="#fff3cb"
        strokeWidth="8"
      />
      <path d="M317 77V28H303M317 28H332V36M332 36H452" fill="none" stroke="#fff3cb" strokeWidth="8" />
      {parkRoads.map((line, i) => (
        <polyline key={i} fill="none" points={line} stroke="#fff2d1" strokeWidth="8" />
      ))}
      <g fill="#ad5a3b" stroke="#fff0cb" strokeWidth="0.9">
        <rect x={179} y={21} width={16} height={10} rx="1" />
        <rect x={222} y={52} width={12} height={4} rx="1" />
        <rect x={218} y={18.8} width={20} height={10.4} rx="1" />
      </g>
      {!!(seen & district.mover) && (
        <>
          <polyline points={moverLine} stroke="#126383" strokeWidth="1.9" fill="none" />
          <circle cx="476" cy="36" r="11.6" fill="#126383" stroke="#fff7e3" strokeWidth="2" />
        </>
      )}
      {!!(seen & district.mountain) && (
        <circle cx="446.7" cy="160.8" r="37" fill="#dce9df" stroke="#43818c" strokeWidth="2" />
      )}
      {!!(seen & district.lagoon) && <circle cx="499" cy="-67" r="33" fill="#5dbccb" />}
      {station && (
        <>
          <path d="M320.5 -159V25" stroke="#107a73" strokeWidth="2.6" />
          <path d="M317 0V28H332V36" fill="none" stroke="#ffcd4d" strokeWidth="3" />
          <circle cx="320.5" cy="0" r="4.4" fill="#107a73" stroke="#fff7e3" strokeWidth="2" />
        </>
      )}
      {!!(seen & district.depot) && (
        <>
          <polyline points={beamLine} fill="none" stroke="#ac4435" strokeWidth="1.78" />
          {[
            [335, 36],
            [514, -40],
          ].map(([x, z]) => (
            <circle key={x} cx={x} cy={z} r="4.4" fill="#d64836" stroke="#fff7e3" strokeWidth="2" />
          ))}
        </>
      )}
      <polygon points={outline} stroke="#fae4a5" strokeWidth="5" fill="#b8cb78" />
      {[
        [18, 37],
        [45, -30],
        [58, 56],
        [71, -8],
        [21, -13],
        [87, -52],
        [77, 28],
        [104, 58],
        [27, 68],
      ].map(([a, b]) => (
        <ellipse key={a} cx={a} cy={b} rx="14" ry="17" fill="#84b372" />
      ))}

      <path d="M94 42H160" stroke="#fff2d1" strokeWidth="8" />
      {routes.map((line, i) => (
        <polyline key={i} fill="none" stroke="#fff2d1" strokeWidth="5" strokeLinejoin="round" points={line} />
      ))}
      {homes.map(({ x, z, yaw, road, metres }) => (
        <rect
          key={road + "-" + metres}
          x="-3.5"
          y="-2.9"
          width="7"
          height="5.8"
          rx="0.6"
          fill="#bb724c"
          stroke="#fff0cb"
          strokeWidth="0.85"
          transform={`translate(${x} ${z}) rotate(${(-yaw * 180) / Math.PI})`}
        />
      ))}
      {careerSites.map(({ x, z }, i) => (
        <rect key={z} x={x - 1.65} y={z - 2} width="3.3" height="4" fill={i % 2 ? "#ec6b3b" : "#167968"} />
      ))}
      <polyline fill="none" stroke="#527769" strokeWidth="3" points={tracks} />
      <polyline fill="none" stroke="#f8edda" strokeWidth="1.6" strokeDasharray="2 3" points={tracks} />
      {places.map((a, i) => (
        <g key={a.name} transform={`translate(${i === 0 ? 0 : a.x} ${i === 0 ? 34 : a.z})`}>
          <circle r={big ? 8 : 5} stroke="#fff6df" strokeWidth="1.8" fill={a.color} />
          {big && (
            <text y="3.7" fontSize="11" fill="white" textAnchor="middle" fontWeight="bold">
              {i + 1}
            </text>
          )}
        </g>
      ))}
      {big && (
        <g fill="#124b59" textAnchor="middle">
          {[
            [-73, -61],
            [-61, 69],
            [-44, 82],
            [140, -64],
            [130, 99],
            [238, 105],
            [701, 113],
          ].map(([u, v]) => (
            <path
              key={u}
              d="M-9 0q3 4 6 0t6 0t6 0"
              transform={`translate(${u} ${v})`}
              stroke="#cbf9e2"
              strokeWidth="1.5"
              fill="none"
            />
          ))}
          {labels
            .filter(
              ([u, , label]) =>
                u - left > label.length * 3.32 && left + (expanded ? 790 : 390) - u > label.length * 3.32
            )
            .map(([u, v, label]) => (
              <text
                key={u}
                x={u}
                y={v}
                fontSize="12"
                fontWeight="700"
                stroke="#fff6df"
                strokeWidth="3.3"
                paintOrder="stroke"
              >
                {label}
              </text>
            ))}
          <g transform={`translate(${left + 29},-99)`}>
            <text y="-9" fontSize="11" fontWeight="bold">
              N
            </text>
            <path d="M0 -6L6 13 0 10 -6 13Z" fill="#134654" />
            <path d="M0 -6V10L6 13Z" fill="#ffedd3" />
          </g>
        </g>
      )}
    </>
  );
});

export function Chart({ status, seen, big = false }: { status: Status; seen: number; big?: boolean }) {
  const { x, z, yaw, parkedCar } = status;
  const gap = parkedCar ? Math.hypot(parkedCar.x - x, parkedCar.z - z) : 0;
  // Keep the parked car visible at the rim when walking beyond the minimap.
  const pin = big ? 1 : Math.min(1, 49 / (gap || 1));
  const east = x >= 296;
  const island = x < 133;
  const left = island ? -100 : east ? 98 : 52;
  const expanded = x >= 353 || (east && (z < -100 || z > 105));
  return (
    <svg
      viewBox={big ? (expanded ? "99 -237 790 544" : left + " -135 390 268") : x - 70 + " " + (z - 70) + " 140 140"}
      aria-hidden="true"
    >
      <MapBase seen={seen} big={big} left={left} expanded={expanded} />
      {parkedCar && gap > (big ? 14 : 20) && (
        <g transform={`translate(${x + (parkedCar.x - x) * pin} ${z + (parkedCar.z - z) * pin})`}>
          <rect x="-10" y="-10" width="20" height="20" rx="5" fill="#125687" stroke="#fff9e9" strokeWidth="2" />
          <text textAnchor="middle" y="5.5" fill="white" fontSize="16" fontWeight="700">
            P
          </text>
        </g>
      )}
      <path
        d="M0 -12L9 9 0 6 -9 9Z"
        strokeLinejoin="round"
        transform={`translate(${x} ${z}) rotate(${(yaw * 180) / Math.PI})`}
        fill="#e33f24"
        stroke="#fff"
        strokeWidth="2.4"
      />
    </svg>
  );
}

function CoastNote({ seen }: { seen: number }) {
  if (seen & district.park) return null;
  if (seen & district.pier) return <p>The red monorail stops just past the footbridge.</p>;
  return <p>From the market, cross the tracks toward the red monorail.</p>;
}

const DialTicks = memo(function DialTicks() {
  return (
    <>
      {Array.from({ length: 41 }, (_, i) => (
        <path
          key={i}
          d={i % 5 ? "M60 9v4" : "M60 8v10"}
          transform={"rotate(" + (i * 6.6 - 132) + " 60 60)"}
          stroke={i >= 35 ? "#d23e29" : "#27464a"}
          strokeWidth={i % 5 ? 1.3 : 2.6}
        />
      ))}
    </>
  );
});

export const Dial = memo(function Dial({ speed }: { speed: number }) {
  return (
    <div className={s.dial}>
      <svg viewBox="0 0 120 120">
        <DialTicks />
        <path
          d="M60 26l-4 -16 4 -6 4 6z"
          fill="#e23f27"
          transform={"rotate(" + (Math.min(110, Math.abs(speed)) * 2.4 - 132) + " 60 60)"}
        />
      </svg>
      <strong>{Math.abs(speed)}</strong>
      <small>{speed < 0 ? "R · " : ""}KM/H</small>
    </div>
  );
});
export function TrainIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="5" y="4" width="14" height="14" rx="3" />
      <path d="M5 11h14M12 5v6M8 15h.1m7.9 0h.1M8 18l-3 3m11-3 3 3M9 2h6" />
    </svg>
  );
}

export type Panel = "portfolio" | "map" | "rail" | number;
function Details({ id }: { id: number }) {
  if (id === 1)
    return (
      <>
        <Image className={s.portrait} alt="Joel Wong" src={portrait} sizes="480px" />
        <h3>Joel Wong</h3>
        <p>{hero.body} · Singapore</p>
        {aboutMe.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </>
    );
  if (id === 0)
    return (
      <>
        {jobs.map((job) => (
          <article className={s.job} key={job.start + job.organisation}>
            <Image src={organisationToLogo[job.organisation]} alt={orgName(job.organisation)} unoptimized />
            <h3>{job.title}</h3>
            <small>
              {orgName(job.organisation)} · {job.start} – {job.end}
            </small>
            {job.points.map((point) => (
              <p key={point}>{point}</p>
            ))}
          </article>
        ))}
      </>
    );
  return (
    <>
      {projects
        .filter((p) => (p.title === "YouTube Channel") === (id === 3))
        .map((p) => (
          <article className={s.job} key={p.title}>
            <Image className={s.project} src={p.image} alt={p.title} width={580} height={290} unoptimized />
            <h3>{p.title}</h3>
            <p>{p.description}</p>
            <div className={s.links}>
              {p.primaryLink && <a href={p.primaryLink}>{p.primaryMessage} ↗</a>}
              {p.secondaryLink && <a href={p.secondaryLink}>{p.secondaryMessage} ↗</a>}
            </div>
          </article>
        ))}
    </>
  );
}

export function Journal({
  panel,
  show,
  status,
  game,
  stamps,
  seen,
  paint,
}: {
  panel: Panel;
  show: (p: Panel | null) => void;
  status: Status;
  game?: Game;
  stamps: number[];
  seen: number;
  paint: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
    ref.current?.querySelector("h2")?.focus({ preventScroll: true });
    setHelp(false);
  }, [panel]);
  const place = typeof panel === "number" ? places[panel] : null;
  const title = place?.section ?? (panel === "map" ? "Coast map" : panel === "rail" ? "Shonan Monorail" : "Portfolio");
  const interchange = (
    <button
      className={s.row}
      onClick={() => {
        game?.interchange();
        show(null);
      }}
    >
      <TrainIcon />
      <strong>
        Monorail interchange<small>Shonan Monorail · Disneyland Monorail</small>
      </strong>
      <ChevronRightIcon />
    </button>
  );
  return (
    <dialog
      ref={ref}
      aria-labelledby="journal-title"
      className={s.journal}
      onCancel={(e) => {
        e.preventDefault();
        show(null);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) show(null);
      }}
    >
      <div>
        <header>
          {typeof panel === "number" && (
            <button aria-label="Back to portfolio" onClick={() => show("portfolio")}>
              <ChevronLeftIcon />
            </button>
          )}
          <h2 id="journal-title" tabIndex={-1}>
            {title}
          </h2>
          <button onClick={() => show(null)} aria-label="Close">
            <XMarkIcon />
          </button>
        </header>
        {panel === "portfolio" && (
          <>
            <h3>Joel Wong</h3>
            <p>{hero.body} · Singapore</p>
            <div className={s.links}>
              <a href={hero.resumeLink}>
                Résumé <ArrowTopRightOnSquareIcon />
              </a>
              <a href={GITHUB}>
                GitHub <ArrowTopRightOnSquareIcon />
              </a>
              <a href={projects.find((p) => p.title === "YouTube Channel")?.primaryLink}>
                YouTube <ArrowTopRightOnSquareIcon />
              </a>
              <Link href="/classic">Text version</Link>
            </div>
          </>
        )}
        {panel === "map" && (
          <>
            <div className={s.chart}>
              <Chart status={status} seen={seen} big />
            </div>
            {status.parkedCar && status.far && (
              <p>
                Parked car · {Math.round(Math.hypot(status.x - status.parkedCar.x, status.z - status.parkedCar.z))} m
                away
              </p>
            )}
            <CoastNote seen={seen} />
            {stamps.length === 5 && (
              <button className={s.call} onClick={paint}>
                Change paint
              </button>
            )}
          </>
        )}
        {(panel === "portfolio" || panel === "map") && (
          <>
            {places.map(
              (p, i) =>
                (panel === "map" || i !== 4) && (
                  <button
                    className={s.row}
                    key={p.name}
                    onClick={() => {
                      if (panel === "map") {
                        if (i === 0) game?.market();
                        else game?.jump(i);
                        show(null);
                      } else show(i);
                    }}
                  >
                    <b style={{ background: p.color }}>{panel === "map" && stamps.includes(i) ? "✓" : i + 1}</b>
                    <strong>{panel === "map" ? (i === 0 ? "Farmers’ Market" : p.name) : p.section}</strong>
                    {i !== 1 && <span>{panel === "map" ? p.section : i === 0 ? "Farmers’ Market" : p.name}</span>}
                    <ChevronRightIcon />
                  </button>
                )
            )}
            {panel === "map" && !!(seen & district.studio) && (
              <button
                className={s.row}
                onClick={() => {
                  game?.studio();
                  show(null);
                }}
              >
                <MapIcon />
                <strong>After Hours</strong>
                <span>Drums & hip-hop</span>
                <ChevronRightIcon />
              </button>
            )}
            {panel === "map" && !!(seen & district.openJio) && (
              <button
                className={s.row}
                onClick={() => {
                  game?.supper();
                  show(null);
                }}
              >
                <MapIcon />
                <strong>OpenJio</strong>
                <span>Izakaya</span>
                <ChevronRightIcon />
              </button>
            )}
            {panel === "map" && !!(seen & district.station) && interchange}
            {panel === "map" &&
              !!(seen & district.park) &&
              parkStops.map(
                (stop, i) =>
                  !!(seen & stopBits[i]) && (
                    <button
                      key={stop.name}
                      className={s.row}
                      onClick={() => {
                        game?.visitPark(i);
                        show(null);
                      }}
                    >
                      <MapIcon />
                      <strong className={s.future}>{stop.name}</strong>
                      <ChevronRightIcon />
                    </button>
                  )
              )}
            {panel === "map" && (
              <button
                className={s.row}
                onClick={() => {
                  game?.jump(-1);
                  show(null);
                }}
              >
                <ArrowPathIcon />
                Back to start
              </button>
            )}
            {(panel === "portfolio" || !!(seen & district.station)) && (
              <button className={s.row} onClick={() => show("rail")}>
                <TrainIcon />
                Shonan Monorail
                <ChevronRightIcon />
              </button>
            )}
            {panel === "map" && (
              <small>
                Track layouts © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>
              </small>
            )}
          </>
        )}
        {typeof panel === "number" && (
          <>
            <Details id={panel} />
            {panel !== 1 && (
              <button
                className={s.row}
                onClick={() => {
                  if (panel === 0) game?.market();
                  else game?.jump(panel);
                  show(null);
                }}
              >
                <MapIcon />
                Visit {panel === 0 ? "Farmers’ Market" : place?.name}
              </button>
            )}
          </>
        )}
        {panel === "rail" && (
          <>
            {interchange}
            <button
              className={s.row}
              onClick={() => {
                game?.boardLine("shonan");
                game?.walk();
                show(null);
              }}
            >
              <TrainIcon />
              <strong>Drive the Shonan Monorail</strong>
              <ChevronRightIcon />
            </button>
            <p>The line starts at Ōfuna in Kamakura, Japan, and ends at Shōnan-Enoshima.</p>
            <p>Select Close doors, then Depart. You can also press E for each step.</p>
            <p>W adds power. S moves the lever toward braking. Watch the distance to the next stop.</p>
            <p>Stop within 2.5 m of the marker. Keep the brake on and press E to open the doors.</p>
            <p>
              B brakes fully, N coasts and Space is the emergency brake. C changes the camera. Move the mouse or drag to
              look around. L centres the view.
            </p>
            {stations.map((st, i) => (
              <button
                key={st.name}
                className={s.row}
                onClick={() => {
                  if (!status.train) game?.switchVehicle();
                  game?.station(i);
                  show(null);
                }}
              >
                <b>0{i + 1}</b>
                <strong>{st.name}</strong>
                <span>{st.local}</span>
                <ChevronRightIcon />
              </button>
            ))}
            <p>
              I traced the route from Ōfuna to Shōnan-Enoshima. The hills, buildings and footbridge to Disneyland are my
              additions.
              <br />
              <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-v3_1.html">MLIT railway data ↗</a>
            </p>
          </>
        )}
        {panel === "portfolio" && (
          <>
            <button className={s.row} aria-expanded={help} onClick={() => setHelp(!help)}>
              Driving controls <span>{help ? "−" : "+"}</span>
            </button>
            {help && (
              <>
                <p>WASD or arrows to move. F to get in or out of the car. E to use what’s nearby.</p>
                <p>
                  Drag to look around and scroll to zoom. H honks in the car. On foot, H waves or throws the ball.
                </p>
                <p>
                  On foot, C opens the camera. Z zooms and Space takes a photo. The last three hang beside the film van
                  until you reload.
                </p>
                <p>M opens the map. T takes you to the Shonan Monorail. R resets the car.</p>
              </>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
