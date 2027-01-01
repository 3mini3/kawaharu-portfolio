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

const works = defineCollection({
  loader: glob({ base: "./src/content/works", pattern: "*.md" }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    year: z.number().int(),
    medium: z.string().trim().min(1),
    cover: z.string().min(1),
    icon: z.string().default("/paw.png"),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, works };
