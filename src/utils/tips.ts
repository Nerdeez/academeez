import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';

export type Tip = {
	title: string;
	description: string;
	/** Path segment after `/tips/` (no locale prefix). */
	slug: string;
	featured: boolean;
	publishDate: Date;
	video?: CollectionEntry<'docs'>['data']['video'];
};

const tipsCache = new Map<string, Tip[]>();

function getLocalePrefix(locale: string): string {
	return locale === 'en' || !locale ? '' : `${locale}/`;
}

function isTipEntry(
	doc: CollectionEntry<'docs'>,
	localePrefix: string
): doc is CollectionEntry<'docs'> & {
	data: { title: string; description: string; publishDate: Date };
} {
	if (!doc.id.startsWith(`${localePrefix}tips/`)) {
		return false;
	}
	if (doc.id === `${localePrefix}tips/index.mdx`) {
		return false;
	}
	return doc.data.template !== 'splash';
}

function tipSlugFromId(id: string, localePrefix: string): string {
	const prefix = `${localePrefix}tips/`;
	const filename = id.slice(prefix.length);
	return filename.replace(/\.mdx$/, '');
}

/**
 * All published tips for a locale, newest first.
 */
export async function getTips(locale: string): Promise<Tip[]> {
	const cacheKey = locale || 'en';
	if (tipsCache.has(cacheKey)) {
		return tipsCache.get(cacheKey)!;
	}

	const localePrefix = getLocalePrefix(cacheKey);
	const allDocs = await getCollection('docs');

	const tips = allDocs
		.filter((doc) => isTipEntry(doc, localePrefix))
		.map((doc) => ({
			title: doc.data.title,
			description: doc.data.description,
			slug: tipSlugFromId(doc.id, localePrefix),
			featured: doc.data.featured === true,
			publishDate: doc.data.publishDate,
			video: doc.data.video,
		}))
		.sort((a, b) => b.publishDate.getTime() - a.publishDate.getTime());

	tipsCache.set(cacheKey, tips);
	return tips;
}

function utcDayIndex(): number {
	const now = new Date();
	return Math.floor(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000
	);
}

/**
 * Tip shown as "tip of the day" on the homepage (PR2).
 * Uses `featured: true` when set; otherwise rotates by UTC calendar day.
 */
export async function getTipOfTheDay(locale: string): Promise<Tip | null> {
	const tips = await getTips(locale);
	if (tips.length === 0) {
		return null;
	}

	const featured = tips.filter((tip) => tip.featured);
	if (featured.length > 0) {
		return featured[0];
	}

	const rotationOrder = [...tips].sort((a, b) => {
		const byDate = a.publishDate.getTime() - b.publishDate.getTime();
		if (byDate !== 0) {
			return byDate;
		}
		return a.slug.localeCompare(b.slug);
	});

	return rotationOrder[utcDayIndex() % rotationOrder.length] ?? null;
}
