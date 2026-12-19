import { icons as logos } from '@iconify-json/logos';

/** Display metadata and ordering for catalog cards (homepage and /courses). */
export type CourseCatalogEntry = {
	displayTitle?: string;
	description?: string;
	icon?: string;
	order: number;
};

const catalog: Record<string, CourseCatalogEntry> = {
	fluxcd: { displayTitle: 'FluxCD', order: 1 },
	terraform: { displayTitle: 'Terraform / OpenTofu', icon: 'terraform', order: 2 },
	angular: { order: 3 },
	git: { order: 4 },
	github: { order: 5 },
	react: { displayTitle: 'React', order: 6 },
	express: { order: 7 },
	nodejs: {
		displayTitle: 'Node.js',
		description: 'Explore how the Node.js runtime executes JavaScript and handles concurrent work.',
		order: 8,
	},
};

export function getCourseCatalogEntry(slug: string): CourseCatalogEntry | undefined {
	return catalog[slug];
}

export function sortCoursesByCatalog<T extends { slug: string }>(courses: T[]): T[] {
	return [...courses].sort((a, b) => {
		const orderA = getCourseCatalogEntry(a.slug)?.order ?? 100;
		const orderB = getCourseCatalogEntry(b.slug)?.order ?? 100;
		if (orderA !== orderB) {
			return orderA - orderB;
		}
		return a.slug.localeCompare(b.slug);
	});
}

export function getCourseDisplayTitle(slug: string, fallbackTitle: string): string {
	return getCourseCatalogEntry(slug)?.displayTitle ?? fallbackTitle;
}

export function getCourseIconName(slug: string): string {
	return getCourseCatalogEntry(slug)?.icon ?? slug;
}

const localIcons = new Set(['fluxcd', 'angular', 'react', 'git']);
const catalogLogos: Record<string, string> = {
	terraform: 'terraform-icon',
	github: 'github-icon',
	express: 'express',
	nodejs: 'nodejs-icon',
};

export function getCourseIconSrc(name: string): string {
	if (localIcons.has(name)) return `/icons/${name}.svg`;
	const logo = logos.icons[catalogLogos[name]];
	if (!logo) return '/icons/folder.svg';
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${logo.width ?? logos.width ?? 16} ${logo.height ?? logos.height ?? 16}">${logo.body}</svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}