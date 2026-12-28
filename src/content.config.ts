import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    /** One line for project lists. */
    tagline: z.string(),
    /** Headline number for project lists, and what it means. */
    metric: z.string(),
    metricNote: z.string(),
    group: z.enum(["ml", "research"]),
    /** Shown on the home page. */
    home: z.boolean().default(false),
    summary: z.string(),
    lede: z.string(),
    result: z.string(),
    date: z.coerce.date(),
    order: z.number(),
    /** False keeps the page but leaves it off the Work page and "Next project". */
    listed: z.boolean().default(true),
    featured: z.boolean().default(false),
    repo: z.string().url().optional(),
    role: z.string().optional(),
    period: z.string().optional(),
    stack: z.array(z.string()),
    draft: z.boolean().default(false),
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, writing };
