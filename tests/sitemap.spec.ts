/**
 * Test the sitemap
 *
 * Created September 1st, 2025
 * @author ywarezk
 * @license MIT
 */

import { test, expect } from './fixtures/coverage';

test.describe('sitemap', () => {
	test('sitemap-index has 2 sitemaps and includes /sitemap-video.xml', async ({
		request,
		baseURL,
	}) => {
		const res = await request.get('/sitemap-index.xml');
		if (res.status() === 404 && baseURL?.includes('localhost')) {
			test.skip(
				true,
				'sitemap-index.xml is generated at build time; run e2e with BASE_URL pointing at a preview deploy'
			);
		}
		expect(res.ok(), `Non-OK status: ${res.status()}`).toBeTruthy();

		const xml = await res.text();

		// Extract all <loc>...</loc> values (sitemaps should be absolute URLs)
		const locs = Array.from(xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)).map((m) => m[1]);

		// Assert exactly 2 sitemap entries
		expect(locs.length, `Found locs: ${JSON.stringify(locs, null, 2)}`).toBe(2);

		// Check one of them ends with /sitemap-video.xml (support absolute/relative)
		const hasVideo = locs.some((u) => {
			try {
				const url = new URL(u, baseURL ?? 'http://localhost');
				return url.pathname.endsWith('/sitemap-video.xml');
			} catch {
				return u.includes('/sitemap-video.xml');
			}
		});

		expect(hasVideo).toBe(true);
	});

	test('video sitemap pairs each page with a YouTube embed URL', async ({ request, page }) => {
		const response = await request.get('/sitemap-video.xml');
		expect(response.ok()).toBe(true);

		const entries = await page.evaluate(
			(xml) => {
				const doc = new DOMParser().parseFromString(xml, 'application/xml');
				const videoNS = 'http://www.google.com/schemas/sitemap-video/1.1';
				return Array.from(doc.getElementsByTagName('url'), (url) => ({
					loc: url.querySelector('loc')?.textContent?.trim(),
					player: url.getElementsByTagNameNS(videoNS, 'player_loc')[0]?.textContent?.trim(),
				}));
			},
			await response.text()
		);

		for (const { loc, player } of entries) {
			expect(loc).toMatch(/^https:\/\/www\.academeez\.com\//);
			expect(player, loc).toMatch(/^https:\/\/www\.youtube\.com\/embed\/[\w-]{11}$/);
		}

		// Keep both a regular video and a Short in the sitemap.
		expect(entries).toContainEqual({
			loc: 'https://www.academeez.com/courses/terraform/setup-with-mise',
			player: 'https://www.youtube.com/embed/my_t3v0agOQ',
		});
		expect(entries).toContainEqual({
			loc: 'https://www.academeez.com/courses/git/stash',
			player: 'https://www.youtube.com/embed/XXVhwQ171Vo',
		});
	});
});
