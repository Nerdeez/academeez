import { icons as logos } from '@iconify-json/logos';

/** Display metadata and ordering for catalog cards (homepage and /courses). */
export type CourseCatalogEntry = {
	displayTitle?: string;
	description?: string;
	icon?: string;
	/** Lower numbers appear first within a locale. */
	order: number;
};

const enCatalog: Record<string, CourseCatalogEntry> = {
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

const heCatalog: Record<string, CourseCatalogEntry> = {
	fluxcd: {
		displayTitle: 'FluxCD',
		description: 'נהלו אשכולות Kubernetes באופן דקלרטיבי באמצעות GitOps.',
		order: 1,
	},
	terraform: {
		displayTitle: 'Terraform / OpenTofu',
		description: 'נהלו משאבי ענן עם Terraform, OpenTofu ו־Terragrunt.',
		order: 2,
	},
	angular: {
		description: 'למדו לפתח יישומי ווב עם Angular, מטכניקות בסיסיות ועד ניהול מצב עם NgRx.',
		order: 3,
	},
	git: { description: 'למדו לעבוד עם Git ולנהל את היסטוריית הקוד שלכם.', order: 4 },
	react: {
		description: 'למדו לבנות ממשקי משתמש עם React באמצעות שיעורים ותרגילים מעשיים.',
		order: 5,
	},
	express: {
		description: 'למדו לבנות שרתי ווב עם Express ולטפל בשגיאות ביישומי Node.js.',
		order: 6,
	},
	nodejs: {
		displayTitle: 'Node.js',
		description: 'הכירו את סביבת הריצה של Node.js ואת מודל הביצוע שלה.',
		order: 7,
	},
};

export function getCourseCatalogEntry(
	slug: string,
	locale: string
): CourseCatalogEntry | undefined {
	const table = locale === 'he' ? heCatalog : enCatalog;
	return table[slug];
}

export function sortCoursesByCatalog<T extends { slug: string }>(
	courses: T[],
	locale: string
): T[] {
	return [...courses].sort((a, b) => {
		const orderA = getCourseCatalogEntry(a.slug, locale)?.order ?? 100;
		const orderB = getCourseCatalogEntry(b.slug, locale)?.order ?? 100;
		if (orderA !== orderB) {
			return orderA - orderB;
		}
		return a.slug.localeCompare(b.slug);
	});
}

export function getCourseDisplayTitle(slug: string, fallbackTitle: string, locale: string): string {
	return getCourseCatalogEntry(slug, locale)?.displayTitle ?? fallbackTitle;
}

export function getCourseIconName(slug: string, locale: string): string {
	return getCourseCatalogEntry(slug, locale)?.icon ?? slug;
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
