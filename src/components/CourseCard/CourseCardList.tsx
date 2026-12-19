'use client';

import type { FC } from 'react';
import { useState } from 'react';
import type { CourseCardData } from '../../types/course';
import { CourseCard } from './CourseCard';

export const CourseCardList: FC<{ courses: CourseCardData[]; locale: string }> = ({
	courses,
	locale,
}) => {
	const [playingCourse, setPlayingCourse] = useState<string | null>(null);
	if (courses.length === 0) {
		return null;
	}

	return (
		<div className="course-card-list w-full" data-testid="course-card-list">
			{courses.map((course) => (
				<CourseCard
					key={course.slug}
					course={course}
					locale={locale}
					isPlaying={playingCourse === course.slug}
					onPlay={() => setPlayingCourse(course.slug)}
					onStop={() => setPlayingCourse((current) => (current === course.slug ? null : current))}
				/>
			))}
		</div>
	);
};
