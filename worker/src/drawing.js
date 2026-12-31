// Adapted from aindaco1/nob-hill-chile-drop, api/src/drawing.js.
// MIT License, Copyright (c) 2025 Alonso Indacochea. Full text in ../NOTICE.md.

// Rejection sampling avoids modulo bias in random ranks.
export function randomBelow(maximum, random = crypto.getRandomValues.bind(crypto)) {
  if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 0x100000000) throw new RangeError("Invalid random bound");
  const limit = Math.floor(0x100000000 / maximum) * maximum;
  const buffer = new Uint32Array(1);
  do { random(buffer); } while (buffer[0] >= limit);
  return buffer[0] % maximum;
}

// Fisher–Yates shuffle. Everyone gets a rank, so if a winner can't be reached
// the next rank is the alternate and nobody has to draw again.
export function rankEntries(ids, winners, random) {
  if (!Number.isInteger(winners) || winners < 1) throw new RangeError("Invalid number of winners");
  const shuffled = [...ids];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = randomBelow(i + 1, random);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.map((id, index) => ({ id, rank: index + 1, winner: index < winners }));
}
