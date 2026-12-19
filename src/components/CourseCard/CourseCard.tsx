'use client';

import type { FC } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CourseCardData } from '../../types/course';
import { formatDuration } from '../../utils/format-duration';
import { buttonVariants } from '../Button';
import { cn } from '../utils';
import { CoursePreview } from './CoursePreview';

const PLAY_DELAY_MS = 500;

type LessonPreview = CourseCardData['teaserLessons'][number];

function lessonPreviewTarget(lesson: LessonPreview, fallbackPoster: string) {
	return {
		posterUrl: lesson.posterUrl ?? fallbackPoster,
		videoId: lesson.videoId,
	};
}

export const CourseCard: FC<{
	course: CourseCardData;
	locale: string;
	isPlaying: boolean;
	onPlay: () => void;
	onStop: () => void;
}> = ({ course, locale, isPlaying, onPlay, onStop }) => {
	const he = locale === 'he';
	const [selectedLesson, setSelectedLesson] = useState<LessonPreview | null>(null);
	const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const explicitSelection = useRef(false);

	const courseDefault = course.defaultPreview;

	const activeTarget = useMemo(() => {
		if (selectedLesson) {
			return lessonPreviewTarget(selectedLesson, courseDefault.posterUrl);
		}
		return courseDefault;
	}, [courseDefault, selectedLesson]);

	const clearPlayTimer = useCallback(() => {
		if (playTimerRef.current) {
			clearTimeout(playTimerRef.current);
			playTimerRef.current = null;
		}
	}, []);

	function stopPlayback() {
		clearPlayTimer();
		onStop();
	}

	function supportsHover(pointerType: string) {
		return (
			pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
		);
	}

	function schedulePlay(target: { videoId?: string }) {
		clearPlayTimer();
		if (!target.videoId) return;
		const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
		if (motionPreference.matches) return;
		playTimerRef.current = setTimeout(() => {
			playTimerRef.current = null;
			if (!motionPreference.matches) onPlay();
		}, PLAY_DELAY_MS);
	}

	useEffect(() => () => clearPlayTimer(), [clearPlayTimer]);

	const metaParts = [
		he
			? `${course.lessonCount} ${course.lessonCount === 1 ? 'שיעור' : 'שיעורים'}`
			: course.lessonCount === 1
				? '1 lesson'
				: `${course.lessonCount} lessons`,
	];
	if (course.totalDurationSeconds > 0) {
		const duration = formatDuration(course.totalDurationSeconds, locale);
		metaParts.push(`${duration} ${he ? 'וידאו' : 'of video'}`);
	}
	const metaLine = metaParts.join(' · ');

	return (
		<article
			className="course-card not-content mb-6 grid w-full grid-cols-1 gap-5 rounded-2xl border border-[var(--sl-color-gray-5)] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(160px,32%)] sm:gap-6 sm:p-5"
			data-testid="course-card"
			onPointerEnter={(event) => {
				if (supportsHover(event.pointerType) && !explicitSelection.current) {
					schedulePlay(courseDefault);
				}
			}}
			onPointerLeave={(event) => {
				if (!supportsHover(event.pointerType) || explicitSelection.current) return;
				setSelectedLesson(null);
				stopPlayback();
			}}
		>
			<div className="course-card__main min-w-0 order-2 sm:order-1">
				<header className="mb-2 flex items-center gap-3">
					<img
						src={course.iconSrc}
						alt=""
						className="h-10 w-10 shrink-0 rounded bg-white p-1 object-contain"
					/>
					<div className="min-w-0">
						<h3 className="m-0 text-lg font-semibold leading-snug">
							<a href={course.courseHref} className="text-inherit no-underline hover:underline">
								{course.title}
							</a>
						</h3>
						<p className="m-0 mt-0.5 text-sm text-[var(--sl-color-gray-3)]">{metaLine}</p>
					</div>
				</header>

				{course.description && (
					<p className="mb-3 text-[var(--sl-color-gray-2)] leading-relaxed">{course.description}</p>
				)}

				{course.teaserLessons.length > 0 && (
					<ol className="mb-4 list-none p-0 m-0 border-t border-[var(--sl-color-gray-5)]">
						{course.teaserLessons.map((lesson) => {
							const durationLabel = lesson.durationSeconds
								? formatDuration(lesson.durationSeconds, locale)
								: '';
							const isSelected = selectedLesson?.href === lesson.href;
							return (
								<li
									key={lesson.href}
									className={cn(
										'flex items-center gap-2 border-b border-[var(--sl-color-gray-5)] last:border-b-0',
										isSelected && 'bg-[var(--sl-color-gray-6)]'
									)}
									onPointerEnter={(event) => {
										if (!supportsHover(event.pointerType) || explicitSelection.current) return;
										stopPlayback();
										setSelectedLesson(lesson);
										schedulePlay(lessonPreviewTarget(lesson, courseDefault.posterUrl));
									}}
									onPointerLeave={(event) => {
										if (!supportsHover(event.pointerType) || explicitSelection.current) return;
										setSelectedLesson(null);
										stopPlayback();
										const card = event.currentTarget.closest('article');
										if (
											event.relatedTarget instanceof Node &&
											card?.contains(event.relatedTarget)
										) {
											schedulePlay(courseDefault);
										}
									}}
								>
									<a
										href={lesson.href}
										className="flex min-w-0 flex-1 items-baseline justify-between gap-3 py-2.5 text-sm text-inherit no-underline hover:underline"
									>
										<span className="min-w-0 break-words text-start">{lesson.title}</span>
										{durationLabel && (
											<span className="flex-shrink-0 tabular-nums text-[var(--sl-color-gray-3)]">
												{durationLabel}
											</span>
										)}
									</a>
									{lesson.posterUrl && (
										<button
											type="button"
											className="min-h-11 shrink-0 px-1 text-xs underline"
											aria-label={`${he ? 'תצוגה מקדימה' : 'Preview'}: ${lesson.title}`}
											aria-pressed={isSelected}
											onClick={() => {
												stopPlayback();
												explicitSelection.current = !explicitSelection.current || !isSelected;
												setSelectedLesson(explicitSelection.current ? lesson : null);
											}}
										>
											{he ? 'תצוגה מקדימה' : 'Preview'}
										</button>
									)}
								</li>
							);
						})}
					</ol>
				)}

				<a
					className={cn(buttonVariants(), 'inline-flex no-underline text-black')}
					href={course.courseHref}
				>
					{he ? 'התחילו ללמוד' : 'Start course'}
				</a>
			</div>

			<div className="order-1 sm:order-2 sm:self-stretch">
				<CoursePreview
					activeTarget={activeTarget}
					isPlaying={isPlaying}
					fallbackPoster={course.iconSrc}
					title={selectedLesson?.title ?? course.title}
					locale={locale}
					onRequestPlay={() => {
						explicitSelection.current = true;
						clearPlayTimer();
						onPlay();
					}}
					onStopPlay={() => {
						explicitSelection.current = false;
						setSelectedLesson(null);
						stopPlayback();
					}}
				/>
			</div>
		</article>
	);
};
