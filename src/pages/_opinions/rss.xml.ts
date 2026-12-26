import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { profile, siteConfig } from '../../data/profile';
import { withBase } from '../../lib/paths';

export async function GET(context: APIContext) {
  const posts = await getCollection('opinions');
  const published = posts
    .filter((p) => !p.data.draft)
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());

  return rss({
    title: `${siteConfig.siteTitle} — Opinions`,
    description: `Essays and commentary by ${profile.fullName}.`,
    site: context.site ?? 'https://andimuflih.github.io',
    items: published.map((post) => ({
      title: post.data.title,
      pubDate: post.data.publishedAt,
      description: post.data.summary,
      link: withBase(`/opinions/${post.id}`),
    })),
    customData: '<language>en-us</language>',
  });
}
