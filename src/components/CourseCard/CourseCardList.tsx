'use client';

import type { FC } from 'react';
import { useCallback, useState } from 'react';
import type { CourseCardData } from '../../types/course';
import { CourseCard, type CoursePreviewPlaySource } from './CourseCard';

export const CourseCardList: FC<{ courses: CourseCardData[] }> = ({ courses }) => {
	const [playingCourse, setPlayingCourse] = useState<string | null>(null);
	const [pinnedCourse, setPinnedCourse] = useState<string | null>(null);

	const beginPlay = useCallback(
		(slug: string, source: CoursePreviewPlaySource) => {
			if (source === 'hover' && pinnedCourse !== null && pinnedCourse !== slug) {
				return;
			}
			setPlayingCourse(slug);
			if (source === 'explicit') {
				setPinnedCourse(slug);
			}
		},
		[pinnedCourse]
	);

	const endPlay = useCallback((slug: string) => {
		setPlayingCourse((current) => (current === slug ? null : current));
		setPinnedCourse((current) => (current === slug ? null : current));
	}, []);

	if (courses.length === 0) {
		return null;
	}

	return (
		<div className="course-card-list w-full" data-testid="course-card-list">
			{courses.map((course) => (
				<CourseCard
					key={course.slug}
					course={course}
					isPlaying={playingCourse === course.slug}
					isPlayPinned={pinnedCourse === course.slug}
					onPlay={(source) => beginPlay(course.slug, source)}
					onStop={() => endPlay(course.slug)}
				/>
			))}
		</div>
	);
};
