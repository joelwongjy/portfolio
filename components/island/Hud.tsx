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
import { useEffect, useRef, useState } from "react";

import { organisationToLogo } from "@/constants/logos";
import { aboutMe } from "@/data/aboutMe";
import { hero } from "@/data/hero";
import { GITHUB, jobs, orgName, projects } from "@/data/portfolio";
import { teachingExperience } from "@/data/teachingExperience";
import portrait from "@/public/hero.jpg";

import { district, stopBits } from "./discovery";
import type { Game, Status } from "./game";
import s from "./Island.module.css";
import { coast, pierRoad, places, promenade, rail, roads } from "./map";
import { homes } from "./neighborhoods";
import { parkStops, shopRows } from "./park";
import { mover, monorail } from "./anaheim";
import { careerSites } from "./trail";
import { stations } from "./rail";

const points = (p: { x: number; z: number }[]) => p.map((a) => a.x.toFixed(1) + "," + a.z.toFixed(1)).join(" ");
const beamLine = points(monorail.getSpacedPoints(510));
const moverLine = points(mover.getSpacedPoints(360));
const outline = points(coast),
  routes = roads.map((c) => points(c.getSpacedPoints(170))),
  tracks = points(rail.getSpacedPoints(128)),
  parkRoads = [pierRoad, promenade].map((c) => points(c.getSpacedPoints(180)));

export function Chart({ status, seen, big = false }: { status: Status; seen: number; big?: boolean }) {
  const { x, z, yaw } = status;
  const east = x >= 296;
  const island = x < 133;
  const park = !!(seen & district.park);
  const station = !!(seen & district.station);
  const left = island ? -100 : east ? 211 : 52;
  const labels: [number, number, string][] = [
    [-65, -17, "Lighthouse"],
    [63, -107, "Joel’s room"],
    [135, -7, "Cinema"],
    [53, 116, "Post office"],
    [-39, 43, "Market"],
    [162, -12, "Pier"],
  ];
  if (seen & district.tutorial) labels.push([174, 13, "NUS"]);
  if (seen & district.van) labels.push([227, 71, "Film van"]);
  if (seen & district.studio) labels.push([229, 6, "After Hours"]);
  if (seen & district.supper) labels.push([391, 74, "Supper Lane"]);
  if (seen & district.openJio) labels.push([396, 4, "OpenJio"]);
  if (station) labels.push([301, -9, "Ōfuna"]);
  if (park) labels.push([467, -105, "Tomorrowland"]);
  if (seen & district.mountain) labels.push([470, -5, "Space Mtn"]);
  if (seen & district.lagoon) labels.push([476, -66, "Lagoon"]);
  return (
    <svg viewBox={big ? left + " -135 390 268" : x - 70 + " " + (z - 70) + " 140 140"} aria-hidden="true">
      <rect x="-200" y="-200" width="950" height="500" fill="#63bec9" />
      <polygon points={outline} stroke="#9dded7" strokeWidth="14" fill="#b8cb78" />
      <path d="M157 -85H312V-122H574V85H157Z" fill="#deb88a" stroke="#fff4cf" strokeWidth="4" />
      <rect x="312" y="-122" width="262" height="207" fill="#97c17b" />
      <g fill="#88b85f">
        <rect x="163" y="-77" width="34" height="87" rx="9" />
        <rect x="225" y="-44" width="78" height="56" rx="12" />
        <rect x="164" y="54" width="31" height="19" rx="5" />
        <rect x="241" y="61" width="62" height="18" rx="6" />
      </g>
      <path d="M317 77V28H332V36M350 36H475L554 30V-42H346V36" fill="none" stroke="#fff3cb" strokeWidth="8" />
      {parkRoads.map((line, i) => (
        <polyline key={i} fill="none" points={line} stroke="#fff2d1" strokeWidth="8" />
      ))}
      <g fill="#ad5a3b" stroke="#fff0cb" strokeWidth="0.9">
        <rect x={179} y={21} width={16} height={10} rx="1" />
        <rect x={222} y={52} width={12} height={4} rx="1" />
        <rect x={218} y={18.8} width={20} height={10.4} rx="1" />
        {shopRows.map(({ z, doors }) =>
          doors.map((x) => <rect key={x + "-" + z} x={x - 6.78} y={z - 4.455} width={13.56} height={8.91} rx="0.6" />)
        )}
      </g>
      {!!(seen & district.mover) && (
        <>
          <polyline points={moverLine} stroke="#126383" strokeWidth="1.9" fill="none" />
          <circle cx="515" cy="-42" r="4.4" fill="#126383" stroke="#fff7e3" strokeWidth="2" />
        </>
      )}
      {!!(seen & district.mountain) && (
        <circle cx="475" cy="-7" r="28" fill="#dce9df" stroke="#43818c" strokeWidth="2" />
      )}
      {!!(seen & district.lagoon) && <circle cx="522" cy="-69" r="13" fill="#5dbccb" />}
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
            [526, -62],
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
            [548, 113],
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
            .filter(([u, , label]) => u - left > label.length * 3.32 && left + 390 - u > label.length * 3.32)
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
  if (seen & district.supper) return <p>Follow the red train past the clock.</p>;
  if (seen & district.pier) return <p>There’s a row of supper stalls past the station.</p>;
  return <p>The bridge by the cinema goes to the pier.</p>;
}

export function Dial({ speed }: { speed: number }) {
  return (
    <div className={s.dial}>
      <svg viewBox="0 0 120 120">
        {Array.from({ length: 41 }, (_, i) => (
          <path
            key={i}
            d={i % 5 ? "M60 9v4" : "M60 8v10"}
            transform={"rotate(" + (i * 6.6 - 132) + " 60 60)"}
            stroke={i >= 35 ? "#d23e29" : "#27464a"}
            strokeWidth={i % 5 ? 1.3 : 2.6}
          />
        ))}
        <path
          d="M60 26l-4 -16 4 -6 4 6z"
          fill="#e23f27"
          transform={"rotate(" + (Math.min(80, Math.abs(speed)) * 3.3 - 132) + " 60 60)"}
        />
      </svg>
      <strong>{Math.abs(speed)}</strong>
      <small>{speed < 0 ? "R · " : ""}KM/H</small>
    </div>
  );
}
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
        {[...jobs, teachingExperience].map((job) => (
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
  if (id === 4)
    return (
      <>
        <h3>Joel Wong</h3>
        <div className={s.links}>
          <a href={GITHUB}>GitHub ↗</a>
          <a href={hero.resumeLink}>Résumé ↗</a>
          <a href={projects[3].primaryLink}>YouTube ↗</a>
        </div>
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
    setHelp(false);
  }, [panel]);
  const place = typeof panel === "number" ? places[panel] : null;
  const title = place?.section ?? (panel === "map" ? "Coast map" : panel === "rail" ? "Shōnan Monorail" : "Portfolio");
  const interchange = (
    <button
      className={s.row}
      onClick={() => {
        game?.interchange();
        show(null);
      }}
    >
      <TrainIcon />
      <strong>Monorail interchange</strong>
      <span>Ōfuna ↔ Downtown</span>
      <ChevronRightIcon />
    </button>
  );
  return (
    <dialog
      ref={ref}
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
          <h2>{title}</h2>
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
              <Link href="/classic">Text version</Link>
            </div>
          </>
        )}
        {panel === "map" && (
          <>
            <div className={s.chart}>
              <Chart status={status} seen={seen} big />
            </div>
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
            {places.map((p, i) => (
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
                <b style={{ background: p.color }}>{stamps.includes(i) ? "✓" : i + 1}</b>
                <strong>{panel === "map" ? (i === 0 ? "Farmers’ Market" : p.name) : p.section}</strong>
                <span>{panel === "map" ? p.section : i === 0 ? "Farmers’ Market" : p.name}</span>
                <ChevronRightIcon />
              </button>
            ))}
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
                <span>Supper Lane</span>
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
                Shōnan Monorail
                <ChevronRightIcon />
              </button>
            )}
            {panel === "map" && (
              <>
                {!!status.tickets && (
                  <small>
                    Market tickets · {status.tickets} of {careerSites.length}
                  </small>
                )}
                <small>
                  Rail alignment © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> via
                  OpenFreeMap
                </small>
              </>
            )}
          </>
        )}
        {typeof panel === "number" && (
          <>
            <Details id={panel} />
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
          </>
        )}
        {panel === "rail" && (
          <>
            {interchange}
            <p>Change at Ōfuna for the red line. The platform is across the footbridge.</p>
            <p>Walk in with WASD. Press E to take the controls and E again to close the doors.</p>
            <p>Pull the lever towards you for power or push it away to brake. W and S move it one step at a time.</p>
            <p>Stop within 2.5 m of the marker. Keep the brake on and press E to open the doors.</p>
            <p>
              B brakes fully, N coasts and Space is the emergency brake. C changes the camera. Drag to look around and
              pinch or scroll to zoom.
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
              I traced the line from Ōfuna to Shōnan-Enoshima using{" "}
              <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-v3_1.html">MLIT railway data</a>. I made
              up the hills, the buildings and the transfer to the park.
            </p>
          </>
        )}
        {panel === "portfolio" && (
          <>
            <button className={s.row} onClick={() => setHelp(!help)}>
              Driving controls <span>{help ? "−" : "+"}</span>
            </button>
            {help && (
              <>
                <p>WASD or arrows to move. F to get in or out of the car. E to use what’s nearby.</p>
                <p>Drag to look around and scroll to zoom. H honks in the car. On foot, H waves or throws the ball.</p>
                <p>
                  On foot, C opens the camera. Z zooms and Space takes a photo. The last three hang beside the film van
                  until you reload.
                </p>
                <p>M opens the map. T takes you to the Shōnan Monorail. R resets the car.</p>
              </>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
