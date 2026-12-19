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
		'map-legend inline-flex rounded-full px-3 py-2 text-xs font-medium shadow-xl',
		placement === 'overlay' && 'map-legend--overlay'
	)}
>
	<ul class="flex items-center gap-3">
		{#each items as item (item.type)}
			<li class="flex items-center gap-1 whitespace-nowrap">
				{#if item.type === 'depot'}
					<span class="depot-dot size-2 shrink-0 rounded-full" aria-hidden="true"></span>
				{:else}
					<img class="size-5 shrink-0 object-contain" src={getPlaceIcon(item.type)} alt="" />
				{/if}
				<span>{item.label}</span>
			</li>
		{/each}
	</ul>
</aside>

<style>
	.map-legend {
		background: var(--map-network-line);
		color: var(--map-popup-foreground);
	}

	.depot-dot {
		background: var(--map-place-secondary);
	}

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
			left: 50%;
			bottom: calc(var(--bottom-sheet-peek-height) + 25px);
			transform: translateX(-50%);
		}

		:global(.map-container:has(.maplibregl-ctrl-attrib[open])) .map-legend--overlay {
			bottom: calc(var(--bottom-sheet-peek-height) + 45px);
		}
	}
</style>
