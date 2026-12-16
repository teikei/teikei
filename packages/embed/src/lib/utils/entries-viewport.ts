import type { EntryFeatureCollection, EntryType } from '$lib/types/entries';

function isMainEntryType(type: EntryType | undefined): boolean {
	return type === 'Farm' || type === 'Initiative';
}

/**
 * Filters entries for sidebar display:
 * - keep only farms/initiatives
 * - optionally constrain to current viewport through `containsCoordinate`;
 *   a farm is also kept when one of its depots (via `farmIds`) is in view
 */
export function filterSidebarEntriesByViewport(
	entries: EntryFeatureCollection,
	containsCoordinate?: (coordinate: [number, number]) => boolean
): EntryFeatureCollection {
	if (!containsCoordinate) {
		return {
			...entries,
			features: entries.features.filter((feature) => isMainEntryType(feature.properties?.type))
		};
	}

	const inView = (coordinates: number[]) => containsCoordinate(coordinates as [number, number]);

	const farmIdsInView = new Set<string>();
	for (const feature of entries.features) {
		const properties = feature.properties;
		if (properties?.type === 'Depot' && inView(feature.geometry.coordinates)) {
			for (const farmId of properties.farmIds ?? []) {
				farmIdsInView.add(String(farmId));
			}
		}
	}

	return {
		...entries,
		features: entries.features.filter((feature) => {
			const properties = feature.properties;
			if (!isMainEntryType(properties?.type)) {
				return false;
			}

			return (
				inView(feature.geometry.coordinates) ||
				(properties.type === 'Farm' && farmIdsInView.has(String(properties.id)))
			);
		})
	};
}
