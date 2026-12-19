import { afterEach, describe, expect, it, vi } from 'vitest';
import { readEmbedConfig } from './embed-config';

describe('map tiles configuration', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('accepts the new attribute and falls back to the previous attribute', () => {
		const dataset: Record<string, string> = { mapboxAboutUrl: 'https://old.example/' };
		vi.stubGlobal('document', { getElementById: () => ({ dataset }) });

		expect(readEmbedConfig().maptilesAboutUrl).toBe('https://old.example/');

		dataset.maptilesAboutUrl = 'https://new.example/';
		expect(readEmbedConfig().maptilesAboutUrl).toBe('https://new.example/');
	});
});
