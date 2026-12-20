import { afterEach, describe, expect, it, vi } from 'vitest';

describe('embed display locale', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.resetModules();
	});

	it('uses the configured locale for translated messages', async () => {
		vi.stubGlobal('window', {});
		vi.stubGlobal('document', {
			getElementById: () => ({ dataset: { displayLocale: 'fr-CH' } })
		});

		await import('./app-configuration');
		const messages = await import('$lib/paraglide/messages.js');

		expect(messages.map_sidebar_search_placeholder()).toBe('Rechercher...');
	});

	it('keeps the existing default when no display locale is configured', async () => {
		vi.stubGlobal('window', {});
		vi.stubGlobal('document', { getElementById: () => ({ dataset: {} }) });

		await import('./app-configuration');
		const messages = await import('$lib/paraglide/messages.js');

		expect(messages.map_sidebar_search_placeholder()).toBe('Suchen...');
	});

	it('ignores a locale cookie when resolving a request', async () => {
		const { extractLocaleFromRequest } = await import('$lib/paraglide/runtime.js');
		const request = new Request('https://example.com/', {
			headers: { cookie: 'PARAGLIDE_LOCALE=fr-ch' }
		});

		expect(extractLocaleFromRequest(request)).toBe('de-de');
	});

	it('rejects unsupported display locales', async () => {
		vi.stubGlobal('window', {});
		vi.stubGlobal('document', {
			getElementById: () => ({ dataset: { displayLocale: 'fr-FR' } })
		});

		await expect(import('./app-configuration')).rejects.toThrow(
			'Unsupported display locale: fr-FR'
		);
	});
});
