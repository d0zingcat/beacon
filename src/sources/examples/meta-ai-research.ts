import { createWebpageExtractor } from '../../extract/webpage';
import { createSource } from '../factory';
import type { RawItem } from '../types';

const SITE_URL = 'https://research.meta.ai';
const ARTICLE_RE = /<article\b[^>]*\bdata-observability-article-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g;
const LINK_RE = /<a\b[^>]*\s+href="((?:https:\/\/research\.meta\.ai)?\/blog\/[a-z0-9-]+)\/?(?:[?#][^"]*)?"/i;
const TITLE_RE = /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i;
const DATE_RE = /<time\b[^>]*\sdatetime="(\d{4}-\d{2}-\d{2})"/i;

const ENTITIES: Record<string, string> = {
	amp: '&',
	apos: "'",
	gt: '>',
	lt: '<',
	nbsp: ' ',
	quot: '"',
};

function articleTitle(markup: string): string {
	return markup
		.replace(/<[^>]*>/g, '')
		.replace(/&(amp|apos|gt|lt|nbsp|quot|#\d+|#x[\da-f]+);/gi, (entity, key: string) => {
			const named = ENTITIES[key.toLowerCase()];
			if (named) return named;
			const codePoint = Number(key.slice(1).replace(/^x/i, '0x'));
			return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : entity;
		})
		.replace(/\s+/g, ' ')
		.trim();
}

export function parseMetaAiResearchHtml(html: string): RawItem[] {
	const items = new Map<string, RawItem>();

	// Featured stories also appear in the grid. Both use the same article ID.
	for (const [, externalId, card] of html.matchAll(ARTICLE_RE)) {
		const href = card.match(LINK_RE)?.[1];
		const heading = card.match(TITLE_RE)?.[1];
		const date = card.match(DATE_RE)?.[1];
		if (!href || !heading || !date || items.has(externalId)) continue;

		const title = articleTitle(heading);
		const publishedAt = new Date(`${date}T00:00:00.000Z`);
		if (!title || Number.isNaN(publishedAt.getTime())) continue;

		items.set(externalId, {
			externalId,
			url: new URL(href, SITE_URL).href,
			title,
			publishedAt: publishedAt.toISOString(),
		});
	}

	if (!items.size) throw new Error('Meta AI Research returned no dated stories');
	return [...items.values()].sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

createSource(
	{
		id: 'meta-ai-research',
		name: 'Meta AI Research',
		mode: 'append',
	},
	createWebpageExtractor({
		url: `${SITE_URL}/`,
		headers: {
			'user-agent': 'beacon/1.0 (+https://github.com/d0zingcat/beacon)',
			accept: 'text/html,application/xhtml+xml',
		},
		parse: parseMetaAiResearchHtml,
	}),
);
