import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { listPosts } from "../../posts";

export const GET: APIRoute = async ({ site }) => rss({
  site: site!,
  title: "kawaharu.dev",
  description: "かわはるの記事一覧",
  customData: "<language>ja</language>",
  items: (await listPosts()).map(({entry, href}) => ({
    title: entry.data.title,
    description: entry.data.description,
    pubDate: new Date(entry.data.date),
    link: href,
  })),
});
