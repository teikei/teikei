import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

test('home page renders map without setting a locale cookie', async ({ page, context }) => {
	await page.route('**/entries', (route) => {
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({
				type: 'FeatureCollection',
				features: []
			})
		});
	});

	await page.goto('/');
	await expect(page.locator('.maplibregl-map')).toBeVisible({ timeout: 15000 });
	await expect(page.getByPlaceholder('Suchen...')).toBeVisible();
	expect(
		(await context.cookies()).find((cookie) => cookie.name === 'PARAGLIDE_LOCALE')
	).toBeUndefined();
});

test('existing locale cookies do not change the default language', async ({ page, context }) => {
	await context.addCookies([
		{ name: 'PARAGLIDE_LOCALE', value: 'fr-ch', url: 'http://localhost:4173' }
	]);
	await page.route('**/entries', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({ type: 'FeatureCollection', features: [] })
		})
	);

	await page.goto('/');
	await expect(page.getByPlaceholder('Suchen...')).toBeVisible({ timeout: 15000 });
	expect(
		(await context.cookies()).find((cookie) => cookie.name === 'PARAGLIDE_LOCALE')?.value
	).toBe('fr-ch');
});

test('embed display locale controls translations without changing the host cookie', async ({
	page,
	context
}) => {
	await context.addCookies([
		{ name: 'PARAGLIDE_LOCALE', value: 'de-de', url: 'http://localhost:4173' }
	]);
	await page.route('**/entries', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({ type: 'FeatureCollection', features: [] })
		})
	);
	const demoHtml = await readFile(new URL('../build/index.html', import.meta.url), 'utf8');
	expect(demoHtml).toContain('data-country="DE"');
	await page.route('**/', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: demoHtml.replace(
				'data-country="DE"',
				'data-country="CH-fr" data-display-locale="fr-CH"'
			)
		})
	);
	await page.route('**/main.js', (route) =>
		route.fulfill({
			path: fileURLToPath(new URL('../build/main.js', import.meta.url)),
			contentType: 'text/javascript'
		})
	);
	await page.route('**/main.css', (route) =>
		route.fulfill({
			path: fileURLToPath(new URL('../build/main.css', import.meta.url)),
			contentType: 'text/css'
		})
	);
	await page.route('**/main-fonts.css', (route) =>
		route.fulfill({
			path: fileURLToPath(new URL('../build/main-fonts.css', import.meta.url)),
			contentType: 'text/css'
		})
	);

	await page.goto('/');
	await expect(page.locator('#teikei-app')).toHaveAttribute('data-display-locale', 'fr-CH');
	await expect(page.getByPlaceholder('Rechercher...')).toBeVisible({ timeout: 15000 });
	await expect(page.locator('.maplibregl-ctrl-attrib')).toContainText('Confidentialité');
	expect(
		(await context.cookies()).find((cookie) => cookie.name === 'PARAGLIDE_LOCALE')?.value
	).toBe('de-de');
});
