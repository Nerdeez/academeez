import { getCollection } from 'astro:content';
import type { Course } from '../components/Header/CourseList';

let coursesCache: Course[] | undefined;

/**
 * Get all lessons for a course by filtering and sorting documents
 */
function getCourseLessons(
	coursePrefix: string,
	allDocs: Awaited<ReturnType<typeof getCollection<'docs'>>>
) {
	return allDocs
		.filter((lessonDoc) => {
			// Include lessons that start with the course prefix but exclude the index page itself
			return (
				lessonDoc.id.startsWith(`${coursePrefix}/`) &&
				lessonDoc.id !== `${coursePrefix}/index` &&
				lessonDoc.id !== `${coursePrefix}/index.mdx` &&
				lessonDoc.data.template === 'doc' &&
				lessonDoc.data.preview !== false
			);
		})
		.sort((a, b) => {
			return (a.data.sidebar?.order || 0) - (b.data.sidebar?.order || 0);
		})
		.map((lessonDoc) => ({
			title: lessonDoc.data.title,
			slug: lessonDoc.id,
		}));
}

/** Shared course navigation for the header and footer. */
export async function getCourses(): Promise<Course[]> {
	if (coursesCache) return coursesCache;

	const allDocs = await getCollection('docs');
	const courseDirectories = new Set<string>();
	for (const doc of allDocs) {
		const [section, slug] = doc.id.split('/');
		if (section === 'courses' && slug && doc.data.template === 'doc') courseDirectories.add(slug);
	}

	const courses: Course[] = [];
	for (const slug of courseDirectories) {
		const lessons = getCourseLessons(`courses/${slug}`, allDocs);
		if (!lessons.length) continue;
		const title = slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
		courses.push({ title, slug, lessons });
	}

	coursesCache = courses;
	return courses;
}
