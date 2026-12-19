export interface CourseLesson {
	title: string;
	slug: string;
	durationSeconds?: number;
	videoId?: string;
	posterUrl?: string;
}

export interface Course {
	title: string;
	slug: string;
	description?: string;
	icon?: string;
	locale: string;
	lessons?: CourseLesson[];
}

/** Serialized course row for homepage and /courses catalog cards. */
export interface CourseCardData {
	slug: string;
	title: string;
	description?: string;
	iconSrc: string;
	courseHref: string;
	lessonCount: number;
	totalDurationSeconds: number;
	teaserLessons: Array<{
		title: string;
		href: string;
		durationSeconds?: number;
		videoId?: string;
		posterUrl?: string;
	}>;
	defaultPreview: {
		posterUrl: string;
		videoId?: string;
	};
}
