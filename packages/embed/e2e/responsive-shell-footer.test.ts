import { expect, test, type Page, type Route } from '@playwright/test';

async function fulfillJson(route: Route, body: unknown) {
	await route.fulfill({
		status: 200,
		contentType: 'application/json',
		body: JSON.stringify(body)
	});
}

async function mockEntries(page: Page) {
	await page.route(/\/entries(?:\/)?(?:\?.*)?$/, (route) =>
		fulfillJson(route, { type: 'FeatureCollection', features: [] })
	);
}

async function mockEntriesWithSingleFarm(page: Page) {
	await page.route(/\/entries(?:\/)?(?:\?.*)?$/, (route) =>
		fulfillJson(route, {
			type: 'FeatureCollection',
			features: [
				{
					type: 'Feature',
					geometry: { type: 'Point', coordinates: [10.4515, 51.1657] },
					properties: {
						id: 'farm-mobile',
						type: 'Farm',
						name: 'Farm Mobile',
						postalcode: '00000',
						city: 'Kaufungen',
						state: 'DE',
						country: 'DE',
						link: 'https://example.com',
						products: []
					}
				}
			]
		})
	);

	await page.route(/\/farms\/farm-mobile(?:\/)?(?:\?.*)?$/, (route) =>
		fulfillJson(route, {
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [10.4515, 51.1657] },
			properties: {
				id: 'farm-mobile',
				type: 'Farm',
				name: 'Farm Mobile',
				postalcode: '00000',
				city: 'Kaufungen',
				state: 'DE',
				country: 'DE',
				link: 'https://example.com',
				description: 'Mobile detail',
				products: [],
				badges: []
			}
		})
	);
}

test('footer legal and attribution links are visible', async ({ page }) => {
	await mockEntries(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const attribution = page.locator('.maplibregl-ctrl-attrib');
	await expect(attribution).toBeVisible({ timeout: 15000 });
	await expect(attribution.locator('a[href="https://ernte-teilen.org/"]')).toBeVisible();
	await expect(
		attribution.locator('a[href="https://ernte-teilen.org/datenschutz/"]')
	).toBeVisible();
	await expect(attribution.locator('a[href="https://ernte-teilen.org/impressum/"]')).toBeVisible();
	const versaTiles = attribution.locator('a[href="https://versatiles.org/"]');
	await expect(versaTiles).toHaveText('VersaTiles');
	const openStreetMap = attribution.locator('a[href="https://www.openstreetmap.org/copyright"]');
	await expect(openStreetMap).toBeVisible();
	await expect(attribution.locator('a[href="https://www.mapbox.com/map-feedback/"]')).toHaveCount(
		0
	);
	await expect(attribution).not.toContainText(/Improve this map|Améliorer cette carte/i);

	const attributionText = await attribution.innerText();
	const openStreetMapOccurrences = (attributionText.match(/OpenStreetMap/g) ?? []).length;
	expect(openStreetMapOccurrences).toBe(1);

	const indexSite = attributionText.indexOf('ernte-teilen.org');
	const indexImprint = attributionText.indexOf('Impressum');
	const indexPrivacy = attributionText.indexOf('Datenschutz');
	const indexMapData = attributionText.indexOf('Kartendaten:');
	const indexOpenStreetMap = attributionText.indexOf('OpenStreetMap');
	expect(indexSite).toBeGreaterThan(-1);
	expect(indexImprint).toBeGreaterThan(indexSite);
	expect(indexPrivacy).toBeGreaterThan(indexImprint);
	expect(indexMapData).toBeGreaterThan(indexPrivacy);
	expect(indexOpenStreetMap).toBeGreaterThan(attributionText.indexOf('VersaTiles'));
	await expect(attribution.locator('.maplibregl-ctrl-attrib-inner a').last()).toHaveAttribute(
		'href',
		'https://www.openstreetmap.org/copyright'
	);
});

test('mobile attribution starts collapsed and can be toggled', async ({ page }) => {
	await mockEntries(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/#/');

	const attribution = page.locator('.maplibregl-ctrl-attrib');
	const toggle = attribution.locator('.maplibregl-ctrl-attrib-button');
	const credit = attribution.locator('a[href="https://www.openstreetmap.org/copyright"]');
	const legend = page.getByTestId('map-legend');
	await expect(toggle).toBeVisible({ timeout: 15000 });
	await expect(credit).toBeHidden();

	// The half-height sheet covers the map footer until it is collapsed to peek.
	await page.getByTestId('sidebar-collapse-toggle').click();
	await expect(page.getByTestId('map-sidebar-shell')).toHaveAttribute('data-snap', 'peek');

	await expect(legend).toBeVisible();
	const initialY = (await legend.boundingBox())!.y;

	await toggle.click();
	await expect(credit).toBeVisible();
	await expect.poll(async () => Math.round(initialY - (await legend.boundingBox())!.y)).toBe(20);
	await toggle.click();
	await expect(credit).toBeHidden();
	await expect.poll(async () => Math.round(initialY - (await legend.boundingBox())!.y)).toBe(0);
});

test('sidebar shell uses desktop width at lg breakpoints', async ({ page }) => {
	await mockEntries(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const shell = page.getByTestId('map-sidebar-shell');
	await expect(shell).toBeVisible({ timeout: 15000 });
	const box = await shell.boundingBox();

	expect(box).not.toBeNull();
	expect(box!.width).toBeGreaterThan(480);
	expect(box!.width).toBeLessThan(520);
});

test('sidebar shell expands to near full width on mobile', async ({ page }) => {
	await mockEntries(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/#/');

	const shell = page.getByTestId('map-sidebar-shell');
	await expect(shell).toBeVisible({ timeout: 15000 });
	const box = await shell.boundingBox();

	expect(box).not.toBeNull();
	// The mobile shell is now an edge-to-edge bottom sheet (Feature 5).
	expect(box!.x).toBeGreaterThanOrEqual(0);
	expect(box!.width).toBeGreaterThan(360);
});

test('desktop collapse toggle shrinks sidebar height instead of leaving empty full-height shell', async ({
	page
}) => {
	await mockEntries(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const shell = page.getByTestId('map-sidebar-shell');
	await expect(shell).toBeVisible({ timeout: 15000 });
	const expandedBox = await shell.boundingBox();
	expect(expandedBox).not.toBeNull();

	await page.getByTestId('sidebar-collapse-toggle').click();
	await expect
		.poll(async () => (await shell.boundingBox())?.height ?? 0)
		.toBeLessThan((expandedBox?.height ?? 0) / 2);
});

test('opening detail from collapsed mobile sheet expands into bounded, closable detail panel', async ({
	browser
}) => {
	const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
	const page = await context.newPage();

	try {
		await mockEntriesWithSingleFarm(page);
		await page.goto('/#/');

		await page.getByTestId('sidebar-collapse-toggle').click();
		// Collapsing snaps the bottom sheet to its peek height (Feature 5).
		await expect
			.poll(async () => (await page.getByTestId('map-sidebar-shell').boundingBox())?.height ?? 0)
			.toBeLessThan(200);

		await page.locator('.maplibregl-canvas').click();
		await expect.poll(() => page.url(), { timeout: 15000 }).toContain('#/farms/farm-mobile');

		const shell = page.getByTestId('map-sidebar-shell');
		const backButton = shell.getByTestId('entry-detail-back');
		await expect(backButton).toBeVisible({ timeout: 15000 });

		const box = await shell.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.height).toBeLessThanOrEqual(844);

		await backButton.click();
		await expect.poll(() => page.url(), { timeout: 15000 }).toContain('#/');
	} finally {
		await context.close();
	}
});
