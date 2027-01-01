import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const normalizeIsoDate = (value: unknown) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : value;

const normalizeInt = (value: unknown) =>
  typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value;

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string().trim().min(1),
    date: z.preprocess(normalizeIsoDate, z.iso.date()),
    description: z.string().trim().min(1),
    permalink: z.preprocess(
      emptyToUndefined,
      z.string().regex(/^[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*$/u).optional(),
    ),
    category: z.preprocess(emptyToUndefined, z.string().trim().default("ブログ")),
    icon: z.preprocess(emptyToUndefined, z.string().trim().default("/book.svg")),
    cardTitle: z.preprocess(emptyToUndefined, z.string().trim().optional()),
    subtitle: z.preprocess(emptyToUndefined, z.string().trim().optional()),
    draft: z.boolean().default(false),
  }),
});

const works = defineCollection({
  loader: glob({ base: "./src/content/works", pattern: "*.md" }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    year: z.preprocess(normalizeInt, z.number().int()),
    medium: z.string().trim().min(1),
    cover: z.string().trim().min(1),
    icon: z.preprocess(emptyToUndefined, z.string().trim().default("/paw.png")),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, works };
