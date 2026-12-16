<script lang="ts">
	import * as m from '$lib/paraglide/messages.js';
	import { getPlaceIcon } from '$lib/utils/marker-icons';
	import { cn } from '$lib/utils/tailwind';

	interface MapLegendProps {
		/**
		 * 'overlay' anchors the legend over the map canvas (bottom-right on desktop,
		 * above the mobile bottom-sheet peek height); 'inline' renders in flow for
		 * documentation and previews.
		 */
		placement?: 'overlay' | 'inline';
	}

	let { placement = 'overlay' }: MapLegendProps = $props();

	const items = $derived([
		{ type: 'farm', label: m.map_legend_farms() },
		{ type: 'initiative', label: m.map_legend_initiatives() },
		{ type: 'depot', label: m.map_legend_depots() }
	]);
</script>

<aside
	aria-label={m.map_legend_label()}
	data-testid="map-legend"
	class={cn(
		'inline-flex rounded-full border border-border bg-card px-3 py-2 text-xs font-medium text-foreground shadow-md',
		placement === 'overlay' && 'map-legend--overlay'
	)}
>
	<ul class="flex items-center gap-3">
		{#each items as item (item.type)}
			<li class="flex items-center gap-1 whitespace-nowrap">
				<img class="size-5 shrink-0 object-contain" src={getPlaceIcon(item.type)} alt="" />
				<span>{item.label}</span>
			</li>
		{/each}
	</ul>
</aside>

<style>
	/*
	 * Positioned below --z-map-sidebar so an expanded mobile bottom sheet covers
	 * the legend cleanly while the peeked sheet leaves it visible above the handle.
	 */
	.map-legend--overlay {
		position: absolute;
		right: 10px;
		bottom: 36px;
		z-index: 10;
	}

	@media (max-width: 767px) {
		.map-legend--overlay {
			right: auto;
			left: 10px;
			bottom: calc(var(--bottom-sheet-peek-height) + 8px);
		}
	}
</style>
