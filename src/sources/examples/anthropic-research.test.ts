import { expect, it } from 'vitest';
import { parseAnthropicResearch } from './anthropic-research';

it('combines featured research and dated list entries by slug', () => {
	expect(parseAnthropicResearch(`
		<a href="/research/test"><h3>AI &amp; work</h3><p>Overview</p></a>
		<a class="row" href="/research/test?ref=list"><time>Dec 21, 2026</time><span class="row__title">AI &amp; work</span></a>
		<a href="/news/test"><h2>News</h2></a>
	`)).toEqual([{
		externalId: 'test',
		title: 'AI & work',
		url: 'https://www.anthropic.com/research/test',
		summary: 'Overview',
		publishedAt: '2026-12-21T00:00:00.000Z',
	}]);
});
