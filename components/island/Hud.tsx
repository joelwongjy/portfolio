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

import type { Game, Status } from "./game";
import s from "./Island.module.css";
import { coast, pierRoad, places, promenade, rail, roads } from "./map";
import { homes } from "./neighborhoods";
import { parkStops } from "./park";
import { mover } from "./anaheim";
import { careerSites } from "./trail";
import { stations } from "./rail";

const points = (p: { x: number; z: number }[]) => p.map((a) => a.x.toFixed(1) + "," + a.z.toFixed(1)).join(" ");
import beam from "./beam.json";
const beamLine = beam.map(([u, v]) => [334 + (u - 604) * 0.18, 36 + (v - 1074) * 0.18].join(",")).join(" ");
const moverLine = points(mover.getSpacedPoints(360));
const outline = points(coast),
  routes = roads.map((c) => points(c.getSpacedPoints(170))),
  tracks = points(rail.getSpacedPoints(128)),
  parkRoads = [pierRoad, promenade].map((c) => points(c.getSpacedPoints(180)));

export function Chart({ status, big = false }: { status: Status; big?: boolean }) {
  const { x, z, yaw } = status;
  return (
    <svg
      viewBox={
        big
          ? x > 307
            ? "288 -160 322 306"
            : x > 132
            ? "89 -160 322 306"
            : "-67 -110 222 238"
          : x - 70 + " " + (z - 70) + " 140 140"
      }
      aria-hidden="true"
    >
      <rect x="-200" y="-200" width="950" height="500" fill="#63bec9" />
      <polygon points={outline} stroke="#9dded7" strokeWidth="14" fill="#b8cb78" />
      <path d="M157 -85H312V-122H574V85H157Z" fill="#deb88a" stroke="#fff4cf" strokeWidth="4" />
      <rect x="312" y="-122" width="262" height="207" fill="#97c17b" />
      <path d="M317 77V28H332V36M264 42L343 36H475L554 30V-42H346V36" fill="none" stroke="#fff3cb" strokeWidth="8" />
      {parkRoads.map((line, i) => (
        <polyline key={i} fill="none" points={line} stroke="#fff2d1" strokeWidth="8" />
      ))}
      <polyline points={moverLine} stroke="#126383" strokeWidth="1.9" fill="none" />
      <circle cx="515" cy="-42" r="4.4" fill="#126383" stroke="#fff7e3" strokeWidth="2" />
      <circle cx="475" cy="-7" r="28" fill="#dce9df" stroke="#43818c" strokeWidth="2" />
      <circle cx="522" cy="-69" r="13" fill="#5dbccb" />
      <path d="M320.5 -159V25" stroke="#107a73" strokeWidth="2.6" />
      <path d="M317 0V28H332V36" fill="none" stroke="#ffcd4d" strokeWidth="3" />
      <circle cx="320.5" cy="0" r="4.4" fill="#107a73" stroke="#fff7e3" strokeWidth="2" />
      <polyline points={beamLine} fill="none" stroke="#ac4435" strokeWidth="1.78" />
      {[
        [335, 36],
        [526, -62],
      ].map(([x, z]) => (
        <circle key={x} cx={x} cy={z} r="4.4" fill="#d64836" stroke="#fff7e3" strokeWidth="2" />
      ))}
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
        <g key={a.name} transform={`translate(${a.x} ${a.z})`}>
          <circle r={big ? 8 : 5} stroke="#fff6df" strokeWidth="1.8" fill={a.color} />
          {big && (
            <text y="3.7" fontSize="11" fill="white" textAnchor="middle" fontWeight="bold">
              {i + 1}
            </text>
          )}
        </g>
      ))}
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
        <h3>Find me online</h3>
        <p>See what I’m building or follow my life outside of work.</p>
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
  paint,
}: {
  panel: Panel;
  show: (p: Panel | null) => void;
  status: Status;
  game?: Game;
  stamps: number[];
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
              <Link href="/classic">Plain site</Link>
            </div>
          </>
        )}
        {panel === "map" && (
          <>
            <div className={s.chart}>
              <Chart status={status} big />
            </div>
            <p>
              Collect the eight gold tickets at the farmers’ market. Honk to surprise the vendors. Explore all five
              stops to unlock cherry-red paint. The two monorails meet above the pier.
            </p>
            <small>
              Rail alignment © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> via
              OpenFreeMap
            </small>
            {stamps.length === 5 && (
              <button className={s.call} onClick={paint}>
                Change paint
              </button>
            )}
          </>
        )}
        {(panel === "portfolio" || panel === "map") && (
          <>
            {panel === "map" && (
              <button
                className={s.row}
                onClick={() => {
                  game?.market();
                  show(null);
                }}
              >
                <MapIcon />
                <strong>Farmers’ Market</strong>
                <span>Experience</span>
                <ChevronRightIcon />
              </button>
            )}
            {panel === "map" && interchange}
            {panel === "map" &&
              parkStops.map((stop, i) => (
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
              ))}
            {places.map((p, i) => (
              <button
                className={s.row}
                key={p.name}
                onClick={() => {
                  if (panel === "map") {
                    game?.jump(i);
                    show(null);
                  } else show(i);
                }}
              >
                <b style={{ background: p.color }}>{stamps.includes(i) ? "✓" : i + 1}</b>
                <strong>{panel === "map" ? p.name : p.section}</strong>
                <span>{panel === "map" ? p.section : p.name}</span>
                <ChevronRightIcon />
              </button>
            ))}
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
            <button className={s.row} onClick={() => show("rail")}>
              <TrainIcon />
              Shōnan Monorail
              <ChevronRightIcon />
            </button>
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
            <p>At Ōfuna, follow the blue signs across the footbridge for the park line to Tomorrowland.</p>
            <p>
              Walk through a door with WASD, then press E to take the controls. Close the doors with E. Tap W to move up
              through power 1–4. Tap S to step down through neutral and brakes 1–7. On the right, pull the black lever
              toward you for power. Push it away to brake. Drag elsewhere to look around. Pinch or scroll to zoom. B
              applies full service braking, N coasts and Space applies the emergency brake.
            </p>
            <p>
              Use the braking distance for full service braking. Stop within 2.5 metres of the marker, hold a brake
              setting and press E to open the doors. C switches cameras.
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
              Route adapted from Japan’s{" "}
              <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-v3_1.html">MLIT railway data</a>.
              Buildings and grades are illustrated.
            </p>
          </>
        )}
        {panel === "portfolio" && (
          <>
            <button className={s.row} onClick={() => setHelp(!help)}>
              Driving controls <span>{help ? "−" : "+"}</span>
            </button>
            {help && (
              <p>
                Drive or walk with WASD or the arrow keys. F switches between the car and walking. Drag to look around
                and scroll to zoom. H honks, M opens the map, R resets and T changes vehicles. Press E at a stop to look
                inside.
              </p>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
