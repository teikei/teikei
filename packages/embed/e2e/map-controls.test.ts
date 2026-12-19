import { expect, test, type Page, type Route } from '@playwright/test';

async function fulfillJson(route: Route, body: unknown) {
	await route.fulfill({
		status: 200,
		contentType: 'application/json',
		body: JSON.stringify(body)
	});
}

async function mockMap(page: Page) {
	// Keep the canvas deterministic: no remote base map tiles, only the entry layer.
	await page.route('https://tiles.versatiles.org/**', (route) => route.abort());
	await page.route(/\/entries(?:\/)?(?:\?.*)?$/, (route) =>
		fulfillJson(route, {
			type: 'FeatureCollection',
			features: [
				{
					type: 'Feature',
					// Off the initial map centre, so a rotation would move it on the canvas.
					geometry: { type: 'Point', coordinates: [13.405, 52.52] },
					properties: {
						id: 'farm-controls',
						type: 'Farm',
						name: 'Farm Controls',
						postalcode: '10115',
						city: 'Berlin',
						state: 'DE',
						country: 'DE',
						link: 'https://example.com',
						products: []
					}
				}
			]
		})
	);
}

// The part of the map right of the desktop sidebar and left of the controls.
const openMapArea = { x: 560, y: 100, width: 600, height: 700 };

async function stableMapScreenshot(page: Page) {
	const shoot = () => page.screenshot({ clip: openMapArea });
	let previous = await shoot();
	await expect
		.poll(
			async () => {
				const current = await shoot();
				const stable = current.equals(previous);
				previous = current;
				return stable;
			},
			{ timeout: 15000, intervals: [500] }
		)
		.toBe(true);
	return previous;
}

test('map shows zoom and geolocate controls without a compass', async ({ page }) => {
	await mockMap(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const controls = page.locator('.maplibregl-ctrl-top-right');
	await expect(controls.locator('.maplibregl-ctrl-zoom-in')).toBeVisible({ timeout: 15000 });
	await expect(controls.locator('.maplibregl-ctrl-zoom-out')).toBeVisible();
	await expect(controls.locator('.maplibregl-ctrl-geolocate')).toBeVisible();
	await expect(page.locator('.maplibregl-ctrl-compass')).toHaveCount(0);
});

test('map cannot be rotated by dragging with the right mouse button', async ({ page }) => {
	await mockMap(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const canvas = page.locator('.maplibregl-canvas');
	await expect(canvas).toBeVisible({ timeout: 15000 });
	// Wait for the entry marker so the comparison has something that rotation would move.
	await expect(page.getByText('Farm Controls')).toBeVisible();
	const before = await stableMapScreenshot(page);

	const x = openMapArea.x + 100;
	const y = openMapArea.y + 400;
	await page.mouse.move(x, y);
	await page.mouse.down({ button: 'right' });
	await page.mouse.move(x + 150, y + 40, { steps: 10 });
	await page.mouse.up({ button: 'right' });

	const after = await stableMapScreenshot(page);
	expect(after.equals(before)).toBe(true);
});

test('control stack sits at half the map height on desktop', async ({ page }) => {
	await mockMap(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const controls = page.locator('.maplibregl-ctrl-top-right');
	await expect(controls.locator('.maplibregl-ctrl-geolocate')).toBeVisible({ timeout: 15000 });

	const mapBox = (await page.locator('.maplibregl-map').boundingBox())!;
	const stackBox = (await controls.boundingBox())!;
	const stackCentre = stackBox.y + stackBox.height / 2;
	const mapCentre = mapBox.y + mapBox.height / 2;
	expect(Math.abs(stackCentre - mapCentre)).toBeLessThanOrEqual(4);
});

test('attribution has no background of its own', async ({ page }) => {
	await mockMap(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const attribution = page.locator('.maplibregl-ctrl-attrib');
	await expect(attribution).toBeVisible({ timeout: 15000 });
	await expect(attribution).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('map shows a legend for farms, initiatives, and depots', async ({ page }) => {
	await mockMap(page);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#/');

	const legend = page.getByTestId('map-legend');
	await expect(legend).toBeVisible({ timeout: 15000 });
	await expect(legend.getByText(/Höfe|Fermes/)).toBeVisible();
	await expect(legend.getByText(/Initiativen|Initiatives/)).toBeVisible();
	await expect(legend.getByText(/Abholstellen|Depots|Dépôts/)).toBeVisible();
});

test('legend is centered on mobile and uses map network colors', async ({ page }) => {
	await mockMap(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/#/');

	const legend = page.getByTestId('map-legend');
	await expect(legend).toBeVisible({ timeout: 15000 });

	const legendBox = (await legend.boundingBox())!;
	const mapBox = (await page.locator('.maplibregl-map').boundingBox())!;
	expect(
		Math.abs(legendBox.x + legendBox.width / 2 - (mapBox.x + mapBox.width / 2))
	).toBeLessThanOrEqual(1);

	const colors = await legend.evaluate((element) => {
		const reference = document.createElement('span');
		reference.style.backgroundColor = 'var(--map-network-line)';
		reference.style.color = 'var(--map-popup-foreground)';
		element.appendChild(reference);
		const legendStyle = getComputedStyle(element);
		const referenceStyle = getComputedStyle(reference);
		const result = {
			background: legendStyle.backgroundColor,
			text: legendStyle.color,
			network: referenceStyle.backgroundColor,
			foreground: referenceStyle.color
		};
		reference.remove();
		return result;
	});
	expect(colors.background).toBe(colors.network);
	expect(colors.text).toBe(colors.foreground);
});
