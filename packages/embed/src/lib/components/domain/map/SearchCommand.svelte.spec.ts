import { render } from 'vitest-browser-svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { networkSelection } from '$lib/stores/network-selection.svelte';
import * as m from '$lib/paraglide/messages.js';
import SearchCommand from './SearchCommand.svelte';

// Keep the test page from following the suggestion links.
const preventNavigation = (event: MouseEvent) => event.preventDefault();

describe('SearchCommand', () => {
	beforeEach(() => document.addEventListener('click', preventNavigation));
	afterEach(() => document.removeEventListener('click', preventNavigation));

	it('clears the query and depot emphasis when a suggestion is selected', async () => {
		networkSelection.selectDepot('depot-1');
		const view = render(SearchCommand, {
			props: {
				searchValue: 'Berlin',
				suggestions: [{ id: 'loc-berlin', title: 'Berlin, Deutschland', type: 'location' }],
				open: true,
				placeholder: 'Suchen'
			}
		});

		await view.getByText('Berlin, Deutschland').click();

		await expect.element(view.getByRole('combobox', { name: 'Suchen' })).toHaveValue('');
		expect(networkSelection.selectedDepotId).toBeNull();
	});

	it('lists entries before places', async () => {
		const view = render(SearchCommand, {
			props: {
				searchValue: 'Kassel',
				suggestions: [
					{ id: 'here:cm:namedplace:20236524', title: 'Kassel, Hessen', type: 'location' },
					{ id: '1', title: 'Kasseler Hof', type: 'farm' },
					{ id: '2', title: 'Depot Kassel', type: 'depot' },
					{ id: '3', title: 'Initiative Kassel', type: 'initiative' }
				],
				open: true,
				placeholder: 'Suchen'
			}
		});

		await expect.element(view.getByText('Kassel, Hessen')).toBeVisible();
		const headings = [...view.container.querySelectorAll('[data-command-group-heading]')];
		expect(headings.map((heading) => heading.textContent?.trim())).toEqual([
			m.map_sidebar_search_group_farms(),
			m.map_sidebar_search_group_depots(),
			m.map_sidebar_search_group_initiatives(),
			m.map_sidebar_search_group_locations()
		]);
	});
});
