import { readFileSync } from "node:fs";

// One entry when the show desk is connected, none otherwise. giveaway.njk
// paginates over this, so the page isn't built while the desk is off.
export default () => {
  const { deskEndpoint } = JSON.parse(readFileSync(new URL("./booking.json", import.meta.url), "utf8"));
  return /^https:\/\//i.test(String(deskEndpoint || "").trim()) ? [deskEndpoint] : [];
};
