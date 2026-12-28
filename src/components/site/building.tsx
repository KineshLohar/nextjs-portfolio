import type { LayerId } from "@/content/skills";

/*
 * One Art Deco building, 800 units wide, seen from the front. The roof is at y 300,
 * five floors of 220 follow, and the street is at y 1400.
 * It is defined once per page. Each <Scene> then shows a part of it.
 */
const ROOF = 300;
const FLOOR = 220;
const STREET = ROOF + 5 * FLOOR;

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const round = (n: number) => Math.round(n * 10) / 10;
const across = (x1: number, x2: number, ...ys: number[]) => ys.map((y) => `M${x1} ${round(y)}H${x2}`).join("");
const down = (y1: number, y2: number, ...xs: number[]) => xs.map((x) => `M${round(x)} ${y1}V${y2}`).join("");
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Balusters crowd together towards the ends, which makes the balcony look round. */
const balusters = range(15)
  .map((i) => {
    const angle = (i / 14) * Math.PI;
    const x = round(195 - 107 * Math.cos(angle));
    const y = round(158 + 15 * Math.sin(angle));
    return `M${x} ${y}V${y + 42}`;
  })
  .join("");
const curve = (y: number, bulge = 20) => `M88 ${y}Q195 ${y + bulge * 1.5} 302 ${y}`;

const tower =
  "M320 1400V150H338V118H356V90H376V66H424V90H444V118H462V150H480V1400" +
  "M400 66V8" +
  down(170, STREET, 334, 346, 454, 466) +
  across(320, 480, 150, 160, 300) +
  across(338, 462, 118) +
  across(356, 444, 90);

/** The staircase seen through the tall window of the tower. */
const stairs = range(15)
  .map((i) => {
    const y = 320 + i * 55;
    return i % 2 ? `M428 ${y}L372 ${y + 55}` : `M372 ${y}L428 ${y + 55}`;
  })
  .join("");

const sunrays = range(9)
  .map((i) => {
    const angle = Math.PI + (i / 8) * Math.PI;
    const point = (r: number) => `${round(400 + r * Math.cos(angle))} ${round(285 + r * Math.sin(angle))}`;
    return `M${point(22)}L${point(i % 2 ? 58 : 84)}`;
  })
  .join("");

const doorRays = range(7)
  .map((i) => {
    const angle = Math.PI + ((i + 1) / 8) * Math.PI;
    const point = (r: number) => `${round(400 + r * Math.cos(angle))} ${round(1290 + r * Math.sin(angle))}`;
    return `M${point(14)}L${point(50)}`;
  })
  .join("");

const neighbours =
  "M-420 1400V1010H-330V960H-270V1400M-270 1080H-170V1400M-170 1160H-120V1120H-20V1400M-20 1210H60V1400" +
  "M740 1400V1180H820V1400M820 1100H880V1060H940V1100H980V1400M980 1000H1090V1400M1090 1130H1220V1400" +
  across(-400, -290, 1050, 1100, 1150, 1200, 1250, 1300, 1350) +
  across(1000, 1070, 1040, 1090, 1140, 1190, 1240, 1290, 1340);

const street = [0, 10, 26, 48, 78, 118, 168].map((y) => across(-420, 1220, STREET + y)).join("");

/** What stands in the window of each floor, from the top: lounge, pictures, machines, bookshelves, shop. */
const interiors = [
  "M150 142V112Q150 104 158 104H214Q222 104 222 112V142M150 122H222M250 142V84M236 84H264L258 66H242Z",
  "M142 70H188V118H142ZM204 82H234V112H204ZM250 66H280V124H250Z",
  `${circle(166, 104, 22)}${circle(166, 104, 10)}M188 104H224V76H282M224 104V136H282M240 66V88M262 66V88${circle(252, 136, 9)}`,
  "M142 70H282M142 94H282M142 118H282M154 70V92M162 70V92M172 74V92M206 94V116M214 94V116M222 98V116M250 70V92M258 70V92M160 120V141M168 120V141M264 120V141",
  "M142 72H282M142 72V170M282 72V170M212 72V170M142 126H282",
];

function Wing() {
  return (
    <g id="wing">
      <path d={`M120 ${ROOF}Q90 ${ROOF} 90 ${ROOF + 30}V${STREET}${down(ROOF + 20, STREET, 96, 106, 122)}`} />
      {interiors.map((interior, i) => (
        <g key={i} transform={`translate(0 ${ROOF + i * FLOOR})`}>
          <path d="M320 22H84Q72 22 72 30T84 38H320M320 30H72" />
          <path className="glow" d="M130 176V76Q130 56 150 56H296V176Z" />
          <path className="lit" d={`M130 176V76Q130 56 150 56H296V176Z${interior}`} />
          {i < 4 ? (
            <>
              <path className="solid" d="M88 158Q195 188 302 158V200Q195 230 88 200Z" stroke="none" />
              <path d={curve(158) + curve(164) + curve(200) + curve(206) + balusters} />
            </>
          ) : (
            <path d={across(90, 320, 190, 200, 210)} />
          )}
        </g>
      ))}
    </g>
  );
}

export function Building() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="lamplight" width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" className="fill-lit-window" opacity=".1" />
          <circle cx="3.5" cy="3.5" r="1" className="fill-lit-window" opacity=".55" />
        </pattern>

        <g id="building" className="scan">
          <path className="far" d={neighbours} />
          <path className="sea" d={street} />

          <Wing />
          <use href="#wing" transform="matrix(-1 0 0 1 800 0)" />

          {/* Roof terrace: railing, water tank, string lights and a pergola. */}
          <path d={across(90, 320, 262, 272, 300) + across(480, 710, 262, 272, 300) + down(262, 300, ...range(12).map((i) => 90 + i * 20), ...range(12).map((i) => 490 + i * 20))} />
          <path d={`M136 250V176Q136 168 144 168H224Q232 168 232 176V250Z${across(136, 232, 190, 212, 234)}${down(250, 262, 146, 222)}M170 168V156H198V168`} />
          <path d={`${down(178, 262, 560, 690)}${across(546, 704, 170, 178)}${down(160, 170, ...range(8).map((i) => 552 + i * 21))}M600 262V236H650V262M592 236H658`} />
          <path className="lit" strokeWidth="4" strokeDasharray="0 15" d="M480 172Q520 214 560 180M320 176Q276 212 232 178M560 184Q625 236 690 184" />

          <path className="solid" stroke="none" d="M320 1400V150H338V118H356V90H376V66H424V90H444V118H462V150H480V1400Z" />
          <path d={tower} />
          <path className="lit" d={sunrays + circle(400, 8, 3)} />
          <path className="glow" d="M364 320H436V1145H364Z" />
          <path className="lit" d={`M364 320H436V1145H364Z${stairs}${across(364, 436, ...range(14).map((i) => 375 + i * 55))}`} />

          {/* Street door. */}
          <path d="M300 1214Q300 1204 310 1204H490Q500 1204 500 1214T490 1224H310Q300 1224 300 1214M330 1408H470M318 1417H482" />
          <path className="doorway" d="M345 1400V1290Q345 1236 400 1236T455 1290V1400Z" />
          <path className="door" d={`M345 1400V1290Q345 1236 400 1236T455 1290V1400M345 1290H455M400 1290V1400${doorRays}${circle(392, 1348, 2)}${circle(408, 1348, 2)}`} />
          <path className="door" opacity=".7" d="M350 1424L300 1500M372 1424L346 1520M400 1424V1528M428 1424L454 1520M450 1424L500 1500" />
        </g>
      </defs>
    </svg>
  );
}

/** Part of the building. `view` is x, y, width and height. `fit` follows the SVG preserveAspectRatio attribute. */
export function Scene({
  view,
  fit = "xMidYMid slice",
  floors,
  className,
}: {
  view: string;
  fit?: string;
  floors?: readonly LayerId[];
  className?: string;
}) {
  return (
    <svg viewBox={view} preserveAspectRatio={fit} className={className} aria-hidden="true" focusable="false">
      <use href="#building" />
      {floors?.map((id, i) => {
        const y = ROOF + i * FLOOR;
        return (
          <path
            key={id}
            className={`floor-light floor-${id}`}
            d={`M130 ${y + 156}V${y + 76}Q130 ${y + 56} 150 ${y + 56}H296V${y + 156}ZM670 ${y + 156}V${y + 76}Q670 ${y + 56} 650 ${y + 56}H504V${y + 156}Z`}
          />
        );
      })}
    </svg>
  );
}
