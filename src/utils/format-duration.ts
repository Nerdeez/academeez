/** Format seconds as a short human-readable duration (e.g. `41 min`, `2h 31m`). */
export function formatDuration(seconds: number, locale = 'en'): string {
	if (!Number.isFinite(seconds) || seconds <= 0) {
		return '';
	}

	const totalMinutes = Math.max(1, Math.round(seconds / 60));
	if (locale === 'he') {
		const hours = Math.floor(totalMinutes / 60);
		const minutes = totalMinutes % 60;
		return [hours && `${hours} ש׳`, minutes && `${minutes} דק׳`].filter(Boolean).join(' ');
	}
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
