'use client';

import type { FC } from 'react';
import { cn } from '../utils';

type CoursePreviewDetailProps = {
	sectionTitle: string;
	previewKey: string;
	description: string;
	href: string;
	linkLabel: string;
	className?: string;
};

const sectionHeadingClass = 'm-0 mb-2 text-sm font-semibold text-[var(--sl-color-gray-3)]';

export const CoursePreviewDetail: FC<CoursePreviewDetailProps> = ({
	sectionTitle,
	previewKey,
	description,
	href,
	linkLabel,
	className,
}) => {
	if (!description) return null;

	return (
		<div
			className={cn('min-h-[5.5rem] min-w-0', className)}
			data-testid="course-preview-detail"
			aria-live="polite"
			aria-atomic="true"
		>
			<p className={sectionHeadingClass}>{sectionTitle}</p>
			<p
				key={previewKey}
				data-testid="course-preview-description"
				className="m-0 line-clamp-5 text-sm leading-relaxed text-[var(--sl-color-gray-2)] motion-safe:animate-preview-swap"
			>
				{description}
			</p>
			<a
				key={`${previewKey}-link`}
				href={href}
				className="mt-2 inline-block text-sm text-[var(--sl-color-gray-3)] underline underline-offset-2 hover:text-inherit motion-safe:animate-preview-swap"
			>
				{linkLabel}
			</a>
		</div>
	);
};
