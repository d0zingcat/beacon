import { createWebpageExtractor } from '../../extract/webpage';
import { createSource } from '../factory';
import type { RawItem } from '../types';

const BLOG_URL = 'https://dev.meta.ai/resources/blog';
const RECENT_POST_LIMIT = 12;
const ARTICLE_PATH_RE = /^\/resources\/blog\/([a-z0-9-]+)$/;
const RSC_CHUNK_RE = /<script\b[^>]*>self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)<\/script>/g;

interface DeveloperPost {
	collection?: string;
	portal_href?: string;
	title?: string;
	description?: string;
	creation_time?: number;
}

function findPosts(value: unknown): DeveloperPost[] {
	if (!value || typeof value !== 'object') return [];
	if ('posts' in value && Array.isArray(value.posts)) return value.posts;

	for (const child of Object.values(value)) {
		const posts = findPosts(child);
		if (posts.length) return posts;
	}
	return [];
}

export function parseMetaAiDeveloperBlogHtml(html: string): RawItem[] {
	// The rendered cards omit dates. The server embeds the full, dated blog
	// list in the React payload, which can span multiple inline scripts.
	const payload = Array.from(html.matchAll(RSC_CHUNK_RE), ([, chunk]) => JSON.parse(chunk) as string).join('');
	const items = new Map<string, RawItem>();

	for (const row of payload.split('\n')) {
		if (!row.includes('"posts":[')) continue;
		const json = row.slice(row.indexOf(':') + 1);
		if (!json.startsWith('[') && !json.startsWith('{')) continue;

		for (const post of findPosts(JSON.parse(json))) {
			if (post?.collection !== 'blog') continue;
			const slug = post.portal_href?.match(ARTICLE_PATH_RE)?.[1];
			const title = post.title?.trim();
			const publishedAt = new Date((post.creation_time ?? NaN) * 1000);
			if (!slug || !title || !Number.isFinite(publishedAt.getTime()) || items.has(slug)) continue;

			items.set(slug, {
				externalId: slug,
				url: `${BLOG_URL}/${slug}`,
				title,
				summary: post.description?.trim() || undefined,
				publishedAt: publishedAt.toISOString(),
			});
		}
	}

	if (items.size === 0) throw new Error('Meta AI Developer Blog returned no dated posts');

	// Keep hourly crawls bounded as the upstream archive grows.
	return [...items.values()]
		.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
		.slice(0, RECENT_POST_LIMIT);
}

createSource(
	{
		id: 'meta-ai-developer-blog',
		name: 'Meta AI Developer Blog',
		mode: 'append',
	},
	createWebpageExtractor({
		url: BLOG_URL,
		headers: {
			'user-agent': 'beacon/1.0 (+https://github.com/d0zingcat/beacon)',
			accept: 'text/html,application/xhtml+xml',
		},
		parse: parseMetaAiDeveloperBlogHtml,
	}),
);
