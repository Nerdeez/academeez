'use client';

import type { FC } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import type { CourseCardData } from '../../types/course';
import { buttonVariants } from '../Button';
import { cn } from '../utils';
import { CoursePreview } from './CoursePreview';
import { CoursePreviewDetail } from './CoursePreviewDetail';

const PLAY_DELAY_MS = 500;
/** Initial visible lesson rows; extra rows stay in the DOM for SEO. */
const VISIBLE_LESSON_COUNT = 3;

function formatDuration(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds <= 0) {
		return '';
	}
	const totalMinutes = Math.max(1, Math.round(seconds / 60));
	if (totalMinutes < 60) {
		return `${totalMinutes} min`;
	}
	const hours = Math.floor(totalMinutes / 60);
	const minutes = totalMinutes % 60;
	if (minutes === 0) {
		return `${hours}h`;
	}
	return `${hours}h ${minutes}m`;
}

export type CoursePreviewPlaySource = 'hover' | 'explicit';

type LessonPreview = CourseCardData['lessons'][number];

function lessonPreviewTarget(lesson: LessonPreview, fallbackPoster: string) {
	return {
		posterUrl: lesson.posterUrl ?? fallbackPoster,
		videoId: lesson.videoId,
	};
}

export const CourseCard: FC<{
	course: CourseCardData;
	isPlaying: boolean;
	isPlayPinned: boolean;
	onPlay: (source: CoursePreviewPlaySource) => void;
	onStop: () => void;
}> = ({ course, isPlaying, isPlayPinned, onPlay, onStop }) => {
	const [selectedLesson, setSelectedLesson] = useState<LessonPreview | null>(null);
	const [lessonsExpanded, setLessonsExpanded] = useState(false);
	const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const lessonPreviewPinned = useRef(false);

	const previewInteractionLocked = isPlayPinned || lessonPreviewPinned.current;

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
			if (!motionPreference.matches) onPlay('hover');
		}, PLAY_DELAY_MS);
	}

	useEffect(() => () => clearPlayTimer(), [clearPlayTimer]);

	useEffect(() => {
		if (!isPlaying) {
			lessonPreviewPinned.current = false;
		}
	}, [isPlaying]);

	const metaParts = [course.lessonCount === 1 ? '1 lesson' : `${course.lessonCount} lessons`];
	if (course.totalDurationSeconds > 0) {
		const duration = formatDuration(course.totalDurationSeconds);
		metaParts.push(`${duration} of video`);
	}
	const metaLine = metaParts.join(' · ');
	const moreLessonCount = course.lessons.length - VISIBLE_LESSON_COUNT;
	const hasCollapsedLessons = moreLessonCount > 0;
	const startHref = course.lessons[0]?.href ?? course.courseHref;

	const previewDetail = useMemo(() => {
		if (selectedLesson) {
			return {
				key: selectedLesson.href,
				description: selectedLesson.description ?? course.description ?? '',
				href: selectedLesson.href,
				linkLabel: 'Open lesson',
			};
		}
		return {
			key: 'course',
			description: course.description ?? '',
			href: course.courseHref,
			linkLabel: 'View course',
		};
	}, [course.courseHref, course.description, selectedLesson]);

	return (
		<article
			className="course-card not-content mb-6 grid w-full grid-cols-1 gap-5 rounded-2xl border border-[var(--sl-color-gray-5)] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(200px,34%)] sm:gap-6 sm:p-5"
			data-testid="course-card"
			onPointerEnter={(event) => {
				if (supportsHover(event.pointerType) && !previewInteractionLocked) {
					schedulePlay(courseDefault);
				}
			}}
			onPointerLeave={(event) => {
				if (!supportsHover(event.pointerType) || previewInteractionLocked) return;
				setSelectedLesson(null);
				stopPlayback();
			}}
		>
			<div className="course-card__main min-w-0 order-2 sm:order-1">
				<header className="flex items-center gap-3">
					<img
						src={course.iconSrc}
						alt=""
						className="h-10 w-10 shrink-0 rounded bg-white p-1 object-contain"
					/>
					<div className="min-w-0">
						<h3 className="m-0 text-lg font-semibold leading-snug">
							<a
								href={course.courseHref}
								className="text-inherit underline underline-offset-2 decoration-current hover:text-green"
							>
								{course.title}
							</a>
						</h3>
						<p className="m-0 mt-0.5 text-sm text-[var(--sl-color-gray-3)]">{metaLine}</p>
					</div>
				</header>

				{course.lessons.length > 0 && (
					<section className="mt-6 mb-4" aria-labelledby={`${course.slug}-lessons-heading`}>
						<h4
							id={`${course.slug}-lessons-heading`}
							className="m-0 mb-3 text-sm font-semibold text-[var(--sl-color-gray-3)]"
						>
							Lessons
						</h4>
						<ol className="m-0 list-none border-t border-[var(--sl-color-gray-5)] p-0">
							{course.lessons.map((lesson, lessonIndex) => {
								const durationLabel = lesson.durationSeconds
									? formatDuration(lesson.durationSeconds)
									: '';
								const isSelected = selectedLesson?.href === lesson.href;
								const isCollapsed = !lessonsExpanded && lessonIndex >= VISIBLE_LESSON_COUNT;
								return (
									<li
										key={lesson.href}
										hidden={isCollapsed}
										className={cn(
											'border-b border-[var(--sl-color-gray-5)] last:border-b-0',
											isSelected && 'bg-[var(--sl-color-gray-6)]'
										)}
										onPointerEnter={(event) => {
											if (!supportsHover(event.pointerType) || previewInteractionLocked) return;
											stopPlayback();
											setSelectedLesson(lesson);
											schedulePlay(lessonPreviewTarget(lesson, courseDefault.posterUrl));
										}}
										onPointerLeave={(event) => {
											if (!supportsHover(event.pointerType) || previewInteractionLocked) return;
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
										<div className="flex min-w-0 flex-1 items-center gap-2 pl-4">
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
													className={cn(
														'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent px-2 shadow-none',
														'text-[var(--sl-color-gray-3)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green',
														isSelected
															? 'text-green hover:bg-transparent'
															: 'rounded-md hover:bg-[var(--sl-color-gray-5)]/40 hover:text-inherit'
													)}
													aria-label={`Preview: ${lesson.title}`}
													aria-pressed={isSelected}
													onClick={() => {
														stopPlayback();
														lessonPreviewPinned.current =
															!lessonPreviewPinned.current || !isSelected;
														setSelectedLesson(lessonPreviewPinned.current ? lesson : null);
													}}
												>
													<Eye className="h-4 w-4" strokeWidth={2} aria-hidden />
												</button>
											)}
										</div>
									</li>
								);
							})}
						</ol>
						{hasCollapsedLessons && (
							<p className="m-0 mt-4 text-sm">
								<button
									type="button"
									className="cursor-pointer border-0 bg-transparent p-0 text-[var(--sl-color-gray-2)] underline underline-offset-2 decoration-current transition-colors hover:text-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
									data-testid="course-view-all-lessons"
									aria-expanded={lessonsExpanded}
									onClick={() => setLessonsExpanded((expanded) => !expanded)}
								>
									{lessonsExpanded
										? 'Show fewer lessons'
										: `View all ${course.lessonCount} lessons (+${moreLessonCount} more)`}
								</button>
							</p>
						)}
					</section>
				)}

				<a
					className={cn(buttonVariants(), 'inline-flex no-underline text-black')}
					href={startHref}
					data-testid="course-start"
				>
					Start course
				</a>
			</div>

			<div className="order-1 flex w-full min-w-0 flex-col justify-start gap-3 sm:order-2 sm:self-stretch">
				<CoursePreview
					activeTarget={activeTarget}
					isPlaying={isPlaying}
					fallbackPoster={course.iconSrc}
					title={selectedLesson?.title ?? course.title}
					onRequestPlay={() => {
						clearPlayTimer();
						onPlay('explicit');
					}}
					onStopPlay={() => {
						lessonPreviewPinned.current = false;
						setSelectedLesson(null);
						stopPlayback();
					}}
				/>
				<CoursePreviewDetail
					sectionTitle="Description"
					previewKey={previewDetail.key}
					description={previewDetail.description}
					href={previewDetail.href}
					linkLabel={previewDetail.linkLabel}
				/>
			</div>
		</article>
	);
};
