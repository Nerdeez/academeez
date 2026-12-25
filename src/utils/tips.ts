import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';

/** Extract a YouTube video ID from a watch, Shorts, or youtu.be URL. */
export function getYouTubeVideoId(videoUrl: string): string | undefined {
	try {
		const url = new URL(videoUrl);
		if (url.hostname === 'youtube.com' || url.hostname.endsWith('.youtube.com')) {
			if (url.pathname.startsWith('/shorts/')) {
				return url.pathname.split('/')[2] || undefined;
			}
			return url.searchParams.get('v') ?? undefined;
		}
		if (url.hostname === 'youtu.be') {
			const id = url.pathname.replace(/^\//, '').split('/')[0];
			return id || undefined;
		}
	} catch {
		return undefined;
	}
	return undefined;
}

export type Tip = {
	title: string;
	description: string;
	/** Path segment after `/tips/`. */
	slug: string;
	featured: boolean;
	publishDate: Date;
	video?: CollectionEntry<'docs'>['data']['video'];
};

let tipsCache: Tip[] | undefined;

function isTipEntry(doc: CollectionEntry<'docs'>): doc is CollectionEntry<'docs'> & {
	data: { title: string; description: string; publishDate: Date };
} {
	return doc.id.startsWith('tips/') && doc.data.template !== 'splash';
}

/** All published tips, newest first. */
export async function getTips(): Promise<Tip[]> {
	if (tipsCache) return tipsCache;

	const allDocs = await getCollection('docs');

	tipsCache = allDocs
		.filter(isTipEntry)
		.map((doc) => ({
			title: doc.data.title,
			description: doc.data.description,
			slug: doc.id.slice('tips/'.length),
			featured: doc.data.featured === true,
			publishDate: doc.data.publishDate,
			video: doc.data.video,
		}))
		.sort((a, b) => b.publishDate.getTime() - a.publishDate.getTime());

	return tipsCache;
}

function utcDayIndex(): number {
	const now = new Date();
	return Math.floor(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000
	);
}

function selectTipOfTheDay(tips: Tip[]): Tip {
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

	return rotationOrder[utcDayIndex() % rotationOrder.length]!;
}

function tipsWithPublishedVideo(tips: Tip[]): Tip[] {
	return tips.filter((tip) => {
		const videoUrl = tip.video?.videoUrl;
		return Boolean(videoUrl && getYouTubeVideoId(videoUrl));
	});
}

const NO_TIPS_ERROR = 'No tips found in src/content/docs/tips/.';

const NO_HOMEPAGE_TIP_ERROR =
	'Homepage tip card requires at least one tip with video frontmatter (video.videoUrl).';

/**
 * Uses `featured: true` when set; otherwise rotates by UTC calendar day.
 */
export async function getTipOfTheDay(): Promise<Tip> {
	const tips = await getTips();
	if (tips.length === 0) {
		throw new Error(NO_TIPS_ERROR);
	}
	return selectTipOfTheDay(tips);
}

/**
 * Only tips that include `video.videoUrl` are eligible (draft tips without a video are skipped).
 */
export async function getHomepageTip(): Promise<Tip> {
	const eligible = tipsWithPublishedVideo(await getTips());
	if (!eligible.length) throw new Error(NO_HOMEPAGE_TIP_ERROR);
	return selectTipOfTheDay(eligible);
}
