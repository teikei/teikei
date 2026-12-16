<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import MapLegend from './MapLegend.svelte';

	const { Story } = defineMeta({
		title: 'App/Map/MapLegend',
		component: MapLegend,
		tags: ['autodocs'],
		parameters: {
			docs: {
				description: {
					component:
						'Floating map legend showing the marker icons for farms, initiatives, and depots. Matches the floating card chrome of the map controls so items can later evolve into clickable visibility toggles.'
				}
			}
		}
	});
</script>

<Story name="Inline" asChild>
	<MapLegend placement="inline" />
</Story>

<Story name="On Map Surface" asChild>
	<div class="relative h-40 w-full rounded-lg bg-[var(--map-base)]">
		<MapLegend placement="overlay" />
	</div>
</Story>
