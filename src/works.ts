import { getCollection } from "astro:content";

export async function listWorks() {
  const works = await getCollection("works", ({ data }) => !data.draft);
  return works.sort((a, b) =>
    Number(b.id === "kawaharu-dev") - Number(a.id === "kawaharu-dev") ||
    b.data.year - a.data.year || a.id.localeCompare(b.id)
  );
}
