import { describe, expect, it } from 'vitest';
import { parseMetaAiResearchHtml } from './meta-ai-research';

describe('parseMetaAiResearchHtml', () => {
	it('deduplicates featured stories and uses the public link even when its slug differs from the article ID', () => {
		const featured = `
			<article data-observability-article-id="model-id">
				<a href="/blog/model-release/">Featured</a>
				<a href="/blog/model-release/?ref=homepage">
					<time dateTime="2026-10-12">October 12, 2026</time>
					<h2>Model&nbsp;<em>research</em> &amp; updates</h2>
				</a>
			</article>`;
		const newer = `
			<article data-observability-article-id="newer">
				<a href="https://research.meta.ai/blog/newer?ref=homepage">
					<time dateTime="2026-12-08">December 8, 2026</time>
					<h3>Newer story</h3>
				</a>
			</article>`;

		expect(parseMetaAiResearchHtml(featured + newer + featured)).toEqual([
			{
				externalId: 'newer',
				url: 'https://research.meta.ai/blog/newer',
				title: 'Newer story',
				publishedAt: '2026-12-08T00:00:00.000Z',
			},
			{
				externalId: 'model-id',
				url: 'https://research.meta.ai/blog/model-release',
				title: 'Model research & updates',
				publishedAt: '2026-10-12T00:00:00.000Z',
			},
		]);
	});

	it('reports a missing research grid as a crawl failure', () => {
		expect(() => parseMetaAiResearchHtml('<main></main>')).toThrow('returned no dated stories');
	});
});
