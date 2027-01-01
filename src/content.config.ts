import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string().trim().min(1),
    date: z.iso.date(),
    description: z.string().trim().min(1),
    permalink: z.string().regex(/^[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*$/u).optional(),
    category: z.string().default("ブログ"),
    icon: z.string().default("/book.svg"),
    cardTitle: z.string().optional(),
    subtitle: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
