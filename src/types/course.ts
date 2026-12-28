export interface CourseLesson {
	title: string;
	slug: string;
	description?: string;
	durationSeconds?: number;
	videoId?: string;
	posterUrl?: string;
}

export interface Course {
	title: string;
	slug: string;
	description?: string;
	icon?: string;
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
	lessons: Array<{
		title: string;
		href: string;
		description?: string;
		durationSeconds?: number;
		videoId?: string;
		posterUrl?: string;
	}>;
	defaultPreview: {
		posterUrl: string;
		videoId?: string;
	};
}
