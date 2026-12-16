import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import MapLegend from './MapLegend.svelte';

describe('MapLegend', () => {
	it('renders the legend landmark with farm, initiative, and depot entries', async () => {
		const view = render(MapLegend, { props: { placement: 'inline' } });

		const legend = view.getByRole('complementary', { name: /Kartenlegende|Légende de la carte/ });
		await expect.element(legend).toBeVisible();
		await expect.element(view.getByText(/Höfe|Fermes/)).toBeVisible();
		await expect.element(view.getByText(/Initiativen|Initiatives/)).toBeVisible();
		await expect.element(view.getByText(/Abholstellen|Depots|Dépôts/)).toBeVisible();
	});
});
