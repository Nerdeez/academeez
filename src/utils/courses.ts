import { icons as logos } from '@iconify-json/logos';
import { getCollection } from 'astro:content';
import { getThumbnailBySlug } from '../components/utils';
import type { Course, CourseCardData, CourseLesson } from '../types/course';
import { getYouTubeVideoId } from './tips';

/** Display metadata and ordering for catalog cards (homepage and /courses). */
export type CourseCatalogEntry = {
	displayTitle?: string;
	description?: string;
	icon?: string;
	order: number;
};

const catalog: Record<string, CourseCatalogEntry> = {
	fluxcd: { displayTitle: 'FluxCD', order: 1 },
	terraform: { displayTitle: 'Terraform / OpenTofu', icon: 'terraform', order: 2 },
	angular: { order: 3 },
	git: { order: 4 },
	github: { order: 5 },
	react: { displayTitle: 'React', order: 6 },
	express: { order: 7 },
	nodejs: {
		displayTitle: 'Node.js',
		description: 'Explore how the Node.js runtime executes JavaScript and handles concurrent work.',
		order: 8,
	},
};

export function getCourseCatalogEntry(slug: string): CourseCatalogEntry | undefined {
	return catalog[slug];
}

export function sortCoursesByCatalog<T extends { slug: string }>(courses: T[]): T[] {
	return [...courses].sort((a, b) => {
		const orderA = getCourseCatalogEntry(a.slug)?.order ?? 100;
		const orderB = getCourseCatalogEntry(b.slug)?.order ?? 100;
		if (orderA !== orderB) {
			return orderA - orderB;
		}
		return a.slug.localeCompare(b.slug);
	});
}

function getCourseDisplayTitle(slug: string, fallbackTitle: string): string {
	return getCourseCatalogEntry(slug)?.displayTitle ?? fallbackTitle;
}

function getCourseIconName(slug: string): string {
	return getCourseCatalogEntry(slug)?.icon ?? slug;
}

const localIcons = new Set(['fluxcd', 'angular', 'react', 'git']);
const catalogLogos: Record<string, string> = {
	terraform: 'terraform-icon',
	github: 'github-icon',
	express: 'express',
	nodejs: 'nodejs-icon',
};

function getCourseIconSrc(name: string): string {
	if (localIcons.has(name)) return `/icons/${name}.svg`;
	const logo = logos.icons[catalogLogos[name]];
	if (!logo) return '/icons/folder.svg';
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${logo.width ?? logos.width ?? 16} ${logo.height ?? logos.height ?? 16}">${logo.body}</svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

let coursesCache: Course[] | undefined;

type Docs = Awaited<ReturnType<typeof getCollection<'docs'>>>;

function lessonDescription(description: string | undefined): string | undefined {
	if (!description?.trim()) return undefined;
	return description
		.replace(/<br\s*\/?>/gi, ' ')
		.replace(/<[^>]*>/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

function youtubePoster(videoId: string): string {
	return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

function lessonMediaFromDoc(
	lessonDoc: Docs[number]
): Pick<CourseLesson, 'durationSeconds' | 'videoId' | 'posterUrl'> {
	const videoUrl = lessonDoc.data.video?.videoUrl;
	const candidate = videoUrl ? getYouTubeVideoId(videoUrl) : undefined;
	const videoId = candidate && /^[\w-]{11}$/.test(candidate) ? candidate : undefined;
	const builtThumb = getThumbnailBySlug(lessonDoc.id)?.src;
	const posterUrl = builtThumb ?? (videoId ? youtubePoster(videoId) : undefined);

	return {
		durationSeconds: lessonDoc.data.video?.duration,
		videoId,
		posterUrl,
	};
}

function getCourseLessons(coursePrefix: string, allDocs: Docs): CourseLesson[] {
	return allDocs
		.filter((lessonDoc) => {
			return (
				lessonDoc.id.startsWith(`${coursePrefix}/`) &&
				lessonDoc.id !== `${coursePrefix}/index` &&
				lessonDoc.id !== `${coursePrefix}/index.mdx` &&
				lessonDoc.data.template === 'doc' &&
				lessonDoc.data.preview !== false
			);
		})
		.sort((a, b) => {
			return (
				(a.data.sidebar?.order ?? Number.MAX_SAFE_INTEGER) -
					(b.data.sidebar?.order ?? Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id)
			);
		})
		.map((lessonDoc) => ({
			title: lessonDoc.data.title,
			slug: lessonDoc.id,
			description: lessonDescription(lessonDoc.data.description),
			...lessonMediaFromDoc(lessonDoc),
		}));
}

function toCourseCard(course: Course, overview: Docs[number] | undefined): CourseCardData {
	const iconName = course.icon ?? getCourseIconName(course.slug);
	const iconSrc = getCourseIconSrc(iconName);
	const lessons = course.lessons ?? [];

	const totalDurationSeconds = lessons.reduce(
		(sum, lesson) => sum + (lesson.durationSeconds ?? 0),
		0
	);

	const overviewMedia = overview && lessonMediaFromDoc(overview);
	const firstVideoLesson = lessons.find((lesson) => lesson.videoId);
	const overviewPoster = overview && getThumbnailBySlug(overview.id)?.src;
	const defaultPosterUrl =
		overviewPoster ??
		overviewMedia?.posterUrl ??
		firstVideoLesson?.posterUrl ??
		lessons.find((lesson) => lesson.posterUrl)?.posterUrl ??
		iconSrc;

	const lessonItems = lessons.map((lesson) => ({
		title: lesson.title,
		href: `/${lesson.slug}`,
		description: lesson.description,
		durationSeconds: lesson.durationSeconds,
		videoId: lesson.videoId,
		posterUrl: lesson.posterUrl,
	}));

	const courseHref = overview
		? `/${overview.id}`
		: `/${lessons[0]?.slug ?? `courses/${course.slug}`}`;

	return {
		slug: course.slug,
		title: course.title,
		description: course.description ?? getCourseCatalogEntry(course.slug)?.description,
		iconSrc,
		courseHref,
		lessonCount: lessons.length,
		totalDurationSeconds,
		lessons: lessonItems,
		defaultPreview: {
			posterUrl: defaultPosterUrl,
			videoId: overviewMedia?.videoId ?? firstVideoLesson?.videoId,
		},
	};
}

/** Shared course navigation for the header and footer. */
export async function getCourses(): Promise<Course[]> {
	if (coursesCache) return coursesCache;

	const allDocs = await getCollection('docs');
	const prefix = 'courses/';
	const courseIndexPages = allDocs.filter((doc) => {
		return (
			doc.id.startsWith(prefix) &&
			!doc.id.slice(prefix.length).includes('/') &&
			doc.data.template === 'doc'
		);
	});

	const coursesMap = new Map<string, Course>();

	for (const doc of courseIndexPages) {
		const match = doc.id.match(/^courses\/([^/]+)/);
		if (!match) continue;
		const slug = match[1];
		if (coursesMap.has(slug)) continue;

		const courseLessons = getCourseLessons(`courses/${slug}`, allDocs);
		coursesMap.set(slug, {
			title: getCourseDisplayTitle(slug, doc.data.title),
			slug,
			description: doc.data.description,
			icon: getCourseIconName(slug),
			lessons: courseLessons,
		});
	}

	const courseDirectories = new Set<string>();
	for (const doc of allDocs) {
		const match = doc.id.match(/^courses\/([^/]+)/);
		if (match && doc.data.template === 'doc' && !coursesMap.has(match[1])) {
			courseDirectories.add(match[1]);
		}
	}

	for (const slug of courseDirectories) {
		const courseLessons = getCourseLessons(`courses/${slug}`, allDocs);
		if (courseLessons.length === 0) continue;

		const title = slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
		coursesMap.set(slug, {
			title: getCourseDisplayTitle(slug, title),
			slug,
			icon: getCourseIconName(slug),
			lessons: courseLessons,
		});
	}

	const courses = sortCoursesByCatalog(Array.from(coursesMap.values()));
	coursesCache = courses;
	return courses;
}

/** Course catalog cards for splash pages (homepage and /courses). */
export async function getCourseCards(): Promise<CourseCardData[]> {
	const [courses, docs] = await Promise.all([getCourses(), getCollection('docs')]);
	const byId = new Map(docs.map((doc) => [doc.id, doc]));
	return courses.map((course) => toCourseCard(course, byId.get(`courses/${course.slug}`)));
}
