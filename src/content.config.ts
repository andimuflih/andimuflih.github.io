import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const publications = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/publications' }),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()).default([]),
    year: z.number().int().min(1900).max(2100),
    type: z.enum([
      'journal-article',
      'conference-paper',
      'book',
      'chapter',
      'preprint',
      'thesis',
      'other',
    ]),
    venue: z.string().default(''),
    volume: z.string().optional(),
    issue: z.string().optional(),
    pages: z.string().optional(),
    publisher: z.string().optional(),
    doi: z.string().optional(),
    url: z.string().url().optional(),
    pdfUrl: z.string().url().optional(),
    citedBy: z.number().int().nonnegative().optional(),
    topics: z.array(z.string()).default([]),
    abstract: z.string().optional(),
    takeaways: z.array(z.string()).optional(),
    bibtex: z.string().optional(),
    featured: z.boolean().optional(),
    lockAuthors: z.boolean().optional(),
    sources: z.array(z.string()).default([]),
  }),
});

const courseMaterialKind = z.enum([
  'syllabus',
  'slides',
  'pdf',
  'video',
  'repo',
  'dataset',
  'lms',
  'link',
]);

const courseMaterialObject = z.object({
  group: z.string(),
  title: z.string(),
  kind: courseMaterialKind.default('link'),
  url: z.string().url(),
  note: z.string().optional(),
});

type CourseMaterial = z.infer<typeof courseMaterialObject>;

function normalizeMaterialUrl(url: string): CourseMaterial {
  let title = 'Course Materials';
  let kind: CourseMaterial['kind'] = 'link';

  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes('drive.google.com') || host.includes('docs.google.com')) {
      title = 'Course Materials (Google Drive)';
    } else if (
      host.includes('onedrive.live.com') ||
      host.includes('1drv.ms') ||
      host.includes('sharepoint.com')
    ) {
      title = 'Course Materials (OneDrive)';
    } else if (host.includes('youtube.com') || host.includes('youtu.be')) {
      title = 'Course Video (YouTube)';
      kind = 'video';
    } else if (host.includes('github.com')) {
      title = 'Course Repository (GitHub)';
      kind = 'repo';
    }
  } catch {
    // Already validated by z.string().url()
  }

  return {
    group: 'Course Materials',
    title,
    kind,
    url,
    note: undefined,
  };
}

const courseMaterial = z.union([
  courseMaterialObject,
  z.string().trim().url().transform(normalizeMaterialUrl),
]);

const courses = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/courses' }),
  schema: z.object({
    code: z.string().optional(),
    title: z.string(),
    level: z.string().default('Undergraduate (D4)'),
    semester: z.string(),
    credits: z.number().int().positive(),
    summary: z.string(),
    status: z.enum(['active', 'archive', 'draft']).default('active'),
    order: z.number().int().default(100),
    outcomes: z.array(z.string()).default([]),
    materials: z.array(courseMaterial).default([]),
  }),
});

const opinions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/opinions' }),
  schema: z.object({
    title: z.string(),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    summary: z.string(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { publications, courses, opinions };
