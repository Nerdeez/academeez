/**
 * test academeez homepage
 *
 * Created August 17th, 2025
 * @author ywarezk
 * @license MIT
 */

import { test, expect } from './fixtures/coverage';

test.describe('homepage', () => {
	test('bug - image on LessonCard in locale', async ({ page }) => {
		await page.goto('/he');
		// All lesson thumbnails on the page
		const thumbs = page.getByTestId('lesson-thumbnail');
		const count = await thumbs.count();
		expect(count).toBeGreaterThan(0);
	});

	test('homepage hero shows brand and tip of the day', async ({ page }) => {
		await page.goto('/');

		await expect(
			page.getByRole('heading', { name: /expert free courses/i, level: 1 })
		).toBeVisible();
		await expect(page.getByRole('link', { name: /explore courses/i })).toHaveAttribute(
			'href',
			'/courses'
		);

		const tipKicker = page.getByRole('link', { name: /tip of the day/i });
		await expect(tipKicker).toBeVisible();
		await expect(tipKicker).toHaveAttribute('href', '/tips');

		await expect(
			page.getByRole('link', { name: /open source repository rulesets/i })
		).toBeVisible();
		await expect(page.locator('.home-hero-tip-video iframe')).toBeVisible();
	});

	test('footer links to tips index', async ({ page }) => {
		await page.goto('/');
		const tipsLink = page.getByRole('link', { name: /browse tips/i });
		await expect(tipsLink).toBeVisible();
		await tipsLink.click();
		await expect(page).toHaveURL(/\/tips$/);
		await expect(page.getByRole('heading', { name: /^Tips$/i })).toBeVisible();
	});

	test('open source project card links to vscode-code-highlight GitHub repo', async ({ page }) => {
		await page.goto('/');

		const projectLink = page.getByRole('link', { name: /vscode-code-highlight/i });
		await expect(projectLink).toBeVisible();

		const [response] = await Promise.all([
			page.waitForEvent('response', (res) =>
				res.url().startsWith('https://github.com/ywarezk/vscode-code-highlight')
			),
			projectLink.click(),
		]);

		expect(response.status()).toBeLessThan(400);
		expect(page.url()).toContain('https://github.com/ywarezk/vscode-code-highlight');
	});
});
