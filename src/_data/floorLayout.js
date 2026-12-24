// Table layout for the Las Cruces Convention Center floor, traced from the
// February 27–28, 2027 show map (155 tables). Positions are in floor units,
// the pixels of the organizer's 2000×893 map image; the template turns them
// into percentages so the map scales with the page. Tables are drawn a little
// taller than on the image so their numbers stay readable.
// Which tables are taken lives in booking.json (CMS), not here.
// (The October 2026 layout, 141 tables, is in git history.)
const TABLE_W = 58;
const TABLE_H = 32;

const width = 2000;
const height = 893;

// Each run is a straight line of consecutively numbered tables, given by the
// center of its first table and the spacing between centers.
const runs = [
  // Back wall, either side of the blocked-off section
  { from: 134, to: 140, x: 1028, y: 52, dx: 64.2 },
  { from: 141, to: 146, x: 1605, y: 52, dx: 64.6 },
  // Main hall: three double-sided rows, back to front
  { from: 119, to: 133, x: 963, y: 156, dx: 64.3 },
  { from: 104, to: 118, x: 963, y: 231, dx: 64.3 },
  { from: 89, to: 103, x: 963, y: 344, dx: 64.3 },
  { from: 74, to: 88, x: 963, y: 419, dx: 64.3 },
  { from: 59, to: 73, x: 963, y: 538, dx: 64.3 },
  { from: 44, to: 58, x: 963, y: 612, dx: 64.3 },
  // Walkway to the entrance: one row on each side
  { from: 24, to: 43, x: 35, y: 727, dx: 64.32 },
  { from: 1, to: 23, x: 35, y: 876, dx: 64.32 },
];

const tables = [];
for (const run of runs) {
  for (let n = run.from; n <= run.to; n++) {
    const cx = run.x + (n - run.from) * run.dx;
    tables.push({ n, x: cx - TABLE_W / 2, y: run.y - TABLE_H / 2, w: TABLE_W, h: TABLE_H });
  }
}

// Right wall, 147 (back) to 155 (front), tables turned sideways. Wider than the
// printed boxes so the three-digit numbers fit inside.
const SIDE_W = 40;
for (let n = 147; n <= 155; n++) {
  const cy = 114.5 + (n - 147) * 64.25;
  tables.push({ n, x: 1963 - SIDE_W / 2, y: cy - TABLE_W / 2, w: SIDE_W, h: TABLE_W });
}

tables.sort((a, b) => a.n - b.n);

const landmarks = [
  // The show logo fills the corner of the floor plan that isn't hall, as on
  // the printed map. Decorative only.
  { image: "/img/brand/logo-pink.png", x: 137, y: 54, w: 480, h: 336 },
  { label: "Food / Bar", x: 748, y: 8, w: 140, h: 280 },
  { label: "Rest Area", x: 748, y: 302, w: 126, h: 385 },
  { label: "Not for sale", x: 1445, y: 13, w: 130, h: 52, muted: true },
  { label: "Walkway to entrance", x: 6, y: 745, w: 1478, h: 112, muted: true },
  { label: "Entrance", x: 1290, y: 677, w: 196, h: 32, entrance: true },
];

// Traffic-flow arrows, drawn as an SVG overlay in floor units. Each `path` is
// an SVG path ending at the arrowhead. They sit in the walkway band (y 745-857,
// between the two table rows) and, for the second one, in the clear strip
// above the walkway's right end, so they never cover a table number or the
// "Walkway to entrance" label. Straight arrow first, then the one that turns
// up into the Entrance.
const flow = [
  { path: "M 150 801 H 450" },
  { path: "M 960 801 H 1310 C 1365 801 1390 785 1390 745 V 726" },
];

export default {
  width,
  height,
  // The floor is wide and its tables small, so on phones the map keeps this
  // width and scrolls sideways rather than shrinking the numbers away.
  minWidth: "68rem",
  tables,
  landmarks,
  flow,
  pct: (v, total) => ((v / total) * 100).toFixed(3) + "%",
};
