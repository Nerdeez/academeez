import { test, expect } from './fixtures/coverage';

test('homepage and courses page share the same catalog', async ({ page }) => {
	await page.goto('/');
	const cards = page.getByTestId('course-card');
	await expect(cards.first()).toBeVisible();
	const titles = await cards.getByRole('heading', { level: 3 }).allTextContents();
	await page.goto('/courses');
	await expect(cards.getByRole('heading', { level: 3 })).toHaveText(titles);
	const git = cards.filter({ has: page.getByRole('heading', { name: 'Git', exact: true }) });
	await expect(git.locator('a[href^="/courses/github/"]')).toHaveCount(0);
	const node = cards.filter({ has: page.getByRole('heading', { name: 'Node.js', exact: true }) });
	await expect(node.getByRole('link', { name: 'Start course' })).toHaveAttribute(
		'href',
		'/courses/nodejs/architecture/is-nodejs-single-threaded'
	);
});

test('hover shows the lesson poster before loading its muted player', async ({ page }) => {
	await page.route('https://www.youtube.com/embed/**', (route) =>
		route.fulfill({ body: 'preview' })
	);
	await page.goto('/courses');
	const card = page.getByTestId('course-card').filter({
		has: page.getByRole('heading', { name: 'React', exact: true }),
	});
	await card.scrollIntoViewIfNeeded();
	await expect(page.locator('astro-island').filter({ has: card })).not.toHaveAttribute('ssr');
	const preview = card.getByTestId('course-preview');
	await expect(preview.locator('iframe')).toHaveCount(0);
	const initialPoster = await preview.locator('img').getAttribute('src');
	await page.clock.install();
	await card.getByRole('link', { name: /React Component/ }).hover();
	await expect(preview.locator('img')).not.toHaveAttribute('src', initialPoster!);
	await expect(preview.locator('iframe')).toHaveCount(0);
	await page.clock.fastForward(500);
	await expect(preview.locator('iframe')).toHaveAttribute('src', /n1a9okB6nkw.*mute=1/);
	await page.getByRole('heading', { level: 1 }).hover();
	await expect(preview.locator('iframe')).toHaveCount(0);
});

test.describe('touch catalog', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 800 } });

	test('stacks preview above the content and keeps lesson links navigable', async ({ page }) => {
		await page.route('https://www.youtube.com/embed/**', (route) =>
			route.fulfill({ body: 'preview' })
		);
		await page.goto('/courses');
		const card = page.getByTestId('course-card').first();
		const preview = card.getByTestId('course-preview');
		await card.scrollIntoViewIfNeeded();
		await expect(page.locator('astro-island').filter({ has: card })).not.toHaveAttribute('ssr');
		const heading = card.getByRole('heading');
		expect((await preview.boundingBox())!.y).toBeLessThan((await heading.boundingBox())!.y);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			360
		);
		await card.getByRole('button', { name: /Preview: Installing Flux with flux-cli/ }).tap();
		await expect(preview.locator('iframe')).toHaveCount(0);
		await preview
			.getByRole('button', { name: /Play preview: Installing Flux with flux-cli/ })
			.tap();
		await expect(preview.locator('iframe')).toHaveAttribute('src', /vp-oFksFoZs/);
		await preview.getByRole('button', { name: /Stop preview/ }).tap();
		await card.getByRole('link', { name: /Installing Flux with flux-cli/ }).tap();
		await expect(page).toHaveURL(/\/courses\/fluxcd\/installation\/?$/);
	});
});
