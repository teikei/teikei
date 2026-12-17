import { expect, test, type Route } from '@playwright/test';

function entriesCountLabel(count: number): RegExp {
	return new RegExp(`^${count} (Einträge im Kartenbereich|entrées dans la zone de la carte)$`);
}

async function fulfillJson(route: Route, body: unknown) {
	await route.fulfill({
		status: 200,
		contentType: 'application/json',
		body: JSON.stringify(body)
	});
}

const entriesResponse = {
	type: 'FeatureCollection',
	features: [
		{
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [8.541694, 47.376887] },
			properties: {
				id: 'farm-zurich',
				type: 'Farm',
				name: 'Farm Zurich',
				postalcode: '8001',
				city: 'Zurich',
				state: 'ZH',
				country: 'CH',
				link: 'https://example.com',
				products: []
			}
		},
		{
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [11.576124, 48.137154] },
			properties: {
				id: 'farm-main',
				type: 'Farm',
				name: 'Farm Main',
				postalcode: '80331',
				city: 'Munich',
				state: 'Bayern',
				country: 'DE',
				link: 'https://example.com',
				products: []
			}
		}
	]
};

test.beforeEach(async ({ page }) => {
	await page.route(/\/entries(?:\/)?(?:\?.*)?$/, (route) => fulfillJson(route, entriesResponse));
});

test('search autocomplete entry selection opens detail route', async ({ page }) => {
	await page.route(/\/autocomplete(?:\/)?(?:\?.*)?$/, async (route) => {
		const body = route.request().postDataJSON() as { text?: string };
		if (body?.text?.toLowerCase().includes('farm')) {
			await fulfillJson(route, [{ id: 'farm-main', title: 'Farm Main', type: 'farm' }]);
			return;
		}
		await fulfillJson(route, []);
	});

	await page.route(/\/farms\/farm-main(?:\?.*)?$/, (route) =>
		fulfillJson(route, {
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [11.576124, 48.137154] },
			properties: {
				id: 'farm-main',
				type: 'Farm',
				name: 'Farm Main',
				postalcode: '80331',
				city: 'Munich',
				state: 'Bayern',
				country: 'DE',
				link: 'https://example.com',
				description: 'Farm details',
				badges: [],
				createdAt: '2025-01-01T00:00:00.000Z',
				updatedAt: '2025-01-01T00:00:00.000Z',
				products: []
			}
		})
	);

	await page.goto('/#/');
	await page.getByPlaceholder(/Search|Suchen|Rechercher/).fill('Farm');

	const suggestions = page.getByTestId('search-suggestions');
	await expect(suggestions.getByText('Farm Main')).toBeVisible({ timeout: 15000 });
	await suggestions.getByRole('option', { name: 'Farm Main' }).click({ noWaitAfter: true });

	await expect.poll(() => page.url(), { timeout: 15000 }).toContain('#/farms/farm-main');
	await expect(page.getByRole('heading', { name: 'Farm Main' })).toBeVisible({ timeout: 15000 });
});

test('search location selection and position deep-link recenter map list', async ({ page }) => {
	await page.route(/\/autocomplete(?:\/)?(?:\?.*)?$/, async (route) => {
		const body = route.request().postDataJSON() as { text?: string };
		if (body?.text?.toLowerCase().includes('zur')) {
			await fulfillJson(route, [{ id: 'loc-zh', title: 'Zurich, Switzerland', type: 'location' }]);
			return;
		}
		await fulfillJson(route, []);
	});

	await page.route(/\/geocoder(?:\/)?(?:\?.*)?$/, (route) =>
		fulfillJson(route, {
			id: 'loc-zh',
			latitude: 47.376887,
			longitude: 8.541694
		})
	);

	await page.goto('/#/');
	await page.getByPlaceholder(/Search|Suchen|Rechercher/).fill('Zur');

	const suggestions = page.getByTestId('search-suggestions');
	await expect(suggestions.getByText('Zurich, Switzerland')).toBeVisible({ timeout: 15000 });
	await suggestions
		.getByRole('option', { name: 'Zurich, Switzerland' })
		.click({ noWaitAfter: true });

	await expect.poll(() => page.url(), { timeout: 15000 }).toContain('#/locations/loc-zh');
	await expect(page.getByText(entriesCountLabel(1))).toBeVisible({ timeout: 15000 });
	await expect(page.getByText('Farm Zurich')).toBeVisible({ timeout: 15000 });
	await expect(page.getByText('Farm Main')).toBeHidden();

	await page.goto('/#/position/47.376887,8.541694');
	await expect(page.getByText(entriesCountLabel(1))).toBeVisible({ timeout: 15000 });
	await expect(page.getByText('Farm Zurich')).toBeVisible({ timeout: 15000 });
	await expect(page.getByText('Farm Main')).toBeHidden();
});

test('city selection links by place number and frames the whole place', async ({ page }) => {
	await page.route(/\/autocomplete(?:\/)?(?:\?.*)?$/, (route) =>
		fulfillJson(route, [
			{ id: 'here:cm:namedplace:20236524', title: 'Alpenland', type: 'location' }
		])
	);
	const geocodedIds: string[] = [];
	await page.route(/\/geocoder(?:\/)?(?:\?.*)?$/, (route) => {
		geocodedIds.push((route.request().postDataJSON() as { locationid: string }).locationid);
		// Display area spanning Zurich and Munich.
		return fulfillJson(route, {
			id: 'here:cm:namedplace:20236524',
			latitude: 47.75,
			longitude: 10,
			bbox: [8.4, 47.3, 11.7, 48.2]
		});
	});

	await page.goto('/#/position/47.376887,8.541694');
	await expect(page.getByText(entriesCountLabel(1))).toBeVisible({ timeout: 15000 });
	await page.getByPlaceholder(/Search|Suchen|Rechercher/).fill('Alpen');
	await page
		.getByTestId('search-suggestions')
		.getByRole('option', { name: 'Alpenland' })
		.click({ noWaitAfter: true });

	await expect.poll(() => page.url(), { timeout: 15000 }).toContain('#/locations/20236524');
	expect(geocodedIds).toContain('20236524');
	await expect(page.getByText(entriesCountLabel(2))).toBeVisible({ timeout: 15000 });
	await expect(page.getByText('Farm Zurich')).toBeVisible();
	await expect(page.getByText('Farm Main')).toBeVisible();
});

function farmDetailResponse(id: string, name: string, coordinates: [number, number]) {
	return {
		type: 'Feature',
		geometry: { type: 'Point', coordinates },
		properties: {
			id,
			type: 'Farm',
			name,
			postalcode: '80331',
			city: 'City',
			state: 'State',
			country: 'DE',
			link: 'https://example.com',
			description: `${name} details`,
			badges: [],
			depots: { type: 'FeatureCollection', features: [] },
			createdAt: '2025-01-01T00:00:00.000Z',
			updatedAt: '2025-01-01T00:00:00.000Z',
			products: []
		}
	};
}

test('grouped command search shows headings and a designed empty state', async ({ page }) => {
	await page.route(/\/autocomplete(?:\/)?(?:\?.*)?$/, async (route) => {
		const body = route.request().postDataJSON() as { text?: string };
		const text = body?.text?.toLowerCase() ?? '';
		if (text.includes('ber')) {
			await fulfillJson(route, [
				{ id: 'loc-berlin', title: 'Berlin, Germany', type: 'location' },
				{ id: 'farm-main', title: 'Farm Main', type: 'farm' }
			]);
			return;
		}
		await fulfillJson(route, []);
	});

	await page.goto('/#/');
	const search = page.getByPlaceholder(/Search|Suchen|Rechercher/);
	await search.fill('ber');

	const suggestions = page.getByTestId('search-suggestions');
	await expect(suggestions.getByRole('option', { name: 'Berlin, Germany' })).toBeVisible({
		timeout: 15000
	});
	await expect(suggestions.getByRole('option', { name: 'Farm Main' })).toBeVisible();
	// Grouped section headings render above their results, entries before places.
	const placesBox = await suggestions.getByText('Orte').boundingBox();
	const farmsBox = await suggestions.getByText('Höfe').boundingBox();
	expect(farmsBox && placesBox && farmsBox.y < placesBox.y).toBe(true);

	// A query with no matches shows the designed empty state, not a blank panel.
	await search.fill('zzz');
	await expect(page.getByTestId('search-empty')).toBeVisible({ timeout: 15000 });
});

test('collapsed desktop sidebar shows search suggestions over the map', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.route(/\/autocomplete(?:\/)?(?:\?.*)?$/, async (route) => {
		const body = route.request().postDataJSON() as { text?: string };
		if (body?.text?.toLowerCase().includes('farm')) {
			await fulfillJson(route, [{ id: 'farm-main', title: 'Farm Main', type: 'farm' }]);
			return;
		}
		await fulfillJson(route, []);
	});
	await page.route(/\/farms\/farm-main(?:\?.*)?$/, (route) =>
		fulfillJson(route, farmDetailResponse('farm-main', 'Farm Main', [11.576124, 48.137154]))
	);

	await page.goto('/#/');
	const countLabel = page.getByText(/Einträge im Kartenbereich|entrées dans la zone de la carte/);
	await expect(countLabel).toBeVisible({ timeout: 15000 });
	await page.getByTestId('sidebar-collapse-toggle').click();
	await expect(countLabel).toBeHidden();

	await page.getByPlaceholder(/Search|Suchen|Rechercher/).fill('Farm');
	const suggestions = page.getByTestId('search-suggestions');
	const option = suggestions.getByRole('option', { name: 'Farm Main' });
	await expect(option).toBeVisible({ timeout: 15000 });
	// Typing keeps the sidebar collapsed; the panel floats below the compact card.
	await expect(countLabel).toBeHidden();
	const shellBox = await page.getByTestId('map-sidebar-shell').boundingBox();
	const optionBox = await option.boundingBox();
	expect(shellBox && optionBox && optionBox.y > shellBox.y + shellBox.height).toBe(true);

	await option.click({ noWaitAfter: true });
	await expect.poll(() => page.url(), { timeout: 15000 }).toContain('#/farms/farm-main');
	await expect(page.getByRole('heading', { name: 'Farm Main' })).toBeVisible({ timeout: 15000 });
});

test('slash shortcut focuses the drawer search', async ({ page }) => {
	await page.route(/\/autocomplete(?:\/)?(?:\?.*)?$/, (route) => fulfillJson(route, []));

	await page.goto('/#/');
	const search = page.getByPlaceholder(/Search|Suchen|Rechercher/);
	await expect(search).toBeVisible({ timeout: 15000 });

	// Move focus onto a non-input element inside the app root (collapsing the
	// drawer too), then the app-scoped shortcut should expand + focus the search.
	const toggle = page.getByTestId('sidebar-collapse-toggle');
	await toggle.click();
	await expect(search).not.toBeFocused();

	await page.keyboard.press('/');
	await expect(search).toBeFocused({ timeout: 15000 });
});

test('an open farm profile has no search field', async ({ page }) => {
	await page.route(/\/farms\/farm-main(?:\?.*)?$/, (route) =>
		fulfillJson(route, farmDetailResponse('farm-main', 'Farm Main', [11.576124, 48.137154]))
	);

	await page.goto('/#/farms/farm-main');
	await expect(page.getByRole('heading', { name: 'Farm Main' })).toBeVisible({ timeout: 15000 });
	await expect(page.getByTestId('entry-detail-back')).toBeVisible();
	await expect(page.getByPlaceholder(/Search|Suchen|Rechercher/)).toHaveCount(0);
	await expect(page.getByTestId('entry-detail-close')).toHaveCount(0);
});
