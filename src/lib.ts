import { getCollection } from "astro:content";

export async function projects() {
  const all = await getCollection("projects", (p) => !p.data.draft);
  return all.sort((a, b) => a.data.order - b.data.order);
}

export async function posts() {
  const all = await getCollection("writing", (p) => !p.data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const fmtDate = (d: Date) =>
  d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
