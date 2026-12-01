// Table layout for the Las Cruces Convention Center floor, traced from the
// February 27–28, 2027 show map (155 tables). Positions are in floor units,
// the pixels of the organizer's 2000×849 map image; the template turns them
// into percentages so the map scales with the page. Tables are drawn a little
// taller than on the image so their numbers stay readable.
// Which tables are taken lives in booking.json (CMS), not here.
// (The October 2026 layout, 141 tables, is in git history.)
const TABLE_W = 58;
const TABLE_H = 32;

const width = 2000;
const height = 856;

// Each run is a straight line of consecutively numbered tables, given by the
// center of its first table and the spacing between centers.
const runs = [
  // Back wall, either side of the blocked-off section
  { from: 134, to: 140, x: 1028, y: 40, dx: 64.2 },
  { from: 141, to: 146, x: 1605, y: 40, dx: 64.6 },
  // Main hall: three double-sided rows, back to front
  { from: 119, to: 133, x: 963, y: 143, dx: 64.3 },
  { from: 104, to: 118, x: 963, y: 218, dx: 64.3 },
  { from: 89, to: 103, x: 963, y: 332, dx: 64.3 },
  { from: 74, to: 88, x: 963, y: 407, dx: 64.3 },
  { from: 59, to: 73, x: 963, y: 525, dx: 64.3 },
  { from: 44, to: 58, x: 963, y: 600, dx: 64.3 },
  // Walkway to the entrance: one row on each side
  { from: 24, to: 43, x: 35, y: 713, dx: 64.32 },
  { from: 1, to: 23, x: 35, y: 834, dx: 64.32 },
];

const tables = [];
for (const run of runs) {
  for (let n = run.from; n <= run.to; n++) {
    const cx = run.x + (n - run.from) * run.dx;
    tables.push({ n, x: cx - TABLE_W / 2, y: run.y - TABLE_H / 2, w: TABLE_W, h: TABLE_H });
  }
}

// Right wall, 147 (back) to 155 (front), tables turned sideways
for (let n = 147; n <= 155; n++) {
  const cy = 100 + (n - 147) * 65.25;
  tables.push({ n, x: 1963 - TABLE_H / 2, y: cy - TABLE_W / 2, w: TABLE_H, h: TABLE_W });
}

tables.sort((a, b) => a.n - b.n);

const landmarks = [
  // The show logo fills the corner of the floor plan that isn't hall, as on
  // the printed map. Decorative only.
  { image: "/img/brand/logo-winter.png", x: 70, y: 110, w: 600, h: 398 },
  { label: "Food / Bar", x: 748, y: 6, w: 140, h: 262 },
  { label: "Rest Area", x: 748, y: 282, w: 126, h: 396 },
  { label: "Not for sale", x: 1447, y: 6, w: 126, h: 48, muted: true },
  { label: "Walkway to entrance", x: 6, y: 740, w: 1478, h: 76, muted: true },
  { label: "Entrance", x: 1290, y: 662, w: 196, h: 34, entrance: true },
];

export default {
  width,
  height,
  // The floor is wide and its tables small, so on phones the map keeps this
  // width and scrolls sideways rather than shrinking the numbers away.
  minWidth: "72rem",
  tables,
  landmarks,
  pct: (v, total) => ((v / total) * 100).toFixed(3) + "%",
};
