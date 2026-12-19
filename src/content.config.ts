import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One Markdown file per project in src/content/projects/.
// The file name becomes the URL: exercise-gaming.md -> /projects/exercise-gaming
// Folders in Pages/ are turned into files in src/content/projects/pages/ by scripts/pages.mjs (see astro.config.mjs).
const projects = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/projects',
    generateId: ({ entry }) => entry.replace(/^pages\//, '').replace(/\.md$/, ''),
  }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    draft: z.boolean().default(false),
    href: z.string().optional(), // link to a page of its own instead of /projects/<id>
    still: z.string().optional(), // image for the list when there is no heroVideo
    thumb: z.string().optional(), // list image only, when it should differ from the banner
    suite: z.string().optional(), // suite name with an icon in /public/images/icons, e.g. OpusGrade
    company: z.string(),
    role: z.string(),
    start: z.string(), // e.g. "2025-01"
    end: z.string().optional(), // leave out for a current role
    clients: z.array(z.string()).default([]),
    reference: z.object({
      name: z.string(),
      title: z.string(), // their role, shown after the name
      linkedin: z.string().url().optional(),
    }).optional(), // someone who supervised this work; contact details only on request
    stack: z.array(z.string()),
    youtube: z.string().optional(), // YouTube video ID only
    downloads: z.array(z.object({ label: z.string(), href: z.string() })).default([]), // installers in /public/downloads
    heroVideo: z.string().optional(), // muted loop in /public/video, used as the banner and hover preview
    gallery: z.array(z.string()).default([]),
    highlights: z.array(
      z.object({
        name: z.string(),
        role: z.string(),
        challenge: z.string(),
        solution: z.string(),
        impact: z.string(),
      }),
    ).default([]),
  }),
});

export const collections = { projects };
