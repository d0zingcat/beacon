import { createWebpageExtractor } from '../../extract/webpage';
import { createSource } from '../factory';
import type { RawItem } from '../types';

const INDEX_URL = 'https://www.deepseek.com/news/';

function plainText(html: string): string {
	return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
		.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&');
}

export function parseDeepSeekResearch(html: string): RawItem[] {
	const items = new Map<string, RawItem>();
	for (const [, href, body] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
		const blog = /^\/news\/[\w-]+\/?$/.test(href);
		const heading = blog
			? body.match(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/)
			: body.match(/<span class="ds-research-title"[^>]*>([\s\S]*?)<\/span>/);
		const date = body.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
		if (!heading || !date || (!blog && !href.startsWith('https://'))) continue;

		const title = plainText(heading[1]);
		const day = `${date[1]}-${date[2].padStart(2, '0')}-${date[3].padStart(2, '0')}`;
		const published = new Date(`${day}T00:00:00Z`);
		if (!title || Number.isNaN(published.getTime()) || !published.toISOString().startsWith(day)) continue;

		const url = new URL(href, INDEX_URL).href;
		const externalId = url.replace(/\/$/, '');
		items.set(externalId, { externalId, url, title, publishedAt: published.toISOString() });
	}
	return [...items.values()].sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!));
}

createSource(
	{ id: 'deepseek-research', name: 'DeepSeek Blog & Research', mode: 'append' },
	createWebpageExtractor({ url: INDEX_URL, parse: parseDeepSeekResearch }),
);
