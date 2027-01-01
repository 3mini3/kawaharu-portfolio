import { getCollection } from "astro:content";

export async function listPosts() {
  const posts = await getCollection("posts", ({ data }) => !data.draft);
  const paths = new Set<string>();
  return posts
    .sort((a,b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id))
    .map(entry => {
      const { title, cardTitle, permalink, icon, subtitle, description } = entry.data;
      const slug = permalink ?? entry.id;
      if (paths.has(slug) || slug === "index.xml" || slug === "index.html")
        throw new Error("記事URLの重複または予約名: " + slug);
      paths.add(slug);
      return { entry, slug, href: "/posts/" + slug + "/", title: cardTitle ?? title,
        icon, subtitle, description };
    });
}
