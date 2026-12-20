import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

const thumbnails = import.meta.glob<{ src: string }>('/src/content/docs/**/thumbnail.png', {
	eager: true,
	import: 'default',
});

export function getThumbnailBySlug(slug: string): { src: string } | undefined {
	const path = `/src/content/docs/${slug}`;
	return thumbnails[`${path}/thumbnail.png`] ?? thumbnails[`${path}/index/thumbnail.png`];
}
