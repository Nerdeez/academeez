import { getCollection } from 'astro:content';
import { getThumbnailBySlug } from '../components/utils';
import type { Course, CourseCardData, CourseLesson } from '../types/course';
import {
	getCourseCatalogEntry,
	getCourseDisplayTitle,
	getCourseIconName,
	getCourseIconSrc,
	sortCoursesByCatalog,
} from './course-catalog';
import { getYouTubeVideoId } from './tips';

const coursesCache = new Map<string, Course[]>();
type Docs = Awaited<ReturnType<typeof getCollection<'docs'>>>;

const TEASER_LESSON_COUNT = 3;

function localePrefixFor(locale: string): string {
	return locale === 'en' || !locale ? '' : `/${locale}`;
}

function youtubePoster(videoId: string): string {
	return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

function lessonMediaFromDoc(
	lessonDoc: Docs[number],
	contentLocale: string
): Pick<CourseLesson, 'durationSeconds' | 'videoId' | 'posterUrl'> {
	const videoUrl = lessonDoc.data.video?.videoUrl;
	const candidate = videoUrl ? getYouTubeVideoId(videoUrl) : undefined;
	const videoId = candidate && /^[\w-]{11}$/.test(candidate) ? candidate : undefined;
	const localeForThumb = contentLocale === 'en' ? '' : contentLocale;
	const builtThumb = getThumbnailBySlug(lessonDoc.id, localeForThumb)?.src;
	const posterUrl = builtThumb ?? (videoId ? youtubePoster(videoId) : undefined);

	return {
		durationSeconds: lessonDoc.data.video?.duration,
		videoId,
		posterUrl,
	};
}

function getCourseLessons(
	coursePrefix: string,
	allDocs: Docs,
	contentLocale: string
): CourseLesson[] {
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
			...lessonMediaFromDoc(lessonDoc, contentLocale),
		}));
}

function toCourseCard(course: Course, overview: Docs[number] | undefined): CourseCardData {
	const contentLocale = course.locale;
	const iconName = course.icon ?? getCourseIconName(course.slug, contentLocale);
	const iconSrc = getCourseIconSrc(iconName);
	const lessons = course.lessons ?? [];

	const totalDurationSeconds = lessons.reduce(
		(sum, lesson) => sum + (lesson.durationSeconds ?? 0),
		0
	);

	const overviewMedia = overview && lessonMediaFromDoc(overview, contentLocale);
	const firstVideoLesson = lessons.find((lesson) => lesson.videoId);
	const overviewPoster =
		overview && getThumbnailBySlug(overview.id, contentLocale === 'en' ? '' : contentLocale)?.src;
	const defaultPosterUrl =
		overviewPoster ??
		overviewMedia?.posterUrl ??
		firstVideoLesson?.posterUrl ??
		lessons.find((lesson) => lesson.posterUrl)?.posterUrl ??
		iconSrc;

	const teaserLessons = lessons.slice(0, TEASER_LESSON_COUNT).map((lesson) => ({
		title: lesson.title,
		href: `/${lesson.slug}`,
		durationSeconds: lesson.durationSeconds,
		videoId: lesson.videoId,
		posterUrl: lesson.posterUrl,
	}));

	return {
		slug: course.slug,
		title: course.title,
		description:
			course.description ?? getCourseCatalogEntry(course.slug, contentLocale)?.description,
		iconSrc,
		courseHref: overview ? `/${overview.id}` : `/${lessons[0].slug}`,
		lessonCount: lessons.length,
		totalDurationSeconds,
		teaserLessons,
		defaultPreview: {
			posterUrl: defaultPosterUrl,
			videoId: overviewMedia?.videoId ?? firstVideoLesson?.videoId,
		},
	};
}

/**
 * Get all courses for a given locale (header explore panel and legacy uses).
 */
export async function getCourses(locale: string): Promise<Course[]> {
	const cacheKey = locale || 'en';
	if (coursesCache.has(cacheKey)) {
		return coursesCache.get(cacheKey)!;
	}

	const contentLocale = cacheKey;
	const allDocs = await getCollection('docs');
	const localePrefix = localePrefixFor(contentLocale).slice(1);
	const prefix = localePrefix ? `${localePrefix}/courses/` : 'courses/';
	const courseIndexPages = allDocs.filter((doc) => {
		return (
			doc.id.startsWith(prefix) &&
			!doc.id.slice(prefix.length).includes('/') &&
			doc.data.template === 'doc'
		);
	});

	const coursesMap = new Map<string, Course>();

	for (const doc of courseIndexPages) {
		const match = doc.id.match(new RegExp(`^${prefix}([^/]+)`));
		if (match) {
			const slug = match[1];
			const key = `${contentLocale}-${slug}`;
			if (!coursesMap.has(key)) {
				const coursePrefix =
					contentLocale === 'en' ? `courses/${slug}` : `${contentLocale}/courses/${slug}`;
				const courseLessons = getCourseLessons(coursePrefix, allDocs, contentLocale);

				coursesMap.set(key, {
					title: getCourseDisplayTitle(slug, doc.data.title, contentLocale),
					slug,
					description: doc.data.description,
					icon: getCourseIconName(slug, contentLocale),
					locale: contentLocale,
					lessons: courseLessons,
				});
			}
		}
	}

	const courseDirectories = new Set<string>();
	for (const doc of allDocs) {
		const coursePattern = new RegExp(`^${prefix}([^/]+)`);
		if (coursePattern.test(doc.id) && doc.data.template === 'doc') {
			const match = doc.id.match(coursePattern);
			if (match) {
				const slug = match[1];
				const key = `${contentLocale}-${slug}`;
				if (!coursesMap.has(key)) {
					courseDirectories.add(slug);
				}
			}
		}
	}

	for (const slug of courseDirectories) {
		const key = `${contentLocale}-${slug}`;
		const coursePrefix =
			contentLocale === 'en' ? `courses/${slug}` : `${contentLocale}/courses/${slug}`;
		const courseLessons = getCourseLessons(coursePrefix, allDocs, contentLocale);

		if (courseLessons.length > 0) {
			const title = slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
			coursesMap.set(key, {
				title: getCourseDisplayTitle(slug, title, contentLocale),
				slug,
				icon: getCourseIconName(slug, contentLocale),
				locale: contentLocale,
				lessons: courseLessons,
			});
		}
	}

	const courses = sortCoursesByCatalog(Array.from(coursesMap.values()), contentLocale);
	coursesCache.set(cacheKey, courses);
	return courses;
}

/** Course catalog cards for splash pages (homepage and /courses). */
export async function getCourseCards(locale: string): Promise<CourseCardData[]> {
	const cacheKey = locale || 'en';
	const [courses, docs] = await Promise.all([getCourses(cacheKey), getCollection('docs')]);
	const byId = new Map(docs.map((doc) => [doc.id, doc]));
	const prefix = `${localePrefixFor(cacheKey)}/courses/`.slice(1);
	return courses.map((course) => toCourseCard(course, byId.get(`${prefix}${course.slug}`)));
}
