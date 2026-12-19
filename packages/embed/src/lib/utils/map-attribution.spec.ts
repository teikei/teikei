import { describe, expect, it } from 'vitest';
import { getMapStyle } from '$lib/design/map-style';
import { buildMapAttribution } from './map-attribution';

describe('buildMapAttribution', () => {
	it('puts OpenStreetMap after the VersaTiles credit', () => {
		const attribution = buildMapAttribution();

		expect(attribution).toContain('href="https://versatiles.org/"');
		expect(attribution).toContain('>VersaTiles</a>');
		expect(attribution).toMatch(
			/\| <a href="https:\/\/www\.openstreetmap\.org\/copyright"[^>]*>&copy; OpenStreetMap contributors<\/a>$/
		);
	});

	it('matches the generated source credit so MapLibre can deduplicate it', () => {
		const style = getMapStyle({
			theme: {
				baseColor: '#266050',
				primaryPlaceColor: '#ffa08c',
				secondaryPlaceColor: '#ffc8af',
				networkLineColor: '#1f4e42',
				networkLineWidth: 3,
				mapPopupColor: '#1f4e42',
				fontRegular: 'regular',
				fontBold: 'bold'
			}
		});
		const credits = Object.values(style.sources)
			.map((source) => ('attribution' in source ? source.attribution : undefined))
			.filter((credit): credit is string => Boolean(credit?.includes('OpenStreetMap')));

		expect(credits).toHaveLength(1);
		expect(buildMapAttribution()).toContain(credits[0]);
	});
});
