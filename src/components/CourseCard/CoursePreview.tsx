'use client';

import type { FC } from 'react';
import { cn } from '../utils';

type PreviewTarget = {
	posterUrl: string;
	videoId?: string;
};

type CoursePreviewProps = {
	activeTarget: PreviewTarget;
	isPlaying: boolean;
	fallbackPoster: string;
	title: string;
	locale: string;
	onRequestPlay: () => void;
	onStopPlay: () => void;
};

function embedSrc(videoId: string): string {
	return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1&rel=0`;
}

export const CoursePreview: FC<CoursePreviewProps> = ({
	activeTarget,
	isPlaying,
	fallbackPoster,
	title,
	locale,
	onRequestPlay,
	onStopPlay,
}) => {
	const canPlay = Boolean(activeTarget.videoId);
	const showVideo = isPlaying && canPlay;
	const he = locale === 'he';

	return (
		<div
			className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--sl-color-gray-5)] bg-[var(--sl-color-gray-6)]"
			data-testid="course-preview"
		>
			{showVideo && activeTarget.videoId ? (
				<iframe
					className="absolute inset-0 h-full w-full border-0"
					src={embedSrc(activeTarget.videoId)}
					title={`${he ? 'תצוגה מקדימה' : 'Video preview'}: ${title}`}
					allow="autoplay; encrypted-media; picture-in-picture"
					allowFullScreen
					referrerPolicy="strict-origin-when-cross-origin"
				/>
			) : (
				<img
					key={activeTarget.posterUrl}
					src={activeTarget.posterUrl}
					alt=""
					className={cn(
						'absolute inset-0 h-full w-full',
						activeTarget.posterUrl === fallbackPoster ? 'object-contain p-8' : 'object-cover'
					)}
					loading="lazy"
					decoding="async"
					onError={({ currentTarget }) => {
						if (currentTarget.getAttribute('src') === fallbackPoster) return;
						currentTarget.src = fallbackPoster;
						currentTarget.classList.remove('object-cover');
						currentTarget.classList.add('object-contain', 'p-8');
					}}
				/>
			)}
			{canPlay && (
				<button
					type="button"
					className={cn(
						'absolute flex items-center justify-center rounded-full bg-black/75 text-white hover:bg-black',
						showVideo
							? 'end-2 top-2 min-h-11 px-3 text-xs'
							: 'inset-0 m-auto h-12 w-12 border border-white/40'
					)}
					aria-label={`${showVideo ? (he ? 'עצרו תצוגה מקדימה' : 'Stop preview') : he ? 'נגנו תצוגה מקדימה' : 'Play preview'}: ${title}`}
					onClick={showVideo ? onStopPlay : onRequestPlay}
				>
					{showVideo ? he ? 'עצירה' : 'Stop' : <span aria-hidden="true">▶</span>}
				</button>
			)}
		</div>
	);
};
