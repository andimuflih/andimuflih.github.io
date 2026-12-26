import type { APIContext } from 'astro';
import { withBase } from '../lib/paths';

export function GET(context: APIContext) {
  const site = context.site ?? 'https://andimuflih.github.io';
  const sitemapUrl = new URL(withBase('/sitemap-index.xml'), site).href;
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
