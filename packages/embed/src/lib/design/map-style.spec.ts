import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import chroma from 'chroma-js';
import type { StyleSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { getMapStyle } from './map-style.js';
import type { MapDesignTokens } from './themes.js';

type StyleLayer = StyleSpecification['layers'][number];

const landLabelPattern = /^label-(place|street|boundary)-|^label-address-housenumber$/;
const waterLabelPattern = /^label-water-/;

async function readThemeBaseColors() {
	const source = await readFile(join(process.cwd(), 'src/lib/design/theme-vars.css'), 'utf8');
	const colors = [...source.matchAll(/--base-color-map-base:\s*([^;]+);/g)].map((match) =>
		match[1].trim()
	);

	return [...new Set(colors)];
}

function createTheme(baseColor: string): MapDesignTokens {
	return {
		baseColor,
		primaryPlaceColor: '#ffa08c',
		secondaryPlaceColor: '#ffc8af',
		networkLineColor: '#1f4e42',
		networkLineWidth: 2,
		mapPopupColor: '#ffffff',
		fontRegular: 'Roboto Regular',
		fontBold: 'Roboto Bold'
	};
}

// Evaluates the zoom functions this style uses: constants and linear interpolation over zoom.
function evaluateAtZoom(value: unknown, zoom: number): number {
	if (typeof value === 'number') {
		return value;
	}

	if (
		Array.isArray(value) &&
		value[0] === 'interpolate' &&
		JSON.stringify(value[1]) === '["linear"]' &&
		JSON.stringify(value[2]) === '["zoom"]'
	) {
		const stops = value.slice(3) as number[];

		if (zoom <= stops[0]) {
			return stops[1];
		}

		for (let index = 2; index < stops.length; index += 2) {
			const [zoomFrom, valueFrom, zoomTo, valueTo] = stops.slice(index - 2, index + 2);

			if (zoom <= zoomTo) {
				return valueFrom + ((zoom - zoomFrom) / (zoomTo - zoomFrom)) * (valueTo - valueFrom);
			}
		}

		return stops[stops.length - 1];
	}

	throw new Error(`Cannot evaluate zoom function ${JSON.stringify(value)}`);
}

function findLayer(style: StyleSpecification, id: string): StyleLayer {
	const layer = style.layers.find((candidate) => candidate.id === id);

	if (!layer) {
		throw new Error(`Missing layer ${id}`);
	}

	return layer;
}

function paintValue(layer: StyleLayer, property: string): unknown {
	return (layer.paint as Record<string, unknown> | undefined)?.[property];
}

function colorOf(layer: StyleLayer, property: string): string {
	const value = paintValue(layer, property);

	if (typeof value !== 'string') {
		throw new Error(`${layer.id} has no plain ${property}: ${JSON.stringify(value)}`);
	}

	return value;
}

const baseColors = await readThemeBaseColors();

describe('map style', () => {
	it('reads at least one theme base colour', () => {
		expect(baseColors.length).toBeGreaterThan(0);
	});

	describe.each(baseColors)('for base colour %s', (baseColor) => {
		const style = getMapStyle({ theme: createTheme(baseColor) });
		const land = colorOf(findLayer(style, 'background'), 'background-color');
		const water = colorOf(findLayer(style, 'water-ocean'), 'fill-color');
		const landLabels = style.layers.filter((layer) => landLabelPattern.test(layer.id));
		const waterLabels = style.layers.filter((layer) => waterLabelPattern.test(layer.id));

		const stateBoundary = findLayer(style, 'boundary-state');
		const countryBoundary = findLayer(style, 'boundary-country');
		const stateColor = colorOf(stateBoundary, 'line-color');
		const countryColor = colorOf(countryBoundary, 'line-color');

		it('keeps the canvas in the theme colour family', () => {
			expect(chroma.deltaE(land, baseColor)).toBeLessThan(10);
		});

		it('draws place, street, boundary and house number labels legibly on land', () => {
			expect(landLabels.map((layer) => layer.id)).toEqual(
				expect.arrayContaining([
					'label-place-city',
					'label-street-residential',
					'label-boundary-state',
					'label-boundary-country-large',
					'label-address-housenumber'
				])
			);

			for (const layer of landLabels) {
				expect(
					chroma.contrast(colorOf(layer, 'text-color'), land),
					layer.id
				).toBeGreaterThanOrEqual(4.5);
			}
		});

		it('draws water labels legibly on water', () => {
			expect(waterLabels.length).toBeGreaterThan(0);

			for (const layer of waterLabels) {
				expect(
					chroma.contrast(colorOf(layer, 'text-color'), water),
					layer.id
				).toBeGreaterThanOrEqual(4.5);
			}
		});

		it('draws label halos darker than the text', () => {
			for (const layer of [...landLabels, ...waterLabels]) {
				if (paintValue(layer, 'text-halo-color') === undefined) {
					continue;
				}

				const text = colorOf(layer, 'text-color');
				const halo = colorOf(layer, 'text-halo-color');

				expect(chroma(halo).luminance(), layer.id).toBeLessThan(chroma(text).luminance());
				expect(chroma.contrast(text, halo), layer.id).toBeGreaterThanOrEqual(4.5);
			}
		});

		it('draws state borders as solid opaque lines from zoom 7', () => {
			expect(stateBoundary.minzoom).toBe(7);
			expect(paintValue(stateBoundary, 'line-dasharray')).toBeUndefined();
			expect(chroma.contrast(stateColor, land)).toBeGreaterThanOrEqual(3);

			const widthAtZoom7 = evaluateAtZoom(paintValue(stateBoundary, 'line-width'), 7);
			expect(widthAtZoom7).toBeGreaterThan(0);

			for (const zoom of [7, 8, 10, 14]) {
				expect(evaluateAtZoom(paintValue(stateBoundary, 'line-opacity'), zoom)).toBe(1);
				expect(
					evaluateAtZoom(paintValue(stateBoundary, 'line-width'), zoom)
				).toBeGreaterThanOrEqual(widthAtZoom7);
			}
		});

		it('keeps country borders more prominent than state borders', () => {
			expect(chroma.contrast(countryColor, land)).toBeGreaterThanOrEqual(3);
			expect(chroma.contrast(countryColor, land)).toBeGreaterThanOrEqual(
				chroma.contrast(stateColor, land)
			);

			for (const zoom of [7, 10, 14]) {
				expect(
					evaluateAtZoom(paintValue(countryBoundary, 'line-width'), zoom),
					`zoom ${zoom}`
				).toBeGreaterThanOrEqual(evaluateAtZoom(paintValue(stateBoundary, 'line-width'), zoom));
			}
		});
	});
});
