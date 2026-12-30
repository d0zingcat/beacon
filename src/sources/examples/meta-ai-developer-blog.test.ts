import { describe, expect, it } from 'vitest';
import { parseMetaAiDeveloperBlogHtml } from './meta-ai-developer-blog';

function chunk(value: string): string {
	return `<script>self.__next_f.push(${JSON.stringify([1, value])})</script>`;
}

describe('parseMetaAiDeveloperBlogHtml', () => {
	it('joins split payloads and returns recent, unique, dated articles', () => {
		const posts = Array.from({ length: 13 }, (_, i) => ({
			collection: 'blog',
			portal_href: `/resources/blog/release-${i}`,
			title: `Release "${i}"`,
			description: 'Model update',
			creation_time: 1796601600 + i * 86400,
		}));
		const row = `33:${JSON.stringify(['$', 'div', null, { children: [['$', '$L11a', null, { posts: [...posts, posts[12]] }]] }])}\n`;
		const split = row.indexOf('creation_time') + 4;

		const items = parseMetaAiDeveloperBlogHtml(chunk(row.slice(0, split)) + chunk(row.slice(split)));

		expect(items).toHaveLength(12);
		expect(items.map((item) => new URL(item.url).pathname)).toEqual(
			posts.slice(1).reverse().map((post) => post.portal_href),
		);
		expect(items[0]).toEqual({
			externalId: 'release-12',
			url: 'https://dev.meta.ai/resources/blog/release-12',
			title: 'Release "12"',
			summary: 'Model update',
			publishedAt: new Date(posts[12].creation_time * 1000).toISOString(),
		});
	});

	it('reports missing article metadata as a crawl failure', () => {
		expect(() => parseMetaAiDeveloperBlogHtml('<html></html>')).toThrow('returned no dated posts');
	});
});
