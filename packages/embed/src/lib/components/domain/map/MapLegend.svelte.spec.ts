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

	it('shows a dot instead of an icon for depots', () => {
		const view = render(MapLegend, { props: { placement: 'inline' } });
		const items = [...view.container.querySelectorAll('li')];
		const depot = items.find((item) => /Abholstellen|Depots|Dépôts/.test(item.textContent ?? ''));

		expect(depot?.querySelector('img')).toBeNull();
		expect(depot?.querySelector('.depot-dot[aria-hidden="true"]')).not.toBeNull();
		expect(items.filter((item) => item.querySelector('img'))).toHaveLength(2);
	});
});
