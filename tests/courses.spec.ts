import type { Page } from '@playwright/test';
import { test, expect } from './fixtures/coverage';

function courseCard(page: Page, title: string) {
	return page.getByTestId('course-card').filter({
		has: page.getByRole('heading', { name: title, exact: true }),
	});
}

async function hydrateCard(page: Page, card: ReturnType<typeof courseCard>) {
	await card.scrollIntoViewIfNeeded();
	await expect(page.locator('astro-island').filter({ has: card })).not.toHaveAttribute('ssr');
}

test.describe('course cards', () => {
	test('each card shows logo, metadata, up to three lessons, and preview', async ({ page }) => {
		await page.goto('/courses');
		const angular = courseCard(page, 'Angular');
		await hydrateCard(page, angular);

		await expect(angular.getByRole('heading', { level: 3 })).toHaveCount(1);
		await expect(angular.locator('.course-card__main img[src]').first()).toBeVisible();
		await expect(angular.locator('.course-card__main header p')).toContainText(
			/\d+ lessons · .+ of video/
		);
		await expect(angular.locator('.course-card__main ol li').filter({ visible: true })).toHaveCount(
			3
		);
		await expect(angular.getByTestId('course-preview')).toBeVisible();
		await expect(angular.getByTestId('course-preview').locator('img')).toBeVisible();
		await expect(angular.getByTestId('course-preview-detail')).toBeVisible();
		await expect(angular.getByTestId('course-preview-detail')).toContainText(/Angular/);
		await expect(angular.getByTestId('course-start')).toBeVisible();
	});

	test('title link and start course navigate; view all expands lesson list in place', async ({
		page,
	}) => {
		await page.goto('/courses');
		const flux = courseCard(page, 'FluxCD');
		await hydrateCard(page, flux);

		await flux.getByRole('heading', { level: 3 }).getByRole('link').click();
		await expect(page).toHaveURL(/\/courses\/fluxcd\/?$/);
		await page.goto('/courses');
		await hydrateCard(page, flux);

		const lessonRows = flux.locator('.course-card__main ol li');
		await expect(lessonRows.filter({ visible: true })).toHaveCount(3);
		await expect(lessonRows).toHaveCount(4);
		await expect(flux.getByTestId('course-view-all-lessons')).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		await flux.getByTestId('course-view-all-lessons').click();
		await expect(page).toHaveURL(/\/courses\/?$/);
		await expect(lessonRows.filter({ visible: true })).toHaveCount(4);
		await expect(flux.getByTestId('course-view-all-lessons')).toHaveAttribute(
			'aria-expanded',
			'true'
		);

		await page.goto('/courses');
		const react = courseCard(page, 'React');
		await hydrateCard(page, react);
		await react.getByTestId('course-start').click();
		await expect(page).toHaveURL(/\/courses\/react\/component\/?$/);
	});

	test('video lessons show duration in the teaser list', async ({ page }) => {
		await page.goto('/courses');
		const react = courseCard(page, 'React');
		await hydrateCard(page, react);
		const componentRow = react.getByRole('link', { name: /React Component/ });
		await expect(componentRow).toBeVisible();
		await expect(componentRow).toContainText(/\d+\s*min/);
	});

	test('click play on the preview loads a muted embed', async ({ page }) => {
		await page.route('https://www.youtube.com/embed/**', (route) =>
			route.fulfill({ body: 'preview' })
		);
		await page.goto('/courses');
		const react = courseCard(page, 'React');
		await hydrateCard(page, react);
		const preview = react.getByTestId('course-preview');
		await expect(preview.locator('iframe')).toHaveCount(0);
		await preview.getByRole('button', { name: /Play preview: React/i }).click();
		await expect(preview.locator('iframe')).toHaveAttribute('src', /GB1GuPjHO64.*mute=1/);
		await preview.getByRole('button', { name: /Stop preview: React/i }).click();
		await expect(preview.locator('iframe')).toHaveCount(0);
	});

	test('only one course preview plays at a time', async ({ page }) => {
		await page.route('https://www.youtube.com/embed/**', (route) =>
			route.fulfill({ body: 'preview' })
		);
		await page.goto('/courses');
		const flux = courseCard(page, 'FluxCD');
		const react = courseCard(page, 'React');
		await hydrateCard(page, flux);
		await hydrateCard(page, react);

		await flux
			.getByTestId('course-preview')
			.getByRole('button', { name: /Play preview: FluxCD/i })
			.click();
		await expect(flux.getByTestId('course-preview').locator('iframe')).toHaveCount(1);

		await react
			.getByTestId('course-preview')
			.getByRole('button', { name: /Play preview: React/i })
			.click();
		await expect(react.getByTestId('course-preview').locator('iframe')).toHaveCount(1);
		await expect(flux.getByTestId('course-preview').locator('iframe')).toHaveCount(0);
	});
});

test('homepage and courses page share the same catalog', async ({ page }) => {
	await page.goto('/');
	const cards = page.getByTestId('course-card');
	await expect(cards.first()).toBeVisible();
	const titles = await cards.getByRole('heading', { level: 3 }).allTextContents();
	await page.goto('/courses');
	await hydrateCard(page, cards.first());
	await expect(cards.getByRole('heading', { level: 3 })).toHaveText(titles);
	const git = cards.filter({ has: page.getByRole('heading', { name: 'Git', exact: true }) });
	await expect(git.locator('a[href^="/courses/github/"]')).toHaveCount(0);
	const node = cards.filter({ has: page.getByRole('heading', { name: 'Node.js', exact: true }) });
	await hydrateCard(page, node);
	await expect(node.getByTestId('course-view-all-lessons')).toHaveCount(0);
	await expect(node.getByTestId('course-start')).toHaveAttribute(
		'href',
		'/courses/nodejs/architecture/is-nodejs-single-threaded'
	);

	const react = cards.filter({ has: page.getByRole('heading', { name: 'React', exact: true }) });
	await hydrateCard(page, react);
	await expect(react.getByTestId('course-view-all-lessons')).toHaveAttribute(
		'aria-expanded',
		'false'
	);
	await expect(react.getByTestId('course-start')).toHaveAttribute(
		'href',
		'/courses/react/component'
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
	const detail = card.getByTestId('course-preview-detail');
	await expect(detail).toBeVisible();
	const description = detail.getByTestId('course-preview-description');
	const initialDetail = await description.textContent();
	await card.getByRole('link', { name: /React Component/ }).hover();
	await expect(preview.locator('img')).not.toHaveAttribute('src', initialPoster!);
	await expect(description).not.toHaveText(initialDetail!);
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
		const title = card.getByRole('heading', { level: 3 });
		expect((await preview.boundingBox())!.y).toBeLessThan((await title.boundingBox())!.y);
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
