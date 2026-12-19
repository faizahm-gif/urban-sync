import type { ReactNode } from "react";
import type { MaterialKind } from "./recovered-materials";

/** Rows of bricks in running bond. */
function Bricks() {
  const rows = [0, 1, 2, 3, 4, 5];
  return (
    <>
      {rows.map((row) =>
        [0, 1, 2, 3, 4, 5].map((column) => (
          <rect
            key={`${row}-${column}`}
            x={column * 44 - (row % 2 ? 22 : 0) + 2}
            y={row * 22 + 2}
            width="40"
            height="18"
            rx="2"
            className={(row + column) % 3 === 0 ? "fill-molten-700" : (row + column) % 3 === 1 ? "fill-molten-600" : "fill-molten-700/80"}
          />
        )),
      )}
    </>
  );
}

/** A repeatable number from 0 to 1 for a given index and seed. */
const random = (index: number, seed: number) => {
  const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/** Scattered crushed pieces, larger for aggregate, fine for sand. */
function Pieces({ size, count }: { size: number; count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        // A fixed pseudo-random spread, so the art is the same on every render.
        const x = random(index, 1) * 224;
        const y = random(index, 2) * 134;
        const r = size * (0.6 + random(index, 3) * 0.6);
        const shade = ["fill-molten-300/80", "fill-molten-400/70", "fill-molten-600/80", "fill-ink-muted/60"][index % 4];
        return <circle key={index} cx={x + 10} cy={y + 6} r={r} className={shade} />;
      })}
    </>
  );
}

function Stone() {
  const slabs = [
    "M4 4h86l-6 58H4z",
    "M96 4h126v40H92z",
    "M90 50h132v80H84z",
    "M4 68h80l-4 62H4z",
  ];
  return (
    <>
      {slabs.map((d, index) => (
        <path key={d} d={d} className={index % 2 ? "fill-ink-muted/40" : "fill-ink-muted/25"} />
      ))}
    </>
  );
}

function Tiles() {
  return (
    <>
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3, 4, 5, 6].map((column) => (
          <rect
            key={`${row}-${column}`}
            x={column * 32 + 2}
            y={row * 32 + 2}
            width="29"
            height="29"
            rx="1.5"
            className={(row + column) % 2 ? "fill-ink-muted/40" : "fill-molten-300/30"}
          />
        )),
      )}
    </>
  );
}

function Pavers() {
  return (
    <>
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3, 4, 5].map((column) => (
          <path
            key={`${row}-${column}`}
            transform={`translate(${column * 38 - (row % 2) * 19 + 4} ${row * 32 + 4})`}
            d="M0 6l8-6h20l8 6v16l-8 6H8l-8-6z"
            className={(row + column) % 2 ? "fill-molten-600/70" : "fill-molten-400/50"}
          />
        )),
      )}
    </>
  );
}

function Metal() {
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((bar) => (
        <g key={bar} transform={`translate(0 ${bar * 22 + 10}) rotate(-6 110 0)`}>
          <rect x="-10" y="0" width="250" height="8" rx="4" className="fill-ink-muted/60" />
          {Array.from({ length: 24 }, (_, rib) => (
            <rect key={rib} x={rib * 10} y="0" width="2" height="8" className="fill-molten-950/50" />
          ))}
        </g>
      ))}
    </>
  );
}

function Wood() {
  return (
    <>
      {[0, 1, 2, 3].map((plank) => (
        <g key={plank} transform={`translate(0 ${plank * 33 + 2})`}>
          <rect x="2" y="0" width="220" height="30" rx="2" className={plank % 2 ? "fill-molten-700/90" : "fill-molten-600/80"} />
          <path d={`M6 ${10 + plank} C 60 4, 120 22, 218 12`} className="fill-none stroke-molten-950/40" strokeWidth="1.5" />
          <path d={`M6 ${20 - plank} C 80 26, 150 10, 218 22`} className="fill-none stroke-molten-950/30" strokeWidth="1.2" />
        </g>
      ))}
    </>
  );
}

const art: Record<MaterialKind, ReactNode> = {
  bricks: <Bricks />,
  aggregate: <Pieces size={7} count={70} />,
  sand: <Pieces size={2.2} count={420} />,
  stone: <Stone />,
  tiles: <Tiles />,
  pavers: <Pavers />,
  metal: <Metal />,
  wood: <Wood />,
};

/** A simple drawing of the material, standing in for a product photo. Decorative only. */
export function MaterialArt({ kind }: { kind: MaterialKind }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 224 134" preserveAspectRatio="xMidYMid slice" className="h-full w-full bg-molten-950">
      {art[kind]}
    </svg>
  );
}
