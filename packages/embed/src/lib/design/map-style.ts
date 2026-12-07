import {
	osm,
	type ColorsOptions,
	type OsmOptions,
	type TileJSONSpecification
} from '@versatiles/style';
import type { StyleSpecification } from 'maplibre-gl';
import chroma from 'chroma-js';
import type { MapDesignTokens } from '$lib/design/themes';

const shadeSteps = [
	50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950
] as const;

type MapShade = (typeof shadeSteps)[number];
type MapColorScale = Record<MapShade, string>;

function createMapColorScale(baseColor: string): MapColorScale {
	const colorScale = chroma
		.scale([
			chroma(baseColor).brighten(2.1).desaturate(0.2),
			baseColor,
			chroma(baseColor).darken(2.1).desaturate(0.2)
		])
		.mode('lab')
		.colors(shadeSteps.length);

	return Object.fromEntries(
		shadeSteps.map((step, index) => [step, colorScale[index]])
	) as MapColorScale;
}

function createDefaultColors(theme: MapDesignTokens): ColorsOptions {
	const map = createMapColorScale(theme.baseColor);

	return {
		background: map[450],
		land: map[450],
		water: map[500],
		glacier: map[400],
		natureWood: map[400],
		natureGrass: map[400],
		naturePark: map[400],
		natureAgriculture: map[400],
		natureSand: map[400],
		natureRock: map[400],
		natureWetland: map[400],
		natureLeisure: map[400],
		areaResidential: map[400],
		areaCommercial: map[400],
		areaIndustrial: map[400],
		areaWaste: map[400],
		areaBurial: map[400],
		siteParking: map[350],
		siteDanger: map[300],
		siteSports: map[400],
		building: map[400],
		buildingBg: map[450],
		roadStreet: map[350],
		roadStreetBg: map[450],
		roadTrunk: map[350],
		roadTrunkBg: map[450],
		roadSecondary: map[350],
		roadSecondaryBg: map[450],
		roadMotorway: map[350],
		roadMotorwayBg: map[450],
		transitRail: map[450],
		transitSubway: map[450],
		transitCycle: map[300],
		transitFoot: map[300],
		boundary: map[600],
		boundaryDisputed: map[600],
		label: map[950],
		labelHalo: map[350],
		labelWater: map[900],
		labelHousenumber: map[900],

		// Not part of the design yet — these features are not styled
		// deliberately, they just take the base shade.
		labelSymbol: map[500],
		labelShield: map[500],
		labelPoi: map[500],
		sitePrison: map[500],
		siteHospital: map[500],
		siteEducation: map[500],
		siteConstruction: map[500]
	};
}

const BASE_URL = 'https://tiles.versatiles.org'; // TODO: Set-up a CDN instead of using versatiles directly?

// The versatiles TileJSON lists relative tile URLs, which MapLibre cannot resolve. Passing it
// inline with absolute URLs keeps the style synchronous: the map must not wait for a request
// before it exists.
const osmTileJson: TileJSONSpecification = {
	tilejson: '3.0.0',
	tiles: [`${BASE_URL}/tiles/osm-vector/{z}/{x}/{y}`],
	minzoom: 0,
	maxzoom: 14,
	attribution:
		"<a href='https://www.openstreetmap.org/copyright' target='_blank'>&copy; OpenStreetMap contributors</a>",
	vector_layers: []
};

export function getMapStyle(
	styleOptions: Omit<OsmOptions, 'theme'> & {
		theme: MapDesignTokens;
		transitionDuration?: number;
	}
): StyleSpecification {
	const { theme, transitionDuration, ...osmOptions } = styleOptions;

	const style = osm({
		urls: { base: BASE_URL, osm: osmTileJson },
		colors: createDefaultColors(theme),
		text: {
			language: 'de', // TODO: make this dynamic, based on embed locale
			font: theme.fontRegular,
			streets: { refs: { font: theme.fontBold } },
			pois: { general: { font: theme.fontBold } }
		},
		// The map is flat and does not follow the versatiles defaults for globe and sky.
		projection: 'mercator',
		sky: false,
		...osmOptions
	});

	if (transitionDuration != null) {
		style.transition = { duration: transitionDuration, delay: 0 };
	}

	return style as StyleSpecification;
}
