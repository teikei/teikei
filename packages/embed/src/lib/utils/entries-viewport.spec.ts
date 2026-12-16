import { describe, expect, it } from 'vitest';
import { filterSidebarEntriesByViewport } from './entries-viewport';
import type { EntryFeature, EntryFeatureCollection } from '$lib/types/entries';

const entries: EntryFeatureCollection = {
	type: 'FeatureCollection',
	features: [
		{
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [10, 50] },
			properties: {
				id: 'farm-1',
				type: 'Farm',
				name: 'Farm One',
				postalcode: '00000',
				city: 'City',
				state: 'State',
				country: 'DE',
				link: 'https://example.com',
				products: []
			}
		},
		{
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [11, 50] },
			properties: {
				id: 'initiative-1',
				type: 'Initiative',
				name: 'Initiative One',
				postalcode: '00000',
				city: 'City',
				state: 'State',
				country: 'DE',
				link: 'https://example.com',
				goals: []
			}
		},
		{
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [12, 50] },
			properties: {
				id: 'depot-1',
				type: 'Depot',
				name: 'Depot One',
				postalcode: '00000',
				city: 'City',
				state: 'State',
				country: 'DE',
				link: 'https://example.com'
			}
		}
	]
};

describe('filterSidebarEntriesByViewport', () => {
	it('keeps only farm/initiative entries when no viewport predicate is provided', () => {
		const result = filterSidebarEntriesByViewport(entries);

		expect(result.features).toHaveLength(2);
		expect(result.features.map((feature) => feature.properties.id)).toEqual([
			'farm-1',
			'initiative-1'
		]);
	});

	it('applies viewport predicate in addition to main-entry filtering', () => {
		const result = filterSidebarEntriesByViewport(entries, ([lng]) => lng >= 10.5 && lng <= 11.5);

		expect(result.features).toHaveLength(1);
		expect(result.features[0]?.properties.id).toBe('initiative-1');
	});

	describe('farms with a depot in view', () => {
		const base = {
			postalcode: '00000',
			city: 'City',
			state: 'State',
			country: 'DE',
			link: 'https://example.com'
		};
		const farm = (id: string, lng: number): EntryFeature => ({
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [lng, 50] },
			properties: { ...base, id, type: 'Farm', name: id, products: [] }
		});
		const initiative = (id: string, lng: number): EntryFeature => ({
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [lng, 50] },
			properties: { ...base, id, type: 'Initiative', name: id, goals: [] }
		});
		const depot = (id: string, lng: number, farmIds?: string[]): EntryFeature => ({
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [lng, 50] },
			properties: { ...base, id, type: 'Depot', name: id, farmIds }
		});
		const collection = (...features: EntryFeature[]): EntryFeatureCollection => ({
			type: 'FeatureCollection',
			features
		});
		// The view spans longitudes 0 to 10.
		const inView = ([lng]: [number, number]) => lng >= 0 && lng <= 10;
		const ids = (result: EntryFeatureCollection) =>
			result.features.map((feature) => feature.properties.id);

		it('keeps an out-of-view farm with a depot in view', () => {
			const result = filterSidebarEntriesByViewport(
				collection(farm('1', 20), depot('d1', 5, ['1'])),
				inView
			);

			expect(ids(result)).toEqual(['1']);
		});

		it('drops an out-of-view farm whose depots are out of view', () => {
			const result = filterSidebarEntriesByViewport(
				collection(farm('1', 20), depot('d1', 30, ['1'])),
				inView
			);

			expect(ids(result)).toEqual([]);
		});

		it('lists a farm in view with depots in view once', () => {
			const result = filterSidebarEntriesByViewport(
				collection(farm('1', 5), depot('d1', 4, ['1']), depot('d2', 6, ['1'])),
				inView
			);

			expect(ids(result)).toEqual(['1']);
		});

		it('keeps the order of the entries listing', () => {
			const result = filterSidebarEntriesByViewport(
				collection(
					depot('d1', 5, ['3', '1']),
					farm('1', 20),
					initiative('i1', 2),
					farm('2', 3),
					farm('3', 40)
				),
				inView
			);

			expect(ids(result)).toEqual(['1', 'i1', '2', '3']);
		});

		it('adds nothing for a depot in view without farm ids', () => {
			const result = filterSidebarEntriesByViewport(
				collection(farm('1', 20), depot('d1', 5)),
				inView
			);

			expect(ids(result)).toEqual([]);
		});

		it('does not list initiatives because of a depot in view', () => {
			const result = filterSidebarEntriesByViewport(
				collection(initiative('1', 20), depot('d1', 5, ['1'])),
				inView
			);

			expect(ids(result)).toEqual([]);
		});

		it('never returns depots', () => {
			const result = filterSidebarEntriesByViewport(
				collection(farm('1', 5), depot('d1', 5, ['1']), depot('d2', 20, ['1'])),
				inView
			);

			expect(result.features.every((feature) => feature.properties.type !== 'Depot')).toBe(true);
		});
	});
});
