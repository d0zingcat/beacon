import { createWebpageExtractor } from '../../extract/webpage';
import { createSource } from '../factory';
import type { RawItem } from '../types';
import { stripHtml } from './anthropic-blog';

const researchUrl = 'https://www.anthropic.com/research';

export function parseAnthropicResearch(html: string): RawItem[] {
	const items = new Map<string, RawItem>();
	for (const [block, href] of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"[^>]*>[\s\S]*?<\/a>/gi)) {
		const slug = href.match(/^(?:https:\/\/www\.anthropic\.com)?\/research\/([a-z0-9-]+)\/?(?:[?#].*)?$/i)?.[1];
		if (!slug) continue;

		const heading = block.match(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i)
			?? block.match(/<span class="[^"]*__title[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
		const title = heading && stripHtml(heading[1]).trim();
		if (!title) continue;

		const date = block.match(/datetime="([^"]+)"/i)?.[1]
			?? stripHtml(block).match(/[A-Z][a-z]{2,8} \d{1,2}, \d{4}/)?.[0];
		const timestamp = Date.parse(date?.includes(',') ? date + ' UTC' : date ?? '');
		const body = block.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1];
		const existing = items.get(slug);
		items.set(slug, {
			externalId: slug,
			url: `${researchUrl}/${slug}`,
			title,
			publishedAt: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : existing?.publishedAt,
			summary: existing?.summary ?? (body ? stripHtml(body).trim() : undefined),
		});
	}
	return [...items.values()];
}

createSource(
	{ id: 'anthropic-research', name: 'Anthropic Research', mode: 'append' },
	createWebpageExtractor({ url: researchUrl, parse: parseAnthropicResearch }),
);
