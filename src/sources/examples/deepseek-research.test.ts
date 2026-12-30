import { expect, it } from 'vitest';
import { parseDeepSeekResearch } from './deepseek-research';
import { parseNewsIndexHtml } from './deepseek-news';
import { parseUpdatesHtml } from './deepseek-updates';

it('combines blog cards and research links by date, ignoring footer links and duplicates', () => {
	const paper = '<a href="https://arxiv.org/abs/2606.19348"><span class="ds-research-date">2026 年 6 月 24 日</span><span class="ds-research-title">V4 &amp; Context</span></a>';
	const items = parseDeepSeekResearch(`
		<a href="/news/deepseek-v4-1-flash/"><span>2026 年 9 月 10 日</span><h2>Flash</h2></a>
		<a href="/news/v4-preview/"><span>2026 年 4 月 24 日</span><h3>Preview</h3></a>
		${paper}${paper}
		<a href="https://github.com/deepseek-ai/LPLB"><span>2025年11月1日</span><span class="ds-research-title">LPLB</span></a>
		<a href="/news/v4-preview/">V4</a>
	`);
	expect(items.map(item => item.title)).toEqual(['Flash', 'V4 & Context', 'Preview', 'LPLB']);
	expect(items[0].url).toBe('https://www.deepseek.com/news/deepseek-v4-1-flash/');
	expect(items[1].publishedAt).toBe('2026-06-24T00:00:00.000Z');
});

it('tracks the 1214 announcement and its model changelog entry', () => {
	const news = parseNewsIndexHtml('<a href="/zh-cn/news/news261214/">DeepSeek-V4.1-Flash-1214 发布 2026/12/14</a>');
	expect(news[0]?.externalId).toBe('news-261214');
	const changes = parseUpdatesHtml('<h2>时间: 2026-12-14</h2><h3 id="deepseek-v41-flash-1214-更新">DeepSeek-V4.1-Flash-1214 更新</h3><p>模型升级</p>');
	expect(changes[0]).toMatchObject({ publishedAt: '2026-12-14T00:00:00.000Z', summary: '模型升级' });
});
